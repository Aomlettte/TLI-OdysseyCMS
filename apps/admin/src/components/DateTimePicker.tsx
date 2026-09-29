"use client";

import { useEffect, useRef, useState } from "react";

/**
 * DS date-time picker: the field is outline_single_date_time, the panel is
 * date_picker_dropdown (month header, weekday row, a grid of days in and out
 * of view) beside time_picker_dropdown (an hour and a minute column), with a
 * footer to jump to now or clear. Replaces <input type="datetime-local">,
 * whose popup the browser draws and no token reaches.
 *
 * The value is the same naive "YYYY-MM-DDTHH:mm" string the native input
 * used, in the site's time zone — server/time.ts converts it, never
 * `new Date(string)` here. Dates show in Thai, Buddhist year, as the rest of
 * the back office does.
 */
const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const MONTHS_SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

type Parts = { y: number; m: number; d: number; hh: number; mm: number };
const pad = (n: number) => String(n).padStart(2, "0");

function parse(value: string | null | undefined): Parts | null {
  const hit = value?.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!hit) return null;
  const [y, m, d, hh, mm] = hit.slice(1, 6).map(Number) as [number, number, number, number, number];
  return { y, m: m - 1, d, hh, mm };
}
const format = (p: Parts) => `${p.y}-${pad(p.m + 1)}-${pad(p.d)}T${pad(p.hh)}:${pad(p.mm)}`;
const display = (p: Parts) => `${p.d} ${MONTHS_SHORT[p.m]} ${p.y + 543} · ${pad(p.hh)}:${pad(p.mm)} น.`;
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

export function DateTimePicker({
  value,
  onChange,
  now,
  id,
  label,
  placeholder = "เลือกวันและเวลา",
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  /** "now" in the site's zone, same format — for "today" and the ตอนนี้ button. */
  now: string;
  id?: string;
  label?: string;
  placeholder?: string;
}) {
  const current = parse(value);
  const today = parse(now);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const base = current ?? today ?? { y: 2026, m: 0 };
    return { y: base.y, m: base.m };
  });
  const root = useRef<HTMLDivElement>(null);
  const hourCol = useRef<HTMLDivElement>(null);
  const minuteCol = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const esc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    // Bring the chosen hour and minute into view.
    hourCol.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "center" });
    minuteCol.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "center" });
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const set = (patch: Partial<Parts>) => {
    const base = current ?? { ...(today ?? { y: view.y, m: view.m, d: 1, hh: 9, mm: 0 }), hh: 9, mm: 0 };
    const next = { ...base, ...patch };
    next.d = Math.min(next.d, daysIn(next.y, next.m));
    onChange(format(next));
  };

  // Six weeks starting on the Sunday on or before the 1st.
  const first = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const cells = Array.from({ length: 42 }, (_, i) => {
    const date = new Date(Date.UTC(view.y, view.m, 1 - first + i));
    return { y: date.getUTCFullYear(), m: date.getUTCMonth(), d: date.getUTCDate() };
  });
  const same = (a: { y: number; m: number; d: number } | null, b: { y: number; m: number; d: number }) =>
    Boolean(a && a.y === b.y && a.m === b.m && a.d === b.d);
  const shift = (by: number) => {
    const date = new Date(Date.UTC(view.y, view.m + by, 1));
    setView({ y: date.getUTCFullYear(), m: date.getUTCMonth() });
  };
  // A minute not on the 5-minute grid (typed elsewhere) still shows as chosen.
  const minutes = current && !MINUTES.includes(current.mm) ? [...MINUTES, current.mm].sort((a, b) => a - b) : MINUTES;

  return (
    <div ref={root} className={`dtp${open ? " open" : ""}`}>
      <button
        id={id}
        type="button"
        className="dtp-field"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        onClick={() => {
          if (!open && current) setView({ y: current.y, m: current.m });
          setOpen(!open);
        }}
      >
        <span className={current ? "dtp-value" : "dtp-value placeholder"}>{current ? display(current) : placeholder}</span>
        {current && (
          <span
            role="button"
            tabIndex={0}
            className="dtp-clear"
            aria-label="ล้างวันที่"
            onClick={(event) => {
              event.stopPropagation();
              onChange(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                event.stopPropagation();
                onChange(null);
              }
            }}
          />
        )}
        <span className="dtp-icon" aria-hidden />
      </button>

      {open && (
        <div className="dtp-panel" role="dialog" aria-label="เลือกวันและเวลา">
          <div className="dtp-date">
            <div className="dtp-head">
              <button type="button" className="tool" aria-label="เดือนก่อน" onClick={() => shift(-1)}>
                <span className="tool-icon" style={{ ["--glyph" as string]: "url(/brand/ic/caret-left.svg)" }} />
              </button>
              <strong>
                {MONTHS[view.m]} {view.y + 543}
              </strong>
              <button type="button" className="tool" aria-label="เดือนถัดไป" onClick={() => shift(1)}>
                <span className="tool-icon" style={{ ["--glyph" as string]: "url(/brand/ic/caret-right.svg)" }} />
              </button>
            </div>
            <div className="dtp-grid" role="grid">
              {WEEKDAYS.map((day) => (
                <span key={day} className="dtp-weekday" role="columnheader">
                  {day}
                </span>
              ))}
              {cells.map((cell) => {
                const inView = cell.m === view.m;
                return (
                  <button
                    key={`${cell.y}-${cell.m}-${cell.d}`}
                    type="button"
                    role="gridcell"
                    className={`dtp-day${inView ? "" : " off"}${same(today, cell) ? " today" : ""}`}
                    aria-selected={same(current, cell)}
                    aria-label={`${cell.d} ${MONTHS[cell.m]} ${cell.y + 543}`}
                    onClick={() => {
                      set({ y: cell.y, m: cell.m, d: cell.d });
                      if (!inView) setView({ y: cell.y, m: cell.m });
                    }}
                  >
                    {cell.d}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="dtp-time">
            <div className="dtp-time-head">เวลา</div>
            <div className="dtp-cols">
              <div ref={hourCol} className="dtp-col" role="listbox" aria-label="ชั่วโมง">
                {HOURS.map((h) => (
                  <button key={h} type="button" role="option" aria-selected={current?.hh === h} onClick={() => set({ hh: h })}>
                    {pad(h)}
                  </button>
                ))}
              </div>
              <div ref={minuteCol} className="dtp-col" role="listbox" aria-label="นาที">
                {minutes.map((m) => (
                  <button key={m} type="button" role="option" aria-selected={current?.mm === m} onClick={() => set({ mm: m })}>
                    {pad(m)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="dtp-foot">
            <button type="button" className="chip-clear" onClick={() => onChange(null)}>
              ล้าง
            </button>
            <button
              type="button"
              className="chip-clear"
              onClick={() => {
                if (!today) return;
                onChange(format(today));
                setView({ y: today.y, m: today.m });
              }}
            >
              ตอนนี้
            </button>
            <button type="button" className="primary dtp-done" onClick={() => setOpen(false)}>
              เสร็จ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
