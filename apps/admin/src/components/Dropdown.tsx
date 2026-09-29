"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

/**
 * DS "Outline dropdown — single select": the field (outline_dropdown_single_select),
 * the panel it opens (select_menu) and its rows (list_select), in place of a
 * native <select>, whose popup the browser draws and no token can reach.
 *
 * Behaves like a select: a button with role="combobox" opening a listbox.
 * Keyboard: ↑/↓ (or Alt+↓) opens and moves, Home/End, Enter/Space picks,
 * Esc/Tab closes, typing jumps to the first option that starts with that
 * letter. The panel opens upwards when there is no room below.
 *
 * Controlled (`value` + `onChange`) or not (`defaultValue`); with `name` it
 * also writes a hidden input, so it works inside a plain GET <form>.
 */
export type DropdownOption = { value: string; label: string; disabled?: boolean };

export function Dropdown({
  options,
  value,
  defaultValue,
  onChange,
  name,
  id,
  label,
  placeholder = "— เลือก —",
  disabled = false,
}: {
  options: DropdownOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  /** Pairs with a <label htmlFor>. */
  id?: string;
  /** Accessible name when there is no <label htmlFor> pointing here. */
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [upward, setUpward] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = options.find((option) => option.value === current);

  const pick = (option: DropdownOption) => {
    if (option.disabled) return;
    if (value === undefined) setInner(option.value);
    onChange?.(option.value);
    setOpen(false);
    button.current?.focus();
  };

  const openAt = (index?: number) => {
    const at = index ?? Math.max(0, options.findIndex((option) => option.value === current));
    setActive(at);
    setOpen(true);
  };

  // Close on a click anywhere else.
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  // Room below? If not, open upwards. Measured before paint, so it never flickers.
  useLayoutEffect(() => {
    if (!open || !button.current || !list.current) return;
    const field = button.current.getBoundingClientRect();
    const below = window.innerHeight - field.bottom;
    setUpward(below < list.current.offsetHeight + 12 && field.top > below);
  }, [open]);

  // Keep the active row in view.
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const move = (from: number, step: number) => {
    for (let i = 1; i <= options.length; i++) {
      const at = (from + step * i + options.length) % options.length;
      if (!options[at]?.disabled) return at;
    }
    return from;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (disabled) return;
    const key = event.key;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        event.preventDefault();
        openAt();
      }
      return;
    }
    if (key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (key === "Tab") {
      setOpen(false);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      setActive((at) => move(at, key === "ArrowDown" ? 1 : -1));
    } else if (key === "Home" || key === "End") {
      event.preventDefault();
      setActive(key === "Home" ? move(-1, 1) : move(options.length, -1));
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      const option = options[active];
      if (option) pick(option);
    } else if (key.length === 1) {
      const letter = key.toLocaleLowerCase();
      const at = options.findIndex(
        (option, i) => i > active && !option.disabled && option.label.toLocaleLowerCase().startsWith(letter),
      );
      const wrap = options.findIndex((option) => !option.disabled && option.label.toLocaleLowerCase().startsWith(letter));
      if (at >= 0 || wrap >= 0) setActive(at >= 0 ? at : wrap);
    }
  };

  return (
    <div ref={root} className={`dropdown${open ? " open" : ""}${upward ? " up" : ""}`}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label={label}
        disabled={disabled}
        className="dropdown-field"
        onClick={() => (open ? setOpen(false) : openAt())}
        onKeyDown={onKeyDown}
      >
        <span className={selected ? "dropdown-value" : "dropdown-value placeholder"}>
          {selected?.label ?? placeholder}
        </span>
        <span className="dropdown-caret" aria-hidden />
      </button>
      {open && (
        <ul ref={list} id={listId} role="listbox" className="dropdown-menu" tabIndex={-1}>
          {options.map((option, i) => (
            <li
              key={option.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={option.value === current}
              aria-disabled={option.disabled || undefined}
              className={i === active ? "active" : undefined}
              onPointerEnter={() => !option.disabled && setActive(i)}
              // Keep focus on the field: a mousedown would blur it first.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => pick(option)}
            >
              <span>{option.label}</span>
              {option.value === current && <span className="dropdown-check" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
