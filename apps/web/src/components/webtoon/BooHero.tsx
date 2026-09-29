import type { CSSProperties } from "react";
import { HeroChibis } from "./HeroChibis";

/**
 * Figma 834:28677 "BG boo buddies" — the hero, rebuilt from its vector parts.
 *
 * Every part keeps its Figma box on the 1280×609 frame and every length is
 * scaled by one factor, `--u` (one Figma pixel = page width / 1280). The whole
 * scene shrinks together, as Figma's tablet and mobile frames show it, so the
 * parts never overlap more than they do in the design — and stay sharp at any
 * width and density.
 *
 * Parts are listed back to front, as Figma stacks them. The six small chibis
 * on the hills are cut out of the ground art and live in HeroChibis, on top of
 * it, so the mouse can play with them.
 *
 * On load the scene plays in once: the confetti settles, the logo pops in,
 * then its tagline pops in word by word — เพื่อนซี้ · ป่วน · ออฟฟิศ. The logo is
 * one flat vector, so each of those four pieces is the same file drawn again
 * and cut out with clip-path. Nothing moves for anyone who asks for reduced
 * motion.
 */
type Part = {
  src: string;
  /** Figma box on the 1280×609 frame. */
  x: number;
  y: number;
  w: number;
  h: number;
  alt?: string;
  /** Entrance animation (keyframes in globals.css). */
  motion?: string;
};

const H = "/images/boo-buddies/hero";

const parts: Part[] = [
  { src: `${H}/arc.svg`, x: 642, y: 402, w: 628, h: 207 },
  { src: `${H}/people.svg`, x: 202, y: 136, w: 876, h: 472 },
  { src: `${H}/ground-left.svg`, x: 0, y: 262, w: 1280, h: 347 },
  { src: `${H}/ground-center.svg`, x: 276, y: 506, w: 614, h: 103 },
  {
    src: `${H}/confetti.svg`,
    x: 28,
    y: 22,
    w: 1224,
    h: 245,
    motion: "animate-[boo-settle_1200ms_ease-out_300ms_both]",
  },
  { src: `${H}/ground-right.svg`, x: 736, y: 302, w: 544, h: 307 },
];

/** The logo, and the four pieces it is cut into (% of its 325×240 box). */
const LOGO = { src: `${H}/logo.svg`, x: 478, y: 43, w: 325, h: 240 };
// Popping out of: the title's middle, then each word's middle.
// Title / tagline: y≈175 right of x=160, y≈180 left of it (keeps the smile
// under "Buddies" with the title). Between the words: x=118, and x=199 — or
// x=215 above y=190, where the ป่วน swirl reaches over ออฟฟิศ.
const logoPieces = [
  {
    clip: "polygon(0 0, 100% 0, 100% 72.9%, 49.2% 72.9%, 49.2% 75%, 0 75%)",
    motion: "origin-[50%_45%] animate-[boo-pop_550ms_cubic-bezier(.34,1.56,.64,1)_250ms_both]",
  },
  {
    clip: "polygon(0 75%, 36.3% 75%, 36.3% 100%, 0 100%)",
    motion: "origin-[27.4%_86%] animate-[boo-pop_450ms_cubic-bezier(.34,1.56,.64,1)_750ms_both]",
  },
  {
    clip: "polygon(36.3% 75%, 49.2% 75%, 49.2% 72.9%, 66.2% 72.9%, 66.2% 79.2%, 61.2% 79.2%, 61.2% 100%, 36.3% 100%)",
    motion: "origin-[48.6%_86%] animate-[boo-pop_450ms_cubic-bezier(.34,1.56,.64,1)_900ms_both]",
  },
  {
    clip: "polygon(66.2% 72.9%, 100% 72.9%, 100% 100%, 61.2% 100%, 61.2% 79.2%, 66.2% 79.2%)",
    motion: "origin-[70.8%_86%] animate-[boo-pop_450ms_cubic-bezier(.34,1.56,.64,1)_1050ms_both]",
  },
];

/** A Figma length on the 1280 frame, scaled: `--u` is one Figma pixel. */
const px = (n: number) => `calc(${n} * var(--u))`;
const box = (b: { x: number; y: number; w: number; h: number }): CSSProperties => ({
  left: px(b.x),
  top: px(b.y),
  width: px(b.w),
  height: px(b.h),
});

export function BooHero() {
  return (
    <div
      className="relative w-full overflow-hidden bg-(--ds-color-neutral-bg-lv1)"
      // 100vw rather than a container unit: the height has to come from it too,
      // and the hero always spans the page.
      style={{ "--u": "calc(100vw / 1280)", height: px(609) } as CSSProperties}
    >
      {parts.map((part) => (
        // eslint-disable-next-line @next/next/no-img-element -- vector parts, placed as in Figma
        <img
          key={part.src}
          src={part.src}
          alt={part.alt ?? ""}
          aria-hidden={part.alt ? undefined : true}
          width={part.w}
          height={part.h}
          fetchPriority={part.src.endsWith("people.svg") ? "high" : undefined}
          className={`absolute max-w-none motion-reduce:animate-none ${part.motion ?? ""}`}
          style={box(part)}
        />
      ))}

      <HeroChibis />

      {logoPieces.map((piece, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- the logo, cut in pieces
        <img
          key={i}
          src={LOGO.src}
          // The first piece names the whole logo; the rest are its pieces again.
          alt={i === 0 ? "The Boo Buddies เพื่อนซี้ป่วนออฟฟิศ" : ""}
          aria-hidden={i === 0 ? undefined : true}
          width={LOGO.w}
          height={LOGO.h}
          fetchPriority={i === 0 ? "high" : undefined}
          className={`absolute max-w-none motion-reduce:animate-none ${piece.motion}`}
          style={{ ...box(LOGO), clipPath: piece.clip }}
        />
      ))}
    </div>
  );
}
