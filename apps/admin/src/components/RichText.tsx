"use client";

import { useEffect, useRef, useState } from "react";
import { LinkDialog } from "./LinkDialog";
import type { InlineNode } from "@odyssey/contract";

/**
 * The text editor from the content map: H1–H4 come from the block, and this
 * handles the inline part — bold, italic, underline and links.
 *
 * It edits in a contentEditable box because that is what gives real caret
 * behaviour, but **HTML is never what gets stored**. On every keystroke the DOM
 * is walked back into `InlineNode[]` (runs of text carrying marks), which is
 * what `body-blocks.schema.json` describes. The HTML here is a rendering of the
 * value, the same way the public site's markup is — not the value itself.
 */

type Marks = { bold?: boolean; italic?: boolean; underline?: boolean };

function sameMarks(a: InlineNode, b: InlineNode): boolean {
  if (!("text" in a) || !("text" in b)) return false;
  return !!a.bold === !!b.bold && !!a.italic === !!b.italic && !!a.underline === !!b.underline;
}

function push(out: InlineNode[], node: InlineNode): void {
  const last = out[out.length - 1];
  // Typing inside a <b> produces many text nodes; merge them so the stored
  // value stays as short as what the editor actually means.
  if (last && "text" in last && "text" in node && sameMarks(last, node)) {
    out[out.length - 1] = { ...last, text: last.text + node.text };
    return;
  }
  out.push(node);
}

function walk(parent: Node, marks: Marks, out: InlineNode[]): void {
  parent.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent ?? "";
      if (text) push(out, { text, ...marks });
      return;
    }
    if (!(child instanceof HTMLElement)) return;

    if (child.tagName === "BR") {
      // A line break inside one paragraph is still one paragraph.
      push(out, { text: "\n", ...marks });
      return;
    }

    if (child.tagName === "A") {
      const children: InlineNode[] = [];
      walk(child, marks, children);
      const href = child.getAttribute("href") ?? "";
      // The schema only accepts https:, mailto: and site-relative links; a
      // pasted "www.example.com" becomes plain text rather than an invalid one.
      if (/^(https:\/\/|mailto:|\/)/.test(href) && children.length > 0) {
        out.push({ type: "link", href, children });
      } else {
        children.forEach((node) => push(out, node));
      }
      return;
    }

    const next: Marks = { ...marks };
    if (child.tagName === "B" || child.tagName === "STRONG") next.bold = true;
    if (child.tagName === "I" || child.tagName === "EM") next.italic = true;
    if (child.tagName === "U") next.underline = true;
    walk(child, next, out);
  });
}

export function serializeInline(root: HTMLElement): InlineNode[] {
  const out: InlineNode[] = [];
  walk(root, {}, out);
  // `inlines` requires at least one entry, and an empty box is a real state.
  return out.length > 0 ? out : [{ text: "" }];
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function inlineToHtml(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      if (!("text" in node)) {
        return `<a href="${escapeHtml(node.href)}">${inlineToHtml(node.children)}</a>`;
      }
      let html = escapeHtml(node.text).replace(/\n/g, "<br>");
      if (node.bold) html = `<b>${html}</b>`;
      if (node.italic) html = `<i>${html}</i>`;
      if (node.underline) html = `<u>${html}</u>`;
      return html;
    })
    .join("");
}

/** Plain text of a value, for collapsed previews. */
export function inlineToText(nodes: InlineNode[]): string {
  return nodes.map((node) => ("text" in node ? node.text : inlineToText(node.children))).join("");
}

type Props = {
  value: InlineNode[];
  onChange: (value: InlineNode[]) => void;
  placeholder?: string;
  /** Changes only when a different block lands in this slot, never while typing. */
  slotKey: string;
  /** "long" for paragraphs and quotes: a tall box that says there is room to write. */
  size?: "short" | "long";
};

type Mark = "bold" | "italic" | "underline";
const TOOLS: { mark: Mark; icon: string; label: string; key: string }[] = [
  { mark: "bold", icon: "bold", label: "ตัวหนา", key: "⌘B" },
  { mark: "italic", icon: "italic", label: "ตัวเอียง", key: "⌘I" },
  { mark: "underline", icon: "underline", label: "ขีดเส้นใต้", key: "⌘U" },
];

export function RichText({ value, onChange, placeholder, slotKey, size = "short" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Which marks the caret sits in, and whether it is inside a link — so the
  // toolbar can show them as pressed, like any editor does.
  const [active, setActive] = useState<{ bold: boolean; italic: boolean; underline: boolean; link: boolean }>({
    bold: false,
    italic: false,
    underline: false,
    link: false,
  });
  // The selection a link will wrap, kept while the link dialog has the focus.
  const saved = useRef<Range | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);

  // Write the HTML in imperatively. Letting React own the children would move
  // the caret to the end on every keystroke, because each edit produces a new
  // tree that React reconciles against the live DOM the user is typing into.
  useEffect(() => {
    const box = ref.current;
    if (box) box.innerHTML = inlineToHtml(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotKey]);

  useEffect(() => {
    const update = () => {
      const box = ref.current;
      const selection = document.getSelection();
      if (!box || !selection?.anchorNode || !box.contains(selection.anchorNode)) return;
      const node = selection.anchorNode.nodeType === 1 ? (selection.anchorNode as Element) : selection.anchorNode.parentElement;
      // Read the marks from the elements themselves: queryCommandState reports
      // "underline" for any link, because a link is drawn underlined.
      const inside = (selector: string) => {
        const hit = node?.closest(selector);
        return Boolean(hit && box.contains(hit));
      };
      setActive({ bold: inside("b, strong"), italic: inside("i, em"), underline: inside("u"), link: inside("a") });
    };
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  function apply(command: string) {
    ref.current?.focus();
    document.execCommand(command);
    if (ref.current) onChange(serializeInline(ref.current));
  }

  function openLink() {
    const selection = document.getSelection();
    saved.current =
      selection && selection.rangeCount && ref.current?.contains(selection.anchorNode) ? selection.getRangeAt(0).cloneRange() : null;
    setLinkOpen(true);
  }

  function insertLink(href: string) {
    const box = ref.current;
    if (!box) return;
    box.focus();
    const selection = document.getSelection();
    if (saved.current && selection) {
      selection.removeAllRanges();
      selection.addRange(saved.current);
    }
    // No text selected: the address itself becomes the link text.
    if (!selection || selection.isCollapsed) document.execCommand("insertHTML", false, `<a href="${href}">${href}</a>`);
    else document.execCommand("createLink", false, href);
    onChange(serializeInline(box));
  }

  return (
    <div className={`richtext ${size}`}>
      <div className="richtext-tools" role="toolbar" aria-label="จัดรูปแบบข้อความ">
        {/* mouseDown, not click: the default would blur the box and lose the selection. */}
        {TOOLS.map((tool) => (
          <button
            key={tool.mark}
            type="button"
            className="tool"
            aria-label={tool.label}
            aria-pressed={active[tool.mark]}
            title={`${tool.label} (${tool.key})`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(tool.mark)}
          >
            <span className="tool-icon" style={{ ["--glyph" as string]: `url(/brand/ic/${tool.icon}.svg)` }} />
          </button>
        ))}
        <span className="tool-sep" aria-hidden />
        <button
          type="button"
          className="tool"
          aria-label="ใส่ลิงก์"
          aria-pressed={active.link}
          title="ใส่ลิงก์ (⌘K)"
          onMouseDown={(e) => e.preventDefault()}
          onClick={openLink}
        >
          <span className="tool-icon" style={{ ["--glyph" as string]: "url(/brand/ic/link.svg)" }} />
        </button>
        <button
          type="button"
          className="tool"
          aria-label="เอาลิงก์ออก"
          title="เอาลิงก์ออก — ให้ข้อความกลับเป็นตัวธรรมดา"
          disabled={!active.link}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => apply("unlink")}
        >
          <span className="tool-icon" style={{ ["--glyph" as string]: "url(/brand/ic/link-break.svg)" }} />
        </button>
      </div>
      <div
        ref={ref}
        className="richtext-box"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder ?? "พิมพ์ข้อความ"}
        onInput={(event) => onChange(serializeInline(event.currentTarget))}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            openLink();
          }
        }}
        onBlur={(event) => onChange(serializeInline(event.currentTarget))}
        onPaste={(event) => {
          // Paste as text: a copy from Word would otherwise drag in spans,
          // colours and font sizes that have nowhere to live in the schema.
          event.preventDefault();
          const text = event.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
      />
      {linkOpen && (
        <LinkDialog
          onSubmit={insertLink}
          onClose={() => {
            setLinkOpen(false);
            ref.current?.focus();
          }}
        />
      )}
    </div>
  );
}
