"use client";

import { bodyText, countWords, readingMinutes, type StoredBlock } from "@odyssey/contract";

/**
 * Basic SEO for one post, in the language tab being edited.
 *
 * The fields are optional: the site falls back to the title and the preview
 * text (the BFF does that, not this form), so the Google preview below shows
 * exactly what will be used — the fallback greyed out as a placeholder. The
 * counters flag the lengths Google usually cuts at; they warn, never block.
 */
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;

export function SeoPanel({
  locale,
  seoTitle,
  seoDescription,
  fallbackTitle,
  fallbackDescription,
  url,
  onTitle,
  onDescription,
}: {
  locale: "th" | "en";
  seoTitle: string;
  seoDescription: string;
  fallbackTitle: string;
  fallbackDescription: string;
  /** Where the post will live, or null before it has a section and slug. */
  url: string | null;
  onTitle: (value: string) => void;
  onDescription: (value: string) => void;
}) {
  const title = seoTitle.trim() || fallbackTitle.trim();
  const description = seoDescription.trim() || fallbackDescription.trim();

  return (
    <div className="panel seo">
      <h3>SEO ({locale.toUpperCase()})</h3>

      <div className="serp" aria-label="ตัวอย่างบน Google">
        <div className="serp-url">{url ?? "ยังไม่มี URL — เลือกหมวดและใส่ slug"}</div>
        <div className="serp-title">{clip(title || "(ยังไม่มีหัวข้อ)", TITLE_MAX)} | Odyssey</div>
        <div className="serp-description">{clip(description || "(ยังไม่มีคำอธิบาย)", DESCRIPTION_MAX)}</div>
      </div>

      <label htmlFor="seo-title" style={{ marginTop: 12 }}>
        SEO title <Counter length={seoTitle.trim().length || fallbackTitle.trim().length} max={TITLE_MAX} />
      </label>
      <input
        id="seo-title"
        value={seoTitle}
        placeholder={fallbackTitle || "ใช้หัวข้อโพสต์"}
        onChange={(event) => onTitle(event.target.value)}
      />

      <label htmlFor="seo-description" style={{ marginTop: 12 }}>
        SEO description{" "}
        <Counter length={seoDescription.trim().length || fallbackDescription.trim().length} max={DESCRIPTION_MAX} />
      </label>
      <textarea
        id="seo-description"
        rows={3}
        value={seoDescription}
        placeholder={fallbackDescription || "ใช้ข้อความตัวอย่าง (preview)"}
        onChange={(event) => onDescription(event.target.value)}
      />
      <p className="muted" style={{ fontSize: 12 }}>
        เว้นว่าง = ใช้หัวข้อและข้อความตัวอย่างของโพสต์ · รูปที่แชร์ไป Facebook/LINE คือรูปปก
      </p>
    </div>
  );
}

/** Estimated reading time of the body in the tab being edited — back office only; the site does not show it. */
export function ReadingTime({ blocks, locale }: { blocks: StoredBlock[] | undefined; locale: "th" | "en" }) {
  const words = countWords(bodyText(blocks ?? []), locale);
  return (
    <p className="muted" style={{ fontSize: 13, margin: 0 }}>
      เวลาอ่านโดยประมาณ:{" "}
      <strong style={{ color: "var(--fg)" }}>
        {words === 0 ? "—" : `${readingMinutes(blocks ?? [], locale)} นาที`}
      </strong>{" "}
      ({words.toLocaleString("en-US")} คำ) · ใช้ในหลังบ้านเท่านั้น
    </p>
  );
}

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span className={length > max ? "count over" : "count"}>
      {length}/{max}
    </span>
  );
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
