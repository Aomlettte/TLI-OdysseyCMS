import "server-only";
import type postgres from "postgres";

/**
 * Append-only history, written by this app on every save.
 *
 * `content_revision` has no constraint forcing a row to exist, so forgetting to
 * call this fails silently — the schema comment says the back-office API writes
 * it, and this is that writer. Always call it inside the same transaction as
 * the change, so history cannot disagree with the row.
 */

export type RevisionAction = "create" | "update" | "publish" | "unpublish" | "delete" | "restore";

type Tx = postgres.TransactionSql;

/**
 * Snapshot a post *after* the change, including the rows that belong to it:
 * gallery and hashtags live in their own tables but are part of what the editor
 * saved, so a restore without them would be incomplete.
 */
export async function writePostRevision(
  tx: Tx,
  postId: string,
  action: RevisionAction,
  actorId: string,
): Promise<void> {
  await tx`
    INSERT INTO content_revision (entity_type, entity_id, action, snapshot, created_by)
    SELECT 'post', p.id, ${action},
           to_jsonb(p) || jsonb_build_object(
             'tags', (SELECT coalesce(jsonb_agg(pt.category_id ORDER BY pt.category_id), '[]'::jsonb)
                      FROM post_tag pt WHERE pt.post_id = p.id),
             'gallery', (SELECT coalesce(jsonb_agg(jsonb_build_object(
                                  'position', pm.position, 'media_id', pm.media_id, 'caption', pm.caption
                                ) ORDER BY pm.position), '[]'::jsonb)
                         FROM post_media pm WHERE pm.post_id = p.id)
           ),
           ${actorId}
    FROM post p WHERE p.id = ${postId}`;
}

/** The simple entities: the row itself is the whole snapshot. */
export async function writeRevision(
  tx: Tx,
  entityType: "webtoon_series" | "webtoon_episode" | "testimonial" | "category" | "author",
  entityId: string,
  action: RevisionAction,
  actorId: string,
): Promise<void> {
  // The table name cannot be a bind parameter, so it comes from the union type
  // above rather than from anything a request could influence.
  const table = tx(entityType);
  await tx`
    INSERT INTO content_revision (entity_type, entity_id, action, snapshot, created_by)
    SELECT ${entityType}, t.id, ${action}, to_jsonb(t), ${actorId}
    FROM ${table} t WHERE t.id = ${entityId}`;
}
