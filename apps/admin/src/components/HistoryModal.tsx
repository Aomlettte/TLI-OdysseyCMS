"use client";

import { useEffect, useRef, useState } from "react";
import { postHistoryAction } from "@/server/actions";
import { HistoryList, type HistoryItem } from "./HistoryList";

/**
 * The history button on the content toolbar (icon only) and the modal it
 * opens: the same HistoryList as before, over the list instead of a page of
 * its own. Built on the DS modal tokens and a native <dialog> — Esc, the ✕
 * and a click on the backdrop close it, and focus returns to the button.
 * The rows load when it first opens and again each time it reopens, so it
 * shows what was just saved.
 */
export function HistoryModal({ section }: { section?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<HistoryItem[] | null>(null);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    let live = true;
    setItems(null);
    postHistoryAction().then((rows) => live && setItems(rows));
    return () => {
      live = false;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="icon-button ghost size-l"
        aria-label="ประวัติการแก้ไข"
        title="ประวัติการแก้ไข"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span className="history-icon" aria-hidden />
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="history-modal"
          aria-labelledby="history-title"
          onClose={() => setOpen(false)}
          onClick={(event) => {
            if (event.target === dialog.current) dialog.current?.close();
          }}
        >
          <header className="history-modal-head">
            <h2 id="history-title">ประวัติการแก้ไข</h2>
            <button type="button" className="alert-close" aria-label="ปิด" onClick={() => dialog.current?.close()}>
              <span aria-hidden />
            </button>
          </header>
          <div className="history-modal-body">
            {items === null ? (
              <p className="muted" aria-live="polite">กำลังโหลด…</p>
            ) : (
              <HistoryList items={items} initialSection={section} />
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
