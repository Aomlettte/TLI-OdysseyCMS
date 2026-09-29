import "server-only";
import { db } from "./db";

/**
 * Curated placements — "what shows in the big card on Home".
 *
 * The slots themselves are fixed (developers seed `featured_slot`); an editor
 * only fills them. An empty position is not a hole: the frontend falls back to
 * the newest posts of the slot's section, which is why a slot can be left alone
 * and the page still looks finished (queries.sql Q1).
 */

export type SlotPick = {
  /** One of the two is set, never both — `featured_item` has a CHECK for it. */
  postId: string | null;
  episodeId: string | null;
  title: string;
  label: string;
  slug: string;
  publishAt: string | null;
};

export type Slot = {
  key: string;
  label: string;
  maxItems: number;
  acceptsWebtoon: boolean;
  /** NULL = any section may be picked. */
  sectionSlug: string | null;
  sectionName: string | null;
  description: string | null;
  items: SlotPick[];
  /** What the page would show today if nothing were picked. */
  fallback: SlotPick[];
};

type PickRow = {
  post_id: string | null;
  episode_id: string | null;
  title: string | null;
  label: string | null;
  slug: string;
  publish_at: string | null;
};

const toPick = (row: PickRow): SlotPick => ({
  postId: row.post_id,
  episodeId: row.episode_id,
  title: row.title ?? row.slug,
  label: row.label ?? "",
  slug: row.slug,
  publishAt: row.publish_at,
});

export async function listSlots(): Promise<Slot[]> {
  const sql = db();

  const slots = await sql<
    {
      key: string;
      label: string;
      max_items: number;
      accepts_webtoon: boolean;
      section_slug: string | null;
      section_name: string | null;
      description: string | null;
    }[]
  >`
    SELECT s.key, s.label, s.max_items, s.accepts_webtoon, s.description,
           c.slug AS section_slug, c.name ->> 'th' AS section_name
    FROM featured_slot s
    LEFT JOIN category c ON c.id = s.section_category_id
    ORDER BY s.key`;

  return Promise.all(
    slots.map(async (slot) => {
      // `v_card` is the same view the public read path uses, so what an editor
      // picks is exactly what a visitor will see on the card.
      const items = await sql<PickRow[]>`
        SELECT fi.post_id, fi.webtoon_episode_id AS episode_id,
               card.title ->> 'th' AS title, card.card_label ->> 'th' AS label,
               card.slug, card.publish_at::date::text AS publish_at
        FROM featured_item fi
        JOIN v_card card ON card.id = coalesce(fi.post_id, fi.webtoon_episode_id)
        WHERE fi.slot_key = ${slot.key}
        ORDER BY fi.position`;

      const fallback = await sql<PickRow[]>`
        SELECT card.id AS post_id, NULL::uuid AS episode_id,
               card.title ->> 'th' AS title, card.card_label ->> 'th' AS label,
               card.slug, card.publish_at::date::text AS publish_at
        FROM v_card card
        LEFT JOIN featured_slot s ON s.key = ${slot.key}
        WHERE card.kind = 'post'
          AND (s.section_category_id IS NULL OR card.section_id = s.section_category_id)
        ORDER BY card.publish_at DESC
        LIMIT ${slot.max_items}`;

      return {
        key: slot.key,
        label: slot.label,
        maxItems: slot.max_items,
        acceptsWebtoon: slot.accepts_webtoon,
        sectionSlug: slot.section_slug,
        sectionName: slot.section_name,
        description: slot.description,
        items: items.map(toPick),
        fallback: fallback.map(toPick),
      };
    }),
  );
}

/** Everything this slot is allowed to hold, for the picker. */
export async function searchSlotCandidates(slotKey: string, query = ""): Promise<SlotPick[]> {
  const q = query.trim();
  const rows = await db()<PickRow[]>`
    SELECT CASE WHEN card.kind = 'post' THEN card.id END AS post_id,
           CASE WHEN card.kind = 'webtoon_episode' THEN card.id END AS episode_id,
           card.title ->> 'th' AS title, card.card_label ->> 'th' AS label,
           card.slug, card.publish_at::date::text AS publish_at
    FROM v_card card
    JOIN featured_slot s ON s.key = ${slotKey}
    WHERE (card.kind = 'post' OR s.accepts_webtoon)
      -- The same rule featured_item_guard enforces, so the picker cannot offer
      -- something the database is going to refuse.
      AND (card.kind <> 'post' OR s.section_category_id IS NULL
           OR card.section_id = s.section_category_id)
      AND (${q} = '' OR (card.title ->> 'th') ILIKE '%' || ${q} || '%'
                     OR card.slug ILIKE '%' || ${q} || '%')
    ORDER BY card.publish_at DESC
    LIMIT 50`;
  return rows.map(toPick);
}

export type SlotSaveResult = { ok: true } | { ok: false; error: string };

/**
 * Replace a slot's contents.
 *
 * Positions are dense and start at zero because `position` is part of a UNIQUE
 * key and the guard refuses anything at or past `max_items`; rewriting the list
 * is simpler than reconciling moves, and the slot is never more than 20 rows.
 */
export async function setSlotItems(
  slotKey: string,
  picks: { postId: string | null; episodeId: string | null }[],
  actorId: string,
): Promise<SlotSaveResult> {
  const sql = db();
  try {
    await sql.begin(async (tx) => {
      await tx`DELETE FROM featured_item WHERE slot_key = ${slotKey}`;
      if (picks.length > 0) {
        await tx`INSERT INTO featured_item ${tx(
          picks.map((pick, position) => ({
            slot_key: slotKey,
            position,
            post_id: pick.postId,
            webtoon_episode_id: pick.episodeId,
            created_by: actorId,
          })),
        )}`;
      }
    });
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("holds at most")) return { ok: false, error: "เลือกเกินจำนวนที่ช่องนี้รับได้" };
    if (message.includes("does not accept webtoon")) {
      return { ok: false, error: "ช่องนี้ไม่รับตอนเว็บตูน" };
    }
    if (message.includes("only accepts posts from its section")) {
      return { ok: false, error: "ช่องนี้รับเฉพาะโพสต์ในหมวดของมัน" };
    }
    console.error("slot save failed", error);
    return { ok: false, error: "บันทึกไม่สำเร็จ" };
  }
}
