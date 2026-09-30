import { describe, expect, it } from "vitest";
import type { AdminRole, AdminUser } from "@/server/auth";
import { db } from "@/server/db";
import { NO_LIVE_EDIT, NO_PUBLISH, NO_WRITE, denyChange } from "@/server/permissions";

/**
 * Who may change what: an editor writes drafts and never touches a live row,
 * a publisher (and admin) may do both, a viewer nothing.
 */
const as = (role: AdminRole): AdminUser => ({ id: "x", email: "x@x", displayName: "X", role });

async function postWithStatus(status: "draft" | "published") {
  const rows = await db()<{ id: string }[]>`SELECT id FROM post WHERE status = ${status} LIMIT 1`;
  if (!rows[0]) throw new Error(`seed has no ${status} post`);
  return rows[0].id;
}

describe("denyChange", () => {
  it("lets an editor save a draft, new or existing", async () => {
    const draft = await postWithStatus("draft");
    expect(await denyChange(as("editor"), { publishes: false, table: "post" })).toBeNull();
    expect(await denyChange(as("editor"), { publishes: false, table: "post", id: draft })).toBeNull();
  });

  it("refuses an editor publishing, or editing what is live", async () => {
    const live = await postWithStatus("published");
    expect(await denyChange(as("editor"), { publishes: true, table: "post" })).toBe(NO_PUBLISH);
    expect(await denyChange(as("editor"), { publishes: false, table: "post", id: live })).toBe(NO_LIVE_EDIT);
  });

  it("lets a publisher and an admin do both", async () => {
    const live = await postWithStatus("published");
    for (const role of ["publisher", "admin"] as const) {
      expect(await denyChange(as(role), { publishes: true, table: "post", id: live })).toBeNull();
    }
  });

  it("refuses a viewer anything", async () => {
    expect(await denyChange(as("viewer"), { publishes: false })).toBe(NO_WRITE);
  });

  it("stores the publisher role", async () => {
    const [row] = await db()<{ ok: boolean }[]>`SELECT 'publisher'::admin_role IS NOT NULL AS ok`;
    expect(row?.ok).toBe(true);
  });
});
