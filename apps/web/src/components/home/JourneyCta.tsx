import type { HomePage } from "@/lib/content";
import { ButtonLink } from "@/components/ui/Button";

/** Figma: Content journey section — gradient card with orbit rings + walker. */
export function JourneyCta({ journey }: { journey: HomePage["journey"] }) {
  const S = "/images/sections";
  return (
    <div
      className="relative isolate flex min-h-[260px] items-center justify-center overflow-hidden rounded-m px-6 py-12"
      style={{ background: "var(--odyssey-gradient-journey)" }}
    >
      {/* Decorations — positions from Figma (card 1276×260), scaled by % */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {/* eslint-disable @next/next/no-img-element */}
        <img
          src={`${S}/cta-ring-outer.svg`}
          alt=""
          className="absolute top-[95.5%] left-[80.2%] hidden w-[51.4%] max-w-none -translate-1/2 -rotate-[17.13deg] md:block"
        />
        <img
          src={`${S}/cta-ring-inner.svg`}
          alt=""
          className="absolute top-[77%] left-[79.1%] hidden w-[30.5%] max-w-none -translate-1/2 -rotate-[17.13deg] md:block"
        />
        <img
          src={`${S}/cta-orb.webp`}
          alt=""
          className="absolute top-[86.5%] left-[11.5%] hidden w-[102px] -translate-1/2 -rotate-[17.95deg] md:block"
        />
        <img
          src={`${S}/cta-walker.webp`}
          alt=""
          className="absolute top-[16.9%] left-[79.1%] hidden h-[65.8%] w-auto md:block"
        />
        {/* eslint-enable @next/next/no-img-element */}
      </div>

      <div className="flex max-w-[640px] flex-col items-center gap-(--space-24) text-center">
        <p className="type-label-xl text-fg text-balance uppercase">{journey.message}</p>
        <ButtonLink href={journey.cta.href} arrow>
          {journey.cta.label}
        </ButtonLink>
      </div>
    </div>
  );
}
