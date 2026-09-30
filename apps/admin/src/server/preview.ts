import "server-only";
import { PostDetail, Slug, type Locale } from "@odyssey/contract";
import {
  bodyMediaIds,
  mediaOf,
  postHref,
  toBody,
  toMediaRef,
  type MediaRow,
} from "@odyssey/content-source";
import { db } from "./db";
import { fromLocalInput } from "./time";
import type { PostInput } from "./types";

/**
 * The post form's current value as the BFF would send it (`PostDetail`), for
 * the preview modal — saved or not.
 *
 * Built with the adapter's own pieces (`toBody`, `toMediaRef`), so what the
 * preview shows is what the published page will show; the site renders it
 * with its detail-page component (apps/web/src/app/preview). Missing parts a
 * draft may lack — a title, a cover — become placeholders instead of errors.
 */
const CDN_BASE_URL = (process.env["CDN_BASE_URL"] ?? "http://localhost:9000/odyssey").replace(/\/+$/, "");

export type PreviewResult = { ok: true; post: PostDetail } | { ok: false; error: string };

const text = (th: string | undefined, en: string | undefined, locale: Locale) =>
  ((locale === "en" ? en?.trim() || th?.trim() : th?.trim()) ?? "") || null;

export async function buildPreview(input: PostInput, locale: Locale): Promise<PreviewResult> {
  const sql = db();
  const [category] = await sql<
    { name_th: string; name_en: string | null; section_slug: string; section_th: string; section_en: string | null }[]
  >`
    SELECT c.name ->> 'th' AS name_th, c.name ->> 'en' AS name_en,
           coalesce(sec.slug, c.slug) AS section_slug,
           coalesce(sec.name, c.name) ->> 'th' AS section_th,
           coalesce(sec.name, c.name) ->> 'en' AS section_en
    FROM category c LEFT JOIN category sec ON sec.id = c.parent_id
    WHERE c.id = ${input.categoryId || null}`;
  if (!category) return { ok: false, error: "เลือกหมวดก่อน แล้วค่อยดูตัวอย่าง" };

  const tags = input.tagIds.length
    ? await sql<{ slug: string; name_th: string; name_en: string | null }[]>`
        SELECT slug, name ->> 'th' AS name_th, name ->> 'en' AS name_en
        FROM category WHERE id = ANY(${input.tagIds}::uuid[])`
    : [];
  const [author] = input.authorId
    ? await sql<{ name_th: string; name_en: string | null; avatar_media_id: string | null }[]>`
        SELECT name ->> 'th' AS name_th, name ->> 'en' AS name_en, avatar_media_id
        FROM author WHERE id = ${input.authorId}`
    : [];

  const blocks = (locale === "en" && input.body.en?.length ? input.body.en : input.body.th) ?? [];
  const ids = [
    input.coverMediaId,
    input.coverVideoMediaId,
    author?.avatar_media_id ?? null,
    ...input.gallery.map((item) => item.mediaId),
    ...bodyMediaIds(blocks),
  ].filter((id): id is string => Boolean(id));
  const rows = ids.length
    ? await sql<MediaRow[]>`
        SELECT id, storage_key, width, height, alt FROM media
        WHERE id = ANY(${[...new Set(ids)]}::uuid[]) AND deleted_at IS NULL`
    : [];
  const media = new Map(rows.map((row) => [row.id, toMediaRef(row, CDN_BASE_URL, locale)]));

  const title = text(input.titleTh, input.titleEn, locale) ?? "(ยังไม่มีหัวข้อ)";
  const preview = text(input.previewTh, input.previewEn, locale);
  const intervieweeName = text(input.intervieweeNameTh, input.intervieweeNameEn, locale);
  // A half-typed slug should not stop the preview; the link is not followed anyway.
  const slug = Slug.safeParse(input.slug.trim()).success ? input.slug.trim() : "preview";
  const pick = (th: string, en: string | null) => (locale === "en" && en ? en : th);

  const candidate = {
    slug,
    format: input.format,
    section: { slug: category.section_slug, name: pick(category.section_th, category.section_en) },
    label: pick(category.name_th, category.name_en),
    // The site's date, for a draft that has none yet: today.
    publishAt: ((input.publishAt && fromLocalInput(input.publishAt)) || new Date()).toISOString(),
    title,
    preview,
    body: toBody(blocks, media, locale),
    cover: mediaOf(media, input.coverMediaId),
    coverVideo: mediaOf(media, input.coverVideoMediaId),
    videoUrl: input.videoUrl?.trim() || null,
    interviewee: intervieweeName
      ? { name: intervieweeName, title: text(input.intervieweeTitleTh, input.intervieweeTitleEn, locale) }
      : null,
    viewCount: 0,
    author: author
      ? { name: pick(author.name_th, author.name_en), avatar: mediaOf(media, author.avatar_media_id) }
      : null,
    tags: tags.map((tag) => ({ slug: tag.slug, name: pick(tag.name_th, tag.name_en) })),
    gallery: input.gallery.flatMap((item) => mediaOf(media, item.mediaId) ?? []),
    seo: {
      title: text(input.seoTitleTh, input.seoTitleEn, locale) ?? title,
      description: text(input.seoDescriptionTh, input.seoDescriptionEn, locale) ?? preview,
    },
    href: postHref(category.section_slug, slug),
  };

  const parsed = PostDetail.safeParse(candidate);
  if (!parsed.success) {
    console.error("preview does not fit PostDetail", parsed.error.issues);
    return { ok: false, error: "ข้อมูลบางส่วนยังแสดงตัวอย่างไม่ได้ ลองบันทึกแล้วเปิดใหม่" };
  }
  return { ok: true, post: parsed.data };
}
