/**
 * Estimated reading time of a post body — computed, never stored.
 *
 * Works on either body shape (`blocks.ts`, what the BFF sends, and
 * `blocks-storage.ts`, what the back office edits for one locale): both keep
 * their words in the same places — inline `text`, a picture's `caption`, a
 * quote's `cite`, a section's `title` — so one walk reads both.
 *
 * Thai is written without spaces, so words are counted with Intl.Segmenter
 * (ICU's dictionary word breaker), not by splitting on whitespace.
 */
export const WORDS_PER_MINUTE = 200;

const TEXT_KEYS = new Set(["text", "caption", "cite", "title"]);

/** Every piece of readable text in a body, in order. */
export function bodyText(blocks: unknown): string {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === "string" && TEXT_KEYS.has(key)) out.push(value);
      else if (typeof value === "object") walk(value);
    }
  };
  walk(blocks);
  return out.join(" ");
}

export function countWords(text: string, locale: "th" | "en" = "th"): number {
  if (!text.trim()) return 0;
  let words = 0;
  for (const part of new Intl.Segmenter(locale, { granularity: "word" }).segment(text)) {
    if (part.isWordLike) words++;
  }
  return words;
}

/** Whole minutes, at least 1 — a card never says "0 min read". */
export function readingMinutes(blocks: unknown, locale: "th" | "en" = "th"): number {
  return Math.max(1, Math.round(countWords(bodyText(blocks), locale) / WORDS_PER_MINUTE));
}
