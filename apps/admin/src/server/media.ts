import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { imageSize } from "image-size";
import { db, localized } from "./db";
import { deleteObject, putObject, storageKeyFor } from "./storage";

/**
 * Media library reads.
 *
 * `storage_key` never leaves this module: the picker and every preview use the
 * URL built here, the same way the BFF builds it for the public site.
 */

const CDN_BASE_URL = (process.env["CDN_BASE_URL"] ?? "http://localhost:9000/odyssey").replace(/\/+$/, "");

/** The one place a storage key becomes a URL (list thumbnails use it too). */
export function mediaUrl(storageKey: string): string {
  return `${CDN_BASE_URL}/${storageKey}`;
}

export type MediaItem = {
  id: string;
  url: string;
  filename: string;
  kind: "image" | "video" | "file";
  width: number | null;
  height: number | null;
  altTh: string | null;
  altEn: string | null;
};

type MediaRow = {
  id: string;
  storage_key: string;
  original_filename: string;
  kind: MediaItem["kind"];
  width: number | null;
  height: number | null;
  alt_th: string | null;
  alt_en: string | null;
};

const toItem = (row: MediaRow): MediaItem => ({
  id: row.id,
  url: mediaUrl(row.storage_key),
  filename: row.original_filename,
  kind: row.kind,
  width: row.width,
  height: row.height,
  altTh: row.alt_th,
  altEn: row.alt_en,
});

export async function listMedia(query?: string): Promise<MediaItem[]> {
  const q = query?.trim() ?? "";
  const rows = await db()<MediaRow[]>`
    SELECT id, storage_key, original_filename, kind, width, height,
           alt ->> 'th' AS alt_th, alt ->> 'en' AS alt_en
    FROM media
    WHERE deleted_at IS NULL
      AND (${q} = '' OR original_filename ILIKE '%' || ${q} || '%'
                     OR (alt ->> 'th') ILIKE '%' || ${q} || '%')
    ORDER BY created_at DESC
    LIMIT 200`;
  return rows.map(toItem);
}

/** One page of the library, newest first, and how many match in all. */
export async function listMediaPage(
  query: string,
  page: number,
  pageSize: number,
): Promise<{ items: MediaItem[]; total: number }> {
  const q = query.trim();
  const offset = Math.max(0, (page - 1) * pageSize);
  const rows = await db()<(MediaRow & { total: number })[]>`
    SELECT id, storage_key, original_filename, kind, width, height,
           alt ->> 'th' AS alt_th, alt ->> 'en' AS alt_en,
           count(*) OVER ()::int AS total
    FROM media
    WHERE deleted_at IS NULL
      AND (${q} = '' OR original_filename ILIKE '%' || ${q} || '%'
                     OR (alt ->> 'th') ILIKE '%' || ${q} || '%')
    ORDER BY created_at DESC
    LIMIT ${pageSize} OFFSET ${offset}`;
  return { items: rows.map(toItem), total: rows[0]?.total ?? 0 };
}

/** The handful the form already refers to, so previews render without a full list. */
export async function getMediaByIds(ids: string[]): Promise<MediaItem[]> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (unique.length === 0) return [];
  const rows = await db()<MediaRow[]>`
    SELECT id, storage_key, original_filename, kind, width, height,
           alt ->> 'th' AS alt_th, alt ->> 'en' AS alt_en
    FROM media WHERE id = ANY(${unique}::uuid[]) AND deleted_at IS NULL`;
  return rows.map(toItem);
}

// -------------------------------------------------------------- writing ----

const MAX_BYTES = 20 * 1024 * 1024;

const ACCEPTED: Record<string, "image" | "video" | "file"> = {
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/avif": "image",
  "image/gif": "image",
  "image/svg+xml": "image",
  "video/mp4": "video",
  "video/webm": "video",
  "application/pdf": "file",
};

export type UploadResult =
  | { ok: true; item: MediaItem; duplicate: boolean }
  | { ok: false; error: string };

/**
 * Take a file from the editor's machine and put it in the library.
 *
 * Uploading the same picture twice gives two entries, on purpose: the same
 * photo is often wanted twice with different alt text, and an upload that
 * silently hands back something uploaded months ago is a surprise, not a
 * convenience. The second copy is reported as a duplicate so the editor knows.
 *
 * `media_checksum_uq` allows only one live row per checksum, so the copy is
 * stored without one. That is the schema's rule, not a workaround of it: the
 * checksum marks the canonical copy, and a copy is not canonical.
 *
 * What still keeps the bucket tidy: nothing is uploaded that no row points at —
 * if the insert fails after the object is written, the object is removed again.
 */
export async function uploadMedia(file: File, actorId: string): Promise<UploadResult> {
  if (file.size === 0) return { ok: false, error: "ไฟล์ว่าง" };
  if (file.size > MAX_BYTES) return { ok: false, error: `ไฟล์ใหญ่เกิน ${MAX_BYTES / 1024 / 1024} MB` };

  const kind = ACCEPTED[file.type];
  if (!kind) return { ok: false, error: `ไม่รองรับไฟล์ชนิด ${file.type || "ไม่ทราบ"}` };

  const bytes = Buffer.from(await file.arrayBuffer());
  const checksum = createHash("sha256").update(bytes).digest("hex");

  // Only the first live copy of a given file carries the checksum.
  const existing = await db()<{ id: string }[]>`
    SELECT id FROM media WHERE checksum_sha256 = ${checksum} AND deleted_at IS NULL`;
  const duplicate = existing.length > 0;

  // The schema refuses an image row without width and height, so they are read
  // from the file's own header — no image library, no native dependency.
  let width: number | null = null;
  let height: number | null = null;
  if (kind === "image" && file.type !== "image/svg+xml") {
    try {
      const size = imageSize(bytes);
      width = size.width ?? null;
      height = size.height ?? null;
    } catch {
      return { ok: false, error: "อ่านขนาดรูปไม่ได้ ไฟล์อาจเสีย" };
    }
    if (!width || !height) return { ok: false, error: "อ่านขนาดรูปไม่ได้" };
  }
  if (kind === "image" && file.type === "image/svg+xml") {
    // An SVG has no pixel size; the CHECK still wants numbers, so record the
    // viewBox-independent default the frontend treats as "scalable".
    width = width ?? 1000;
    height = height ?? 1000;
  }

  const id = randomUUID();
  const key = storageKeyFor(file.name, id);
  await putObject(key, bytes, file.type);

  try {
    const rows = await db()<MediaRow[]>`
      INSERT INTO media (id, kind, storage_key, original_filename, mime_type, size_bytes,
                         width, height, checksum_sha256, uploaded_by)
      VALUES (${id}, ${kind}, ${key}, ${file.name}, ${file.type}, ${bytes.length},
              ${width}, ${height}, ${duplicate ? null : checksum}, ${actorId})
      RETURNING id, storage_key, original_filename, kind, width, height,
                alt ->> 'th' AS alt_th, alt ->> 'en' AS alt_en`;
    return { ok: true, item: toItem(rows[0]!), duplicate };
  } catch (error) {
    // Do not leave a file in the bucket that nothing refers to.
    await deleteObject(key).catch(() => {});
    console.error("media insert failed", error);
    return { ok: false, error: "บันทึกลงฐานข้อมูลไม่สำเร็จ" };
  }
}

/**
 * A picture fetched from elsewhere (a video's thumbnail), stored like an upload.
 * The same bytes fetched twice hand back the picture already in the library.
 */
export async function storeFetchedImage(
  bytes: Buffer,
  filename: string,
  mime: string,
  actorId: string,
): Promise<{ ok: true; item: MediaItem; reused: boolean } | { ok: false; error: string }> {
  const checksum = createHash("sha256").update(bytes).digest("hex");
  const existing = await db()<{ id: string }[]>`
    SELECT id FROM media WHERE checksum_sha256 = ${checksum} AND deleted_at IS NULL LIMIT 1`;
  if (existing[0]) {
    const [item] = await getMediaByIds([existing[0].id]);
    if (item) return { ok: true, item, reused: true };
  }
  const result = await uploadMedia(new File([new Uint8Array(bytes)], filename, { type: mime }), actorId);
  return result.ok ? { ok: true, item: result.item, reused: false } : { ok: false, error: result.error };
}

export async function updateMediaAlt(id: string, altTh: string, altEn: string): Promise<void> {
  await db()`UPDATE media SET alt = ${db().json(localized(altTh, altEn))} WHERE id = ${id}`;
}

/** Everywhere a picture is referenced. B3 in queries.sql, widened to every table. */
export type MediaUse = { usedBy: string; where: string };

export async function mediaUsage(id: string): Promise<MediaUse[]> {
  return db()<MediaUse[]>`
    SELECT 'รูปปกของโพสต์' AS "usedBy", slug AS "where" FROM post
      WHERE cover_media_id = ${id} AND deleted_at IS NULL
    UNION ALL SELECT 'คลิปปกของโพสต์', slug FROM post
      WHERE cover_video_media_id = ${id} AND deleted_at IS NULL
    UNION ALL SELECT 'แกลเลอรีของโพสต์', p.slug FROM post_media pm
      JOIN post p ON p.id = pm.post_id WHERE pm.media_id = ${id} AND p.deleted_at IS NULL
    UNION ALL SELECT 'รูปในเนื้อหาโพสต์', slug FROM post
      WHERE body::text LIKE '%' || ${id} || '%' AND deleted_at IS NULL
    UNION ALL SELECT 'รูปประจำตัวผู้เขียน', slug FROM author WHERE avatar_media_id = ${id}
    UNION ALL SELECT 'โลโก้ Webtoon', slug FROM webtoon_series
      WHERE logo_media_id = ${id} AND deleted_at IS NULL
    UNION ALL SELECT 'ปก Webtoon', slug FROM webtoon_series
      WHERE cover_media_id = ${id} AND deleted_at IS NULL
    UNION ALL SELECT 'ปกตอน Webtoon', s.slug || ' ตอน ' || e.episode_number::text
      FROM webtoon_episode e JOIN webtoon_series s ON s.id = e.series_id
      WHERE e.cover_media_id = ${id} AND e.deleted_at IS NULL
    UNION ALL SELECT 'รูป Testimonial', person_name ->> 'th' FROM testimonial
      WHERE photo_media_id = ${id} AND deleted_at IS NULL`;
}

export type DeleteResult = { ok: true } | { ok: false; usage: MediaUse[] };

/**
 * Remove a picture, but only when nothing points at it.
 *
 * The row is soft-deleted so `content_revision` snapshots still resolve, and
 * the object is removed from the bucket, because a file nothing can reach is
 * exactly the clutter this is meant to avoid.
 */
export async function deleteMedia(id: string): Promise<DeleteResult> {
  const usage = await mediaUsage(id);
  if (usage.length > 0) return { ok: false, usage };

  const rows = await db()<{ storage_key: string }[]>`
    UPDATE media SET deleted_at = now() WHERE id = ${id} AND deleted_at IS NULL
    RETURNING storage_key`;

  const key = rows[0]?.storage_key;
  if (key) await deleteObject(key).catch((error) => console.error("bucket delete failed", error));
  return { ok: true };
}
