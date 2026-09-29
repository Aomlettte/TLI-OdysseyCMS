"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { searchMediaAction } from "@/server/actions";
import type { MediaItem } from "@/server/media";
import { Alert } from "./Alert";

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
  const [query, setQuery] = useState("");
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      start(async () => setItems(await searchMediaAction(query)));
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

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
    else start(async () => setItems(await searchMediaAction(query)));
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
          <strong>Media library</strong>
          <input
            autoFocus
            placeholder="ค้นหาชื่อไฟล์ หรือ alt"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <UploadButton onFiles={upload} />
          <button type="button" onClick={onClose}>ปิด</button>
        </header>
        {note && (
        <Alert key={note} type="info">
          {note}
        </Alert>
      )}
        {pending && items.length === 0 ? (
          <p className="empty">กำลังโหลด…</p>
        ) : items.length === 0 ? (
          <p className="empty">ไม่พบไฟล์ — ลากไฟล์มาวางตรงนี้ได้</p>
        ) : (
          <div className="media-grid">
            {items.map((item) => (
              <button type="button" key={item.id} className="media-cell" onClick={() => onPick(item)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.altTh ?? ""} />
                <span>{item.filename}</span>
              </button>
            ))}
          </div>
        )}
        {dragging && <div className="drop-hint">วางไฟล์เพื่ออัปโหลด</div>}
      </div>
    </div>
  );
}

/** A styled file input: the real one is hidden, the button drives it. */
export function UploadButton({
  onFiles,
  label = "อัปโหลดจากเครื่อง",
}: {
  onFiles: (files: FileList | null) => void | Promise<void>;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/*,video/mp4,video/webm,application/pdf"
        style={{ display: "none" }}
        onChange={(event) => {
          void onFiles(event.target.files);
          // Reset, so picking the same file twice still fires a change.
          event.target.value = "";
        }}
      />
      <button type="button" className="primary" onClick={() => input.current?.click()}>
        {label}
      </button>
    </>
  );
}
