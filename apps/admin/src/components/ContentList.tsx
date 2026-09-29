"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CategoryTag, sectionKey } from "./CategoryTag";
import { CreateMenu, FilterMenu, type CreateTarget } from "./Menus";
import { formatLabel } from "@/lib/labels";
import { rowClick } from "@/lib/row-link";
import { StatusTag } from "./StatusTag";
import { HistoryModal } from "./HistoryModal";

/**
 * The rows of one category tab, filtered in place.
 *
 * One toolbar row: search, then a dropdown filter per group (สถานะ, Format,
 * and หมวดย่อย inside a section), then "+ สร้างเนื้อหา" with its section menu.
 * Several values per filter: within a group they are OR (Draft or Published),
 * across groups AND (Draft, in AI). The values are built from the rows
 * themselves — a group with one value is not offered — and each shows how
 * many rows it would give with the other groups' choices applied. Search
 * narrows as you type. The choices are kept in the URL (replaceState),
 * so a filtered view survives a reload and can be shared.
 */
export type ContentRow = {
  id: string;
  slug: string;
  title: string | null;
  format: string;
  status: "draft" | "published" | "archived";
  scheduled: boolean;
  section: string;
  sectionLabel: string;
  subLabel: string | null;
  publish: string;
  views: number;
  cover: string | null;
};

type Group = "status" | "sub" | "format";
type Choices = Record<Group, string[]>;

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  scheduled: "ตั้งเวลาแล้ว",
  archived: "Archived",
};
const STATUS_ORDER = ["published", "scheduled", "draft", "archived"];

/** The value a row has in a group. "scheduled" is its own status here: published, not yet live. */
function valueOf(row: ContentRow, group: Group): string {
  if (group === "status") return row.scheduled ? "scheduled" : row.status;
  if (group === "sub") return row.subLabel ?? "—";
  return row.format;
}

const EMPTY: Choices = { status: [], sub: [], format: [] };

function readUrl(): { choices: Choices; q: string } {
  const params = new URLSearchParams(window.location.search);
  const list = (key: string) => (params.get(key) ?? "").split(",").filter(Boolean);
  return { choices: { status: list("status"), sub: list("sub"), format: list("format") }, q: params.get("q") ?? "" };
}

export function ContentList({
  rows,
  inSection,
  targets,
  current,
}: {
  rows: ContentRow[];
  inSection: boolean;
  /** Sections a new post can be created in. */
  targets: CreateTarget[];
  /** The section tab being shown, if any. */
  current?: string;
}) {
  const router = useRouter();
  const [choices, setChoices] = useState<Choices>(EMPTY);
  const [q, setQ] = useState("");

  // Start from the URL once mounted (the server renders the unfiltered list).
  useEffect(() => {
    const initial = readUrl();
    setChoices(initial.choices);
    setQ(initial.q);
  }, []);

  // Keep the URL in step, without a navigation.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    for (const group of ["status", "sub", "format"] as Group[]) {
      if (choices[group].length) params.set(group, choices[group].join(","));
      else params.delete(group);
    }
    if (q.trim()) params.set("q", q.trim());
    else params.delete("q");
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, [choices, q]);

  const needle = q.trim().toLocaleLowerCase();
  const matchesSearch = (row: ContentRow) =>
    !needle || (row.title ?? "").toLocaleLowerCase().includes(needle) || row.slug.includes(needle);
  const matches = (row: ContentRow, skip?: Group) =>
    matchesSearch(row) &&
    (["status", "sub", "format"] as Group[]).every(
      (group) => group === skip || !choices[group].length || choices[group].includes(valueOf(row, group)),
    );

  const groups = useMemo(() => {
    const build = (group: Group, order?: string[]) => {
      const values = [...new Set(rows.map((row) => valueOf(row, group)))];
      if (order) values.sort((a, b) => order.indexOf(a) - order.indexOf(b));
      else values.sort((a, b) => a.localeCompare(b, "th"));
      return values;
    };
    const list: { group: Group; label: string; values: string[] }[] = [
      { group: "status", label: "สถานะ", values: build("status", STATUS_ORDER) },
      { group: "sub", label: "หมวดย่อย", values: build("sub") },
      { group: "format", label: "รูปแบบ", values: build("format") },
    ];
    // A group with a single value filters nothing; the sub group only makes sense inside a section.
    return list.filter((g) => g.values.length > 1 && (g.group !== "sub" || inSection));
  }, [rows, inSection]);

  const shown = rows.filter((row) => matches(row));
  const active = choices.status.length + choices.sub.length + choices.format.length > 0 || needle !== "";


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
            onChange={(picked) => setChoices((currentChoices) => ({ ...currentChoices, [group]: picked }))}
            options={values.map((value) => ({
              value,
              label: group === "status" ? STATUS_LABEL[value] ?? value : group === "format" ? formatLabel(value) : value,
              count: rows.filter((row) => valueOf(row, group) === value && matches(row, group)).length,
            }))}
          />
        ))}
        {active && (
          <button
            type="button"
            className="chip-clear"
            onClick={() => {
              setChoices(EMPTY);
              setQ("");
            }}
          >
            ล้างทั้งหมด
          </button>
        )}
        <div className="toolbar-end">
          <HistoryModal section={current} />
          <CreateMenu targets={targets} current={current} />
        </div>
      </div>

      {/* The tabs already show the totals; this line is for screen readers only, so a filter change is announced. */}
      <p className="sr-only" aria-live="polite">
        แสดง {shown.length} จาก {rows.length} รายการ
      </p>

      {shown.length === 0 ? (
        <p className="empty">ไม่พบโพสต์ที่ตรงกับตัวกรอง</p>
      ) : (
        <div className="table-wrap">
          <table className="ds-table">
            <thead>
              <tr>
                <th>{inSection ? "หมวดย่อย" : "หมวด"}</th>
                <th>เนื้อหา</th>
                <th>รูปแบบ</th>
                <th>สถานะ</th>
                <th>เผยแพร่</th>
                <th className="num">ยอดวิว</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr
                  key={row.id}
                  data-section={sectionKey(row.section)}
                  className="row-link"
                  onClick={rowClick(`/posts/${row.id}`, router.push)}
                >
                  <td className="col-cat">
                    {/* Inside a section the section is already known: show the chip under it. */}
                    {inSection ? (
                      <CategoryTag section={row.section} label={row.subLabel ?? row.sectionLabel} />
                    ) : (
                      <CategoryTag section={row.section} label={row.sectionLabel} sub={row.subLabel} />
                    )}
                  </td>
                  <td className="col-title">
                    <div className="post-cell">
                      {row.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element -- a thumbnail from the media store
                        <img src={row.cover} alt="" className="post-thumb" loading="lazy" />
                      ) : (
                        <span className="post-thumb empty" aria-hidden />
                      )}
                      <div className="post-cell-text">
                        <Link href={`/posts/${row.id}`}>{row.title ?? row.slug}</Link>
                        <div className="cell-meta">
                          <span className="meta-key">slug</span> {row.slug}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="format-tag" data-format={row.format}>
                      {formatLabel(row.format)}
                    </span>
                  </td>
                  <td>
                    <StatusTag status={row.status} scheduled={row.scheduled} />
                  </td>
                  <td className="col-date">
                    <DateTime value={row.publish} />
                  </td>
                  <td className="num">{row.views.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/** "3 ส.ค. 2569 12:00" as two lines — the date, then the time — never broken inside either. */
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
