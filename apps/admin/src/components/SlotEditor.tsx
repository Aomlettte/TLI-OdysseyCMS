"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { searchSlotCandidatesAction, setSlotItemsAction } from "@/server/actions";
import type { Slot, SlotPick } from "@/server/slots";
import { Alert } from "./Alert";
import { useCanPublish } from "./RoleContext";

/**
 * One curated slot: what an editor has pinned, in order.
 *
 * A slot may be left empty on purpose — the page then shows the newest posts of
 * its section — so the empty state shows what that fallback would be today
 * rather than an error.
 */
export function SlotEditor({ slot }: { slot: Slot }) {
  const router = useRouter();
  const [items, setItems] = useState<SlotPick[]>(slot.items);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // A slot has no draft: whatever is saved is on the home page at once.
  const canPublish = useCanPublish();

  const dirty = JSON.stringify(items.map(key)) !== JSON.stringify(slot.items.map(key));

  function move(index: number, by: number) {
    const target = index + by;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    setItems(next);
    setSaved(null);
  }

  function save() {
    setError(null);
    start(async () => {
      const result = await setSlotItemsAction(
        slot.key,
        items.map((item) => ({ postId: item.postId, episodeId: item.episodeId })),
      );
      if (result.ok) {
        setSaved(new Date().toLocaleTimeString("th-TH"));
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="panel slot">
      <header className="slot-head">
        <div>
          <strong>{slot.label}</strong>
          <div className="muted" style={{ fontSize: 12 }}>
            {slot.key} · สูงสุด {slot.maxItems} รายการ
            {slot.sectionName ? ` · เฉพาะหมวด ${slot.sectionName}` : " · ทุกหมวด"}
            {slot.acceptsWebtoon ? " · ใส่ตอนเว็บตูนได้" : ""}
          </div>
          {slot.description && (
            <div className="muted" style={{ fontSize: 12 }}>{slot.description}</div>
          )}
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          {!canPublish && (
            <span className="muted" style={{ fontSize: 14 }}>ขึ้นหน้าเว็บทันที · publisher หรือ admin เป็นคนแก้</span>
          )}
          {canPublish && <button
            type="button"
            onClick={() => setOpen(true)}
            disabled={items.length >= slot.maxItems}
            title={items.length >= slot.maxItems ? "เต็มแล้ว เอาออกก่อน" : undefined}
          >
            + เลือกเนื้อหา
          </button>}
          {canPublish && <button type="button" className="primary" onClick={save} disabled={!dirty || pending}>
            บันทึก
          </button>}
        </div>
      </header>

      {error ? (
        <Alert type="error" title="บันทึกไม่สำเร็จ">
          {error}
        </Alert>
      ) : saved ? (
        <Alert key={saved} type="success" title="บันทึกแล้ว">
          บันทึกเมื่อ {saved}
        </Alert>
      ) : null}

      {items.length === 0 ? (
        <div className="slot-empty">
          <p className="muted">
            ยังไม่ได้เลือก — หน้าบ้านจะแสดงโพสต์ล่าสุดของหมวดนี้ให้เอง:
          </p>
          <ol className="slot-list">
            {slot.fallback.map((item) => (
              <li key={item.slug}>
                <span className="badge">อัตโนมัติ</span>
                <span className="slot-title">{item.title}</span>
                <span className="muted">{item.label}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <ol className="slot-list">
          {items.map((item, index) => (
            <li key={key(item)}>
              {/* position 0 is the large card on Home; the label says so rather
                  than leaving an editor to discover it on the site. */}
              <span className="badge">{index === 0 ? "ใหญ่" : `#${index + 1}`}</span>
              <span className="slot-title">{item.title}</span>
              <span className="muted">
                {item.label}
                {item.episodeId ? " · เว็บตูน" : ""}
                {item.publishAt ? ` · ${item.publishAt}` : ""}
              </span>
              {canPublish && <span className="slot-actions">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0}>↑</button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1}>↓</button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    setItems(items.filter((_, i) => i !== index));
                    setSaved(null);
                  }}
                >
                  เอาออก
                </button>
              </span>}
            </li>
          ))}
        </ol>
      )}

      {open && (
        <CandidatePicker
          slot={slot}
          chosen={items}
          onClose={() => setOpen(false)}
          onPick={(pick) => {
            setItems([...items, pick]);
            setSaved(null);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

const key = (item: SlotPick) => `${item.postId ?? ""}:${item.episodeId ?? ""}`;

function CandidatePicker({
  slot,
  chosen,
  onClose,
  onPick,
}: {
  slot: Slot;
  chosen: SlotPick[];
  onClose: () => void;
  onPick: (pick: SlotPick) => void;
}) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<SlotPick[]>([]);
  const [pending, start] = useTransition();

  useEffect(() => {
    const timer = setTimeout(() => {
      start(async () => setRows(await searchSlotCandidatesAction(slot.key, query)));
    }, 200);
    return () => clearTimeout(timer);
  }, [query, slot.key]);

  const taken = new Set(chosen.map(key));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()} style={{ width: "min(720px, 92vw)" }}>
        <header>
          <strong>เลือกเนื้อหาใส่ {slot.label}</strong>
          <input
            autoFocus
            placeholder="ค้นหาหัวข้อ หรือ slug"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="button" onClick={onClose}>ปิด</button>
        </header>
        <div style={{ overflow: "auto" }}>
          {pending && rows.length === 0 ? (
            <p className="empty">กำลังโหลด…</p>
          ) : rows.length === 0 ? (
            <p className="empty">ไม่พบเนื้อหาที่ช่องนี้รับได้</p>
          ) : (
            <ol className="slot-list">
              {rows.map((row) => {
                const already = taken.has(key(row));
                return (
                  <li key={key(row)}>
                    <span className="slot-title">{row.title}</span>
                    <span className="muted">
                      {row.label}
                      {row.episodeId ? " · เว็บตูน" : ""}
                      {row.publishAt ? ` · ${row.publishAt}` : ""}
                    </span>
                    <span className="slot-actions">
                      <button type="button" disabled={already} onClick={() => onPick(row)}>
                        {already ? "เลือกแล้ว" : "เลือก"}
                      </button>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
