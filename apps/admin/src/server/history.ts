import "server-only";
import { db } from "./db";

/**
 * What happened to posts, newest first — read from `content_revision`, which
 * every save writes in the same transaction as the change (revision.ts).
 *
 * The stored action is what the save did; `kind` is what an editor calls it.
 * Archiving is stored as "delete" (the post leaves the site), so the snapshot
 * tells the two apart: a real delete sets `deleted_at`, archiving only sets
 * the status.
 */
export type HistoryKind = "create" | "update" | "publish" | "unpublish" | "archive" | "delete" | "restore";

export type HistoryRow = {
  id: string;
  at: string;
  kind: HistoryKind;
  actor: string | null;
  post_id: string;
  title: string | null;
  slug: string | null;
  status_after: string | null;
  section: string | null;
  section_label: string | null;
  /** The post no longer exists as a live row (deleted since). */
  gone: boolean;
};

export async function listPostHistory(limit = 500): Promise<HistoryRow[]> {
  return db()<HistoryRow[]>`
    SELECT r.id::text AS id, r.created_at AS at,
           CASE WHEN r.action = 'delete' AND r.snapshot ->> 'deleted_at' IS NULL THEN 'archive'
                ELSE r.action END AS kind,
           u.display_name AS actor,
           r.entity_id AS post_id,
           coalesce(r.snapshot -> 'title' ->> 'th', p.title ->> 'th') AS title,
           r.snapshot ->> 'slug' AS slug,
           r.snapshot ->> 'status' AS status_after,
           coalesce(sec.slug, c.slug) AS section,
           coalesce(sec.name, c.name) ->> 'th' AS section_label,
           (p.id IS NULL OR p.deleted_at IS NOT NULL) AS gone
    FROM content_revision r
    LEFT JOIN admin_user u ON u.id = r.created_by
    LEFT JOIN post p ON p.id = r.entity_id
    LEFT JOIN category c ON c.id = coalesce(p.category_id, (r.snapshot ->> 'category_id')::uuid)
    LEFT JOIN category sec ON sec.id = c.parent_id
    WHERE r.entity_type = 'post'
    ORDER BY r.created_at DESC, r.id DESC
    LIMIT ${limit}`;
}
