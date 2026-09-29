import type { Locale, MediaRef } from "@odyssey/contract";

/** The stored shape of every translatable field: `{"th": "...", "en"?: "..."}`. */
export type LocalizedText = { th?: string | null; en?: string | null } | null | undefined;

/**
 * Pick a language, falling back to Thai.
 *
 * Same rule as `coalesce(x ->> :locale, x ->> 'th')` in queries.sql: a missing
 * English translation shows Thai rather than hiding the row, so the EN site
 * always lists as many posts as the TH one (DATA_MODEL.md §7).
 */
export function pickLocale(value: LocalizedText, locale: Locale): string | null {
  if (!value) return null;
  const picked = value[locale] ?? value.th;
  return picked ?? null;
}

/** Same, for a field that is required to exist once published. */
export function pickLocaleRequired(value: LocalizedText, locale: Locale, field: string): string {
  const picked = pickLocale(value, locale);
  if (picked === null) throw new Error(`missing ${field} for locale ${locale} (and no th fallback)`);
  return picked;
}

export type MediaRow = {
  id: string;
  storage_key: string;
  width: number | null;
  height: number | null;
  alt: LocalizedText;
};

/**
 * Build the public picture reference. The database stores only `storage_key`;
 * the URL is composed here so changing CDN or bucket never touches content
 * (AGENTS.md invariant 6).
 *
 * No cache-busting token: `next/image` rejects a local path that carries a
 * query string, so a replaced file is handled by the cache headers on
 * `/media/*` instead (apps/web/src/app/media).
 */
export function toMediaRef(row: MediaRow, cdnBaseUrl: string, locale: Locale): MediaRef {
  const base = cdnBaseUrl.replace(/\/+$/, "");
  const key = row.storage_key.replace(/^\/+/, "");
  return {
    id: row.id,
    url: `${base}/${key}`,
    width: row.width,
    height: row.height,
    alt: pickLocale(row.alt, locale),
  };
}

/** A lookup of resolved media, keyed by `media.id`. */
export type MediaMap = ReadonlyMap<string, MediaRef>;

export function mediaOf(map: MediaMap, id: string | null | undefined): MediaRef | null {
  if (!id) return null;
  return map.get(id) ?? null;
}

/** Canonical internal URL of a post. */
export function postHref(sectionSlug: string, slug: string): string {
  return `/discover/${sectionSlug}/${slug}`;
}
