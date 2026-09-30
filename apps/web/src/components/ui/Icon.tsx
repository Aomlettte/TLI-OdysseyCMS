import type { CSSProperties } from "react";

/**
 * Icons exported from Figma (public/icons). Rendered as a CSS mask so the
 * glyph takes `currentColor` — color comes from tokens, not from the SVG file.
 *
 * Note: arrow-right.svg viewBox was changed to "0 -4 24 24" because the Figma
 * glyph sits in the top half of its 24px frame. Likewise x.svg is "-2.5 -2.5 24
 * 24": its glyph spans 2–17, so it sat up and left of centre. Re-apply after a
 * re-export, or fix the frames in Figma.
 */
const icons = {
  "arrow-right": "/icons/arrow-right.svg",
  "arrow-up": "/icons/arrow-up.svg",
  "arrow-circle-up": "/icons/arrow-circle-up.svg",
  "arrow-down": "/icons/arrow-down.svg",
  sparkle: "/icons/sparkle.svg",
  "caret-left": "/icons/caret-left.svg",
  "caret-right": "/icons/caret-right.svg",
  heart: "/icons/heart.svg",
  "heart-24": "/icons/heart-24.svg",
  book: "/icons/book.svg",
  x: "/icons/x.svg",
  instagram: "/icons/social-instagram.svg",
  facebook: "/icons/social-facebook.svg",
  linkedin: "/icons/social-linkedin.svg",
  tiktok: "/icons/social-tiktok.svg",
} as const;

export type IconName = keyof typeof icons;

export function Icon({
  name,
  size = 24,
  className = "",
}: {
  name: IconName;
  size?: number | string;
  className?: string;
}) {
  const url = `url(${icons[name]})`;
  const style: CSSProperties = {
    width: size,
    height: size,
    maskImage: url,
    WebkitMaskImage: url,
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  };
  return <span aria-hidden className={`inline-block shrink-0 bg-current ${className}`} style={style} />;
}
