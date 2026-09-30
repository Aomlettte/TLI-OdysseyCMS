import "server-only";
import { db } from "./db";
import type { AdminRole, AdminUser } from "./auth";

/**
 * Who may change what, by role:
 *
 *   admin      everything, including Taxonomy and Settings
 *   publisher  create, edit, publish, take down, delete; curate slots
 *   editor     drafts only — never anything the site shows right now
 *   viewer     look only
 *
 * "Drafts only" is checked against the row as stored, not the button pressed:
 * saving a published post keeps it published, so an editor editing one would
 * change the live site without publishing anything. Slots and testimonial
 * order have no draft state — every change is live — so they are publisher's.
 *
 * The UI hides what a role cannot do (RoleProvider); these checks are the rule.
 */
export function canWrite(role: AdminRole): boolean {
  return role !== "viewer";
}

export function canPublish(role: AdminRole): boolean {
  return role === "admin" || role === "publisher";
}

export const NO_WRITE = "role viewer แก้ไขไม่ได้";
export const NO_PUBLISH = "role editor บันทึกได้แค่ร่าง ให้ publisher หรือ admin เผยแพร่";
export const NO_LIVE_EDIT =
  "รายการนี้เผยแพร่อยู่ role editor แก้ไม่ได้ ให้ publisher หรือ admin แก้หรือเอาลงก่อน";

type LiveTable = "post" | "webtoon_series" | "webtoon_episode" | "testimonial";

/** Whether a stored row is published (scheduled counts: it goes live by itself). */
export async function isPublished(table: LiveTable, id: string | undefined | null): Promise<boolean> {
  if (!id) return false;
  const rows = await db()<{ status: string }[]>`SELECT status::text FROM ${db()(table)} WHERE id = ${id}`;
  return rows[0]?.status === "published";
}

/**
 * The error for a change `user` may not make, or null when allowed.
 * `publishes`: the change puts something live or takes it down.
 */
export async function denyChange(
  user: AdminUser,
  change: { publishes: boolean; table?: LiveTable; id?: string | null },
): Promise<string | null> {
  if (!canWrite(user.role)) return NO_WRITE;
  if (canPublish(user.role)) return null;
  if (change.publishes) return NO_PUBLISH;
  if (change.table && (await isPublished(change.table, change.id))) return NO_LIVE_EDIT;
  return null;
}
