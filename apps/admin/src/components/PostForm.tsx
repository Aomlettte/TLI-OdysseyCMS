"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StoredBlock } from "@odyssey/contract";
import { deletePostAction, savePostAction, tikTokClipAction, youTubeCoverAction } from "@/server/actions";
import type { MediaItem } from "@/server/media";
import type { AuthorOption, CategoryOption, TagOption } from "@/server/taxonomy";
import type { FieldErrors, PostInput, SaveAction } from "@/server/types";
import { BlockList } from "./BlockList";
import { MediaPicker } from "./MediaPicker";
import { ReadingTime, SeoPanel } from "./SeoPanel";
import { Dropdown } from "./Dropdown";
import { formatLabel } from "@/lib/labels";
import { Alert } from "./Alert";
import { notify } from "@/lib/toast";
import { StatusTag } from "./StatusTag";
import { ConfirmButton } from "./ConfirmButton";
import { PreviewModal } from "./PreviewModal";
import { DRAFT_ONLY_NOTE, LIVE_LOCKED_NOTE, useCanPublish } from "./RoleContext";
import { DateTimePicker } from "./DateTimePicker";

/**
 * The create/edit form.
 *
 * Which fields appear is decided by `format`, and which formats are offered is
 * decided by the chosen category's `allowed_formats` — the same rule the
 * database enforces with `post_category_guard`, so the form cannot lead an
 * editor into a save that will be refused.
 *
 * TH and EN are one form with a tab, not two screens: a post is one row, and
 * `en` is optional everywhere (the site falls back to `th`).
 */

type Props = {
  initial: PostInput & { id?: string; status?: string };
  categories: CategoryOption[];
  tags: TagOption[];
  authors: AuthorOption[];
  media: MediaItem[];
  sectionSlugByCategory: Record<string, string>;
  webBaseUrl: string;
  /** "now" as the site's clock reads it, in the same format as the input. */
  nowLocal: string;
  timeZone: string;
};

export function PostForm({
  initial,
  categories,
  tags,
  authors,
  media,
  sectionSlugByCategory,
  webBaseUrl,
  nowLocal,
  timeZone,
}: Props) {
  const router = useRouter();
  const [value, setValue] = useState<PostInput>(initial);
  const [status, setStatus] = useState(initial.status ?? "draft");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [locale, setLocale] = useState<"th" | "en">("th");
  const [pending, start] = useTransition();
  const [previewing, setPreviewing] = useState(false);
  // An editor saves drafts; a live post (published or scheduled) is a publisher's.
  const canPublish = useCanPublish();
  const locked = !canPublish && status === "published";

  const known = useMemo(() => new Map(media.map((item) => [item.id, item])), [media]);
  const category = categories.find((option) => option.id === value.categoryId);
  const formats = category?.allowedFormats ?? ["article", "video_interview", "vlog"];

  function set<K extends keyof PostInput>(key: K, next: PostInput[K]) {
    setValue((current) => ({ ...current, [key]: next }));
  }

  /** The body of the tab being edited; the other locale is left untouched. */
  const bodyBlocks = (locale === "th" ? value.body.th : value.body.en) ?? [];
  function setBody(blocks: StoredBlock[]) {
    set("body", { ...value.body, [locale]: blocks });
  }

  function submit(action: SaveAction) {
    setErrors({});
    start(async () => {
      const result = await savePostAction(value, action);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      notify({ type: "success", title: savedTitle(action, status, value.publishAt, nowLocal) });
      if (!value.id) {
        // A new post now has an id; move to its own URL so a reload stays here.
        router.replace(`/posts/${result.id}`);
        router.refresh();
        return;
      }
      setStatus(action === "publish" ? "published" : action === "archive" ? "archived" : action === "unpublish" ? "draft" : status);
      router.refresh();
    });
  }

  const publicHref =
    value.id && sectionSlugByCategory[value.categoryId]
      ? `${webBaseUrl}/discover/${sectionSlugByCategory[value.categoryId]}/${value.slug}`
      : null;

  // DS helper, error state: icon + message right under the field it is about.
  const field = (name: string) =>
    errors[name] ? (
      <p className="field-error" role="alert">
        {errors[name]}
      </p>
    ) : null;
  const errorCount = Object.keys(errors).filter((name) => name !== "_").length;

  return (
    <>
      <header>
        <h2>{value.id ? "แก้ไขโพสต์" : "สร้างโพสต์"}</h2>
        <StatusTag status={status} />
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button type="button" onClick={() => setPreviewing(true)}>
            <span className="btn-icon" style={{ ["--glyph" as string]: "url(/brand/ic/eye.svg)" }} aria-hidden />
            ดูตัวอย่าง
          </button>
          {/* Only a published post has a page to go to; a draft's link is a 404. */}
          {publicHref && status === "published" && (
            <a href={publicHref} target="_blank" rel="noreferrer">
              <button type="button">
                ไปยังเนื้อหานี้
                <span className="ext-icon" aria-hidden />
                <span className="sr-only">(เปิดในแท็บใหม่)</span>
              </button>
            </a>
          )}
        </div>
      </header>
      {previewing && (
        <PreviewModal value={value} webBaseUrl={webBaseUrl} onClose={() => setPreviewing(false)} />
      )}

      {/* One summary above the form; each field still shows its own message beside it. */}
      {errors["_"] ? (
        <Alert key={`e-${errorCount}-${errors["_"]}`} type="error" title="บันทึกไม่สำเร็จ">
          {errors["_"]}
        </Alert>
      ) : errorCount > 0 ? (
        <Alert key={`f-${errorCount}`} type="error" title="ยังบันทึกไม่ได้">
          มี {errorCount} ช่องที่ต้องแก้ — ดูข้อความสีแดงใต้ช่องนั้น
        </Alert>
      ) : null}

      <div className="tabs">
        <button type="button" className={locale === "th" ? "on" : ""} onClick={() => setLocale("th")}>
          ไทย
        </button>
        <button type="button" className={locale === "en" ? "on" : ""} onClick={() => setLocale("en")}>
          English <span className="muted">(ไม่บังคับ)</span>
        </button>
      </div>

      <div className="form-grid">
        <div className="form-main">
          <div className="panel">
            <label>หัวข้อ {locale === "th" ? "(ไทย)" : "(อังกฤษ)"}</label>
            <input
              value={(locale === "th" ? value.titleTh : value.titleEn) ?? ""}
              onChange={(event) => set(locale === "th" ? "titleTh" : "titleEn", event.target.value)}
            />
            {field("titleTh")}

            <label style={{ marginTop: 12 }}>ข้อความตัวอย่างบนการ์ด</label>
            <textarea
              value={(locale === "th" ? value.previewTh : value.previewEn) ?? ""}
              onChange={(event) => set(locale === "th" ? "previewTh" : "previewEn", event.target.value)}
            />
          </div>

          {value.format !== "vlog" && (
            <div className="panel">
              <h3 style={{ marginTop: 0 }}>เนื้อหา ({locale === "th" ? "ไทย" : "English"})</h3>
              <ReadingTime blocks={bodyBlocks} locale={locale} />
              {field("body")}
              <BlockList
                blocks={bodyBlocks}
                onChange={setBody}
                known={known}
                idPrefix={`body-${locale}`}
              />
            </div>
          )}

          {value.format !== "vlog" && (
            <div className="panel">
              <h3 style={{ marginTop: 0 }}>Pictures (แกลเลอรีท้ายบทความ)</h3>
              <Gallery value={value} set={set} known={known} />
            </div>
          )}
        </div>

        <aside className="form-side">
          <div className="panel">
            <label>หมวด</label>
            <Dropdown
              label="หมวด"
              value={value.categoryId}
              onChange={(categoryId) => {
                const next = categories.find((option) => option.id === categoryId);
                setValue((current) => ({
                  ...current,
                  categoryId,
                  // Keep the format valid for the new category instead of
                  // letting the save fail on post_category_guard.
                  format: next && !next.allowedFormats.includes(current.format)
                    ? next.allowedFormats[0] ?? current.format
                    : current.format,
                }));
              }}
              placeholder="— เลือกหมวด —"
              options={categories.map((option) => ({ value: option.id, label: option.label }))}
            />
            {field("categoryId")}

            <label style={{ marginTop: 12 }}>รูปแบบ</label>
            <Dropdown
              label="รูปแบบ"
              value={value.format}
              onChange={(format) => set("format", format as PostInput["format"])}
              options={formats.map((format) => ({ value: format, label: formatLabel(format) }))}
            />
            {field("format")}

            <label style={{ marginTop: 12 }}>Slug (ใช้ใน URL)</label>
            <input value={value.slug} onChange={(event) => set("slug", event.target.value)} />
            {field("slug")}

            <label style={{ marginTop: 12 }}>วันเผยแพร่ ({timeZone})</label>
            <DateTimePicker
              label={`วันเผยแพร่ (${timeZone})`}
              value={value.publishAt ?? null}
              onChange={(next) => set("publishAt", next)}
              now={nowLocal}
            />
            {field("publishAt")}
            <p className="muted" style={{ fontSize: 12 }}>
              ตั้งเป็นเวลาในอนาคต = ตั้งเวลาเผยแพร่ หน้าบ้านจะยังไม่เห็นจนถึงเวลานั้น
              <br />
              เวลาตาม {timeZone}
            </p>
          </div>

          <div className="panel">
            <MediaPicker
              label="รูปปก"
              value={value.coverMediaId}
              onChange={(id) => set("coverMediaId", id)}
              known={known}
            />
            {field("coverMediaId")}

            {value.format === "video_interview" && (
              <MediaPicker
                label="คลิปปก (ไม่บังคับ)"
                value={value.coverVideoMediaId}
                onChange={(id) => set("coverVideoMediaId", id)}
                known={known}
              />
            )}
          </div>

          {value.format === "video_interview" && (
            <div className="panel">
              <label>ลิงก์วิดีโอ</label>
              <input
                value={value.videoUrl ?? ""}
                placeholder="https://…"
                onChange={(event) => set("videoUrl", event.target.value || null)}
              />
              {field("videoUrl")}
              <ClipCoverButton
                label="ใช้ภาพปกจาก YouTube"
                disabled={!value.videoUrl}
                fetchCover={async () => {
                  const result = await youTubeCoverAction(value.videoUrl ?? "");
                  if (!result.ok) return result;
                  // The picker previews from `known`; add the new picture first.
                  known.set(result.item.id, result.item);
                  set("coverMediaId", result.item.id);
                  return { ok: true, reused: result.reused };
                }}
              />
              <label style={{ marginTop: 12 }}>ชื่อผู้ให้สัมภาษณ์ {locale === "th" ? "(ไทย)" : "(อังกฤษ)"}</label>
              <input
                value={(locale === "th" ? value.intervieweeNameTh : value.intervieweeNameEn) ?? ""}
                onChange={(event) =>
                  set(locale === "th" ? "intervieweeNameTh" : "intervieweeNameEn", event.target.value)
                }
              />
              {field("intervieweeNameTh")}
              <label style={{ marginTop: 12 }}>ตำแหน่ง</label>
              <input
                value={(locale === "th" ? value.intervieweeTitleTh : value.intervieweeTitleEn) ?? ""}
                onChange={(event) =>
                  set(locale === "th" ? "intervieweeTitleTh" : "intervieweeTitleEn", event.target.value)
                }
              />
            </div>
          )}

          {value.format === "vlog" && (
            <div className="panel">
              <label>TikTok URL</label>
              <input
                value={value.externalUrl ?? ""}
                placeholder="https://www.tiktok.com/…"
                onChange={(event) => set("externalUrl", event.target.value || null)}
              />
              {field("externalUrl")}
              <ClipCoverButton
                label="ใช้ภาพปกจาก TikTok"
                disabled={!value.externalUrl}
                fetchCover={async () => {
                  const result = await tikTokClipAction(value.externalUrl ?? "");
                  if (!result.ok) return result;
                  known.set(result.item.id, result.item);
                  set("coverMediaId", result.item.id);
                  // The caption fills the title only when there is none yet.
                  const fillTitle = !value.titleTh?.trim() && result.title ? result.title : null;
                  if (fillTitle) set("titleTh", fillTitle);
                  return { ok: true, reused: result.reused, note: fillTitle ? " · ใส่ชื่อจากคำบรรยายคลิปแล้ว" : "" };
                }}
              />
              <label style={{ marginTop: 12 }}>Like count</label>
              <input
                type="number"
                min={0}
                value={value.likeCount ?? ""}
                onChange={(event) =>
                  set("likeCount", event.target.value === "" ? null : Number(event.target.value))
                }
              />
              {field("likeCount")}
              <p className="muted" style={{ fontSize: 12 }}>
                กรอกเอง — TikTok ไม่เปิด API จำนวนไลก์
              </p>
            </div>
          )}

          {value.format !== "vlog" && (
            <div className="panel">
              <label>Author</label>
              <Dropdown
                label="Author"
                value={value.authorId ?? ""}
                onChange={(authorId) => set("authorId", authorId || null)}
                options={[
                  { value: "", label: "— ไม่ระบุ —" },
                  ...authors.map((author) => ({ value: author.id, label: author.label })),
                ]}
              />

              <label style={{ marginTop: 12 }}>Hashtag</label>
              <p className="muted" style={{ fontSize: 12, marginTop: 0 }}>
                ชุดเดียวกับ chip ของหมวด Knowledge
              </p>
              <div className="tagpicker">
                {tags.map((tag) => {
                  const on = value.tagIds.includes(tag.id);
                  return (
                    <button
                      type="button"
                      key={tag.id}
                      className={on ? "on" : ""}
                      onClick={() =>
                        set("tagIds", on ? value.tagIds.filter((id) => id !== tag.id) : [...value.tagIds, tag.id])
                      }
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>
              {field("tagIds")}
            </div>
          )}

          <SeoPanel
            locale={locale}
            seoTitle={(locale === "th" ? value.seoTitleTh : value.seoTitleEn) ?? ""}
            seoDescription={(locale === "th" ? value.seoDescriptionTh : value.seoDescriptionEn) ?? ""}
            // The site falls back to th when en is empty, so the preview does too.
            fallbackTitle={(locale === "en" && value.titleEn) || value.titleTh || ""}
            fallbackDescription={(locale === "en" && value.previewEn) || value.previewTh || ""}
            url={
              sectionSlugByCategory[value.categoryId] && value.slug
                ? `${webBaseUrl}/discover/${sectionSlugByCategory[value.categoryId]}/${value.slug}`
                : null
            }
            onTitle={(text) => set(locale === "th" ? "seoTitleTh" : "seoTitleEn", text)}
            onDescription={(text) => set(locale === "th" ? "seoDescriptionTh" : "seoDescriptionEn", text)}
          />
        </aside>
      </div>

      {/* DS sticky_container: the form's actions stay in reach at the bottom of the page. */}
      <div className="sticky-actions" role="toolbar" aria-label="การกระทำของโพสต์">
          {value.id && !locked && (
            <ConfirmButton
                title="ลบโพสต์นี้?"
                message="ซ่อนจากทุกที่ แต่ประวัติการแก้ไขยังอยู่"
                disabled={pending}
                onConfirm={() =>
                  start(async () => {
                    await deletePostAction(value.id!);
                    router.push("/posts");
                  })
                }
              >
                <span className="btn-icon" style={{ ["--glyph" as string]: "url(/brand/ic/trash.svg)" }} aria-hidden />
                ลบ
              </ConfirmButton>
          )}
        <div className="sticky-actions-group">
          {!canPublish && (
            <span className="muted sticky-actions-note">{locked ? LIVE_LOCKED_NOTE : DRAFT_ONLY_NOTE}</span>
          )}
          <button type="button" onClick={() => submit("draft")} disabled={pending || locked}>
            <span className="btn-icon" style={{ ["--glyph" as string]: "url(/brand/ic/floppy-disk.svg)" }} aria-hidden />
            บันทึก
          </button>
          {!canPublish ? null : status === "published" ? (
            <ConfirmButton
              className=""
              title="เอาโพสต์นี้ลงจากหน้าเว็บ?"
              message="โพสต์จะกลับเป็น Draft และหายจากหน้าเว็บทันที แก้แล้วเผยแพร่ใหม่ได้"
              confirmLabel="เอาลง"
              disabled={pending}
              onConfirm={() => submit("unpublish")}
            >
              <span className="btn-icon" style={{ ["--glyph" as string]: "url(/brand/ic/eye-slash.svg)" }} aria-hidden />
              เอาลง
            </ConfirmButton>
          ) : (
            <button type="button" className="primary" onClick={() => submit("publish")} disabled={pending}>
              {value.publishAt && value.publishAt > nowLocal ? (
                <>
                  <span className="btn-icon" style={{ ["--glyph" as string]: "url(/brand/ic/clock.svg)" }} aria-hidden />
                  ตั้งเวลาเผยแพร่
                </>
              ) : (
                <>
                  <span className="btn-icon" style={{ ["--glyph" as string]: "url(/brand/ic/paper-plane-tilt.svg)" }} aria-hidden />
                  เผยแพร่
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function Gallery({
  value,
  set,
  known,
}: {
  value: PostInput;
  set: <K extends keyof PostInput>(key: K, next: PostInput[K]) => void;
  known: Map<string, MediaItem>;
}) {
  return (
    <>
      <div className="imagerow">
        {value.gallery.map((item, index) => (
          <div key={index}>
            <MediaPicker
              label={`รูปที่ ${index + 1}`}
              value={item.mediaId}
              known={known}
              onChange={(id: string | null) =>
                set(
                  "gallery",
                  id
                    ? value.gallery.map((existing, i) => (i === index ? { ...existing, mediaId: id } : existing))
                    : value.gallery.filter((_, i) => i !== index),
                )
              }
            />
          </div>
        ))}
      </div>
      <button type="button" onClick={() => set("gallery", [...value.gallery, { mediaId: "" }])}>
        + เพิ่มรูปในแกลเลอรี
      </button>
    </>
  );
}

/**
 * Takes a clip's thumbnail from YouTube or TikTok and makes it the cover —
 * stored in the library like an upload, so the site serves it itself.
 */
function ClipCoverButton({
  label,
  disabled,
  fetchCover,
}: {
  label: string;
  disabled: boolean;
  fetchCover: () => Promise<{ ok: true; reused: boolean; note?: string } | { ok: false; error: string }>;
}) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, startFetch] = useTransition();

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() =>
          startFetch(async () => {
            setMessage(null);
            const result = await fetchCover();
            setMessage(
              result.ok
                ? {
                    ok: true,
                    text: (result.reused ? "ใช้ภาพปกเดิมที่มีในคลังแล้ว" : "ดึงภาพปกแล้ว") + (result.note ?? ""),
                  }
                : { ok: false, text: result.error },
            );
          })
        }
      >
        {busy ? "กำลังดึงภาพ…" : label}
      </button>
      {message && (
        <span className={message.ok ? "muted" : "error"} style={{ fontSize: 12 }}>
          {message.text}
        </span>
      )}
    </div>
  );
}

/** The toast after a save says what happened on the site, not just "saved". */
function savedTitle(action: SaveAction, status: string, publishAt: string | null, nowLocal: string): string {
  if (action === "publish")
    return publishAt && publishAt > nowLocal ? `ตั้งเวลาเผยแพร่แล้ว (${publishAt.replace("T", " ")})` : "เผยแพร่แล้ว";
  if (action === "unpublish") return "เอาลงจากหน้าเว็บแล้ว";
  if (action === "archive") return "เก็บเข้าคลังแล้ว";
  return status === "published" ? "บันทึกแล้ว · หน้าเว็บอัปเดตแล้ว" : "บันทึกร่างแล้ว";
}
