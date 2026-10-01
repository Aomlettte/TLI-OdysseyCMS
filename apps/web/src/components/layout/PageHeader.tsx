import { ViewTransition, type CSSProperties } from "react";
import { pageHeaders, type PageHeaderKey } from "@/config/page-headers";

/**
 * Figma "header <page>" (106:5972, 140:11124, 171:9952, 279:8440, 619:7739) —
 * one 1440×160 band per page: title + description on the left, decorative
 * ellipses, an orb and a cut-out photo on the right.
 *
 * All five share this component; only the copy and the art differ
 * (see src/config/page-headers.ts).
 *
 * Art keeps its Figma pixel coordinates scaled by --u (band width ÷ 1440), so
 * the whole arrangement shrinks together instead of drifting apart.
 *
 * Responsive: --u stops shrinking below 768px, and every piece is anchored to
 * the RIGHT edge (Figma places them there), so on a phone the art keeps a
 * usable size and simply crops off the right instead of turning into a speck.
 * The photo and orb are placed from the band's BOTTOM edge — the same spot as
 * Figma at 1440, and at any other width (or when the copy makes the band
 * taller than 160px) they still stand on it instead of floating. Below 768px
 * they sit behind the copy, a little smaller and further right, and the
 * description keeps to two lines so the band stays as short as the copy.
 */
const BAND = 160;
export function PageHeader({ page }: { page: PageHeaderKey }) {
  const { title, description, art, orb } = pageHeaders[page];
  const px = (n: number) => `calc(${n} * var(--u))`;
  /** Figma x -> distance from the band's right edge, so art hugs that edge. */
  const fromRight = (left: number, width: number) => px(1440 - left - width);
  /* Distance from the band's bottom edge in Figma (negative = cropped there). */
  const fromBottom = (top: number, height: number) => px(BAND - top - height);

  return (
    // Its own view transition with no animation: the band swaps in place
    // while the page content below fades and rises (app/template.tsx).
    <ViewTransition name="page-header" share="vt-still" enter="vt-still" exit="vt-still" default="none">
    <section
      className="relative isolate overflow-hidden bg-[#e4e9ec] [container-type:inline-size]"
      style={
        {
          "--u": "calc(clamp(768px, min(100cqw, 1440px), 1440px) / 1440)",
        } as CSSProperties
      }
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {/* eslint-disable @next/next/no-img-element */}
        <img
          src="/images/page-header/ellipses.svg"
          alt=""
          className="absolute max-w-none -rotate-[17.13deg]"
          style={{ right: fromRight(118, 1368.542), top: px(-319), width: px(1368.542), height: px(874.675) }}
        />
        {/* On a phone: scaled toward the bottom-right corner — smaller, further right, still standing. */}
        <div className="absolute inset-0 max-md:origin-bottom-right max-md:translate-x-[10%] max-md:scale-[0.8]">
        <img
          src={orb.src}
          alt=""
          className="absolute max-w-none -rotate-[17.95deg]"
          style={{
            right: fromRight(orb.left + 11.6, 89.423),
            bottom: fromBottom(orb.top + 11.6, 89.423),
            width: px(89.423),
            height: px(89.423),
          }}
        />
        <div
          className="absolute overflow-hidden"
          style={{
            right: fromRight(art.left, art.width),
            bottom: fromBottom(art.top, art.height),
            width: px(art.width),
            height: px(art.height),
            transform: art.transform,
          }}
        >
          <img
            src={art.src}
            alt=""
            className={`absolute max-w-none ${art.inner ? "object-cover" : "object-fill"}`}
            style={{
              left: `${art.inner?.left ?? 0}%`,
              top: `${art.inner?.top ?? 0}%`,
              width: `${art.inner?.width ?? 100}%`,
              height: `${art.inner?.height ?? 100}%`,
            }}
          />
        </div>
        </div>
        {/* eslint-enable @next/next/no-img-element */}
      </div>

      <div
        // A halo in the band colour keeps the copy readable where the photo runs under it.
        className="container-page flex min-h-[120px] flex-col justify-center gap-(--space-4) py-8 [text-shadow:0_0_10px_#e4e9ec,0_0_4px_#e4e9ec] lg:h-[160px] lg:py-0"
      >
        <h1 className="font-display text-[40px] leading-none font-bold text-fg md:text-[56px] lg:text-[72px] lg:leading-[48px]">
          {title}
        </h1>
        <p className="font-display line-clamp-2 max-w-[62%] text-[16px] leading-[20px] text-fg md:max-w-[65%] md:line-clamp-none md:text-[20px] md:leading-[24px] lg:text-[24px] lg:leading-[28px]">
          {description}
        </p>
      </div>
    </section>
    </ViewTransition>
  );
}
