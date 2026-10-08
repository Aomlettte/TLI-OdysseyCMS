import Image from "next/image";
import Link from "next/link";
import { formatDate, type DiscoverPage } from "@/lib/content";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";

/**
 * Figma 499:7728 "Story In Thai Life Insurance".
 *   left   16:9 interview video (622×350) with the question over it + play button
 *   right  square webtoon cover (350×350) with the layered "The Stories /
 *          Behind / Our / Success" lettering beside it, over a tinted panel
 *          that runs to the right edge of the page.
 * Below 1024px the two stack and the lettering is dropped (mobile reference).
 */
export function StorySection({ story }: { story: DiscoverPage["story"] }) {
  const { feature, teaser } = story;

  return (
    <section className="relative isolate overflow-hidden bg-surface-subtle text-fg">
      {/*
        Tinted panel behind the right column. It starts 32px left of the webtoon
        cover, i.e. page padding + video column + 32 (Figma: x=736 of 1440).
        The video/right split is 622 : 590 with a 64px gap between them.
      */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 -z-10 hidden overflow-hidden bg-[#e9edfa] lg:block"
        style={{
          left: "calc(var(--layout-page-padding) + (100% - 2 * var(--layout-page-padding) - 64px) * 622 / 1212 + 32px)",
        }}
      >
        <Image
          src="/images/discover/story-bg.webp"
          alt=""
          fill
          sizes="50vw"
          className="motion-parallax object-fill opacity-65"
        />
        {/* Figma 499:7448 — 183.91deg wash from the top of the panel. */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(183.912deg, rgba(241,243,246,0.55) 2.842%, rgba(255,255,255,0) 51.904%)",
          }}
        />
      </div>

      <div className="container-page section-y flex flex-col gap-(--space-32)">
        <SectionHeading
          align="start"
          title={story.title}
          action={
            <ButtonLink href={story.href} variant="outline" arrow compact>
              See More
            </ButtonLink>
          }
        />

        <div data-reveal-group className="grid gap-(--space-48) lg:grid-cols-[622fr_590fr] lg:items-start lg:gap-x-16">
          {/* Interview video */}
          <article className="flex flex-col gap-(--space-24)">
            {/* Opens the interview page, where the clip plays on the site —
                not YouTube in a new tab. */}
            <Link
              href={feature.href}
              className="group relative block aspect-video overflow-hidden rounded-m bg-black/10"
            >
              <Image
                src={feature.thumb.src}
                alt={feature.thumb.alt}
                fill
                sizes="(min-width: 1024px) 622px, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/discover/play-button.svg"
                alt=""
                aria-hidden
                className="motion-pulse absolute top-[41%] left-[45%] w-[9.6%] transition-[scale] group-hover:scale-110"
              />
            </Link>
            <PostText
              date={feature.publishedAt}
              title={feature.title}
              href={feature.href}
              lines={[feature.person.name, feature.person.role]}
            />
          </article>

          {/* Webtoon teaser + lettering */}
          <div className="flex items-start gap-(--space-16)">
            <article className="flex w-full max-w-[350px] flex-col gap-(--space-24)">
              {/*
                Figma I499:7728;499:7227 — 350×350 window on the 500×334 still,
                scaled to 157.94% of the frame and nudged up/left so the girl
                and the bench land where the design has them.
              */}
              <Link href={teaser.href} className="group relative block aspect-square overflow-hidden rounded-m bg-surface">
                <Image
                  src={teaser.cover.src}
                  alt={teaser.cover.alt}
                  width={teaser.cover.width}
                  height={teaser.cover.height}
                  sizes="(min-width: 1024px) 553px, 158vw"
                  className="absolute max-w-none transition-transform duration-500 group-hover:scale-105"
                  style={{ width: "157.94%", height: "auto", left: "-12.97%", top: "-2.86%" }}
                />
              </Link>
              <PostText
                date={teaser.publishedAt}
                title={teaser.title}
                href={teaser.href}
                lines={[teaser.description]}
              />
            </article>

            {/* Figma 510:7795 — stacked lettering, desktop only */}
            <div
              aria-hidden
              data-reveal="letters"
              className="relative hidden h-[428px] w-[223px] shrink-0 font-display leading-[43.856px] font-bold whitespace-nowrap lg:block"
            >
              <span className="absolute top-[22px] left-[6.74px] -translate-y-1/2 text-[48px] text-fg-invert">
                The Stories
              </span>
              <span className="absolute top-[70px] left-0 -translate-y-1/2 text-[98px] text-[rgba(37,60,128,0.3)]">
                Behind
              </span>
              <span className="absolute top-[143px] left-[2.46px] -translate-y-1/2 text-[81px] text-fg-invert">
                <span className="block">Our</span>
                <span className="block">Success</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PostText({
  date,
  title,
  href,
  lines,
}: {
  date: string;
  title: string;
  href: string;
  lines: string[];
}) {
  return (
    <div className="flex flex-col gap-(--space-8)">
      <p className="type-body-s text-fg-subtle">
        <time dateTime={date}>{formatDate(date)}</time>
      </p>
      <div className="flex flex-col gap-(--space-4)">
        <h3 className="type-heading-m">
          <Link href={href} className="hover:text-accent">
            {title}
          </Link>
        </h3>
        <div className="type-body-m text-fg-muted">
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
