import type { ReactNode } from "react";

/**
 * Back-office notices: `notify()` from anywhere on the client, Toaster (mounted
 * once in the admin layout) shows them as DS alerts in the corner. Success and
 * info fade on their own; warnings and errors stay until closed.
 */
export type Toast = { type: "info" | "success" | "warning" | "error"; title: string; body?: ReactNode };

export const TOAST_EVENT = "admin-toast";

export function notify(toast: Toast): void {
  window.dispatchEvent(new CustomEvent<Toast>(TOAST_EVENT, { detail: toast }));
}
