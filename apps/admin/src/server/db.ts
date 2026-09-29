import "server-only";
import postgres from "postgres";

/**
 * The back office writes to PostgreSQL directly.
 *
 * It deliberately does NOT go through the BFF: the BFF serves the public site,
 * so it only ever returns published rows in one language — the opposite of what
 * an editor needs to see. The adapter layer in `packages/content-source` exists
 * so the *read* path survives a CMS swap; mirroring it for writes would double
 * the work and buy nothing, because a real CMS replaces this app wholesale.
 */

declare global {
  // Next's dev server re-evaluates modules on every edit; without this the
  // connection pool would be recreated (and leaked) on each hot reload.
  // eslint-disable-next-line no-var
  var __odysseyAdminSql: ReturnType<typeof postgres> | undefined;
}

/**
 * The connection, opened on first use.
 *
 * Lazily, because `next build` imports every module to find the routes, and a
 * production image is built without a database — connecting at import time
 * would fail the build for no reason.
 */
export function db(): ReturnType<typeof postgres> {
  if (globalThis.__odysseyAdminSql) return globalThis.__odysseyAdminSql;

  const url = process.env["DATABASE_URL"];
  if (!url) throw new Error("DATABASE_URL is required");

  const client = postgres(url, { onnotice: () => {} });
  globalThis.__odysseyAdminSql = client;
  return client;
}

/** `{"th": "...", "en": "..."}` — the shape every translatable column uses. */
export type LocalizedText = { th?: string; en?: string };

/**
 * Build a localized value for storage, dropping blanks.
 * Returns null when nothing was typed, so the column stays NULL rather than
 * holding an empty object that `has_th()` would later reject.
 */
export function localized(th: string | undefined, en: string | undefined): LocalizedText | null {
  const value: LocalizedText = {};
  if (th && th.trim()) value.th = th.trim();
  if (en && en.trim()) value.en = en.trim();
  return Object.keys(value).length > 0 ? value : null;
}
