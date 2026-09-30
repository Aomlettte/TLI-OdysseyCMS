"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteEpisodeAction, saveEpisodeAction, saveSeriesAction } from "@/server/actions";
import type { MediaItem } from "@/server/media";
import type { SectionOption } from "@/server/taxonomy";
import type { Episode, Series } from "@/server/webtoon";
import { MediaPicker } from "./MediaPicker";
import { Dropdown } from "./Dropdown";
import { Alert } from "./Alert";
import { StatusTag } from "./StatusTag";
import { ConfirmButton } from "./ConfirmButton";
import { DRAFT_ONLY_NOTE, LIVE_LOCKED_NOTE, useCanPublish } from "./RoleContext";
import { notify } from "@/lib/toast";
import { DateTimePicker } from "./DateTimePicker";

/**
 * Webtoon series and their episodes.
 *
 * Reading happens on someone else's site, so every episode needs the link that
 * opens it — that is the field this screen exists for. The card a visitor
 * clicks goes straight there; nothing is rendered on ours.
 */
export function WebtoonEditor({
  series,
  media,
  sections,
}: {
  series: Series[];
  media: MediaItem[];
  sections: SectionOption[];
}) {
  const [editingSeries, setEditingSeries] = useState<Series | "new" | null>(null);
  const [editingEpisode, setEditingEpisode] = useState<{ series: Series; episode: Episode | null } | null>(null);
  const known = new Map(media.map((item) => [item.id, item]));

  return (
    <>
      <header>
        <h2>Webtoon</h2>
        <span className="muted">{series.length} ซีรีส์</span>
        <button type="button" style={{ marginLeft: "auto" }} onClick={() => setEditingSeries("new")}>
          + เพิ่มซีรีส์
        </button>
      </header>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {series.map((item) => (
          <div key={item.id} className="panel slot">
            <header className="slot-head">
              <div>
                <strong>{item.titleTh}</strong>
                <div className="muted" style={{ fontSize: 12 }}>
                  {item.slug} · <StatusTag status={item.status} />
                  {item.categoryName ? ` · ป้ายบนการ์ด: ${item.categoryName}` : " · ยังไม่ได้ตั้งป้าย"}
                  {` · ${item.episodes.length} ตอน`}
                </div>
                {item.homeUrl && (
                  <a className="muted" style={{ fontSize: 12 }} href={item.homeUrl} target="_blank" rel="noreferrer">
                    {item.homeUrl}
                    <span className="ext-icon" aria-hidden />
                  </a>
                )}
              </div>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                <button type="button" onClick={() => setEditingSeries(item)}>แก้ไขซีรีส์</button>
                <button type="button" className="primary" onClick={() => setEditingEpisode({ series: item, episode: null })}>
                  + เพิ่มตอน
                </button>
              </div>
            </header>

            {item.episodes.length === 0 ? (
              <p className="empty">ยังไม่มีตอน</p>
            ) : (
              <ol className="slot-list">
                {item.episodes.map((episode) => (
                  <li key={episode.id}>
                    <span className="badge">EP.{episode.number}</span>
                    <span className="slot-title">{episode.titleTh}</span>
                    {/* Computed from the newest published episode, never typed. */}
                    {episode.isLatest && <span className="badge published">New!</span>}
                    <StatusTag status={episode.status} />
                    <a className="muted ep-url" href={episode.readUrl} target="_blank" rel="noreferrer">
                      {episode.readUrl}
                      <span className="ext-icon" aria-hidden />
                    </a>
                    <span className="slot-actions">
                      <button type="button" onClick={() => setEditingEpisode({ series: item, episode })}>แก้ไข</button>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>

      {editingSeries && (
        <SeriesForm
          series={editingSeries === "new" ? null : editingSeries}
          known={known}
          sections={sections}
          onClose={() => setEditingSeries(null)}
        />
      )}
      {editingEpisode && (
        <EpisodeForm
          series={editingEpisode.series}
          episode={editingEpisode.episode}
          known={known}
          onClose={() => setEditingEpisode(null)}
        />
      )}
    </>
  );
}

function EpisodeForm({
  series,
  episode,
  known,
  onClose,
}: {
  series: Series;
  episode: Episode | null;
  known: Map<string, MediaItem>;
  onClose: () => void;
}) {
  const router = useRouter();
  const [number, setNumber] = useState(episode?.number ?? series.nextNumber);
  const [titleTh, setTitleTh] = useState(episode?.titleTh ?? "");
  const [previewTh, setPreviewTh] = useState(episode?.previewTh ?? "");
  const [readUrl, setReadUrl] = useState(episode?.readUrl ?? "");
  const [coverMediaId, setCoverMediaId] = useState(episode?.coverMediaId ?? null);
  const [publishAt, setPublishAt] = useState(episode?.publishAt ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const canPublish = useCanPublish();
  const locked = !canPublish && episode?.status === "published";

  function save(publish: boolean) {
    setError(null);
    start(async () => {
      const result = await saveEpisodeAction({
        ...(episode ? { id: episode.id } : {}),
        seriesId: series.id,
        number,
        titleTh,
        previewTh,
        readUrl,
        coverMediaId,
        publish,
        publishAt: publishAt || null,
      });
      if (result.ok) {
        onClose();
        notify({ type: "success", title: "บันทึกตอนแล้ว" });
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
          <strong>{episode ? `แก้ไขตอนที่ ${episode.number}` : `เพิ่มตอนใน ${series.titleTh}`}</strong>
          <button type="button" style={{ marginLeft: "auto" }} onClick={onClose}>ปิด</button>
        </header>
        <div style={{ padding: 16, overflow: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ width: 120 }}>
              <label>ตอนที่</label>
              <input
                type="number"
                min={0}
                value={number}
                onChange={(event) => setNumber(Number(event.target.value))}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label>ชื่อตอน (ไทย)</label>
              <input value={titleTh} onChange={(event) => setTitleTh(event.target.value)} />
            </div>
          </div>

          <div>
            <label>ลิงก์อ่านตอนนี้</label>
            <input
              value={readUrl}
              placeholder="https://www.webtoons.com/…"
              onChange={(event) => setReadUrl(event.target.value)}
            />
            <p className="muted" style={{ fontSize: 12 }}>
              กดการ์ดตอนนี้บนเว็บแล้วจะเปิดลิงก์นี้เลย
            </p>
          </div>

          <MediaPicker label="ปกตอน (ไม่ใส่ = ใช้ปกของซีรีส์)" value={coverMediaId} onChange={setCoverMediaId} known={known} />

          <div>
            <label>ข้อความตัวอย่างบนการ์ด</label>
            <textarea value={previewTh} onChange={(event) => setPreviewTh(event.target.value)} />
          </div>

          <div>
            <label>วันเผยแพร่</label>
            <DateTimePicker
              label="วันเผยแพร่"
              value={publishAt || null}
              onChange={(next) => setPublishAt(next ?? "")}
              now={bangkokNow()}
            />
            <p className="muted" style={{ fontSize: 12 }}>
              ป้าย &quot;New!&quot; คิดให้อัตโนมัติจากตอนล่าสุดที่เผยแพร่ ไม่ต้องติ๊กเอง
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
            {episode && !locked && (
              <ConfirmButton
                title={`ลบตอนที่ ${episode.number}?`}
                message="ลบตอนนี้ออกจากซีรีส์ หน้าเว็บจะไม่แสดงอีก"
                disabled={pending} className="danger text push-right"
                onConfirm={() =>
                  start(async () => {
                    await deleteEpisodeAction(episode.id);
                    onClose();
                    notify({ type: "success", title: "ลบตอนแล้ว" });
                    router.refresh();
                  })
                }
              >
                ลบตอนนี้
              </ConfirmButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SeriesForm({
  series,
  known,
  sections,
  onClose,
}: {
  series: Series | null;
  known: Map<string, MediaItem>;
  sections: SectionOption[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [slug, setSlug] = useState(series?.slug ?? "");
  const [titleTh, setTitleTh] = useState(series?.titleTh ?? "");
  const [taglineTh, setTaglineTh] = useState(series?.taglineTh ?? "");
  const [descriptionTh, setDescriptionTh] = useState(series?.descriptionTh ?? "");
  const [logoMediaId, setLogoMediaId] = useState(series?.logoMediaId ?? null);
  const [coverMediaId, setCoverMediaId] = useState(series?.coverMediaId ?? null);
  const [homeUrl, setHomeUrl] = useState(series?.homeUrl ?? "");
  const [categoryId, setCategoryId] = useState(series?.categoryId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const canPublish = useCanPublish();
  const locked = !canPublish && series?.status === "published";

  function save(publish: boolean) {
    setError(null);
    start(async () => {
      const result = await saveSeriesAction({
        ...(series ? { id: series.id } : {}),
        slug,
        titleTh,
        taglineTh,
        descriptionTh,
        logoMediaId,
        coverMediaId,
        homeUrl: homeUrl || null,
        categoryId: categoryId || null,
        publish,
      });
      if (result.ok) {
        onClose();
        notify({ type: "success", title: "บันทึกซีรีส์แล้ว" });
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
          <strong>{series ? "แก้ไขซีรีส์" : "เพิ่มซีรีส์"}</strong>
          <button type="button" style={{ marginLeft: "auto" }} onClick={onClose}>ปิด</button>
        </header>
        <div style={{ padding: 16, overflow: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label>ชื่อซีรีส์ (ไทย)</label>
            <input value={titleTh} onChange={(event) => setTitleTh(event.target.value)} />
          </div>
          <div>
            <label>slug</label>
            <input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="the-boo-buddies" />
          </div>
          <div>
            <label>ป้ายบนการ์ด</label>
            <Dropdown
              label="ป้ายบนการ์ด"
              value={categoryId}
              onChange={setCategoryId}
              options={[
                { value: "", label: "— ไม่มีป้าย —" },
                ...sections.map((section) => ({ value: section.id, label: section.label })),
              ]}
            />
            <p className="muted" style={{ fontSize: 12 }}>
              เป็นแค่ข้อความบนการ์ด ตอนต่าง ๆ จะไม่ไปโผล่ในหน้า listing ของหมวดนั้น
            </p>
          </div>
          <div>
            <label>ลิงก์หน้าหลักของซีรีส์</label>
            <input value={homeUrl} placeholder="https://…" onChange={(event) => setHomeUrl(event.target.value)} />
          </div>
          <MediaPicker label="โลโก้ซีรีส์" value={logoMediaId} onChange={setLogoMediaId} known={known} />
          <MediaPicker label="ปกเริ่มต้นของตอน" value={coverMediaId} onChange={setCoverMediaId} known={known} />
          <div>
            <label>คำโปรย</label>
            <input value={taglineTh} onChange={(event) => setTaglineTh(event.target.value)} />
          </div>
          <div>
            <label>คำอธิบาย</label>
            <textarea value={descriptionTh} onChange={(event) => setDescriptionTh(event.target.value)} />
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
          </div>
        </div>
      </div>
    </div>
  );
}

/** "Now" in the site's zone as "YYYY-MM-DDTHH:mm", for the picker's today and ตอนนี้. */
function bangkokNow(): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
