"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CategoryIcon, sectionKey } from "./CategoryTag";

/**
 * Popover menus for the content toolbar, on the same DS select_menu /
 * list_select styling as Dropdown: a button that opens a panel, closed by a
 * click elsewhere, Esc (focus returns to the button) or Tab.
 */
function usePopover() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return { open, setOpen, root, button };
}

export type FilterOption = { value: string; label: string; count: number };

/**
 * A filter as a dropdown: several values at once (checkboxes), each with how
 * many rows it would give. The button shows how many are picked.
 */
export function FilterMenu({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: FilterOption[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const { open, setOpen, root, button } = usePopover();
  const toggle = (value: string) =>
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);

  return (
    <div ref={root} className={`dropdown menu${open ? " open" : ""}`}>
      <button
        ref={button}
        type="button"
        className={`dropdown-field filter-field${selected.length ? " has-value" : ""}`}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="dropdown-value">{label}</span>
        {selected.length > 0 && <span className="filter-badge">{selected.length}</span>}
        <span className="dropdown-caret" aria-hidden />
      </button>
      {open && (
        <div className="dropdown-menu menu-panel" role="group" aria-label={label}>
          {options.map((option) => {
            const on = selected.includes(option.value);
            return (
              <label key={option.value} className={`menu-check${!on && option.count === 0 ? " is-empty" : ""}`}>
                <input type="checkbox" checked={on} onChange={() => toggle(option.value)} />
                <span className="menu-check-label">{option.label}</span>
                <span className="chip-count">{option.count}</span>
              </label>
            );
          })}
          {selected.length > 0 && (
            <button type="button" className="menu-clear" onClick={() => onChange([])}>
              ล้าง{label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export type CreateTarget = { slug: string; label: string };

/** "+ สร้างเนื้อหา": pick the section, land on a new post already in it. */
export function CreateMenu({ targets, current }: { targets: CreateTarget[]; current?: string }) {
  const { open, setOpen, root, button } = usePopover();
  // The tab you are on comes first.
  const ordered = current
    ? [...targets.filter((t) => t.slug === current), ...targets.filter((t) => t.slug !== current)]
    : targets;

  return (
    <div ref={root} className={`dropdown menu create-menu${open ? " open" : ""}`}>
      <button
        ref={button}
        type="button"
        className="primary"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        + สร้างเนื้อหา
        <span className="dropdown-caret on-primary" aria-hidden />
      </button>
      {open && (
        <div className="dropdown-menu menu-panel align-end" role="menu">
          <p className="menu-heading">สร้างในหมวด</p>
          {ordered.map((target) => (
            <MenuLink key={target.slug} href={`/posts/new?section=${target.slug}`} onPick={() => setOpen(false)}>
              <span className="menu-icon" data-section={sectionKey(target.slug)}>
                <CategoryIcon section={target.slug} />
              </span>
              <span className="menu-check-label">{target.label}</span>
              {target.slug === current && <span className="menu-here">หมวดนี้</span>}
            </MenuLink>
          ))}
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, onPick, children }: { href: string; onPick: () => void; children: ReactNode }) {
  return (
    <Link href={href} role="menuitem" className="menu-link" onClick={onPick}>
      {children}
    </Link>
  );
}
