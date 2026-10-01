import type { CSSProperties, ReactNode } from "react";
import { ParallaxLayer } from "@/components/motion/Parallax";
import { Reveal } from "@/components/motion/Reveal";

/*
 * Figma: Hero_banner artwork (moon, people, clouds, "ODYSSEY" letters).
 *
 * The composition is a 1440×730 poster. Every layer keeps its Figma
 * coordinates, expressed in design pixels × --u, where --u = stage width / 1440
 * (container query unit). So the whole artwork scales as one piece and the
 * parent decides the crop (full width on desktop, centered crop on mobile).
 *
 * Raster layers use object-fill: Figma exports each image already cropped to
 * its frame, so stretching to the box reproduces the design exactly.
 *
 * Motion (spec from design team):
 *   On load   moon + orbit lines slide up from the bottom, clouds slide in
 *             from the left, people + ODYSSEY letters are already in place.
 *   On scroll people, letters and clouds move up faster than the moon +
 *             lines (DEPTH), so the foreground separates from the sky.
 * Each layer = ParallaxLayer (scroll) > Reveal (entrance), keeping Figma's
 * stacking order. Timing: REVEAL in components/motion/Reveal.tsx.
 *
 * To swap the artwork: replace the files in public/images/hero and adjust the
 * numbers below (copy them from Figma Dev Mode).
 */

const px = (n: number) => `calc(${n} * var(--u))`;

type Box = { left: number; top: number; width: number; height: number };
type Inset = [top: string, right: string, bottom: string, left: string];

const boxStyle = ({ left, top, width, height }: Box): CSSProperties => ({
  left: px(left),
  top: px(top),
  width: px(width),
  height: px(height),
});

function Img({
  src,
  className = "",
  style,
  priority = false,
}: {
  src: string;
  className?: string;
  style?: CSSProperties;
  /** The largest layer (the moon) is the page's LCP: fetch it first. */
  priority?: boolean;
}) {
  // Decorative layers: empty alt, not optimised individually (SVG / pre-sized WebP).
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      {...(priority ? { fetchPriority: "high" as const } : {})}
      className={`absolute block max-w-none ${className}`}
      style={style}
    />
  );
}

/** Letter vectors are positioned by inset %, with a small bleed box for the glow stroke. */
function Letter({
  src,
  inset,
  bleed = ["0%", "0%", "0%", "0%"],
}: {
  src: string;
  inset: Inset;
  bleed?: Inset;
}) {
  const [t, r, b, l] = bleed;
  return (
    <div className="absolute" style={{ inset: inset.join(" ") }}>
      <Img
        src={src}
        style={{
          top: t,
          left: l,
          width: `calc(100% - (${l}) - (${r}))`,
          height: `calc(100% - (${t}) - (${b}))`,
        }}
      />
    </div>
  );
}

function MaskedCloud({
  src,
  mask,
  box,
  maskPos,
  maskSize,
  className = "",
}: {
  src: string;
  mask: string;
  box: Box;
  maskPos: [number, number];
  maskSize: [number, number];
  className?: string;
}) {
  const m = `url(${mask})`;
  return (
    <div
      className={`absolute ${className}`}
      style={{
        ...boxStyle(box),
        maskImage: m,
        WebkitMaskImage: m,
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: `${px(maskPos[0])} ${px(maskPos[1])}`,
        WebkitMaskPosition: `${px(maskPos[0])} ${px(maskPos[1])}`,
        maskSize: `${px(maskSize[0])} ${px(maskSize[1])}`,
        WebkitMaskSize: `${px(maskSize[0])} ${px(maskSize[1])}`,
      }}
    >
      <Img src={src} className="inset-0 size-full object-fill" />
    </div>
  );
}

const H = "/images/hero";

/** Scroll travel per group (fraction of scroll distance; + slower, − faster). */
const DEPTH = {
  back: 0.3, // moon + orbit lines + glow
  front: -0.12, // people, ODYSSEY letters, clouds
} as const;

/** Entrance delays (seconds) after page load. */
const DELAY = { back: 0.2, clouds: 0.45 } as const;

function Cloudy({ children }: { children: ReactNode }) {
  return (
    <ParallaxLayer depth={DEPTH.front}>
      <Reveal from="left" delay={DELAY.clouds}>
        {children}
      </Reveal>
    </ParallaxLayer>
  );
}

function Front({ children }: { children: ReactNode }) {
  return <ParallaxLayer depth={DEPTH.front}>{children}</ParallaxLayer>;
}

export function HeroArt({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none aspect-[1440/730] select-none [container-type:inline-size] ${className}`}
      style={{ "--u": "calc(100cqw / 1440)" } as CSSProperties}
    >
      <ParallaxLayer depth={DEPTH.back}>
        <Reveal from="bottom" delay={DELAY.back}>
          <Img
            src={`${H}/glow.svg`}
            style={boxStyle({
              left: 527.69,
              top: -152,
              width: 1000,
              height: 1000,
            })}
          />
          <Img
            src={`${H}/orbit-lines.svg`}
            style={boxStyle({
              left: 6,
              top: -7,
              width: 1428.81,
              height: 913.19,
            })}
          />
        </Reveal>
      </ParallaxLayer>

      <Cloudy>
        <MaskedCloud
          src={`${H}/cloud-a.webp`}
          mask={`${H}/cloud-a-mask.svg`}
          box={{ left: 833, top: 164, width: 261, height: 95 }}
          maskPos={[-29.275, -10.079]}
          maskSize={[290.611, 99.675]}
          className="rotate-180"
        />
      </Cloudy>

      <ParallaxLayer depth={DEPTH.back}>
        <Reveal from="bottom" delay={DELAY.back}>
          <Img
            src={`${H}/moon.webp`}
            priority
            className="object-fill"
            style={boxStyle({
              left: 333.35,
              top: 38.43,
              width: 790.65,
              height: 740.66,
            })}
          />
        </Reveal>
      </ParallaxLayer>

      <Cloudy>
        <Img
          src={`${H}/cloud-b.webp`}
          className="object-fill"
          style={boxStyle({ left: 804, top: 287, width: 566.17, height: 185 })}
        />
      </Cloudy>

      <Front>
        <Img
          src={`${H}/person-right.webp`}
          className="object-cover"
          style={boxStyle({ left: 636, top: 142, width: 471, height: 588 })}
        />
      </Front>

      <Cloudy>
        <MaskedCloud
          src={`${H}/cloud-c.webp`}
          mask={`${H}/cloud-c-mask.svg`}
          box={{ left: 132.86, top: 133.08, width: 523.94, height: 211.73 }}
          maskPos={[-18.855, -16.077]}
          maskSize={[494.502, 241.654]}
          className="opacity-85"
        />
      </Cloudy>

      <Front>
        <Letter
          src={`${H}/letter-1.svg`}
          inset={["29.84%", "60.61%", "52.06%", "32.76%"]}
          bleed={["-4.54%", "-10.47%", "-10.6%", "-10.47%"]}
        />
      </Front>

      <Front>
        <Img
          src={`${H}/person-left.webp`}
          className="object-cover"
          style={boxStyle({ left: 384, top: 80, width: 452, height: 633 })}
        />
      </Front>

      <Front>
        <Letter
          src={`${H}/letter-2.svg`}
          inset={["48.34%", "39.04%", "33.95%", "53.65%"]}
          bleed={["-4.64%", "-9.5%", "-10.83%", "-9.5%"]}
        />
      </Front>

      {/* Bottom fade — static, spans the full viewport so wide screens have no seam.
          Desktop only: below xl the artwork is cropped off-centre, so this box
          would end mid-screen; HeroBanner masks the artwork out instead. */}
      <div
        className="absolute bottom-0 left-1/2 hidden w-screen -translate-x-1/2 xl:block"
        style={{ height: px(270), background: "var(--gradient-hero-fade)" }}
      />

      <Front>
        <Letter
          src={`${H}/letter-3.svg`}
          inset={["52.09%", "30.93%", "29.84%", "62.35%"]}
        />
        <Letter
          src={`${H}/letter-4.svg`}
          inset={["65.35%", "46.67%", "16.94%", "47.34%"]}
          bleed={["-4.64%", "-11.59%", "-10.83%", "-11.59%"]}
        />
        <Letter
          src={`${H}/letter-5.svg`}
          inset={["73.27%", "36.85%", "9.02%", "55.84%"]}
          bleed={["-4.64%", "-9.5%", "-10.83%", "-9.5%"]}
        />
        <Letter
          src={`${H}/letter-6.svg`}
          inset={["60.7%", "55.36%", "21.23%", "37.91%"]}
        />
        <Letter
          src={`${H}/letter-7.svg`}
          inset={["40.34%", "49.77%", "41.95%", "43.66%"]}
        />
      </Front>
    </div>
  );
}
