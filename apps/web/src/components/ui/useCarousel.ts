"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Native scroll-snap carousel: the browser handles swipe/trackpad/keyboard,
 * this hook only reports how many "pages" fit and which one is in view, and
 * scrolls to a page when a dot or arrow is used.
 */
export function useCarousel<T extends HTMLElement = HTMLUListElement>() {
  const ref = useRef<T>(null);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(0);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // A "page" is ~80% of the viewport, so a track that overflows by any
    // meaningful amount gets a second page (Figma shows the next card peeking).
    const max = el.scrollWidth - el.clientWidth;
    const count = max <= 8 ? 1 : Math.ceil(max / (el.clientWidth * 0.8)) + 1;
    setPages(count);
    setPage(max <= 0 ? 0 : Math.round((el.scrollLeft / max) * (count - 1)));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure]);

  const goTo = useCallback(
    (index: number) => {
      const el = ref.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      el.scrollTo({ left: pages > 1 ? (max * index) / (pages - 1) : 0, behavior: "smooth" });
    },
    [pages],
  );

  const next = useCallback(() => goTo(Math.min(page + 1, pages - 1)), [goTo, page, pages]);

  return { ref, pages, page, goTo, next };
}
