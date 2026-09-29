import type { CSSProperties } from "react";

/**
 * The login's left panel: the site hero's ground (Figma 227:16474 — glow, orbit
 * lines, the blue fade rising from the bottom, same coordinates as apps/web
 * HeroArt) with the page-header pieces laid over it — two waves, the header
 * ellipses and three cut-out photographs. No orbs and no ODYSSEY letters.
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
          <Img src={`${H}/glow.svg`} style={box({ left: 527.69, top: -152, width: 1000, height: 1000 })} />
          <Img src={`${H}/orbit-lines.svg`} style={box({ left: 6, top: -7, width: 1428.81, height: 913.19 })} />
        </div>
        <div className="hero-fade" style={{ height: px(270) }} />
      </div>
      {/* The site's page-header pieces (Figma 279:8440, 106:5972, 140:11124,
          171:9952, 619:7739) and its two waves (121:6078, 142:11936): the
          ellipses and three cut-out photographs — no orbs. */}
      <div className="login-pieces">
        <Img src="/images/login/wave-blue.svg" className="piece wave-blue" />
        <Img src="/images/login/wave-light.svg" className="piece wave-light" />
        <Img src="/images/login/ellipses.svg" className="piece ellipses" />
        <Img src="/images/login/innovation.webp" className="piece cut-hand" />
        <Img src="/images/login/lets-talk.webp" className="piece cut-sit" />
        <Img src="/images/login/our-dna.webp" className="piece cut-team" />
      </div>
    </div>
  );
}
