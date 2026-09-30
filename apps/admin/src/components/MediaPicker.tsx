"use client";

import { useEffect, useState, useTransition } from "react";
import { mediaPageAction } from "@/server/actions";
import { MediaTile, Pager } from "./MediaTile";
import { FileUpload } from "./FileUpload";
import { uploadFile } from "@/lib/upload";
import type { MediaItem } from "@/server/media";
import { Alert } from "./Alert";

const PAGE_SIZE = 24;

/**
 * Picks a picture from the media library.
 *
 * The form only ever holds a `media.id`; the URL shown here is built server
 * side from `storage_key`, so a storage key never reaches the browser and the
 * stored body stays portable if the CDN changes.
 */

export function MediaPicker({
  value,
  onChange,
  known,
  label = "รูป",
  allowClear = true,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  /** Items already resolved by the page, so a saved picture shows immediately. */
  known: Map<string, MediaItem>;
  label?: string;
  allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<MediaItem | null>(value ? (known.get(value) ?? null) : null);

  useEffect(() => {
    if (!value) setPicked(null);
    else if (picked?.id !== value) setPicked(known.get(value) ?? picked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const orientation =
    picked?.width && picked?.height
      ? picked.width === picked.height
        ? "1:1"
        : picked.width > picked.height
          ? "แนวนอน"
          : "แนวตั้ง"
      : null;

  return (
    <div className="mediafield">
      <label>{label}</label>
      {picked ? (
        <>
          {/* The picture at a useful size, whole (contain), with its facts on it.
              Clicking it is the obvious way to change it. */}
          <button type="button" className="mediafield-preview" onClick={() => setOpen(true)} aria-label={`เปลี่ยน${label}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={picked.url} alt={picked.altTh ?? ""} />
            <span className="mediafield-change" aria-hidden>
              เปลี่ยนรูป
            </span>
          </button>
          <div className="mediafield-meta">
            <span className="mediafield-name" title={picked.filename}>
              {picked.filename}
            </span>
            {picked.width && picked.height && (
              <span className="mediafield-size">
                {picked.width}×{picked.height}
                {orientation && ` · ${orientation}`}
              </span>
            )}
          </div>
          <div className="mediafield-actions">
            <button type="button" onClick={() => setOpen(true)}>
              เปลี่ยนรูป
            </button>
            {allowClear && (
              <button type="button" className="danger text" onClick={() => onChange(null)}>
                เอาออก
              </button>
            )}
          </div>
        </>
      ) : (
        // Empty: one big target that says what to do.
        <button type="button" className="mediafield-empty" onClick={() => setOpen(true)}>
          <span className="file-upload-icon" aria-hidden />
          <span>เลือก{label}</span>
          <span className="muted">จากคลังรูป หรืออัปโหลดใหม่</span>
        </button>
      )}

      {open && (
        <MediaModal
          onClose={() => setOpen(false)}
          onPick={(item) => {
            setPicked(item);
            onChange(item.id);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function MediaModal({
  onClose,
  onPick,
}: {
  onClose: () => void;
  onPick: (item: MediaItem) => void;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  // Nothing has come back yet: say "loading", not "no files".
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ type: "info" | "error"; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);

  const load = (q: string, p: number) =>
    start(async () => {
      const result = await mediaPageAction(q, p, PAGE_SIZE);
      setItems(result.items);
      setTotal(result.total);
      setLoaded(true);
    });

  // Typing searches from page 1, a moment after the last key.
  useEffect(() => {
    const timer = setTimeout(() => load(query, page), 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, page]);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setNote({ type: "info", text: `กำลังอัปโหลด ${files.length} ไฟล์…` });

    let last: MediaItem | null = null;
    let duplicates = 0;
    for (const file of Array.from(files)) {
      const result = await uploadFile(file);
      if (!result.ok) {
        setNote({ type: "error", text: `${file.name}: ${result.error}` });
        return;
      }
      last = result.item;
      if (result.duplicate) duplicates++;
    }

    setNote(
      duplicates > 0
        ? { type: "info", text: `อัปโหลดแล้ว — ${duplicates} ไฟล์ซ้ำกับที่มีอยู่ เก็บเป็นไฟล์ใหม่ให้แยกกัน` }
        : null,
    );
    // One file: that is clearly the one they wanted, so take it and close.
    if (files.length === 1 && last) onPick(last);
    else load(query, 1);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal${dragging ? " dragging" : ""}`}
        onClick={(event) => event.stopPropagation()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void upload(event.dataTransfer.files);
        }}
      >
        <header>
          <strong className="nowrap">คลังรูป</strong>
          <input
            autoFocus
            type="search"
            aria-label="ค้นหารูปจากชื่อไฟล์"
            placeholder="ค้นหาจากชื่อไฟล์ หรือ alt"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
          <button type="button" onClick={onClose}>ปิด</button>
        </header>
        <div className="modal-upload">
          <FileUpload onFiles={upload} />
        </div>
        {note && (
          <div className="modal-note">
            <Alert key={note.text} type={note.type}>
              {note.text}
            </Alert>
          </div>
        )}
        {!loaded || (pending && items.length === 0) ? (
          <p className="empty">กำลังโหลด…</p>
        ) : items.length === 0 ? (
          <p className="empty">{query ? `ไม่พบไฟล์ที่ชื่อมี “${query}”` : "ยังไม่มีไฟล์ — เลือกไฟล์หรือลากมาวางด้านบน"}</p>
        ) : (
          <div className="media-grid" aria-busy={pending}>
            {items.map((item) => (
              <MediaTile key={item.id} item={item} onClick={() => onPick(item)} />
            ))}
          </div>
        )}
        <footer className="media-foot">
          <span className="muted">
            {total > 0
              ? `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} จาก ${total} ไฟล์`
              : ""}
          </span>
          <Pager page={page} pages={pages} onPage={setPage} />
        </footer>
        {dragging && <div className="drop-hint">วางไฟล์เพื่ออัปโหลด</div>}
      </div>
    </div>
  );
}
