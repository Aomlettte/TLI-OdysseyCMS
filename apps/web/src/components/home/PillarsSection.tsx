"use client";

import { useEffect, useState } from "react";
import type { Pillar } from "@/lib/content";
import { CarouselDots } from "@/components/ui/CarouselDots";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

const AUTOPLAY_MS = 6000;

/** Figma: Content Vision Mission DNA Section — one statement at a time. */
export function PillarsSection({ pillars }: { pillars: Pillar[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || pillars.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(
      () => setActive((i) => (i + 1) % pillars.length),
      AUTOPLAY_MS,
    );
    return () => window.clearTimeout(id);
  }, [active, paused, pillars.length]);

  return (
    <section
      id="pillars"
      aria-roledescription="carousel"
      aria-label="Vision, Mission and DNA"
      className="relative isolate overflow-hidden bg-surface-inverse text-fg-invert"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/*
        Figma 800:19858 — background art. Two crops of the same artwork:
        the framed 1440×582 crop on wide screens (matches Figma 1:1) and the
        full square source on narrow screens, where the section is tall.
      */}
      <picture>
        <source
          media="(min-width: 768px)"
          srcSet="/images/sections/vision-bg-wide.webp"
        />
        <img
          src="/images/sections/vision-bg.webp"
          alt=""
          aria-hidden
          className="absolute inset-0 -z-10 size-full object-cover object-bottom"
        />
      </picture>
      <ScrollReveal className="container-page section-y flex min-h-[360px] flex-col items-center justify-between gap-(--space-32) lg:h-[483px]">
        <div className="grid w-full max-w-[1152px] flex-1">
          {pillars.map((pillar, i) => (
            <div
              key={pillar.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${pillars.length}`}
              aria-hidden={i !== active}
              className={`col-start-1 row-start-1 flex flex-col items-center uppercase gap-(--space-24) text-center transition-opacity duration-700 ${
                i === active ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <h2 className="type-heading-xl">{pillar.label}</h2>
              <p
                className={`text-balance ${pillar.size === "sm" ? "type-statement-sm" : "type-statement"} ${
                  pillar.width === "wide" ? "max-w-full" : "max-w-[740px]"
                }`}
              >
                {pillar.statement.map((run, j) => (
                  <span
                    key={j}
                    className={`${run.small ? "type-statement-sm" : ""} ${run.highlight ? "text-highlight" : ""}`}
                  >
                    {run.text}
                  </span>
                ))}
              </p>
            </div>
          ))}
        </div>
        <CarouselDots
          count={pillars.length}
          active={active}
          onSelect={setActive}
          label="Show statement"
        />
      </ScrollReveal>
    </section>
  );
}
