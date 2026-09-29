import { z } from "zod";
import { MediaRef } from "./primitives";

/**
 * Body blocks — the rendered form of `post.body`.
 *
 * Mirrors data-model/body-blocks.schema.json one to one, with two deliberate
 * differences, because this is what leaves the BFF and not what is stored:
 *   - the localized wrapper is gone (one array, already in the requested locale)
 *   - `media_id` / `media_ids` are resolved into `media` (MediaRef), so the
 *     frontend never has to know about media ids or storage keys
 *
 * Adding a block type means: JSON Schema -> `is_localized_blocks()` in
 * schema.sql -> here -> the renderer.
 */

export type InlineNode =
  | { text: string; bold?: boolean; italic?: boolean; underline?: boolean }
  | { type: "link"; href: string; children: InlineNode[] };

export const InlineNode: z.ZodType<InlineNode> = z.lazy(() =>
  z.union([
    z
      .object({
        text: z.string(),
        bold: z.boolean().optional(),
        italic: z.boolean().optional(),
        underline: z.boolean().optional(),
      })
      .strict(),
    z
      .object({
        type: z.literal("link"),
        href: z.string().regex(/^(https:\/\/|mailto:|\/)/),
        children: z.array(InlineNode).min(1),
      })
      .strict(),
  ]),
);

const Inlines = z.array(InlineNode).min(1);

export const HeadingBlock = z
  .object({
    type: z.literal("heading"),
    level: z.number().int().min(1).max(4),
    children: Inlines,
  })
  .strict();

export const ParagraphBlock = z
  .object({ type: z.literal("paragraph"), children: Inlines })
  .strict();

export const ListBlock = z
  .object({
    type: z.literal("list"),
    style: z.enum(["bullet", "ordered"]),
    items: z.array(Inlines).min(1),
  })
  .strict();

export const ImageBlock = z
  .object({
    type: z.literal("image"),
    media: MediaRef,
    alt: z.string().optional(),
    caption: z.string().optional(),
    width: z.enum(["content", "wide", "full"]).default("content"),
  })
  .strict();

export const ImageRowBlock = z
  .object({ type: z.literal("image_row"), media: z.array(MediaRef).min(2).max(4) })
  .strict();

export const QuoteBlock = z
  .object({ type: z.literal("quote"), children: Inlines, cite: z.string().optional() })
  .strict();

export const EmbedBlock = z
  .object({
    type: z.literal("embed"),
    provider: z.enum(["youtube", "vimeo", "tiktok", "facebook"]),
    url: z.string().regex(/^https:\/\//),
  })
  .strict();

export const DividerBlock = z.object({ type: z.literal("divider") }).strict();

/** Blocks that may appear inside a `section` — sections cannot nest. */
export const LeafBlock = z.discriminatedUnion("type", [
  HeadingBlock,
  ParagraphBlock,
  ListBlock,
  ImageBlock,
  ImageRowBlock,
  QuoteBlock,
  EmbedBlock,
  DividerBlock,
]);
export type LeafBlock = z.infer<typeof LeafBlock>;

export const SectionBlock = z
  .object({
    type: z.literal("section"),
    title: z.string().optional(),
    variant: z.enum(["default", "highlight", "muted"]).default("default"),
    blocks: z.array(LeafBlock).min(1),
  })
  .strict();

export const Block = z.discriminatedUnion("type", [
  HeadingBlock,
  ParagraphBlock,
  ListBlock,
  ImageBlock,
  ImageRowBlock,
  QuoteBlock,
  EmbedBlock,
  DividerBlock,
  SectionBlock,
]);
export type Block = z.infer<typeof Block>;

export const Body = z.array(Block);
export type Body = z.infer<typeof Body>;
