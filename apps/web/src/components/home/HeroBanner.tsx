import type { HomePage } from "@/lib/content";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ParallaxLayer, ParallaxScene } from "@/components/motion/Parallax";
import { Reveal } from "@/components/motion/Reveal";

/** Copy moves with the foreground (see DEPTH in HeroArt). */
const COPY_DEPTH = -0.12;
import { HeroArt } from "./HeroArt";

/**
 * Figma: Hero_banner.
 *   ≥1280px  artwork fills the 1440 frame, copy overlays it (Figma layout).
 *   <1280px  headline → artwork → intro + CTA, stacked (centre crop < 768px),
 *            all set to the right, as the headline sits on desktop.
 */
export function HeroBanner({ hero }: { hero: HomePage["hero"] }) {
  return (
    <ParallaxScene
      as="section"
      aria-label="Introduction"
      className="relative isolate overflow-hidden text-fg-invert xl:h-[clamp(650px,50.7vw,730px)]"
      style={{ background: "var(--gradient-hero)" }}
    >
      <ParallaxLayer
        depth={COPY_DEPTH}
        className="container-page flex justify-end pt-8 text-right xl:absolute xl:inset-x-0 xl:top-[67px] xl:pt-0 xl:text-left"
      >
        <Reveal from="top" delay={0.1} className="">
          <h1 className="type-heading-2xl xl:w-[370px]">
            {hero.headline.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
        </Reveal>
      </ParallaxLayer>

      {/* Artwork: centre crop on mobile, full Figma frame on desktop */}
      <div className="relative -z-10 -mt-6 aspect-[900/730] overflow-hidden md:aspect-[1440/730] xl:absolute xl:inset-0 xl:mt-0 xl:aspect-auto xl:overflow-visible">
        <HeroArt className="absolute top-0 left-[-33.333%] w-[160%] md:left-0 md:w-full xl:top-auto xl:bottom-0 xl:left-1/2 xl:max-w-[1440px] xl:-translate-x-1/2" />
      </div>

      <ParallaxLayer
        depth={COPY_DEPTH}
        className="container-page pb-12 xl:absolute xl:inset-x-0 xl:bottom-[108px] xl:pb-0"
      >
        <Reveal
          from="top"
          delay={0.2}
          className="flex flex-col items-end gap-(--space-24) text-right xl:items-start xl:text-left"
        >
          <p className="type-body-l max-w-[36ch] xl:max-w-none xl:whitespace-pre-line">
            {hero.intro}
          </p>
          <ButtonLink
            href={hero.cta.href}
            variant="outline"
            tone="invert"
            arrow
          >
            {hero.cta.label}
          </ButtonLink>
        </Reveal>
      </ParallaxLayer>

      <a
        href="#pillars"
        // Figma: the label is color/neutral/text/invert, the arrow an
        // icon_button (ghost, invert) — white on the hero, with its hover.
        className="group absolute bottom-4 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-(--space-4) text-(--ds-color-neutral-text-invert) [--focus-ring:var(--ds-focus-ring-color-invert)] xl:flex"
      >
        <span className="type-label-s">Scroll Down</span>
        <Icon
          name="arrow-down"
          className="text-(--ds-icon-button-color-ghost-default-icon-color-invert) group-hover:text-(--ds-icon-button-color-ghost-on-hover-icon-color-invert) motion-safe:animate-bounce"
        />
      </a>
    </ParallaxScene>
  );
}
