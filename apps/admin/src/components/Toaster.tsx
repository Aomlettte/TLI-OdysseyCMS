"use client";

import { useEffect, useState } from "react";
import { TOAST_DURATION, TOAST_EVENT, type Toast } from "@/lib/toast";
import { Alert } from "./Alert";

type Shown = Toast & { id: number; leaving?: boolean };

/**
 * The corner stack for notify(): DS alerts at the top right, newest on top,
 * three at most. Each counts down on its own (Alert `countdown`), pausing
 * while hovered or focused, and slides out before it is removed.
 */
export function Toaster() {
  const [toasts, setToasts] = useState<Shown[]>([]);

  useEffect(() => {
    let seq = 0;
    const add = (event: Event) => {
      const toast = (event as CustomEvent<Toast>).detail;
      setToasts((list) => [{ ...toast, id: ++seq }, ...list.slice(0, 2)]);
    };
    window.addEventListener(TOAST_EVENT, add);
    return () => window.removeEventListener(TOAST_EVENT, add);
  }, []);

  const leave = (id: number) => setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  const remove = (id: number) => setToasts((list) => list.filter((t) => t.id !== id));

  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((toast) => {
        const duration = toast.duration === undefined ? TOAST_DURATION[toast.type] : toast.duration;
        return (
          <div
            key={toast.id}
            className={`toast${toast.leaving ? " leaving" : ""}`}
            onAnimationEnd={(event) => {
              if (toast.leaving && event.target === event.currentTarget) remove(toast.id);
            }}
          >
            <Alert
              type={toast.type}
              title={toast.title}
              action={toast.action}
              countdown={duration ?? undefined}
              closeMode="parent"
              onClose={() => leave(toast.id)}
            >
              {toast.body}
            </Alert>
          </div>
        );
      })}
    </div>
  );
}
