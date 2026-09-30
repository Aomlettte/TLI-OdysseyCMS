import { afterEach, describe, expect, it } from "vitest";
import { checkCredentials } from "@/server/credentials";
import { db } from "@/server/db";
import { LOCK_AFTER_ATTEMPTS } from "@/server/security";
import { createUser, resetPassword, updateUser } from "@/server/users";

/**
 * Per-person login against the real schema: the password check, the lockout,
 * the reset that lifts it, the domain rule, and the guards that keep the back
 * office from locking itself out.
 */

const SEED_ADMIN = "00000000-0000-4000-8000-000000000001";
const unique = () => Math.random().toString(36).slice(2, 10);

afterEach(() => {
  delete process.env["ADMIN_EMAIL_DOMAIN"];
});

async function newUser(role: "admin" | "editor" = "editor") {
  const email = `t-${unique()}@example.com`;
  const result = await createUser({ email, displayName: "Test", role });
  if (!result.ok) throw new Error(result.error);
  return { id: result.id, email, password: result.password };
}

describe("checkCredentials", () => {
  it("lets the seed admin in with the dev password, trimmed", async () => {
    expect(
      await checkCredentials("admin@odyssey.local", "odyssey-dev"),
    ).toMatchObject({ ok: true });
    expect(
      await checkCredentials(" Admin@Odyssey.local ", "odyssey-dev \n"),
    ).toMatchObject({ ok: true });
  });

  it("gives one message for an unknown email and a wrong password", async () => {
    const unknown = await checkCredentials(
      "nobody@odyssey.local",
      "odyssey-dev",
    );
    const wrong = await checkCredentials("admin@odyssey.local", "nope");
    expect(unknown).toEqual({
      ok: false,
      error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
    });
    expect(wrong).toEqual(unknown);
  });

  it(`locks after ${LOCK_AFTER_ATTEMPTS} wrong passwords, even for the right one, until a reset`, async () => {
    const user = await newUser();
    for (let i = 1; i < LOCK_AFTER_ATTEMPTS; i++) {
      expect(await checkCredentials(user.email, "wrong")).toMatchObject({
        ok: false,
      });
    }
    const last = await checkCredentials(user.email, "wrong");
    expect(last.ok).toBe(false);
    expect(!last.ok && last.error).toContain("ล็อก");
    expect(await checkCredentials(user.email, user.password)).toMatchObject({
      ok: false,
    });

    const reset = await resetPassword(user.id);
    if (!reset.ok) throw new Error(reset.error);
    expect(await checkCredentials(user.email, user.password)).toMatchObject({
      ok: false,
    });
    expect(await checkCredentials(user.email, reset.password)).toEqual({
      ok: true,
      userId: user.id,
    });
  });

  it("clears the wrong-password count after a good login", async () => {
    const user = await newUser();
    await checkCredentials(user.email, "wrong");
    await checkCredentials(user.email, user.password);
    const [row] = await db()<{ failed_attempts: number }[]>`
      SELECT failed_attempts FROM admin_credential WHERE admin_user_id = ${user.id}`;
    expect(row!.failed_attempts).toBe(0);
  });

  it("refuses a switched-off account", async () => {
    const user = await newUser();
    expect(await updateUser(SEED_ADMIN, user.id, { isActive: false })).toEqual({
      ok: true,
    });
    expect(await checkCredentials(user.email, user.password)).toMatchObject({
      ok: false,
    });
  });

  it("refuses an address outside ADMIN_EMAIL_DOMAIN, however the password", async () => {
    process.env["ADMIN_EMAIL_DOMAIN"] = "thailife.com";
    expect(
      await checkCredentials("admin@odyssey.local", "odyssey-dev"),
    ).toMatchObject({ ok: false });
  });
});

describe("createUser", () => {
  it("accepts only the exact domain", async () => {
    process.env["ADMIN_EMAIL_DOMAIN"] = "thailife.com";
    for (const email of [
      `x@notthailife.com`,
      `x@thailife.com.evil.io`,
      `x@sub.thailife.com`,
    ]) {
      expect(
        await createUser({ email, displayName: "X", role: "editor" }),
      ).toMatchObject({ ok: false });
    }
    const ok = await createUser({
      email: `T-${unique()}@ThaiLife.com`,
      displayName: "X",
      role: "editor",
    });
    expect(ok.ok).toBe(true);
  });

  it("generates a readable password and stores only its hash", async () => {
    const user = await newUser();
    expect(user.password).toMatch(
      /^[A-HKMNP-Za-hkmnp-z2-9]{4}-[A-HKMNP-Za-hkmnp-z2-9]{4}-[A-HKMNP-Za-hkmnp-z2-9]{4}$/,
    );
    const [row] = await db()<{ password_hash: string }[]>`
      SELECT password_hash FROM admin_credential WHERE admin_user_id = ${user.id}`;
    expect(row!.password_hash.startsWith("scrypt$")).toBe(true);
    expect(row!.password_hash).not.toContain(user.password);
  });

  it("refuses the same email twice", async () => {
    const user = await newUser();
    expect(
      await createUser({
        email: user.email,
        displayName: "Again",
        role: "editor",
      }),
    ).toMatchObject({ ok: false });
  });
});

describe("updateUser guards", () => {
  it("does not let an admin change their own role or switch themselves off", async () => {
    const admin = await newUser("admin");
    expect(
      await updateUser(admin.id, admin.id, { role: "editor" }),
    ).toMatchObject({ ok: false });
    expect(
      await updateUser(admin.id, admin.id, { isActive: false }),
    ).toMatchObject({ ok: false });
    expect(
      await updateUser(admin.id, admin.id, { displayName: "Renamed" }),
    ).toEqual({ ok: true });
  });

  it("keeps at least one active admin", async () => {
    // Switch off every admin but one, then try to demote that one.
    const keeper = await newUser("admin");
    const others = await db()<{ id: string }[]>`
      SELECT id FROM admin_user WHERE role = 'admin' AND is_active AND id <> ${keeper.id}`;
    for (const { id } of others)
      expect(await updateUser(keeper.id, id, { isActive: false })).toEqual({
        ok: true,
      });

    const actor = await newUser("editor");
    expect(
      await updateUser(actor.id, keeper.id, { role: "editor" }),
    ).toMatchObject({ ok: false });
    expect(
      await updateUser(actor.id, keeper.id, { isActive: false }),
    ).toMatchObject({ ok: false });

    // Put the seed admin back for the other tests.
    await db()`UPDATE admin_user SET is_active = true WHERE id = ${SEED_ADMIN}`;
  });
});
