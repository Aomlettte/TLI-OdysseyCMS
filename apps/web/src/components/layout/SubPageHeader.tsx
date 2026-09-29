import type { CSSProperties } from "react";
import { Breadcrumb, type Crumb } from "./Breadcrumb";

/**
 * Figma 834:28666 "bg header level2" — the band every sub-page opens with:
 * the same #e4e9ec plate and ellipse artwork as the page headers, carrying the
 * breadcrumb instead of a title.
 *
 * Like PageHeader, the art keeps its Figma pixel coordinates scaled by --u and
 * is anchored to the right edge, so it crops instead of shrinking on a phone.
 */
export function SubPageHeader({ trail }: { trail: Crumb[] }) {
  return (
    <section
      className="relative isolate overflow-hidden bg-[#e4e9ec] [container-type:inline-size]"
      style={{ "--u": "calc(clamp(768px, min(100cqw, 1440px), 1440px) / 1440)" } as CSSProperties}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/page-header/ellipses.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute -z-10 max-w-none -rotate-[17.13deg]"
        style={{
          right: "calc(-46.542 * var(--u))",
          top: "calc(-319 * var(--u))",
          width: "calc(1368.542 * var(--u))",
          height: "calc(874.675 * var(--u))",
        }}
      />
      <div className="container-page py-(--space-24)">
        <Breadcrumb items={trail} />
      </div>
    </section>
  );
}
