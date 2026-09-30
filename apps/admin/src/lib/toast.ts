import type { ReactNode } from "react";

/**
 * Back-office notices: `notify()` from anywhere on the client, Toaster (mounted
 * once in the admin layout) shows them as DS alerts in the top corner.
 *
 * Each one counts down and closes itself — success and info after 5 s, a
 * warning after 8 s. An error stays until it is closed, unless `duration` says
 * otherwise: it usually asks the editor to do something. `duration: null`
 * keeps any toast open.
 */
export type Toast = {
  type: "info" | "success" | "warning" | "error";
  title: string;
  body?: ReactNode;
  action?: { label: string; onClick?: () => void; href?: string };
  duration?: number | null;
};

export const TOAST_EVENT = "admin-toast";

export const TOAST_DURATION: Record<Toast["type"], number | null> = {
  success: 5000,
  info: 5000,
  warning: 8000,
  error: null,
};

export function notify(toast: Toast): void {
  window.dispatchEvent(new CustomEvent<Toast>(TOAST_EVENT, { detail: toast }));
}
