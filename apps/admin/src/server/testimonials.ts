import "server-only";
import type postgres from "postgres";
import { db, localized } from "./db";
import { writeRevision } from "./revision";

/**
 * The quotes on the Home carousel.
 *
 * Order matters — it is the order they scroll in — so `sort_order` is what the
 * list is sorted by and what the arrows rewrite.
 */

export type Testimonial = {
  id: string;
  personNameTh: string;
  personNameEn: string | null;
  teamTh: string | null;
  quoteTh: string;
  quoteEn: string | null;
  photoMediaId: string | null;
  accentColor: string | null;
  sortOrder: number;
  status: "draft" | "published" | "archived";
};

export async function listTestimonials(): Promise<Testimonial[]> {
  const rows = await db()<
    {
      id: string;
      person_name_th: string;
      person_name_en: string | null;
      team_th: string | null;
      quote_th: string;
      quote_en: string | null;
      photo_media_id: string | null;
      accent_color: string | null;
      sort_order: number;
      status: Testimonial["status"];
    }[]
  >`
    SELECT id,
           person_name ->> 'th' AS person_name_th, person_name ->> 'en' AS person_name_en,
           team ->> 'th' AS team_th,
           quote ->> 'th' AS quote_th, quote ->> 'en' AS quote_en,
           photo_media_id, accent_color, sort_order, status
    FROM testimonial
    WHERE deleted_at IS NULL
    ORDER BY sort_order, id`;

  return rows.map((row) => ({
    id: row.id,
    personNameTh: row.person_name_th,
    personNameEn: row.person_name_en,
    teamTh: row.team_th,
    quoteTh: row.quote_th,
    quoteEn: row.quote_en,
    photoMediaId: row.photo_media_id,
    accentColor: row.accent_color,
    sortOrder: row.sort_order,
    status: row.status,
  }));
}

export type TestimonialInput = {
  id?: string;
  personNameTh: string;
  personNameEn?: string;
  teamTh?: string;
  quoteTh: string;
  quoteEn?: string;
  photoMediaId: string | null;
  accentColor: string | null;
  publish: boolean;
};

export type TestimonialResult = { ok: true; id: string } | { ok: false; error: string };

export async function saveTestimonial(
  input: TestimonialInput,
  actorId: string,
): Promise<TestimonialResult> {
  const personName = localized(input.personNameTh, input.personNameEn);
  const quote = localized(input.quoteTh, input.quoteEn);
  if (!personName) return { ok: false, error: "ต้องมีชื่อ (ภาษาไทย)" };
  if (!quote) return { ok: false, error: "ต้องมีคำพูด (ภาษาไทย)" };
  if (input.accentColor && !/^#[0-9A-Fa-f]{6}$/.test(input.accentColor)) {
    return { ok: false, error: "สีต้องอยู่ในรูป #RRGGBB" };
  }

  const columns = {
    person_name: personName,
    team: localized(input.teamTh, undefined),
    quote,
    photo_media_id: input.photoMediaId,
    // The frontend maps this hex onto its own palette of portrait tints.
    accent_color: input.accentColor,
    status: input.publish ? ("published" as const) : ("draft" as const),
  };

  const sql = db();
  try {
    return await sql.begin(async (tx) => {
      const rows = input.id
        ? await tx<{ id: string }[]>`
            UPDATE testimonial SET ${tx(columns)} WHERE id = ${input.id} RETURNING id`
        : await tx<{ id: string }[]>`
            INSERT INTO testimonial ${tx({
              ...columns,
              // New quotes land at the end rather than jumping the queue.
              sort_order: await nextSortOrder(tx),
            })} RETURNING id`;
      const id = rows[0]?.id;
      if (!id) return { ok: false, error: "ไม่พบรายการนี้แล้ว" } as TestimonialResult;
      await writeRevision(tx, "testimonial", id, input.id ? "update" : "create", actorId);
      return { ok: true, id } as TestimonialResult;
    });
  } catch (error) {
    console.error("testimonial save failed", error);
    return { ok: false, error: "บันทึกไม่สำเร็จ" };
  }
}

async function nextSortOrder(tx: postgres.TransactionSql): Promise<number> {
  const rows = await tx<{ next: number }[]>`
    SELECT coalesce(max(sort_order), 0) + 10 AS next FROM testimonial WHERE deleted_at IS NULL`;
  return rows[0]?.next ?? 10;
}

export async function reorderTestimonials(ids: string[], actorId: string): Promise<void> {
  const sql = db();
  await sql.begin(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx`UPDATE testimonial SET sort_order = ${(index + 1) * 10} WHERE id = ${id}`;
      await writeRevision(tx, "testimonial", id, "update", actorId);
    }
  });
}

/** Soft delete, so `content_revision` snapshots still resolve. */
export async function deleteTestimonial(id: string, actorId: string): Promise<void> {
  const sql = db();
  await sql.begin(async (tx) => {
    await tx`UPDATE testimonial SET deleted_at = now() WHERE id = ${id}`;
    await writeRevision(tx, "testimonial", id, "delete", actorId);
  });
}
