"use client";

import type { DiscoverPage } from "@/lib/content";
import { TikTokClip } from "@/components/content/TikTokClip";
import { VlogPlayer } from "@/components/content/VlogPlayer";
import { ButtonLink } from "@/components/ui/Button";
import { CarouselDots } from "@/components/ui/CarouselDots";
import { Icon } from "@/components/ui/Icon";
import { useCarousel } from "@/components/ui/useCarousel";

/**
 * Figma 135:10199 "Odyssey Vlog" — brand-blue band with a row of vertical
 * TikTok clips (239×424, 9:16, radius 16) that scroll horizontally, a next
 * button, page dots and a See More link. A card plays the clip in the
 * VlogPlayer modal.
 */
export function VlogSection({ vlog }: { vlog: DiscoverPage["vlog"] }) {
  const { ref, pages, page, goTo, next } = useCarousel();

  return (
    <section className="relative isolate overflow-hidden bg-brand text-fg-invert [--focus-ring:var(--ds-focus-ring-color-invert)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/discover/vlog-bg.svg"
        alt=""
        aria-hidden
        className="motion-parallax absolute top-0 left-1/2 -z-10 h-full w-[max(100%,1440px)] max-w-none -translate-x-1/2 object-cover"
      />
      <div className="container-page section-y flex flex-col gap-(--space-32)">
        <div data-reveal className="flex flex-col items-center gap-(--space-2) text-center text-highlight">
          <h2 className="type-heading-xl">{vlog.title}</h2>
          <p className="type-description-strong max-w-[640px] text-balance lg:max-w-none lg:text-nowrap">
            {vlog.description}
          </p>
        </div>

        {/* Track + right-edge fade and next button (Figma: cards run off the edge) */}
        <VlogPlayer clips={vlog.clips}>
          <div className="relative">
            <ul
              ref={ref}
              data-reveal-group
              aria-label={vlog.title}
              tabIndex={0}
              className="scrollbar-none -mx-(--layout-page-padding) flex snap-x snap-mandatory gap-(--space-32) overflow-x-auto px-(--layout-page-padding) scroll-px-(--layout-page-padding) lg:mx-0 lg:scroll-px-0 lg:px-0"
            >
              {vlog.clips.map((clip, index) => (
                <li key={clip.id} className="w-[239px] shrink-0 snap-start">
                  <TikTokClip clip={clip} sizes="239px" priority={index < 2} />
                </li>
              ))}
            </ul>

            {page < pages - 1 && (
              <>
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -right-(--layout-page-padding) w-[140px] bg-gradient-to-r from-transparent to-brand lg:right-0"
                />
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next clips"
                  // Design system carousel/navigation, invert (on the blue band).
                  className="absolute top-1/2 right-2 grid size-(--ds-carousel-navigation-sizing-default-size-l-width) -translate-y-1/2 place-items-center rounded-circle border-(length:--ds-carousel-navigation-sizing-default-size-l-border-width) border-(--ds-carousel-navigation-color-default-border-color-invert) bg-(--ds-carousel-navigation-color-default-bg-color-invert) text-(--ds-carousel-navigation-color-default-icon-color-invert) transition-colors [--focus-ring:var(--ds-focus-ring-color-invert)] hover:border-(--ds-carousel-navigation-color-on-hover-border-color-invert) hover:bg-(--ds-carousel-navigation-color-on-hover-bg-color-invert) hover:text-(--ds-carousel-navigation-color-on-hover-icon-color-invert) active:border-(--ds-carousel-navigation-color-on-press-border-color-invert) active:bg-(--ds-carousel-navigation-color-on-press-bg-color-invert)"
                >
                  <Icon
                    name="caret-right"
                    size="var(--ds-carousel-navigation-sizing-default-size-l-icon-size)"
                  />
                </button>
              </>
            )}
          </div>
        </VlogPlayer>

        <div className="flex flex-col items-center gap-(--space-24)">
          <CarouselDots
            count={pages}
            active={page}
            onSelect={goTo}
            label="Vlog page"
          />
          <ButtonLink href={vlog.href} variant="outline" tone="invert" arrow>
            See More
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
