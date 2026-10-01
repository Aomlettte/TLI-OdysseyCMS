"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Media } from "@/lib/content";
import { Icon } from "@/components/ui/Icon";
import { useT } from "@/i18n/LocaleProvider";

/**
 * Figma 170:9316 — the strip of pictures under the article.
 *
 * Five 186×125 thumbnails with 32px between them, an arrow sitting 16px clear
 * of each end, and dots underneath. The arrows are outside the row, not over
 * it, so nothing is ever hidden behind them.
 *
 * It scrolls rather than transforms: the row is a scroll container with snap
 * points, so a trackpad swipe and the arrow buttons do the same thing and every
 * picture stays reachable with a keyboard. How many fit is decided by CSS, and
 * the number of pages is measured from the result — a phone showing two at a
 * time gets the right number of dots without the component being told.
 */
/**
 * Measure before paint, not after: a plain effect draws the first frame with
 * `pages === 1`, so the arrows and dots appear a moment later and shove the row
 * sideways. There is nothing to measure while rendering on the server.
 */
const useMeasureEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function PostGallery({ items }: { items: Media[] }) {
  const t = useT();
  const track = useRef<HTMLUListElement>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);

  /**
   * A page is the visible width *plus one gap*.
   *
   * The items tile the track exactly — five of them and four gaps fill it — but
   * the row also carries the gap that follows the last item on each page. Paging
   * by the visible width alone would leave those gaps over and invent a final,
   * nearly empty page.
   */
  const step = (row: HTMLElement) =>
    row.clientWidth + parseFloat(getComputedStyle(row).columnGap || "0");

  const measure = useCallback(() => {
    const row = track.current;
    if (!row) return;
    const size = step(row);
    const maxScroll = Math.max(0, row.scrollWidth - row.clientWidth);
    // `- 1` absorbs the sub-pixel remainder a fractional layout leaves behind.
    setPages(Math.max(1, Math.ceil((maxScroll - 1) / size) + 1));
    setPage(Math.round(row.scrollLeft / size));
  }, []);

  useMeasureEffect(() => {
    measure();
    const row = track.current;
    if (!row || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [measure, items.length]);

  if (items.length === 0) return null;

  function go(next: number) {
    const row = track.current;
    if (!row) return;
    const clamped = Math.min(Math.max(next, 0), pages - 1);
    row.scrollTo({ left: clamped * step(row), behavior: "smooth" });
    setPage(clamped);
  }

  const multiPage = pages > 1;

  return (
    <div className="flex flex-col items-center gap-(--space-24)">
      <div className="flex w-full items-center gap-(--space-16)">
        {multiPage && <Arrow side="left" disabled={page === 0} onClick={() => go(page - 1)} />}

        <ul
          ref={track}
          // The arrows and dots are the controls Figma draws; the scrollbar is
          // not one of them, but the scrolling itself stays.
          className="no-scrollbar flex min-w-0 flex-1 snap-x snap-mandatory gap-(--space-32) overflow-x-auto scroll-smooth"
          onScroll={(event) => {
            const row = event.currentTarget;
            setPage(Math.round(row.scrollLeft / step(row)));
          }}
        >
          {items.map((item, index) => (
            <li
              key={`${item.src}-${index}`}
              // Figma: 5 across 1058px with 32px gaps. Fewer fit on a phone,
              // and the page count follows from whatever CSS decides here.
              className="relative aspect-[186/125] w-[calc((100%-var(--space-32))/2)] shrink-0 snap-start overflow-hidden rounded-m bg-surface-subtle sm:w-[calc((100%-2*var(--space-32))/3)] lg:w-[calc((100%-4*var(--space-32))/5)]"
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(min-width: 1140px) 186px, (min-width: 640px) 30vw, 45vw"
                className="object-cover"
              />
            </li>
          ))}
        </ul>

        {multiPage && <Arrow side="right" disabled={page === pages - 1} onClick={() => go(page + 1)} />}
      </div>

      {multiPage && (
        <div className="flex items-center gap-(--space-4)">
          {Array.from({ length: pages }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-label={t.galleryPage(index + 1, pages)}
              aria-current={index === page ? "true" : undefined}
              onClick={() => go(index)}
              className={
                index === page
                  ? "h-[8px] w-[16px] rounded-full bg-accent"
                  : "size-[8px] rounded-full border-[0.5px] border-accent/50 bg-black/5"
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Figma `icon_button`, outline size S: 32px circle, 20px glyph. */
function Arrow({
  side,
  disabled,
  onClick,
}: {
  side: "left" | "right";
  disabled: boolean;
  onClick: () => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === "left" ? t.prevImage : t.nextImage}
      // Figma `icon_button`, outline size S (170:9324): 1px border, fully
      // rounded, a 20px glyph centred in 32px. Disabled keeps its place so the
      // row does not jump when you reach either end.
      className={`grid size-[32px] shrink-0 place-items-center rounded-full border transition-colors ${
        disabled
          ? "cursor-not-allowed border-[#abb5ba] text-[#abb5ba]"
          : "cursor-pointer border-accent text-accent hover:bg-accent/10"
      }`}
    >
      {/* A mask, not an <img>: the glyph takes the button's text colour, so
          "disabled" is one colour change rather than a second icon file. */}
      <Icon name={side === "left" ? "caret-left" : "caret-right"} size={20} />
    </button>
  );
}
