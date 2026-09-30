import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./auth-cookie";
import { db } from "./db";

/**
 * Sessions for the back office.
 *
 * `admin_user` is identity + role only — the schema says so explicitly
 * ("Authentication (password/SSO) is handled outside this schema"), so there is
 * no password column and this file must not invent one. The MVP therefore uses
 * one shared password from the environment: the email says *who* you are (and
 * must exist in `admin_user`), the password says *that* you may be here.
 *
 * The cookie carries the user id signed with HMAC-SHA256 so it cannot be forged,
 * but the role is always re-read from the database when it is checked — a cookie
 * minted before someone was demoted must not keep their old rights.
 */

export { SESSION_COOKIE };
const SESSION_HOURS = 12;

export type AdminRole = "admin" | "editor" | "viewer";
export type AdminUser = { id: string; email: string; displayName: string; role: AdminRole };

type Payload = { sub: string; exp: number };

function secret(): string {
  const value = process.env["ADMIN_SESSION_SECRET"];
  if (!value) throw new Error("ADMIN_SESSION_SECRET is required");
  return value;
}

function password(): string {
  const value = process.env["ADMIN_PASSWORD"];
  if (!value) throw new Error("ADMIN_PASSWORD is required");
  return value;
}

const b64url = (input: string | Buffer) => Buffer.from(input).toString("base64url");

function sign(body: string): string {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

/** Constant-time compare that also survives length mismatches. */
function sameSignature(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function mintToken(userId: string): string {
  const payload: Payload = { sub: userId, exp: Date.now() + SESSION_HOURS * 3600_000 };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

function readToken(token: string): Payload | null {
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  if (!sameSignature(token.slice(dot + 1), sign(body))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

/** Checks the credentials and starts a session. Returns an error message on failure. */
export async function logIn(email: string, givenPassword: string): Promise<string | null> {
  const rows = await db()<{ id: string }[]>`
    SELECT id FROM admin_user WHERE email = ${email.trim().toLowerCase()} AND is_active`;
  const user = rows[0];

  // One message for both failure modes, so this cannot be used to discover
  // which addresses have accounts. The password is trimmed: a copy from a
  // chat app routinely carries a trailing space or newline, and the password
  // never legitimately needs one.
  const expected = Buffer.from(password());
  const given = Buffer.from(givenPassword.trim());
  const passwordOk = expected.length === given.length && timingSafeEqual(expected, given);
  if (!user || !passwordOk) return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";

  await db()`UPDATE admin_user SET last_login_at = now() WHERE id = ${user.id}`;

  const jar = await cookies();
  jar.set(SESSION_COOKIE, mintToken(user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  return null;
}

export async function logOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/** The signed-in user, or null. Role comes from the database, never the cookie. */
// cache(): the layout and the page both ask, and each asking was a database
// round trip. Memoised per request, so a role change still counts next click.
export const currentUser = cache(async (): Promise<AdminUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = readToken(token);
  if (!payload) return null;

  const rows = await db()<{ id: string; email: string; display_name: string; role: AdminRole }[]>`
    SELECT id, email, display_name, role FROM admin_user WHERE id = ${payload.sub} AND is_active`;
  const row = rows[0];
  return row ? { id: row.id, email: row.email, displayName: row.display_name, role: row.role } : null;
});

export async function requireUser(): Promise<AdminUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

/** `viewer` may look at everything; only `admin` may touch taxonomy (DATA_MODEL §8.4). */
export async function requireRole(...roles: AdminRole[]): Promise<AdminUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/posts?denied=1");
  return user;
}

export function canWrite(user: AdminUser): boolean {
  return user.role === "admin" || user.role === "editor";
}
