import "server-only";
import type { StoredBody } from "@odyssey/contract";
import { db, localized } from "./db";
import { writePostRevision } from "./revision";
import { mediaUrl } from "./media";
import { listCategoryOptions, type PostFormat } from "./taxonomy";
import { fromLocalInput, toLocalInput } from "./time";
import type { FieldErrors, GalleryItem, PostInput, SaveAction, SaveResult } from "./types";
import { validateForPublish, validateInput } from "./validate";

/** Content list (B2). Editors need to see drafts, so this reads `post`, not `v_post_public`. */

export type PostStatus = "draft" | "published" | "archived";

export type PostListRow = {
  id: string;
  slug: string;
  format: PostFormat;
  status: PostStatus;
  title: string | null;
  section: string;
  section_label: string;
  /** The post's own subcategory (a chip under its section), when it has one. */
  subcategory_label: string | null;
  publish_at: string | null;
  updated_at: string;
  is_scheduled: boolean;
  /** From `post_stat`, counted by the site (BFF) — read-only here. */
  view_count: number;
  /** Cover picture as a URL (never the storage key), null when there is none. */
  cover_url: string | null;
};

export type PostListFilter = { status?: string; section?: string; q?: string };

export async function listPosts(filter: PostListFilter = {}): Promise<PostListRow[]> {
  const status = filter.status?.trim() ?? "";
  const section = filter.section?.trim() ?? "";
  const q = filter.q?.trim() ?? "";

  const rows = await db()<(Omit<PostListRow, "cover_url"> & { cover_key: string | null })[]>`
    SELECT p.id, p.slug, p.format, p.status, p.title ->> 'th' AS title,
           coalesce(sec.slug, c.slug) AS section,
           coalesce(sec.name, c.name) ->> 'th' AS section_label,
           CASE WHEN c.parent_id IS NULL THEN NULL ELSE c.name ->> 'th' END AS subcategory_label,
           p.publish_at, p.updated_at,
           -- "Scheduled": published, but the date it goes live has not arrived.
           (p.status = 'published' AND p.publish_at > now()) AS is_scheduled,
           coalesce(st.view_count, 0)::int AS view_count,
           m.storage_key AS cover_key
    FROM post p
    JOIN category c ON c.id = p.category_id
    LEFT JOIN category sec ON sec.id = c.parent_id
    LEFT JOIN post_stat st ON st.post_id = p.id
    LEFT JOIN media m ON m.id = p.cover_media_id AND m.deleted_at IS NULL
    WHERE p.deleted_at IS NULL
      AND (${status} = '' OR p.status::text = ${status})
      AND (${section} = '' OR coalesce(sec.slug, c.slug) = ${section})
      AND (${q} = '' OR (p.title ->> 'th') ILIKE '%' || ${q} || '%'
                     OR (p.title ->> 'en') ILIKE '%' || ${q} || '%'
                     OR p.slug ILIKE '%' || ${q} || '%')
    ORDER BY p.updated_at DESC
    LIMIT 500`;
  return rows.map(({ cover_key, ...row }) => ({ ...row, cover_url: cover_key ? mediaUrl(cover_key) : null }));
}

/** How many posts each section holds, by status — the category tabs on the list page. */
export type SectionCount = { section: string; total: number; published: number; draft: number };

export async function sectionCounts(): Promise<SectionCount[]> {
  return db()<SectionCount[]>`
    SELECT coalesce(sec.slug, c.slug) AS section,
           count(*)::int AS total,
           count(*) FILTER (WHERE p.status = 'published')::int AS published,
           count(*) FILTER (WHERE p.status = 'draft')::int AS draft
    FROM post p
    JOIN category c ON c.id = p.category_id
    LEFT JOIN category sec ON sec.id = c.parent_id
    WHERE p.deleted_at IS NULL
    GROUP BY 1`;
}

// ---------------------------------------------------------------- editing ---

/** Everything the form needs to render one post, in the shape the form uses. */
export type PostEditRow = PostInput & { id: string; status: PostStatus };

export async function getPostForEdit(id: string): Promise<PostEditRow | null> {
  const rows = await db()<Record<string, unknown>[]>`
    SELECT p.id, p.slug, p.format, p.status, p.category_id, p.publish_at,
           p.title, p.preview, p.body, p.cover_media_id, p.author_id,
           p.cover_video_media_id, p.video_url, p.interviewee_name, p.interviewee_title,
           p.external_url, p.like_count, p.seo_title, p.seo_description,
           (SELECT coalesce(json_agg(json_build_object(
                     'mediaId', pm.media_id, 'captionTh', pm.caption ->> 'th', 'captionEn', pm.caption ->> 'en'
                   ) ORDER BY pm.position), '[]'::json)
            FROM post_media pm WHERE pm.post_id = p.id) AS gallery,
           (SELECT coalesce(json_agg(pt.category_id), '[]'::json)
            FROM post_tag pt WHERE pt.post_id = p.id) AS tag_ids
    FROM post p WHERE p.id = ${id} AND p.deleted_at IS NULL`;

  const row = rows[0];
  if (!row) return null;

  const text = (value: unknown, locale: "th" | "en"): string | undefined =>
    (value as Record<string, string> | null)?.[locale] ?? undefined;

  return {
    id: row["id"] as string,
    status: row["status"] as PostStatus,
    slug: row["slug"] as string,
    format: row["format"] as PostFormat,
    categoryId: row["category_id"] as string,
    // <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" — in the site's
    // zone, not the server's.
    publishAt: row["publish_at"] ? toLocalInput(row["publish_at"] as Date) : null,
    titleTh: text(row["title"], "th"),
    titleEn: text(row["title"], "en"),
    previewTh: text(row["preview"], "th"),
    previewEn: text(row["preview"], "en"),
    body: (row["body"] as StoredBody | null) ?? {},
    coverMediaId: (row["cover_media_id"] as string | null) ?? null,
    authorId: (row["author_id"] as string | null) ?? null,
    coverVideoMediaId: (row["cover_video_media_id"] as string | null) ?? null,
    videoUrl: (row["video_url"] as string | null) ?? null,
    intervieweeNameTh: text(row["interviewee_name"], "th"),
    intervieweeNameEn: text(row["interviewee_name"], "en"),
    intervieweeTitleTh: text(row["interviewee_title"], "th"),
    intervieweeTitleEn: text(row["interviewee_title"], "en"),
    externalUrl: (row["external_url"] as string | null) ?? null,
    likeCount: (row["like_count"] as number | null) ?? null,
    seoTitleTh: text(row["seo_title"], "th"),
    seoTitleEn: text(row["seo_title"], "en"),
    seoDescriptionTh: text(row["seo_description"], "th"),
    seoDescriptionEn: text(row["seo_description"], "en"),
    gallery: row["gallery"] as GalleryItem[],
    tagIds: row["tag_ids"] as string[],
  };
}

/** What the chosen button means for `status` and `publish_at`. */
function resolveStatus(
  action: SaveAction,
  input: PostInput,
  previous: PostStatus | null,
): { status: PostStatus; publishAt: Date | null } {
  const chosen = input.publishAt ? fromLocalInput(input.publishAt) : null;
  switch (action) {
    case "publish":
      // No date typed = live now. A future date is a schedule, which is the
      // same row — `v_post_public` simply does not show it yet.
      return { status: "published", publishAt: chosen ?? new Date() };
    case "unpublish":
      return { status: "draft", publishAt: chosen };
    case "archive":
      return { status: "archived", publishAt: chosen };
    case "draft":
      // Saving a live post must not quietly take it down.
      return previous === "published"
        ? { status: "published", publishAt: chosen ?? new Date() }
        : { status: "draft", publishAt: chosen };
  }
}

/** Turn a constraint the database refused into something an editor can act on. */
function describeDbError(error: unknown): FieldErrors {
  const message = error instanceof Error ? error.message : String(error);
  const constraint = (error as { constraint_name?: string }).constraint_name ?? "";

  if (constraint === "post_slug_key" || message.includes("post_slug_key")) {
    return { slug: "slug นี้ถูกใช้แล้ว" };
  }
  if (message.includes("category must be a leaf")) {
    return { categoryId: "หมวดนี้มีหมวดย่อยอยู่ เลือกหมวดย่อยแทน" };
  }
  if (message.includes("format") && message.includes("not allowed")) {
    return { format: "หมวดนี้ไม่รับ format ที่เลือก" };
  }
  if (message.includes("hashtag") || message.includes("post_tag")) {
    return { tagIds: "hashtag ต้องเป็น chip ของหมวด Knowledge เท่านั้น" };
  }
  if (constraint.startsWith("post_published_") || constraint.endsWith("_fields")) {
    return { _: `ฐานข้อมูลปฏิเสธ: ${constraint}` };
  }
  console.error("post save failed", error);
  return { _: "บันทึกไม่สำเร็จ กรุณาลองใหม่" };
}

export async function savePost(
  input: PostInput,
  action: SaveAction,
  actorId: string,
): Promise<SaveResult> {
  const categories = await listCategoryOptions();

  const errors = {
    ...validateInput(input, categories),
    ...(action === "publish" ? validateForPublish(input) : {}),
  };
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const sql = db();
  const previous = input.id
    ? ((await sql<{ status: PostStatus }[]>`SELECT status FROM post WHERE id = ${input.id}`)[0]
        ?.status ?? null)
    : null;
  const { status, publishAt } = resolveStatus(action, input, previous);

  const columns = {
    slug: input.slug,
    format: input.format,
    category_id: input.categoryId,
    status,
    publish_at: publishAt,
    title: localized(input.titleTh, input.titleEn),
    preview: localized(input.previewTh, input.previewEn),
    // vlog has no body at all; the CHECK constraint insists on NULL, not {}.
    body: input.format === "vlog" ? null : emptyToNull(input.body),
    cover_media_id: input.coverMediaId,
    author_id: input.authorId,
    cover_video_media_id: input.coverVideoMediaId,
    video_url: input.videoUrl,
    interviewee_name: localized(input.intervieweeNameTh, input.intervieweeNameEn),
    interviewee_title: localized(input.intervieweeTitleTh, input.intervieweeTitleEn),
    external_url: input.externalUrl,
    like_count: input.likeCount,
    seo_title: localized(input.seoTitleTh, input.seoTitleEn),
    seo_description: localized(input.seoDescriptionTh, input.seoDescriptionEn),
  };

  try {
    return await sql.begin(async (tx) => {
      let id: string;
      if (input.id) {
        // `updated_at` is maintained by the set_updated_at trigger.
        const rows = await tx<{ id: string }[]>`
          UPDATE post SET ${tx(columns)}, updated_by = ${actorId}
          WHERE id = ${input.id} RETURNING id`;
        const row = rows[0];
        if (!row) return { ok: false, errors: { _: "ไม่พบโพสต์นี้แล้ว" } } as SaveResult;
        id = row.id;
      } else {
        const rows = await tx<{ id: string }[]>`
          INSERT INTO post ${tx({ ...columns, created_by: actorId, updated_by: actorId })}
          RETURNING id`;
        id = rows[0]!.id;
      }

      // Gallery and hashtags are small, ordered sets: replacing them is
      // simpler than diffing and cannot leave a stale position behind.
      await tx`DELETE FROM post_media WHERE post_id = ${id}`;
      if (input.gallery.length > 0) {
        await tx`INSERT INTO post_media ${tx(
          input.gallery.map((item, position) => ({
            post_id: id,
            position,
            media_id: item.mediaId,
            caption: localized(item.captionTh, item.captionEn),
          })),
        )}`;
      }

      await tx`DELETE FROM post_tag WHERE post_id = ${id}`;
      if (input.tagIds.length > 0) {
        await tx`INSERT INTO post_tag ${tx(
          input.tagIds.map((categoryId) => ({ post_id: id, category_id: categoryId })),
        )}`;
      }

      const revision =
        action === "publish"
          ? "publish"
          : action === "unpublish"
            ? "unpublish"
            : action === "archive"
              ? "delete"
              : input.id
                ? "update"
                : "create";
      await writePostRevision(tx, id, revision, actorId);

      return { ok: true, id } as SaveResult;
    });
  } catch (error) {
    return { ok: false, errors: describeDbError(error) };
  }
}

/** Soft delete: the row stays so `content_revision` and redirects keep meaning. */
export async function deletePost(id: string, actorId: string): Promise<void> {
  const sql = db();
  await sql.begin(async (tx) => {
    await tx`UPDATE post SET deleted_at = now(), updated_by = ${actorId} WHERE id = ${id}`;
    await writePostRevision(tx, id, "delete", actorId);
  });
}

/** `{}` and `{"th":[]}` both mean "nothing written yet" — store NULL instead. */
function emptyToNull(body: StoredBody): StoredBody | null {
  const hasContent = (body.th?.length ?? 0) > 0 || (body.en?.length ?? 0) > 0;
  return hasContent ? body : null;
}
