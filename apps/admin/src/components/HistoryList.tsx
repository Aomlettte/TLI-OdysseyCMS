"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { rowClick } from "@/lib/row-link";
import { CategoryTag } from "./CategoryTag";
import { Dropdown } from "./Dropdown";
import { FilterMenu } from "./Menus";
import { StatusTag } from "./StatusTag";

/**
 * Post history: every create, edit and status change, newest first, with the
 * same toolbar as the content list — search, then dropdown filters (several
 * values each; OR within a filter, AND across), plus a time range.
 */
export type HistoryItem = {
  id: string;
  ts: number;
  when: string;
  kind: string;
  actor: string | null;
  postId: string;
  title: string | null;
  slug: string | null;
  statusAfter: string | null;
  section: string | null;
  sectionLabel: string | null;
  gone: boolean;
};

export const KIND_LABEL: Record<string, string> = {
  create: "สร้างโพสต์",
  update: "แก้ไข",
  publish: "เผยแพร่",
  unpublish: "เลิกเผยแพร่",
  archive: "เก็บถาวร",
  delete: "ลบ",
  restore: "กู้คืน",
};
const KIND_ORDER = Object.keys(KIND_LABEL);

const RANGES = [
  { value: "", label: "ทุกช่วงเวลา" },
  { value: "1", label: "วันนี้" },
  { value: "7", label: "7 วันล่าสุด" },
  { value: "30", label: "30 วันล่าสุด" },
];

type Group = "kind" | "section" | "actor";
const valueOf = (item: HistoryItem, group: Group) =>
  group === "kind" ? item.kind : group === "section" ? item.section ?? "—" : item.actor ?? "ระบบ";

export function HistoryList({ items, initialSection }: { items: HistoryItem[]; initialSection?: string }) {
  const router = useRouter();
  const [choices, setChoices] = useState<Record<Group, string[]>>({
    kind: [],
    section: initialSection ? [initialSection] : [],
    actor: [],
  });
  const [range, setRange] = useState("");
  const [q, setQ] = useState("");
  // "Now" for the range filter, fixed when the page opens.
  const [now] = useState(() => Date.now());

  const needle = q.trim().toLocaleLowerCase();
  const since = range ? now - Number(range) * 86_400_000 : 0;
  const matches = (item: HistoryItem, skip?: Group) =>
    item.ts >= since &&
    (!needle ||
      (item.title ?? "").toLocaleLowerCase().includes(needle) ||
      (item.slug ?? "").includes(needle)) &&
    (["kind", "section", "actor"] as Group[]).every(
      (group) => group === skip || !choices[group].length || choices[group].includes(valueOf(item, group)),
    );

  const labels = useMemo(() => {
    const section = new Map(items.map((item) => [item.section ?? "—", item.sectionLabel ?? "—"]));
    return { section };
  }, [items]);

  const groups: { group: Group; label: string; values: string[] }[] = [
    {
      group: "kind",
      label: "การกระทำ",
      values: KIND_ORDER.filter((kind) => items.some((item) => item.kind === kind)),
    },
    { group: "section", label: "หมวด", values: [...labels.section.keys()] },
    {
      group: "actor",
      label: "ผู้ทำ",
      values: [...new Set(items.map((item) => valueOf(item, "actor")))].sort((a, b) => a.localeCompare(b, "th")),
    },
  ];

  const shown = items.filter((item) => matches(item));
  const active = choices.kind.length + choices.section.length + choices.actor.length > 0 || needle !== "" || range !== "";

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-search">
          <span className="search-icon" aria-hidden />
          <input
            type="search"
            aria-label="ค้นหา"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="ค้นหาหัวข้อ หรือ slug"
          />
        </div>
        {groups.map(({ group, label, values }) => (
          <FilterMenu
            key={group}
            label={label}
            selected={choices[group]}
            onChange={(picked) => setChoices((current) => ({ ...current, [group]: picked }))}
            options={values.map((value) => ({
              value,
              label:
                group === "kind" ? KIND_LABEL[value] ?? value : group === "section" ? labels.section.get(value) ?? value : value,
              count: items.filter((item) => valueOf(item, group) === value && matches(item, group)).length,
            }))}
          />
        ))}
        <div className="range-field">
          <Dropdown label="ช่วงเวลา" value={range} onChange={setRange} options={RANGES} />
        </div>
        {active && (
          <button
            type="button"
            className="chip-clear"
            onClick={() => {
              setChoices({ kind: [], section: [], actor: [] });
              setRange("");
              setQ("");
            }}
          >
            ล้างทั้งหมด
          </button>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        แสดง {shown.length} จาก {items.length} รายการ
      </p>

      {shown.length === 0 ? (
        <p className="empty">ไม่มีประวัติที่ตรงกับตัวกรอง</p>
      ) : (
        <div className="table-wrap">
          <table className="ds-table">
            <thead>
              <tr>
                <th>เวลา</th>
                <th>การกระทำ</th>
                <th>เนื้อหา</th>
                <th>สถานะหลังเปลี่ยน</th>
                <th>ผู้ทำ</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((item) => (
                <tr
                  key={item.id}
                  className={item.gone ? undefined : "row-link"}
                  onClick={item.gone ? undefined : rowClick(`/posts/${item.postId}`, router.push)}
                >
                  <td className="col-date">
                    <DateTime value={item.when} />
                  </td>
                  <td>
                    <span className="kind-tag" data-kind={item.kind}>
                      {KIND_LABEL[item.kind] ?? item.kind}
                    </span>
                  </td>
                  <td className="col-title">
                    <div className="history-post">
                      {item.section && (
                        <CategoryTag section={item.section} label={item.sectionLabel ?? item.section} />
                      )}
                      {item.gone ? (
                        <span className="muted">{item.title ?? item.slug} (ลบแล้ว)</span>
                      ) : (
                        <Link href={`/posts/${item.postId}`}>{item.title ?? item.slug}</Link>
                      )}
                    </div>
                    {item.slug && (
                      <div className="cell-meta">
                        <span className="meta-key">slug</span> {item.slug}
                      </div>
                    )}
                  </td>
                  <td>
                    {item.statusAfter && (
                      <StatusTag status={item.statusAfter} />
                    )}
                  </td>
                  <td className="nowrap">{item.actor ?? <span className="muted">ระบบ</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/** "3 ส.ค. 2569 12:00" as two lines — the date, then the time. */
function DateTime({ value }: { value: string }) {
  const at = value.lastIndexOf(" ");
  if (at < 0) return <>{value}</>;
  return (
    <>
      <span className="nowrap">{value.slice(0, at)}</span>
      <br />
      <span className="nowrap muted">{value.slice(at + 1)}</span>
    </>
  );
}
