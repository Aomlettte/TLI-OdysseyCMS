"use client";

import type { InlineNode, StoredBlock, StoredLeafBlock } from "@odyssey/contract";
import type { MediaItem } from "@/server/media";
import { MediaPicker } from "./MediaPicker";
import { RichText, inlineToText } from "./RichText";
import { Dropdown } from "./Dropdown";

/**
 * The body editor: an ordered list of blocks, one form per kind.
 *
 * This is the "Section editor / Text editor / Body Pic" row of the content map.
 * Everything it produces is the JSON in `body-blocks.schema.json` — pictures
 * are `media_id`, formatting is marks, and there is no HTML anywhere, so the
 * public renderer decides how any of it looks.
 */

const LEAF_KINDS = [
  ["paragraph", "ย่อหน้า"],
  ["heading", "หัวข้อ H1–H4"],
  ["list", "รายการ"],
  ["image", "รูปในเนื้อหา"],
  ["image_row", "รูปเรียงแถว 2–4"],
  ["quote", "คำพูด"],
  ["embed", "ฝังวิดีโอ"],
  ["divider", "เส้นคั่น"],
] as const;

const EMPTY_TEXT: InlineNode[] = [{ text: "" }];

function blankBlock(kind: string): StoredBlock {
  switch (kind) {
    case "heading":
      return { type: "heading", level: 2, children: EMPTY_TEXT };
    case "list":
      return { type: "list", style: "bullet", items: [EMPTY_TEXT] };
    case "image":
      return { type: "image", media_id: "" as string };
    case "image_row":
      return { type: "image_row", media_ids: [] };
    case "quote":
      return { type: "quote", children: EMPTY_TEXT };
    case "embed":
      return { type: "embed", provider: "youtube", url: "" };
    case "divider":
      return { type: "divider" };
    case "section":
      return { type: "section", blocks: [{ type: "paragraph", children: EMPTY_TEXT }] };
    default:
      return { type: "paragraph", children: EMPTY_TEXT };
  }
}

const KIND_LABEL: Record<string, string> = {
  paragraph: "ย่อหน้า",
  heading: "หัวข้อ",
  list: "รายการ",
  image: "รูป",
  image_row: "รูปเรียงแถว",
  quote: "คำพูด",
  embed: "ฝังวิดีโอ",
  divider: "เส้นคั่น",
  section: "Section",
};

type Props = {
  blocks: StoredBlock[];
  onChange: (blocks: StoredBlock[]) => void;
  known: Map<string, MediaItem>;
  /** Sections cannot nest, so the nested list inside one hides the option. */
  allowSection?: boolean;
  /** Keeps contentEditable boxes apart between the outer list and nested ones. */
  idPrefix: string;
};

export function BlockList({ blocks, onChange, known, allowSection = true, idPrefix }: Props) {
  function replace(index: number, block: StoredBlock) {
    onChange(blocks.map((existing, i) => (i === index ? block : existing)));
  }
  function remove(index: number) {
    onChange(blocks.filter((_, i) => i !== index));
  }
  function move(index: number, by: number) {
    const target = index + by;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    onChange(next);
  }

  return (
    <div className="blocklist">
      {blocks.map((block, index) => (
        <div className="block" key={`${idPrefix}-${index}`}>
          <div className="block-head">
            <span className="badge">{KIND_LABEL[block.type] ?? block.type}</span>
            <span className="block-summary">{summarize(block)}</span>
            <div className="block-actions">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0}>↑</button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === blocks.length - 1}>↓</button>
              <button type="button" className="danger" onClick={() => remove(index)}>ลบ</button>
            </div>
          </div>
          <BlockBody
            block={block}
            onChange={(next) => replace(index, next)}
            known={known}
            slotKey={`${idPrefix}-${index}-${block.type}`}
          />
        </div>
      ))}

      <div className="block-add">
        <span className="muted">เพิ่มบล็อก:</span>
        {LEAF_KINDS.map(([kind, label]) => (
          <button type="button" key={kind} onClick={() => onChange([...blocks, blankBlock(kind)])}>
            {label}
          </button>
        ))}
        {allowSection && (
          <button type="button" onClick={() => onChange([...blocks, blankBlock("section")])}>
            Section (กลุ่มบล็อก)
          </button>
        )}
      </div>
    </div>
  );
}

function summarize(block: StoredBlock): string {
  if (block.type === "heading") return `H${block.level} · ${inlineToText(block.children).slice(0, 60)}`;
  if (block.type === "paragraph" || block.type === "quote") return inlineToText(block.children).slice(0, 70);
  if (block.type === "list") return `${block.items.length} ข้อ`;
  if (block.type === "image_row") return `${block.media_ids.length} รูป`;
  if (block.type === "embed") return block.url;
  if (block.type === "section") return `${block.title ?? "ไม่มีชื่อ"} · ${block.blocks.length} บล็อก`;
  return "";
}

function BlockBody({
  block,
  onChange,
  known,
  slotKey,
}: {
  block: StoredBlock;
  onChange: (block: StoredBlock) => void;
  known: Map<string, MediaItem>;
  slotKey: string;
}) {
  switch (block.type) {
    case "heading":
      return (
        <div className="block-fields">
          <div style={{ width: 110 }}>
            <label>ระดับ</label>
            <Dropdown
              label="ระดับหัวข้อ"
              value={String(block.level)}
              onChange={(level) => onChange({ ...block, level: Number(level) })}
              options={[1, 2, 3, 4].map((level) => ({ value: String(level), label: `H${level}` }))}
            />
          </div>
          <div style={{ flex: 1 }}>
            <RichText
              slotKey={slotKey}
              value={block.children}
              onChange={(children) => onChange({ ...block, children })}
              placeholder="หัวข้อ"
            />
          </div>
        </div>
      );

    case "paragraph":
      return (
        <RichText
          slotKey={slotKey}
          size="long"
          value={block.children}
          onChange={(children) => onChange({ ...block, children })}
          placeholder="พิมพ์เนื้อหาย่อหน้านี้…"
        />
      );

    case "quote":
      return (
        <>
          <RichText
            slotKey={slotKey}
            value={block.children}
            size="long"
            onChange={(children) => onChange({ ...block, children })}
            placeholder="ข้อความที่ยกมา"
          />
          <label style={{ marginTop: 8 }}>ที่มา (ไม่บังคับ)</label>
          <input
            value={block.cite ?? ""}
            onChange={(event) => onChange({ ...block, cite: event.target.value || undefined })}
          />
        </>
      );

    case "list":
      return (
        <>
          <div style={{ width: 160, marginBottom: 8 }}>
            <label>แบบ</label>
            <Dropdown
              label="แบบรายการ"
              value={block.style}
              onChange={(style) => onChange({ ...block, style: style as "bullet" | "ordered" })}
              options={[
                { value: "bullet", label: "• จุด" },
                { value: "ordered", label: "1. ตัวเลข" },
              ]}
            />
          </div>
          {block.items.map((item, index) => (
            <div key={index} className="list-item">
              <span className="muted">{block.style === "ordered" ? `${index + 1}.` : "•"}</span>
              <div style={{ flex: 1 }}>
                <RichText
                  slotKey={`${slotKey}-item-${index}`}
                  value={item}
                  onChange={(children) =>
                    onChange({
                      ...block,
                      items: block.items.map((existing, i) => (i === index ? children : existing)),
                    })
                  }
                />
              </div>
              <button
                type="button"
                className="danger"
                disabled={block.items.length === 1}
                onClick={() => onChange({ ...block, items: block.items.filter((_, i) => i !== index) })}
              >
                ลบ
              </button>
            </div>
          ))}
          <button type="button" onClick={() => onChange({ ...block, items: [...block.items, EMPTY_TEXT] })}>
            + เพิ่มข้อ
          </button>
        </>
      );

    case "image":
      return (
        <>
          <MediaPicker
            value={block.media_id || null}
            onChange={(id) => onChange({ ...block, media_id: id ?? "" })}
            known={known}
            label="รูปในเนื้อหา"
          />
          <div className="block-fields" style={{ marginTop: 8 }}>
            <div style={{ flex: 1 }}>
              <label>คำบรรยายใต้รูป</label>
              <input
                value={block.caption ?? ""}
                onChange={(event) => onChange({ ...block, caption: event.target.value || undefined })}
              />
            </div>
            <div style={{ width: 150 }}>
              <label>ความกว้าง</label>
              <Dropdown
                label="ความกว้าง"
                value={block.width ?? "content"}
                onChange={(width) => onChange({ ...block, width: width as "content" | "wide" | "full" })}
                options={[
                  { value: "content", label: "เท่าเนื้อหา" },
                  { value: "wide", label: "กว้างกว่าเนื้อหา" },
                  { value: "full", label: "เต็มจอ" },
                ]}
              />
            </div>
          </div>
        </>
      );

    case "image_row":
      return (
        <>
          <div className="imagerow">
            {block.media_ids.map((id, index) => (
              <MediaPicker
                key={index}
                value={id}
                known={known}
                label={`รูปที่ ${index + 1}`}
                onChange={(next) =>
                  onChange({
                    ...block,
                    media_ids: next
                      ? block.media_ids.map((existing, i) => (i === index ? next : existing))
                      : block.media_ids.filter((_, i) => i !== index),
                  })
                }
              />
            ))}
          </div>
          {/* The schema allows 2–4; the button disappears at the ceiling. */}
          {block.media_ids.length < 4 && (
            <button type="button" onClick={() => onChange({ ...block, media_ids: [...block.media_ids, ""] })}>
              + เพิ่มรูป
            </button>
          )}
          {block.media_ids.filter(Boolean).length < 2 && (
            <p className="error">ต้องมีอย่างน้อย 2 รูป</p>
          )}
        </>
      );

    case "embed":
      return (
        <div className="block-fields">
          <div style={{ width: 150 }}>
            <label>ผู้ให้บริการ</label>
            <Dropdown
              label="ผู้ให้บริการ"
              value={block.provider}
              onChange={(provider) => onChange({ ...block, provider: provider as typeof block.provider })}
              options={["youtube", "vimeo", "tiktok", "facebook"].map((provider) => ({ value: provider, label: provider }))}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label>URL</label>
            <input
              value={block.url}
              placeholder="https://…"
              onChange={(event) => onChange({ ...block, url: event.target.value })}
            />
          </div>
        </div>
      );

    case "divider":
      return <hr />;

    case "section":
      return (
        <div className="section-block">
          <div className="block-fields">
            <div style={{ flex: 1 }}>
              <label>ชื่อ Section</label>
              <input
                value={block.title ?? ""}
                onChange={(event) => onChange({ ...block, title: event.target.value || undefined })}
              />
            </div>
            <div style={{ width: 160 }}>
              <label>สไตล์</label>
              <Dropdown
                label="สไตล์"
                value={block.variant ?? "default"}
                onChange={(variant) => onChange({ ...block, variant: variant as "default" | "highlight" | "muted" })}
                options={[
                  { value: "default", label: "ปกติ" },
                  { value: "highlight", label: "เน้น" },
                  { value: "muted", label: "จาง" },
                ]}
              />
            </div>
          </div>
          <BlockList
            blocks={block.blocks}
            known={known}
            allowSection={false}
            idPrefix={slotKey}
            onChange={(blocks) =>
              onChange({ ...block, blocks: blocks as StoredLeafBlock[] })
            }
          />
        </div>
      );
  }
}
