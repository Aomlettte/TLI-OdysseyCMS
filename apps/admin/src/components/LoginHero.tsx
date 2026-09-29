import type { CSSProperties } from "react";

/**
 * The login's left panel: the site hero's ground (Figma 227:16474 — glow, orbit
 * lines, the blue fade rising from the bottom) with one of the site's waves
 * (Figma 142:11936) and the hero's ODYSSEY letters, all at the hero's
 * coordinates from apps/web HeroArt. No photographs, no orbs.
 */
const px = (n: number) => `calc(${n} * var(--u))`;
type Box = { left: number; top: number; width: number; height: number };
type Inset = [string, string, string, string];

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

/** Letter vectors are placed by inset %, with a small bleed box for the glow stroke. */
function Letter({ src, inset, bleed = ["0%", "0%", "0%", "0%"] }: { src: string; inset: Inset; bleed?: Inset }) {
  const [t, r, b, l] = bleed;
  return (
    <div className="hero-abs" style={{ inset: inset.join(" ") }}>
      <Img
        src={src}
        style={{ top: t, left: l, width: `calc(100% - (${l}) - (${r}))`, height: `calc(100% - (${t}) - (${b}))` }}
      />
    </div>
  );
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
      {/* One wave from the site (Figma 142:11936), behind the letters. */}
      <div className="login-pieces">
        <Img src="/images/login/wave-light.svg" className="piece wave-light" />
      </div>
      {/* The ODYSSEY letters from the hero, at their Figma coordinates. */}
      <div className="login-hero-stage">
        <Letter src={`${H}/letter-1.svg`} inset={["29.84%", "60.61%", "52.06%", "32.76%"]} bleed={["-4.54%", "-10.47%", "-10.6%", "-10.47%"]} />
        <Letter src={`${H}/letter-2.svg`} inset={["48.34%", "39.04%", "33.95%", "53.65%"]} bleed={["-4.64%", "-9.5%", "-10.83%", "-9.5%"]} />
        <Letter src={`${H}/letter-3.svg`} inset={["52.09%", "30.93%", "29.84%", "62.35%"]} />
        <Letter src={`${H}/letter-4.svg`} inset={["65.35%", "46.67%", "16.94%", "47.34%"]} bleed={["-4.64%", "-11.59%", "-10.83%", "-11.59%"]} />
        <Letter src={`${H}/letter-5.svg`} inset={["73.27%", "36.85%", "9.02%", "55.84%"]} bleed={["-4.64%", "-9.5%", "-10.83%", "-9.5%"]} />
        <Letter src={`${H}/letter-6.svg`} inset={["60.7%", "55.36%", "21.23%", "37.91%"]} />
        <Letter src={`${H}/letter-7.svg`} inset={["40.34%", "49.77%", "41.95%", "43.66%"]} />
      </div>
    </div>
  );
}
