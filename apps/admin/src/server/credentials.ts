import "server-only";
import { db } from "./db";
import { decoyHash, verifyPassword } from "./password";
import {
  LOCK_AFTER_ATTEMPTS,
  LOCK_MINUTES,
  emailAllowed,
  normalizeEmail,
} from "./security";

/**
 * Who is logging in — checked without touching cookies, so it can be tested
 * against the real schema. `logIn` (auth.ts) starts the session on success.
 *
 * The order matters:
 *   1. the domain and the account (active, with a password) — any miss is the
 *      same "wrong email or password", after a decoy hash so it takes as long
 *   2. the lock, before the password: the right password is refused while
 *      locked, or the lock would only slow a guesser down
 *   3. the password; a wrong one counts in a single UPDATE (no read-then-write
 *      race), and the LOCK_AFTER_ATTEMPTS-th sets locked_until
 */
export type CredentialResult =
  { ok: true; userId: string } | { ok: false; error: string };

const WRONG = "อีเมลหรือรหัสผ่านไม่ถูกต้อง";

export async function checkCredentials(
  email: string,
  givenPassword: string,
): Promise<CredentialResult> {
  const address = normalizeEmail(email);
  // Trimmed: a copy from a chat app routinely carries a trailing space or
  // newline, and a generated password never has one.
  const password = givenPassword.trim();

  const rows = await db()<
    { id: string; password_hash: string; locked: boolean }[]
  >`
    SELECT u.id, c.password_hash, coalesce(c.locked_until > now(), false) AS locked
    FROM admin_user u
    JOIN admin_credential c ON c.admin_user_id = u.id
    WHERE u.email = ${address} AND u.is_active`;
  const account = rows[0];

  if (!account || !emailAllowed(address)) {
    await verifyPassword(password, await decoyHash());
    return { ok: false, error: WRONG };
  }

  if (account.locked) {
    return {
      ok: false,
      error: `ใส่รหัสผิดหลายครั้ง บัญชีถูกล็อกชั่วคราว ลองใหม่ใน ${LOCK_MINUTES} นาที หรือให้ admin รีเซ็ตรหัส`,
    };
  }

  if (!(await verifyPassword(password, account.password_hash))) {
    const [row] = await db()<{ locked: boolean }[]>`
      UPDATE admin_credential SET
        failed_attempts = CASE WHEN failed_attempts + 1 >= ${LOCK_AFTER_ATTEMPTS} THEN 0 ELSE failed_attempts + 1 END,
        locked_until    = CASE WHEN failed_attempts + 1 >= ${LOCK_AFTER_ATTEMPTS}
                               THEN now() + make_interval(mins => ${LOCK_MINUTES}) ELSE locked_until END
      WHERE admin_user_id = ${account.id}
      RETURNING locked_until > now() AS locked`;
    return row?.locked
      ? {
          ok: false,
          error: `ใส่รหัสผิด ${LOCK_AFTER_ATTEMPTS} ครั้ง บัญชีถูกล็อก ${LOCK_MINUTES} นาที`,
        }
      : { ok: false, error: WRONG };
  }

  await db()`
    UPDATE admin_credential SET failed_attempts = 0, locked_until = NULL
    WHERE admin_user_id = ${account.id} AND (failed_attempts > 0 OR locked_until IS NOT NULL)`;
  await db()`UPDATE admin_user SET last_login_at = now() WHERE id = ${account.id}`;
  return { ok: true, userId: account.id };
}
