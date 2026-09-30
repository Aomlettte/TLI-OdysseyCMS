import "server-only";

/**
 * The back office's login policy, in one place: Settings › Security shows it,
 * and the login and the Users page enforce it.
 *
 * `ADMIN_EMAIL_DOMAIN` is who may have an account at all (comma-separated,
 * e.g. "thailife.com"). Unset means any domain — fine on a laptop, where the
 * seed accounts are @odyssey.local — but a deployment on Vercel refuses every
 * login until it is set, so a missing variable closes the door instead of
 * opening it.
 */
export const LOCK_AFTER_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
export const SESSION_HOURS = 12;

export function allowedDomains(): string[] | null {
  const raw = process.env["ADMIN_EMAIL_DOMAIN"]?.trim();
  if (!raw) {
    if (process.env["VERCEL"])
      throw new Error("ADMIN_EMAIL_DOMAIN is required on Vercel");
    return null;
  }
  return raw
    .split(",")
    .map((domain) => domain.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Whether an address is in an allowed domain: an exact suffix after the "@",
 * so "x@notthailife.com" and "a@thailife.com.evil.io" are both refused.
 */
export function emailAllowed(email: string): boolean {
  const domains = allowedDomains();
  if (!domains) return true;
  const at = email.lastIndexOf("@");
  if (at < 1) return false;
  return domains.includes(email.slice(at + 1));
}
