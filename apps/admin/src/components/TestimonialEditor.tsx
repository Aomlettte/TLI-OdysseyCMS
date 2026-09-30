"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteTestimonialAction,
  reorderTestimonialsAction,
  saveTestimonialAction,
} from "@/server/actions";
import type { MediaItem } from "@/server/media";
import type { Testimonial } from "@/server/testimonials";
import { MediaPicker } from "./MediaPicker";
import { Alert } from "./Alert";
import { StatusTag } from "./StatusTag";
import { ConfirmButton } from "./ConfirmButton";
import { DRAFT_ONLY_NOTE, LIVE_LOCKED_NOTE, useCanPublish } from "./RoleContext";
import { notify } from "@/lib/toast";

/**
 * The quotes on the Home carousel.
 *
 * The list is the carousel order, so the arrows are the feature: reordering is
 * saved immediately rather than hidden behind a Save button, because there is
 * nothing else on the row to save.
 */
export function TestimonialEditor({
  items,
  media,
}: {
  items: Testimonial[];
  media: MediaItem[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Testimonial | "new" | null>(null);
  const [pending, start] = useTransition();
  // The order is the carousel on the site, live the moment it changes.
  const canPublish = useCanPublish();
  const known = new Map(media.map((item) => [item.id, item]));

  function move(index: number, by: number) {
    const target = index + by;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    start(async () => {
      await reorderTestimonialsAction(next.map((item) => item.id));
      notify({ type: "success", title: "เรียงลำดับแล้ว" });
      router.refresh();
    });
  }

  return (
    <>
      <header>
        <h2>Testimonials</h2>
        <span className="muted">{items.length} รายการ · เรียงตามลำดับที่เลื่อนบนหน้า Home</span>
        <button type="button" style={{ marginLeft: "auto" }} onClick={() => setEditing("new")}>
          + เพิ่มคำพูด
        </button>
      </header>

      {items.length === 0 ? (
        <p className="empty">ยังไม่มีคำพูด</p>
      ) : (
        <ol className="slot-list">
          {items.map((item, index) => {
            const photo = item.photoMediaId ? known.get(item.photoMediaId) : undefined;
            return (
              <li key={item.id}>
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo.url}
                    alt=""
                    className="author-avatar"
                    style={item.accentColor ? { background: item.accentColor } : undefined}
                  />
                ) : (
                  <span className="author-avatar empty">ไม่มีรูป</span>
                )}
                <span className="slot-title">
                  {item.personNameTh}
                  {item.teamTh ? <span className="muted"> · {item.teamTh}</span> : null}
                </span>
                <span className="muted quote-preview">{item.quoteTh}</span>
                <StatusTag status={item.status} />
                <span className="slot-actions">
                  <button type="button" disabled={!canPublish || index === 0 || pending} onClick={() => move(index, -1)}>↑</button>
                  <button type="button" disabled={!canPublish || index === items.length - 1 || pending} onClick={() => move(index, 1)}>↓</button>
                  <button type="button" onClick={() => setEditing(item)}>แก้ไข</button>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {editing && (
        <TestimonialForm
          item={editing === "new" ? null : editing}
          known={known}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

const SUGGESTED = ["#FFC0D9", "#0BFF8D", "#1E52FF", "#8B7CFF", "#9ED8FF", "#F2D9A8", "#B8F5D8"];

function TestimonialForm({
  item,
  known,
  onClose,
}: {
  item: Testimonial | null;
  known: Map<string, MediaItem>;
  onClose: () => void;
}) {
  const router = useRouter();
  const [personNameTh, setPersonNameTh] = useState(item?.personNameTh ?? "");
  const [teamTh, setTeamTh] = useState(item?.teamTh ?? "");
  const [quoteTh, setQuoteTh] = useState(item?.quoteTh ?? "");
  const [photoMediaId, setPhotoMediaId] = useState(item?.photoMediaId ?? null);
  const [accentColor, setAccentColor] = useState(item?.accentColor ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const canPublish = useCanPublish();
  const locked = !canPublish && item?.status === "published";

  function save(publish: boolean) {
    setError(null);
    start(async () => {
      const result = await saveTestimonialAction({
        ...(item ? { id: item.id } : {}),
        personNameTh,
        teamTh,
        quoteTh,
        photoMediaId,
        accentColor: accentColor || null,
        publish,
      });
      if (result.ok) {
        onClose();
        notify({ type: "success", title: "บันทึกคำพูดแล้ว" });
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()} style={{ width: "min(600px, 92vw)" }}>
        <header>
          <strong>{item ? "แก้ไขคำพูด" : "เพิ่มคำพูด"}</strong>
          <button type="button" style={{ marginLeft: "auto" }} onClick={onClose}>ปิด</button>
        </header>
        <div style={{ padding: 16, overflow: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          <MediaPicker label="รูปคน" value={photoMediaId} onChange={setPhotoMediaId} known={known} />

          <div>
            <label>ชื่อ</label>
            <input value={personNameTh} onChange={(event) => setPersonNameTh(event.target.value)} />
          </div>
          <div>
            <label>ทีม / ตำแหน่ง</label>
            <input value={teamTh} onChange={(event) => setTeamTh(event.target.value)} />
          </div>
          <div>
            <label>คำพูด</label>
            <textarea value={quoteTh} onChange={(event) => setQuoteTh(event.target.value)} />
          </div>

          <div>
            <label>สีพื้นหลังรูป</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                value={accentColor}
                placeholder="#FFC0D9"
                onChange={(event) => setAccentColor(event.target.value)}
              />
              <span
                className="author-avatar"
                style={{ background: accentColor || "var(--bg)", width: 36, height: 36 }}
              />
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
              {SUGGESTED.map((color) => (
                <button
                  key={color}
                  type="button"
                  title={color}
                  onClick={() => setAccentColor(color)}
                  style={{ background: color, width: 24, height: 24, borderRadius: 999, padding: 0 }}
                />
              ))}
            </div>
            <p className="muted" style={{ fontSize: 12 }}>
              หน้าเว็บจะจับคู่สีนี้กับเฉดที่ใกล้ที่สุดในชุดสีของดีไซน์
            </p>
          </div>

          {error && (
            <Alert type="error" title="บันทึกไม่สำเร็จ">
              {error}
            </Alert>
          )}

          {!canPublish && <p className="muted" style={{ margin: 0 }}>{locked ? LIVE_LOCKED_NOTE : DRAFT_ONLY_NOTE}</p>}
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => save(false)} disabled={pending || locked}>บันทึกร่าง</button>
            {canPublish && (
              <button type="button" className="primary" onClick={() => save(true)} disabled={pending}>เผยแพร่</button>
            )}
            {item && !locked && (
              <ConfirmButton
                title={`ลบคำพูดของ ${item.personNameTh}?`}
                message="คำพูดนี้จะหายจากหน้าแรก"
                disabled={pending} className="danger text push-right"
                onConfirm={() =>
                  start(async () => {
                    await deleteTestimonialAction(item.id);
                    onClose();
                    notify({ type: "success", title: "ลบคำพูดแล้ว" });
                    router.refresh();
                  })
                }
              >
                ลบ
              </ConfirmButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
