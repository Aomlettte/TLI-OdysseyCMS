"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

/**
 * DS Alert (TLI Component Library, node 5550:47687): info, warning, error,
 * success. Icon, optional title (label_m_strong), description (description_s),
 * an optional close button (icon_button ghost S) and an optional action
 * (tertiary button S) — all coloured by the alert_* tokens.
 *
 * Errors and warnings are announced at once (role="alert"); info and success
 * politely (role="status"). Closing is local unless `onClose` is given, so a
 * parent can also clear the state that showed it; `closeMode="parent"` leaves
 * the unmounting to that parent too (the Toaster animates it out first).
 *
 * `countdown` (ms) closes it on its own: a strip along the bottom drains in
 * the alert's icon colour, and stops while the pointer or keyboard focus is
 * on the alert, so nobody loses a message they are still reading.
 */
export type AlertType = "info" | "warning" | "error" | "success";

export function Alert({
  type = "info",
  title,
  children,
  onClose,
  closable = true,
  action,
  countdown,
  closeMode = "local",
  className = "",
}: {
  type?: AlertType;
  title?: ReactNode;
  children?: ReactNode;
  onClose?: () => void;
  closable?: boolean;
  action?: { label: string; onClick?: () => void; href?: string };
  countdown?: number;
  closeMode?: "local" | "parent";
  className?: string;
}) {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  const close = () => {
    if (closeMode === "local") setOpen(false);
    onClose?.();
  };

  return (
    <div
      className={`alert ${className}`}
      data-type={type}
      role={type === "error" || type === "warning" ? "alert" : "status"}
    >
      <div className="alert-top">
        <span className="alert-icon-frame" aria-hidden>
          <span className="alert-icon" />
        </span>
        <div className="alert-content">
          {title && <p className="alert-title">{title}</p>}
          {children && <div className="alert-desc">{children}</div>}
        </div>
        {closable && (
          <button type="button" className="alert-close" aria-label="ปิดข้อความ" onClick={close}>
            <span aria-hidden />
          </button>
        )}
      </div>
      {action && (
        <div className="alert-actions">
          {action.href ? (
            <Link href={action.href} className="alert-action">
              {action.label}
            </Link>
          ) : (
            <button type="button" className="alert-action" onClick={action.onClick}>
              {action.label}
            </button>
          )}
        </div>
      )}
      {countdown ? (
        <span
          className="alert-countdown"
          style={{ ["--alert-countdown" as string]: `${countdown}ms` }}
          onAnimationEnd={close}
          aria-hidden
        />
      ) : null}
    </div>
  );
}
