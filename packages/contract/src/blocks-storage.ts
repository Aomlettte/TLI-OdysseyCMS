import { z } from "zod";
import { InlineNode } from "./blocks";

/**
 * Body blocks — the *stored* form of `post.body`.
 *
 * `blocks.ts` describes what leaves the BFF: one locale, pictures already
 * resolved to `MediaRef`. That schema cannot validate what the back office
 * writes, because storage keeps both locales and refers to pictures by
 * `media_id`. This file is that second shape, ported straight from
 * data-model/body-blocks.schema.json so the database's `is_localized_blocks()`
 * never sees anything it would reject.
 *
 * Inline runs are identical in both shapes, so they are imported rather than
 * duplicated: formatting is marks on text, never HTML.
 */

const uuid = z.string().uuid();
const inlines = z.array(InlineNode).min(1);

/** Editor H1–H4. The article title is `post.title`, not a heading block. */
export const StoredHeading = z
  .object({ type: z.literal("heading"), level: z.number().int().min(1).max(4), children: inlines })
  .strict();

export const StoredParagraph = z.object({ type: z.literal("paragraph"), children: inlines }).strict();

export const StoredList = z
  .object({
    type: z.literal("list"),
    style: z.enum(["bullet", "ordered"]),
    items: z.array(inlines).min(1),
  })
  .strict();

/** A body picture. `alt`/`caption` override the media library's own values here. */
export const StoredImage = z
  .object({
    type: z.literal("image"),
    media_id: uuid,
    alt: z.string().optional(),
    caption: z.string().optional(),
    width: z.enum(["content", "wide", "full"]).optional(),
  })
  .strict();

/** 2–4 pictures side by side (the three winner photos in AI Adventurist). */
export const StoredImageRow = z
  .object({ type: z.literal("image_row"), media_ids: z.array(uuid).min(2).max(4) })
  .strict();

export const StoredQuote = z
  .object({ type: z.literal("quote"), children: inlines, cite: z.string().optional() })
  .strict();

export const StoredEmbed = z
  .object({
    type: z.literal("embed"),
    provider: z.enum(["youtube", "vimeo", "tiktok", "facebook"]),
    url: z.string().regex(/^https:\/\//),
  })
  .strict();

export const StoredDivider = z.object({ type: z.literal("divider") }).strict();

export const StoredLeafBlock = z.discriminatedUnion("type", [
  StoredHeading,
  StoredParagraph,
  StoredList,
  StoredImage,
  StoredImageRow,
  StoredQuote,
  StoredEmbed,
  StoredDivider,
]);
export type StoredLeafBlock = z.infer<typeof StoredLeafBlock>;

/** The "section editor": a titled group rendered as one visual band. Cannot nest. */
export const StoredSection = z
  .object({
    type: z.literal("section"),
    title: z.string().optional(),
    variant: z.enum(["default", "highlight", "muted"]).optional(),
    blocks: z.array(StoredLeafBlock).min(1),
  })
  .strict();

export const StoredBlock = z.union([StoredLeafBlock, StoredSection]);
export type StoredBlock = z.infer<typeof StoredBlock>;

/** `post.body` itself: one array per locale, `th` primary. */
export const StoredBody = z
  .object({ th: z.array(StoredBlock).optional(), en: z.array(StoredBlock).optional() })
  .strict();
export type StoredBody = z.infer<typeof StoredBody>;
