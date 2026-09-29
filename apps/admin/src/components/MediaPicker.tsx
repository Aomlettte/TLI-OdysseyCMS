"use client";

import { useEffect, useState, useTransition } from "react";
import { mediaPageAction } from "@/server/actions";
import { MediaTile, Pager } from "./MediaTile";
import { FileUpload } from "./FileUpload";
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

  return (
    <div className="mediafield">
      <label>{label}</label>
      <div className="mediafield-row">
        {picked ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={picked.url} alt={picked.altTh ?? ""} className="mediafield-thumb" />
        ) : (
          <div className="mediafield-thumb empty">ไม่มีรูป</div>
        )}
        <div>
          <div className="muted" style={{ fontSize: 12 }}>
            {picked ? `${picked.filename} · ${picked.width}×${picked.height}` : "ยังไม่ได้เลือก"}
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <button type="button" onClick={() => setOpen(true)}>เลือกรูป</button>
            {allowClear && value && (
              <button type="button" className="danger" onClick={() => onChange(null)}>เอาออก</button>
            )}
          </div>
        </div>
      </div>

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
  const [note, setNote] = useState<string | null>(null);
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
    setNote(`กำลังอัปโหลด ${files.length} ไฟล์…`);

    let last: MediaItem | null = null;
    let duplicates = 0;
    for (const file of Array.from(files)) {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/media", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok) {
        setNote(`${file.name}: ${payload.error}`);
        return;
      }
      last = payload.item as MediaItem;
      if (payload.duplicate) duplicates++;
    }

    setNote(
      duplicates > 0
        ? `อัปโหลดแล้ว — ${duplicates} ไฟล์ซ้ำกับที่มีอยู่ เก็บเป็นไฟล์ใหม่ให้แยกกัน`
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
        <Alert key={note} type="info">
          {note}
        </Alert>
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
