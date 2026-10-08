import Image from "next/image";
import { formatDate, type DiscoverPage, type WebtoonEpisode } from "@/lib/content";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";

/**
 * Webtoon The Boo Buddies — sits on the BooBG.svg sky graphic.
 *   ≥1024px  artwork on the left, episode list panel on the right (Figma)
 *   <1024px  artwork on top, episodes as cards with covers (mobile reference)
 * The background is bottom-anchored and never shorter than 1440px wide, so the
 * clouds stay put while the section grows with its content.
 */
export function WebtoonSection({ webtoon }: { webtoon: DiscoverPage["webtoon"] }) {
  return (
    <section className="relative isolate overflow-hidden bg-surface text-fg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/BooBG.svg"
        alt=""
        aria-hidden
        className="motion-cloud pointer-events-none absolute bottom-0 left-1/2 -z-10 w-[max(calc(100%+48px),1488px)] max-w-none -translate-x-1/2"
      />

      <div className="container-page section-y flex flex-col gap-(--space-32) pb-[calc(var(--layout-section-padding-y)+24px)]">
        <SectionHeading
          align="start"
          title={webtoon.title}
          action={
            <ButtonLink href={webtoon.href} variant="outline" arrow compact>
              See More
            </ButtonLink>
          }
        />

        <div className="flex flex-col items-center gap-(--space-32) lg:flex-row lg:items-center lg:gap-(--space-48)">
          {/* Artwork + tagline */}
          <div
            data-reveal="left"
            className="flex w-[352px] max-w-full shrink-0 flex-col items-center gap-(--space-8) text-center text-[#123a8c]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/discover/webtoon-universe.svg"
              alt="The Boo Buddies"
              className="motion-float h-[136px] w-[188px] object-contain"
            />
            <p className="type-heading-l">{webtoon.tagline.lead}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/discover/webtoon-line.svg" alt="" aria-hidden className="h-0.5 w-[69px]" />
            <p className="type-heading-l text-outline text-balance">
              {webtoon.tagline.join.split(" The ")[0]}
              <span className="block">The {webtoon.tagline.join.split(" The ")[1]}</span>
            </p>
          </div>

          {/* Episodes — list on desktop */}
          <div data-reveal="right" className="glass hidden w-full flex-col backdrop-blur-xs backdrop-saturate-125 gap-(--space-16) rounded-2xl p-(--space-24) lg:flex">
            <h3 className="type-heading-l text-fg">{webtoon.episodesLabel}</h3>
            <ul data-reveal-group className="flex flex-col gap-(--space-8)">
              {webtoon.episodes.map((episode) => (
                <li key={episode.slug}>
                  {/* An episode is read on the reader's site (read_url), in a new tab. */}
                  <a
                    href={episode.href ?? webtoon.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-(--space-8) rounded-[16px] bg-surface p-4 transition-colors hover:bg-surface-subtle"
                  >
                    <Icon name="book" className="shrink-0 text-fg" />
                    <span className="type-heading-m shrink-0 text-fg">
                      {episode.number !== undefined ? `EP.${episode.number}` : episode.label} :
                    </span>
                    <span className="font-display min-w-0 truncate text-[26px] leading-[32px] text-fg">
                      {episode.number !== undefined ? episode.title : episode.excerpt}
                    </span>
                    {episode.isNew && <NewTag />}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Episodes — cards on tablet / mobile */}
        <ul data-reveal-group className="scrollbar-none -mx-(--layout-page-padding) flex snap-x snap-mandatory gap-(--space-32) overflow-x-auto px-(--layout-page-padding) scroll-px-(--layout-page-padding) lg:hidden">
          {webtoon.episodes.map((episode) => (
            <li key={episode.slug} className="w-[78%] shrink-0 snap-start sm:w-[45%]">
              <EpisodeCard episode={episode} href={episode.href ?? webtoon.href} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function NewTag() {
  return (
    // Figma Tag_New: Odyssey aurora with nebula text.
    <span className="motion-wiggle type-heading-s shrink-0 rounded-m bg-(--ds-color-odyssey-based-aurora) px-3 py-0.5 text-(--ds-color-odyssey-based-nebula)">
      New!
    </span>
  );
}

function EpisodeCard({ episode, href }: { episode: WebtoonEpisode; href: string }) {
  return (
    <article className="group relative flex flex-col gap-(--space-16)">
      <div className="relative aspect-[3/2] overflow-hidden rounded-m bg-surface-subtle">
        <Image
          src={episode.cover.src}
          alt={episode.cover.alt}
          fill
          sizes="(min-width: 640px) 45vw, 78vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-col gap-(--space-4)">
        <p className="type-body-s text-fg-subtle">
          <time dateTime={episode.publishedAt}>{formatDate(episode.publishedAt)}</time>
        </p>
        <h4 className="type-heading-m flex items-center gap-(--space-8) text-fg">
          <a href={href} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0">
            {episode.label}
          </a>
          {episode.isNew && <NewTag />}
        </h4>
        <p className="type-body-m line-clamp-2 text-fg-muted">{episode.excerpt}</p>
      </div>
    </article>
  );
}
