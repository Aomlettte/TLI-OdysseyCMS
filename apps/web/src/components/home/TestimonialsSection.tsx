"use client";

import type { HomePage } from "@/lib/content";
import { TestimonialCard } from "@/components/content/TestimonialCard";
import { CarouselDots } from "@/components/ui/CarouselDots";
import { useCarousel } from "@/components/ui/useCarousel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { JourneyCta } from "./JourneyCta";
import {
  ScrollReveal,
  Stagger,
  StaggerItem,
} from "@/components/motion/ScrollReveal";

/**
 * Figma: Content testimonials Section — horizontally scrolling cards with
 * page dots, followed by the "Join the journey" call to action.
 * Native scroll-snap (swipe / trackpad / keyboard); dots jump by one page.
 */
export function TestimonialsSection({
  testimonials,
  journey,
}: {
  testimonials: HomePage["testimonials"];
  journey: HomePage["journey"];
}) {
  const { ref: track, pages, page, goTo } = useCarousel();

  return (
    <section className="relative isolate overflow-hidden bg-brand text-fg-invert [--focus-ring:var(--ds-focus-ring-color-invert)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/sections/testimonials-bg.svg"
        alt=""
        aria-hidden
        className="absolute top-0 left-1/2 -z-10 h-auto w-[max(100%,1440px)] max-w-none -translate-x-1/2"
      />
      <div className="container-page section-y flex flex-col gap-(--space-48)">
        <div className="flex flex-col gap-(--space-32)">
          <ScrollReveal>
            <SectionHeading
              reveal={false}
              title={testimonials.title}
              description={testimonials.description}
            />
          </ScrollReveal>
          <Stagger>
            <ul
              ref={track}
              aria-label={testimonials.title}
              tabIndex={0}
              className="scrollbar-none -mx-(--layout-page-padding) flex snap-x snap-mandatory items-start gap-(--space-32) overflow-x-auto px-(--layout-page-padding) scroll-px-(--layout-page-padding) focus-visible:outline-offset-[-2px]"
            >
              {testimonials.items.map((item) => (
                <StaggerItem
                  as="li"
                  key={item.id}
                  className="shrink-0 snap-start"
                >
                  <TestimonialCard item={item} />
                </StaggerItem>
              ))}
            </ul>
          </Stagger>
          <CarouselDots
            count={pages}
            active={page}
            onSelect={goTo}
            label="Testimonials page"
          />
        </div>
        <ScrollReveal>
          <JourneyCta journey={journey} />
        </ScrollReveal>
      </div>
    </section>
  );
}
