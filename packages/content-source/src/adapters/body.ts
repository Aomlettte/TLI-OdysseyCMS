import type { Block, LeafBlock, Locale } from "@odyssey/contract";
import { mediaOf, type MediaMap } from "../localized";

/**
 * Stored blocks reference pictures by `media_id`; the contract exposes a
 * resolved `MediaRef`. These two functions are the bridge — first collect the
 * ids so one query can fetch them all, then swap them for the real thing.
 *
 * Shape of the stored blocks: data-model/body-blocks.schema.json.
 */

type RawBlock = Record<string, unknown>;

/** Every media id referenced anywhere in a body (including inside sections). */
export function bodyMediaIds(blocks: unknown): string[] {
  const ids: string[] = [];
  walk(blocks, (block) => {
    const id = block["media_id"];
    if (typeof id === "string") ids.push(id);
    const list = block["media_ids"];
    if (Array.isArray(list)) for (const item of list) if (typeof item === "string") ids.push(item);
  });
  return ids;
}

function walk(blocks: unknown, visit: (block: RawBlock) => void): void {
  if (!Array.isArray(blocks)) return;
  for (const block of blocks) {
    if (!block || typeof block !== "object") continue;
    const raw = block as RawBlock;
    visit(raw);
    if (raw["type"] === "section") walk(raw["blocks"], visit);
  }
}

/**
 * Turn stored blocks into contract blocks. Unknown block types and blocks
 * whose media has gone missing are dropped rather than crashing the page —
 * the database guarantees the block *type* list, not that every id still
 * resolves after a media row is soft-deleted.
 */
export function toBody(blocks: unknown, media: MediaMap, locale: Locale): Block[] {
  if (!Array.isArray(blocks)) return [];
  const out: Block[] = [];
  for (const block of blocks) {
    const mapped = toBlock(block, media, locale);
    if (mapped) out.push(mapped);
  }
  return out;
}

function toBlock(input: unknown, media: MediaMap, locale: Locale): Block | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as RawBlock;

  if (raw["type"] === "section") {
    const inner = Array.isArray(raw["blocks"]) ? raw["blocks"] : [];
    const blocks = inner
      .map((b) => toLeaf(b, media))
      .filter((b): b is LeafBlock => b !== null);
    if (blocks.length === 0) return null;
    return {
      type: "section",
      ...(typeof raw["title"] === "string" ? { title: raw["title"] } : {}),
      variant: (raw["variant"] as "default" | "highlight" | "muted") ?? "default",
      blocks,
    };
  }
  return toLeaf(raw, media);
}

function toLeaf(input: unknown, media: MediaMap): LeafBlock | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as RawBlock;

  switch (raw["type"]) {
    case "heading":
    case "paragraph":
    case "list":
    case "quote":
    case "embed":
    case "divider":
      // No media inside: these already match the contract one to one.
      return raw as unknown as LeafBlock;

    case "image": {
      const picture = mediaOf(media, raw["media_id"] as string | null);
      if (!picture) return null;
      const { media_id: _ignored, ...rest } = raw;
      return { ...(rest as object), type: "image", width: (raw["width"] as "content") ?? "content", media: picture } as LeafBlock;
    }

    case "image_row": {
      const ids = Array.isArray(raw["media_ids"]) ? (raw["media_ids"] as string[]) : [];
      const pictures = ids.map((id) => mediaOf(media, id)).filter((m): m is NonNullable<typeof m> => m !== null);
      if (pictures.length < 2) return null;
      return { type: "image_row", media: pictures } as LeafBlock;
    }

    default:
      return null;
  }
}
