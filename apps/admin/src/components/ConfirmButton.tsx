"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A button that asks before it acts — a DS modal instead of window.confirm(),
 * for destructive actions (delete). The trigger is a danger text button (DS
 * tertiary_button); the confirm button in the modal is the solid danger one,
 * and the safe choice (ยกเลิก) has the focus when it opens.
 */
export function ConfirmButton({
  children,
  title,
  message,
  confirmLabel = "ลบ",
  onConfirm,
  className = "danger text",
  disabled,
}: {
  children: ReactNode;
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  className?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    cancel.current?.focus();
  }, [open]);

  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <dialog
          ref={dialog}
          className="small-modal"
          role="alertdialog"
          aria-labelledby="confirm-title"
          onClose={() => setOpen(false)}
          onClick={(event) => {
            if (event.target === dialog.current) dialog.current?.close();
          }}
        >
          <header className="small-modal-head">
            <h2 id="confirm-title">{title}</h2>
          </header>
          {message && <div className="muted">{message}</div>}
          <div className="small-modal-actions">
            <button ref={cancel} type="button" onClick={() => dialog.current?.close()}>
              ยกเลิก
            </button>
            <button
              type="button"
              className="danger solid"
              onClick={() => {
                dialog.current?.close();
                onConfirm();
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
