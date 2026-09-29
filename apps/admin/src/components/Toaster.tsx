"use client";

import { useEffect, useState } from "react";
import { TOAST_EVENT, type Toast } from "@/lib/toast";
import { Alert } from "./Alert";

/** The corner stack for notify(): DS alerts, newest at the bottom, three at most. */
export function Toaster() {
  const [toasts, setToasts] = useState<(Toast & { id: number })[]>([]);

  useEffect(() => {
    let seq = 0;
    const add = (event: Event) => {
      const toast = (event as CustomEvent<Toast>).detail;
      const id = ++seq;
      setToasts((list) => [...list.slice(-2), { ...toast, id }]);
      if (toast.type === "success" || toast.type === "info") {
        setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000);
      }
    };
    window.addEventListener(TOAST_EVENT, add);
    return () => window.removeEventListener(TOAST_EVENT, add);
  }, []);

  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((toast) => (
        <Alert
          key={toast.id}
          type={toast.type}
          title={toast.title}
          onClose={() => setToasts((list) => list.filter((t) => t.id !== toast.id))}
        >
          {toast.body}
        </Alert>
      ))}
    </div>
  );
}
