"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loading } from "@/components/ui/Loading";
import { useLocale, useT } from "@/i18n/LocaleProvider";

/**
 * A section listing that keeps loading as you scroll: the page renders the
 * first PAGE_SIZE items, and when the end of the list comes within reach the
 * next page is fetched from /api/sections/<section> and appended, with the DS
 * loading in its place meanwhile. Items already shown are skipped, since a
 * post published in between shifts every page by one.
 */
type Page = { posts: unknown[]; clips: unknown[]; cards: unknown[]; page: number; totalPages: number };

export function useInfinitePages<T>({
  section,
  chip,
  page,
  totalPages,
  initial,
  pick,
  keyOf,
}: {
  section: string;
  chip: string | null;
  page: number;
  totalPages: number;
  initial: T[];
  pick: (page: Page) => T[];
  keyOf: (item: T) => string;
}) {
  const [items, setItems] = useState(initial);
  const [loaded, setLoaded] = useState(page);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const busy = useRef(false);
  const locale = useLocale();
  const done = loaded >= totalPages;

  const loadMore = useCallback(async () => {
    if (busy.current || done) return;
    busy.current = true;
    setState("loading");
    try {
      const query = new URLSearchParams({ page: String(loaded + 1), locale, ...(chip ? { chip } : {}) });
      const response = await fetch(`/api/sections/${section}?${query}`);
      if (!response.ok) throw new Error(String(response.status));
      const next = (await response.json()) as Page;
      setItems((current) => {
        const seen = new Set(current.map(keyOf));
        return [...current, ...pick(next).filter((item) => !seen.has(keyOf(item)))];
      });
      setLoaded(next.page);
      setState("idle");
    } catch {
      setState("error");
    } finally {
      busy.current = false;
    }
  }, [done, loaded, chip, section, locale, pick, keyOf]);

  return { items, loadMore, state, done };
}

/** Sits after the list: loads the next page as it nears the viewport. */
export function LoadMore({
  loadMore,
  state,
  done,
}: {
  loadMore: () => void;
  state: "idle" | "loading" | "error";
  done: boolean;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const t = useT();

  useEffect(() => {
    const element = sentinel.current;
    if (!element || done || state !== "idle") return;
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && loadMore(),
      { rootMargin: "600px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [loadMore, state, done]);

  if (done) return null;
  return (
    <div ref={sentinel} className="mt-(--space-32) flex min-h-11 justify-center" aria-live="polite">
      {state === "loading" && <Loading label={t.loadingMore} />}
      {state === "error" && (
        <button
          type="button"
          onClick={loadMore}
          className="type-body-m text-link hover:text-link-hover hover:underline active:text-link-press"
        >
          {t.loadFailed}
        </button>
      )}
    </div>
  );
}
