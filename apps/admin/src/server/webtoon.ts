import "server-only";
import { db, localized } from "./db";
import { writeRevision } from "./revision";
import { fromLocalInput, toLocalInput } from "./time";

/**
 * Webtoon: a series and its numbered episodes.
 *
 * An episode is not an article — it lives on someone else's reader, so the card
 * carries `read_url` and the site links straight out to it. That URL is the
 * whole point of this screen; without it an episode has nowhere to go.
 *
 * The "New!" badge is not a field. `v_webtoon_episode_public.is_latest` works
 * it out from the newest published episode, so nobody has to remember to clear
 * last month's.
 */

export type Episode = {
  id: string;
  number: number;
  titleTh: string;
  titleEn: string | null;
  previewTh: string | null;
  readUrl: string;
  coverMediaId: string | null;
  status: "draft" | "published" | "archived";
  publishAt: string | null;
  isLatest: boolean;
};

export type Series = {
  id: string;
  slug: string;
  titleTh: string;
  titleEn: string | null;
  taglineTh: string | null;
  descriptionTh: string | null;
  logoMediaId: string | null;
  coverMediaId: string | null;
  homeUrl: string | null;
  categoryId: string | null;
  categoryName: string | null;
  status: "draft" | "published" | "archived";
  episodes: Episode[];
  /** The next number the form offers, so nobody has to count. */
  nextNumber: number;
};

export async function listSeries(): Promise<Series[]> {
  const sql = db();

  const rows = await sql<
    {
      id: string;
      slug: string;
      title_th: string;
      title_en: string | null;
      tagline_th: string | null;
      description_th: string | null;
      logo_media_id: string | null;
      cover_media_id: string | null;
      home_url: string | null;
      category_id: string | null;
      category_name: string | null;
      status: Series["status"];
    }[]
  >`
    SELECT w.id, w.slug, w.title ->> 'th' AS title_th, w.title ->> 'en' AS title_en,
           w.tagline ->> 'th' AS tagline_th, w.description ->> 'th' AS description_th,
           w.logo_media_id, w.cover_media_id, w.home_url, w.category_id,
           c.name ->> 'th' AS category_name, w.status
    FROM webtoon_series w
    LEFT JOIN category c ON c.id = w.category_id
    WHERE w.deleted_at IS NULL
    ORDER BY w.sort_order, w.slug`;

  return Promise.all(
    rows.map(async (row) => {
      const episodes = await sql<
        {
          id: string;
          episode_number: number;
          title_th: string;
          title_en: string | null;
          preview_th: string | null;
          read_url: string;
          cover_media_id: string | null;
          status: Episode["status"];
          publish_at: Date | null;
          is_latest: boolean;
        }[]
      >`
        SELECT e.id, e.episode_number, e.title ->> 'th' AS title_th, e.title ->> 'en' AS title_en,
               e.preview ->> 'th' AS preview_th, e.read_url, e.cover_media_id, e.status, e.publish_at,
               -- the same rule the public view uses, so the badge here is the
               -- badge a visitor sees
               (e.id = (SELECT p.id FROM v_webtoon_episode_public p
                        WHERE p.series_id = e.series_id
                        ORDER BY p.episode_number DESC LIMIT 1)) AS is_latest
        FROM webtoon_episode e
        WHERE e.series_id = ${row.id} AND e.deleted_at IS NULL
        ORDER BY e.episode_number DESC`;

      return {
        id: row.id,
        slug: row.slug,
        titleTh: row.title_th,
        titleEn: row.title_en,
        taglineTh: row.tagline_th,
        descriptionTh: row.description_th,
        logoMediaId: row.logo_media_id,
        coverMediaId: row.cover_media_id,
        homeUrl: row.home_url,
        categoryId: row.category_id,
        categoryName: row.category_name,
        status: row.status,
        episodes: episodes.map((episode) => ({
          id: episode.id,
          number: episode.episode_number,
          titleTh: episode.title_th,
          titleEn: episode.title_en,
          previewTh: episode.preview_th,
          readUrl: episode.read_url,
          coverMediaId: episode.cover_media_id,
          status: episode.status,
          publishAt: episode.publish_at ? toLocalInput(episode.publish_at) : null,
          isLatest: episode.is_latest,
        })),
        nextNumber: (episodes[0]?.episode_number ?? 0) + 1,
      };
    }),
  );
}

export type EpisodeInput = {
  id?: string;
  seriesId: string;
  number: number;
  titleTh: string;
  titleEn?: string;
  previewTh?: string;
  readUrl: string;
  coverMediaId: string | null;
  publish: boolean;
  publishAt: string | null;
};

export type WebtoonResult = { ok: true; id: string } | { ok: false; error: string };

export async function saveEpisode(input: EpisodeInput, actorId: string): Promise<WebtoonResult> {
  const title = localized(input.titleTh, input.titleEn);
  if (!title) return { ok: false, error: "ต้องมีชื่อตอน (ภาษาไทย)" };
  if (!/^https:\/\//.test(input.readUrl.trim())) {
    return { ok: false, error: "ลิงก์อ่านตอนต้องขึ้นต้นด้วย https://" };
  }
  if (!Number.isInteger(input.number) || input.number < 0) {
    return { ok: false, error: "เลขตอนต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป" };
  }

  const publishAt = input.publishAt ? fromLocalInput(input.publishAt) : null;
  // A published episode must carry a date — the schema insists, and the card
  // sorts by it.
  if (input.publish && !publishAt) return { ok: false, error: "ตอนที่เผยแพร่ต้องระบุวันที่" };

  const columns = {
    series_id: input.seriesId,
    episode_number: input.number,
    title,
    preview: localized(input.previewTh, undefined),
    read_url: input.readUrl.trim(),
    cover_media_id: input.coverMediaId,
    status: input.publish ? ("published" as const) : ("draft" as const),
    publish_at: publishAt,
  };

  const sql = db();
  try {
    return await sql.begin(async (tx) => {
      const rows = input.id
        ? await tx<{ id: string }[]>`
            UPDATE webtoon_episode SET ${tx(columns)} WHERE id = ${input.id} RETURNING id`
        : await tx<{ id: string }[]>`
            INSERT INTO webtoon_episode ${tx({ ...columns, created_by: actorId })} RETURNING id`;
      const id = rows[0]?.id;
      if (!id) return { ok: false, error: "ไม่พบตอนนี้แล้ว" } as WebtoonResult;
      await writeRevision(tx, "webtoon_episode", id, input.publish ? "publish" : input.id ? "update" : "create", actorId);
      return { ok: true, id } as WebtoonResult;
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("webtoon_episode_series_id_episode_number_key")) {
      return { ok: false, error: `ตอนที่ ${input.number} มีอยู่แล้วในซีรีส์นี้` };
    }
    if (message.includes("read_url")) return { ok: false, error: "ลิงก์อ่านตอนไม่ถูกต้อง" };
    console.error("episode save failed", error);
    return { ok: false, error: "บันทึกไม่สำเร็จ" };
  }
}

export async function deleteEpisode(id: string, actorId: string): Promise<void> {
  const sql = db();
  await sql.begin(async (tx) => {
    await tx`UPDATE webtoon_episode SET deleted_at = now() WHERE id = ${id}`;
    await writeRevision(tx, "webtoon_episode", id, "delete", actorId);
  });
}

export type SeriesInput = {
  id?: string;
  slug: string;
  titleTh: string;
  titleEn?: string;
  taglineTh?: string;
  descriptionTh?: string;
  logoMediaId: string | null;
  coverMediaId: string | null;
  homeUrl: string | null;
  categoryId: string | null;
  publish: boolean;
};

export async function saveSeries(input: SeriesInput, actorId: string): Promise<WebtoonResult> {
  const title = localized(input.titleTh, input.titleEn);
  if (!title) return { ok: false, error: "ต้องมีชื่อซีรีส์ (ภาษาไทย)" };
  if (input.homeUrl && !/^https:\/\//.test(input.homeUrl)) {
    return { ok: false, error: "ลิงก์หน้าหลักซีรีส์ต้องขึ้นต้นด้วย https://" };
  }

  const columns = {
    slug: input.slug.trim(),
    title,
    tagline: localized(input.taglineTh, undefined),
    description: localized(input.descriptionTh, undefined),
    logo_media_id: input.logoMediaId,
    cover_media_id: input.coverMediaId,
    home_url: input.homeUrl || null,
    // Label only: the episode cards print this category's name ("Knowledge"),
    // but episodes never appear inside that section's listing.
    category_id: input.categoryId,
    status: input.publish ? ("published" as const) : ("draft" as const),
  };

  const sql = db();
  try {
    return await sql.begin(async (tx) => {
      const rows = input.id
        ? await tx<{ id: string }[]>`
            UPDATE webtoon_series SET ${tx(columns)} WHERE id = ${input.id} RETURNING id`
        : await tx<{ id: string }[]>`
            INSERT INTO webtoon_series ${tx(columns)} RETURNING id`;
      const id = rows[0]?.id;
      if (!id) return { ok: false, error: "ไม่พบซีรีส์นี้แล้ว" } as WebtoonResult;
      await writeRevision(tx, "webtoon_series", id, input.id ? "update" : "create", actorId);
      return { ok: true, id } as WebtoonResult;
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("webtoon_series_slug_key")) return { ok: false, error: "slug นี้ถูกใช้แล้ว" };
    console.error("series save failed", error);
    return { ok: false, error: "บันทึกไม่สำเร็จ" };
  }
}
