"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMediaAction, searchMediaAction, updateMediaAltAction } from "@/server/actions";
import type { MediaItem, MediaUse } from "@/server/media";
import { FileUpload } from "./FileUpload";
import { Alert } from "./Alert";
import { MediaTile } from "./MediaTile";
import { notify } from "@/lib/toast";
import { ConfirmButton } from "./ConfirmButton";

/**
 * The media library screen: upload, describe, and remove what nothing uses.
 *
 * A file that is still referenced cannot be deleted, and the refusal says
 * *where* it is used — an editor can then go and change that post instead of
 * guessing why the button did nothing.
 */
export function MediaLibrary({ initial }: { initial: MediaItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [blocked, setBlocked] = useState<MediaUse[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function refresh(next = query) {
    start(async () => setItems(await searchMediaAction(next)));
  }

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setNote(`กำลังอัปโหลด ${files.length} ไฟล์…`);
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
      if (payload.duplicate) duplicates++;
    }
    setNote(
      duplicates > 0
        ? `อัปโหลดเสร็จ — ${duplicates} ไฟล์ซ้ำกับที่มีอยู่ เก็บเป็นไฟล์ใหม่ให้แยกกัน`
        : "อัปโหลดเสร็จ",
    );
    refresh();
  }

  return (
    <>
      <header>
        <h2>Media</h2>
        <span className="muted">{items.length} ไฟล์</span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <input
            type="search"
            aria-label="ค้นหารูปจากชื่อไฟล์"
            placeholder="ค้นหาชื่อไฟล์ หรือ alt"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              refresh(event.target.value);
            }}
          />
        </div>
      </header>

      <FileUpload onFiles={upload} />

      {note && (
        <Alert key={note} type="info">
          {note}
        </Alert>
      )}

      <div
        className="media-grid panel"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void upload(event.dataTransfer.files);
        }}
      >
        {items.length === 0 ? (
          <p className="empty">ยังไม่มีไฟล์ — ลากไฟล์มาวางตรงนี้ได้</p>
        ) : (
          items.map((item) => (
            <MediaTile
              key={item.id}
              item={item}
              selected={selected?.id === item.id}
              onClick={() => {
                setSelected(item);
                setBlocked(null);
              }}
            />
          ))
        )}
      </div>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(event) => event.stopPropagation()} style={{ width: "min(640px, 92vw)" }}>
            <header>
              <strong>{selected.filename}</strong>
              <button type="button" style={{ marginLeft: "auto" }} onClick={() => setSelected(null)}>
                ปิด
              </button>
            </header>
            <div style={{ padding: 16, overflow: "auto" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selected.url}
                alt={selected.altTh ?? ""}
                style={{ maxWidth: "100%", borderRadius: 8, border: "1px solid var(--line)" }}
              />
              <p className="muted" style={{ fontSize: 12 }}>
                {selected.kind} · {selected.width}×{selected.height}
              </p>

              <label>คำอธิบายรูป (alt) ภาษาไทย</label>
              <input
                defaultValue={selected.altTh ?? ""}
                onBlur={(event) =>
                  event.target.value !== (selected.altTh ?? "") &&
                  start(async () => {
                    await updateMediaAltAction(selected.id, event.target.value, selected.altEn ?? "");
                    notify({ type: "success", title: "บันทึก alt แล้ว" });
                    refresh();
                  })
                }
              />
              <label style={{ marginTop: 12 }}>alt ภาษาอังกฤษ</label>
              <input
                defaultValue={selected.altEn ?? ""}
                onBlur={(event) =>
                  event.target.value !== (selected.altEn ?? "") &&
                  start(async () => {
                    await updateMediaAltAction(selected.id, selected.altTh ?? "", event.target.value);
                    notify({ type: "success", title: "บันทึก alt แล้ว" });
                    refresh();
                  })
                }
              />
              <p className="muted" style={{ fontSize: 12 }}>
                ใช้เมื่อรูปโหลดไม่ขึ้น และโปรแกรมอ่านหน้าจอจะอ่านข้อความนี้
              </p>

              {blocked && blocked.length > 0 && (
                <Alert type="warning" title="ลบไม่ได้ ยังถูกใช้อยู่" className="alert-inline">
                  <ul>
                    {blocked.map((use, index) => (
                      <li key={index}>
                        {use.usedBy}: {use.where}
                      </li>
                    ))}
                  </ul>
                </Alert>
              )}

              <div style={{ marginTop: 12 }}>
                <ConfirmButton
                  title="ลบรูปนี้?"
                  message="ไฟล์จะถูกลบออกจากที่เก็บด้วย ถ้ารูปยังถูกใช้อยู่ ระบบจะไม่ลบและบอกว่าใช้อยู่ที่ไหน"
                  disabled={pending}
                  onConfirm={() =>
                  start(async () => {
                    const result = await deleteMediaAction(selected.id);
                    if (result.ok) {
                      setSelected(null);
                      notify({ type: "success", title: "ลบรูปแล้ว", body: "เอาไฟล์ออกจากที่เก็บด้วย" });
                      refresh();
                      router.refresh();
                    } else {
                      setBlocked(result.usage);
                    }
                  })
                  }
                >
                  ลบไฟล์นี้
                </ConfirmButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
