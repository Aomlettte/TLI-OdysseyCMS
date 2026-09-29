"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveAuthorAction } from "@/server/actions";
import type { MediaItem } from "@/server/media";
import type { Author } from "@/server/taxonomy";
import { MediaPicker } from "./MediaPicker";
import { Alert } from "./Alert";
import { notify } from "@/lib/toast";

/**
 * Bylines — the "AUTHOR — Odyssey Team" block at the end of an article.
 *
 * Not login accounts: those are `admin_user`. An author is content, which is
 * why the picture is chosen from the media library like any other.
 */
export function AuthorEditor({ authors, media }: { authors: Author[]; media: MediaItem[] }) {
  const [editing, setEditing] = useState<Author | "new" | null>(null);
  const known = new Map(media.map((item) => [item.id, item]));

  return (
    <div className="panel">
      <header className="slot-head">
        <div>
          <strong>Author</strong>
          <div className="muted" style={{ fontSize: 12 }}>ชื่อที่แสดงท้ายบทความ ไม่ใช่บัญชีเข้าระบบ</div>
        </div>
        <button type="button" style={{ marginLeft: "auto" }} onClick={() => setEditing("new")}>
          + เพิ่มผู้เขียน
        </button>
      </header>

      <ol className="slot-list">
        {authors.map((author) => {
          const avatar = author.avatarMediaId ? known.get(author.avatarMediaId) : undefined;
          return (
            <li key={author.id}>
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar.url} alt="" className="author-avatar" />
              ) : (
                <span className="author-avatar empty">ไม่มีรูป</span>
              )}
              <span className="slot-title">{author.nameTh}</span>
              <span className="muted">
                {author.slug} · {author.postCount} โพสต์
              </span>
              <span className="slot-actions">
                <button type="button" onClick={() => setEditing(author)}>แก้ไข</button>
              </span>
            </li>
          );
        })}
      </ol>

      {editing && (
        <AuthorForm
          author={editing === "new" ? null : editing}
          known={known}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function AuthorForm({
  author,
  known,
  onClose,
}: {
  author: Author | null;
  known: Map<string, MediaItem>;
  onClose: () => void;
}) {
  const router = useRouter();
  const [slug, setSlug] = useState(author?.slug ?? "");
  const [nameTh, setNameTh] = useState(author?.nameTh ?? "");
  const [nameEn, setNameEn] = useState(author?.nameEn ?? "");
  const [bioTh, setBioTh] = useState(author?.bioTh ?? "");
  const [avatarMediaId, setAvatarMediaId] = useState(author?.avatarMediaId ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setError(null);
    start(async () => {
      const result = await saveAuthorAction({
        ...(author ? { id: author.id } : {}),
        slug,
        nameTh,
        nameEn,
        bioTh,
        avatarMediaId,
      });
      if (result.ok) {
        onClose();
        notify({ type: "success", title: "บันทึกผู้เขียนแล้ว" });
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()} style={{ width: "min(560px, 92vw)" }}>
        <header>
          <strong>{author ? "แก้ไขผู้เขียน" : "เพิ่มผู้เขียน"}</strong>
          <button type="button" style={{ marginLeft: "auto" }} onClick={onClose}>ปิด</button>
        </header>
        <div style={{ padding: 16, overflow: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          <MediaPicker label="รูปผู้เขียน" value={avatarMediaId} onChange={setAvatarMediaId} known={known} />

          <div>
            <label>ชื่อ (ไทย)</label>
            <input value={nameTh} onChange={(event) => setNameTh(event.target.value)} />
          </div>
          <div>
            <label>ชื่อ (อังกฤษ)</label>
            <input value={nameEn} onChange={(event) => setNameEn(event.target.value)} />
          </div>
          <div>
            <label>slug</label>
            <input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="odyssey-team" />
          </div>
          <div>
            <label>แนะนำตัวสั้น ๆ</label>
            <textarea value={bioTh} onChange={(event) => setBioTh(event.target.value)} />
          </div>

          {error && (
            <Alert type="error" title="บันทึกไม่สำเร็จ">
              {error}
            </Alert>
          )}

          <button type="button" className="primary" onClick={save} disabled={pending}>
            บันทึก
          </button>
        </div>
      </div>
    </div>
  );
}
