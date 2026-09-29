import type { CSSProperties } from "react";

/**
 * The login's left panel: the site hero's ground (Figma 227:16474 — its orbit
 * lines, 85% size and raised, and the blue fade rising from the bottom) with one of the site's waves
 * (Figma 142:11936), at the hero's coordinates from apps/web HeroArt.
 * No photographs, no orbs, no lettering for now.
 */
const px = (n: number) => `calc(${n} * var(--u))`;
type Box = { left: number; top: number; width: number; height: number };

const box = ({ left, top, width, height }: Box): CSSProperties => ({
  left: px(left),
  top: px(top),
  width: px(width),
  height: px(height),
});

const H = "/images/hero";

function Img({ src, className = "", style }: { src: string; className?: string; style?: CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element -- decorative layers, placed as in Figma
  return <img src={src} alt="" draggable={false} className={`hero-layer ${className}`} style={style} />;
}

export function LoginHero() {
  return (
    <div className="login-hero" aria-hidden>
      <div className="login-hero-stage">
        <div className="hero-back">
          <Img src={`${H}/orbit-lines.svg`} style={box({ left: 113.2, top: -300, width: 1214.5, height: 776.2 })} />
        </div>
        <div className="hero-fade" style={{ height: px(270) }} />
      </div>
      {/* One wave from the site (Figma 142:11936), behind the letters. */}
      <div className="login-pieces">
        <Img src="/images/login/wave-light.svg" className="piece wave-light" />
      </div>
    </div>
  );
}
