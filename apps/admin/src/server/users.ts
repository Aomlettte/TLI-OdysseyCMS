import "server-only";
import { db } from "./db";
import type { AdminRole } from "./auth";
import { generatePassword, hashPassword } from "./password";
import { allowedDomains, emailAllowed, normalizeEmail } from "./security";

/**
 * Settings › Users: who may log into the back office.
 *
 * An admin adds people and hands them the password this module generates —
 * shown once, never stored in the clear, never logged. Forgotten passwords are
 * reset by an admin (which also lifts a lockout); there is no self-service.
 *
 * Two guards keep the back office from locking itself out, both checked inside
 * the transaction that makes the change: nobody changes their own role or
 * switches themselves off, and the last active admin stays an active admin.
 */
export type UserRow = {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  isActive: boolean;
  hasPassword: boolean;
  locked: boolean;
  lastLoginAt: string | null;
};

export type UserResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: string };

export async function listUsers(): Promise<UserRow[]> {
  const rows = await db()<
    {
      id: string;
      email: string;
      display_name: string;
      role: AdminRole;
      is_active: boolean;
      has_password: boolean;
      locked: boolean;
      last_login_at: Date | null;
    }[]
  >`
    SELECT u.id, u.email, u.display_name, u.role, u.is_active, u.last_login_at,
           c.admin_user_id IS NOT NULL AS has_password,
           coalesce(c.locked_until > now(), false) AS locked
    FROM admin_user u
    LEFT JOIN admin_credential c ON c.admin_user_id = u.id
    ORDER BY u.is_active DESC, u.role, u.display_name`;
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    isActive: row.is_active,
    hasPassword: row.has_password,
    locked: row.locked,
    lastLoginAt: row.last_login_at ? row.last_login_at.toISOString() : null,
  }));
}

function domainError(): string {
  const domains = allowedDomains();
  return `ใช้ได้เฉพาะอีเมล ${domains?.map((d) => `@${d}`).join(", ")}`;
}

export async function createUser(input: {
  email: string;
  displayName: string;
  role: AdminRole;
}): Promise<UserResult<{ id: string; password: string }>> {
  const email = normalizeEmail(input.email);
  const displayName = input.displayName.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { ok: false, error: "อีเมลไม่ถูกต้อง" };
  if (!emailAllowed(email)) return { ok: false, error: domainError() };
  if (!displayName) return { ok: false, error: "ต้องมีชื่อที่แสดง" };

  const password = generatePassword();
  const hash = await hashPassword(password);
  try {
    const id = await db().begin(async (tx) => {
      const [user] = await tx<{ id: string }[]>`
        INSERT INTO admin_user (email, display_name, role) VALUES (${email}, ${displayName}, ${input.role})
        RETURNING id`;
      await tx`INSERT INTO admin_credential (admin_user_id, password_hash) VALUES (${user!.id}, ${hash})`;
      return user!.id;
    });
    return { ok: true, id, password };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("admin_user_email_key")
    ) {
      return {
        ok: false,
        error: "มีบัญชีอีเมลนี้อยู่แล้ว (ถ้าถูกปิดไว้ ให้เปิดใช้งานแทน)",
      };
    }
    throw error;
  }
}

/** A new password for someone, which also clears a lockout. */
export async function resetPassword(
  id: string,
): Promise<UserResult<{ password: string }>> {
  const password = generatePassword();
  const hash = await hashPassword(password);
  const rows = await db()`
    INSERT INTO admin_credential (admin_user_id, password_hash)
    SELECT id, ${hash} FROM admin_user WHERE id = ${id}
    ON CONFLICT (admin_user_id) DO UPDATE SET
      password_hash = excluded.password_hash, failed_attempts = 0, locked_until = NULL
    RETURNING admin_user_id`;
  if (rows.length === 0) return { ok: false, error: "ไม่พบผู้ใช้นี้" };
  return { ok: true, password };
}

export async function updateUser(
  actorId: string,
  id: string,
  patch: { displayName?: string; role?: AdminRole; isActive?: boolean },
): Promise<UserResult> {
  const displayName = patch.displayName?.trim();
  if (patch.displayName !== undefined && !displayName)
    return { ok: false, error: "ต้องมีชื่อที่แสดง" };
  if (
    id === actorId &&
    (patch.role !== undefined || patch.isActive === false)
  ) {
    return {
      ok: false,
      error: "เปลี่ยนสิทธิ์หรือปิดบัญชีของตัวเองไม่ได้ ให้ admin คนอื่นทำ",
    };
  }

  return db().begin(async (tx) => {
    const [current] = await tx<{ role: AdminRole; is_active: boolean }[]>`
      SELECT role, is_active FROM admin_user WHERE id = ${id} FOR UPDATE`;
    if (!current) return { ok: false, error: "ไม่พบผู้ใช้นี้" } as UserResult;

    const staysAdmin =
      (patch.role ?? current.role) === "admin" &&
      (patch.isActive ?? current.is_active);
    if (current.role === "admin" && current.is_active && !staysAdmin) {
      // Lock the other active admins too, so two admins demoting each other
      // at the same moment cannot both succeed.
      const others = await tx`
        SELECT id FROM admin_user WHERE role = 'admin' AND is_active AND id <> ${id} FOR UPDATE`;
      if (others.length === 0)
        return {
          ok: false,
          error: "ต้องมี admin ที่ใช้งานอยู่อย่างน้อย 1 คน",
        } as UserResult;
    }

    await tx`
      UPDATE admin_user SET
        display_name = coalesce(${displayName ?? null}, display_name),
        role = coalesce(${patch.role ?? null}::admin_role, role),
        is_active = coalesce(${patch.isActive ?? null}::boolean, is_active)
      WHERE id = ${id}`;
    return { ok: true } as UserResult;
  });
}
