"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "ใส่ลิงก์" for the text editor: a small DS modal instead of the browser's
 * prompt(). The address is checked as it is typed against what the schema
 * accepts (https://, mailto: or a site path) and the message sits under the
 * field. Enter inserts, Esc or ✕ cancels.
 */
const VALID = /^(https:\/\/\S+|mailto:\S+|\/\S*)$/;

export function LinkDialog({ onSubmit, onClose }: { onSubmit: (href: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [href, setHref] = useState("");
  const [touched, setTouched] = useState(false);
  // Everything behind a modal <dialog> is inert, so the editor cannot take the
  // link while this is open: remember it, close, then hand it over.
  const chosen = useRef<string | null>(null);
  const value = href.trim();
  const error = !value ? "ใส่ลิงก์ก่อน" : !VALID.test(value) ? "ลิงก์ต้องขึ้นต้นด้วย https:// mailto: หรือ /" : "";

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="small-modal"
      aria-labelledby="link-title"
      onClose={() => {
        if (chosen.current) onSubmit(chosen.current);
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close();
      }}
    >
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault();
          setTouched(true);
          if (error) return;
          chosen.current = value;
          dialog.current?.close();
        }}
      >
        <header className="small-modal-head">
          <h2 id="link-title">ใส่ลิงก์</h2>
          <button type="button" className="alert-close" aria-label="ปิด" onClick={() => dialog.current?.close()}>
            <span aria-hidden />
          </button>
        </header>
        <label htmlFor="link-href">ลิงก์</label>
        <input
          id="link-href"
          autoFocus
          value={href}
          onChange={(event) => setHref(event.target.value)}
          onBlur={() => setTouched(true)}
          placeholder="https://… หรือ /discover/…"
          aria-invalid={touched && Boolean(error)}
          aria-describedby="link-help"
        />
        <p id="link-help" className={touched && error ? "error" : "muted"}>
          {touched && error ? error : "ลิงก์ภายนอกขึ้นต้นด้วย https:// · อีเมลใช้ mailto: · หน้าในเว็บใช้ /"}
        </p>
        <div className="small-modal-actions">
          <button type="button" onClick={() => dialog.current?.close()}>
            ยกเลิก
          </button>
          <button type="submit" className="primary">
            ใส่ลิงก์
          </button>
        </div>
      </form>
    </dialog>
  );
}
