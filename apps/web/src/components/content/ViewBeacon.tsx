"use client";

import { useEffect } from "react";

/**
 * Counts this visit to a post, once per browser tab session: reloading the
 * page or coming back to it in the same tab does not count again. Renders
 * nothing. The count shown on the page is the one from before this visit.
 */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked (private mode, sandbox): count anyway.
    }
    void fetch(`/api/views/${encodeURIComponent(slug)}`, { method: "POST", keepalive: true }).catch(() => {});
  }, [slug]);
  return null;
}
