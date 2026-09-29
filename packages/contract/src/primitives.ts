import { z } from "zod";

/**
 * Site locales. `th` is the primary language: any field missing an `en` value
 * falls back to `th` (data-model/DATA_MODEL.md §7), so a list never shrinks
 * just because a translation is missing.
 */
export const Locale = z.enum(["th", "en"]);
export type Locale = z.infer<typeof Locale>;

/** A slug as used in URLs — same shape the database enforces (`slug_text`). */
export const Slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/**
 * A picture, ready to render. `url` is already `CDN_BASE_URL + "/" + storage_key`;
 * the frontend never sees `storage_key` or any CMS-internal id other than
 * `id`, which is only there so a renderer can key a list.
 */
export const MediaRef = z.object({
  id: z.string().uuid(),
  url: z.string(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  alt: z.string().nullable(),
});
export type MediaRef = z.infer<typeof MediaRef>;

/** ISO-8601 instant, e.g. "2026-08-08T03:00:00.000Z". */
export const IsoDateTime = z.string().datetime();

export const ApiError = z.object({
  error: z.object({
    code: z.enum(["bad_request", "not_found", "internal"]),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
