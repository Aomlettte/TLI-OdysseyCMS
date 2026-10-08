import Image from "next/image";
import type { DnaPage } from "@/lib/content";

/*
 * Our DNA page sections (Figma 140:11130). All static content — see
 * src/lib/content/dna-data.ts. Motion: data-reveal* entrances (RevealObserver)
 * and the dna-* classes, both in globals.css.
 */

/** Statement over the space photo (Figma: Content Header, 589px tall). */
export function DnaHero({ hero }: { hero: DnaPage["hero"] }) {
  return (
    <section className="relative isolate flex min-h-[380px] items-end overflow-hidden bg-surface-inverse text-fg-invert lg:h-[589px]">
      <Image
        src={hero.image.src}
        alt=""
        fill
        priority
        sizes="100vw"
        className="dna-hero-photo -z-10 object-cover object-center"
      />
      <div className="container-page flex flex-col items-center gap-(--space-8) pt-24 pb-10 text-center lg:pt-[300px] lg:pb-[42px]">
        <h2 className="type-heading-xl max-w-[856px] text-balance">
          {hero.title.map((line) => (
            <span key={line} data-reveal="mask" className="block overflow-hidden">
              <span>{line}</span>
            </span>
          ))}
        </h2>
        <p data-reveal className="font-display max-w-[856px] text-[20px] leading-[28px] text-balance lg:text-[30px] lg:leading-[36px]">
          {hero.description}
        </p>
      </div>
    </section>
  );
}

/** VISION — same treatment as the home page pillars, but a single static slide. */
export function DnaVision({ vision }: { vision: DnaPage["vision"] }) {
  return (
    <section className="relative isolate overflow-hidden bg-surface-inverse text-fg-invert">
      <picture>
        <source media="(min-width: 768px)" srcSet="/images/sections/vision-bg-wide.webp" />
        <img
          src="/images/sections/vision-bg.webp"
          alt=""
          aria-hidden
          className="motion-parallax absolute inset-0 -z-10 size-full object-cover object-bottom"
        />
      </picture>
      <div className="container-page section-y flex flex-col items-center gap-(--space-24) text-center">
        <h2 data-reveal className="type-heading-xl">
          {vision.label}
        </h2>
        <p data-reveal className="type-statement-sm max-w-[740px] text-balance">
          {vision.statement.map((run, i) => (
            <span key={i} className={run.highlight ? "dna-mark text-highlight" : ""}>
              {run.text}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

/** MISSION — three illustrated cards. */
export function DnaMission({ mission }: { mission: DnaPage["mission"] }) {
  return (
    <section className="bg-surface text-fg">
      <div className="container-page section-y flex flex-col items-center gap-(--space-32)">
        <h2 data-reveal className="type-heading-xl">
          {mission.label}
        </h2>
        <ul data-reveal-group className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-3">
          {mission.items.map((item) => (
            <li key={item.title} className="flex flex-col items-center gap-(--space-24)">
              <div className="relative aspect-square w-full max-w-[295px] overflow-hidden rounded-l">
                <Image
                  src={item.image.src}
                  alt={item.image.alt}
                  fill
                  sizes="(min-width: 1024px) 295px, (min-width: 640px) 45vw, 90vw"
                  className="dna-zoom rounded-l object-cover"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/dna/card-sparkle.svg"
                  alt=""
                  aria-hidden
                  className="dna-sparkle absolute top-[41.7%] left-[11%] w-[17.6%]"
                />
              </div>
              <div className="flex w-full flex-col gap-(--space-4) px-(--space-32)">
                <h3 className="type-heading-m text-fg">{item.title}</h3>
                <p className="type-body-m text-fg-muted">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * OUR DNA (Figma 243:17232) — artwork on the left, statement card on the right.
 * The artwork is a 513×513 window onto the portrait (public/images/dna/dna-photo.webp),
 * cropped to cover and centred on the head.
 */
export function DnaBrand({ brand }: { brand: DnaPage["brand"] }) {
  return (
    <section className="bg-surface text-fg">
      <div className="container-page pb-(--layout-section-padding-y) grid gap-(--space-32) lg:grid-cols-[513px_minmax(0,1fr)] lg:items-stretch">
        <div
          data-reveal="left"
          className="relative aspect-square w-full max-w-[513px] overflow-hidden rounded-m bg-surface-subtle"
        >
          {/* A square window onto the portrait, centred on the head. */}
          <Image
            src={brand.image.src}
            alt={brand.image.alt}
            fill
            sizes="(min-width: 1024px) 513px, 100vw"
            className="object-cover"
            style={{ objectPosition: "55% 30%" }}
          />
        </div>

        <div
          data-reveal="right"
          className="relative isolate flex flex-col gap-(--space-24) overflow-hidden rounded-m bg-surface p-(--space-24) lg:p-(--space-48)"
        >
          {/* Figma's export of the cropped fill: the crop and its 30% opacity are
              baked into the file (alpha 0.3), so it is stretched to the card as
              Figma does and gets no CSS opacity on top. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/dna/card-texture.webp"
            alt=""
            aria-hidden
            className="absolute inset-0 -z-10 size-full object-fill"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/dna/logo-art.svg" alt="Odyssey" className="motion-float h-[108px] w-[140px] object-contain" />
          <div className="flex flex-col gap-(--space-8)">
            <h2 className="type-statement-sm text-fg">{brand.title}</h2>
            <div className="type-body-l flex flex-col text-fg">
              {brand.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** FEEL THE SHIFT / LIVE THE CHANGE — team photo, copy and the six traits. */
export function DnaTeam({ team }: { team: DnaPage["team"] }) {
  return (
    <section className="relative isolate overflow-hidden bg-surface text-fg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/dna/team-bg.svg"
        alt=""
        aria-hidden
        className="motion-parallax absolute top-0 left-1/2 -z-10 h-[520px] w-[max(100%,1440px)] max-w-none -translate-x-1/2"
      />
      <div className="container-page section-y flex flex-col gap-(--space-32)">
        <h2 className="type-heading-2xl text-center text-[40px] leading-[1.1] md:text-[64px] lg:text-[96px] lg:leading-[80px]">
          {team.headline.map((line) => (
            <span key={line} data-reveal="mask" className="block overflow-hidden">
              <span>{line}</span>
            </span>
          ))}
        </h2>

        <div className="grid gap-(--space-32) lg:grid-cols-[731fr_513fr] lg:items-center">
          <div data-reveal="wipe" className="relative aspect-[731/487] w-full overflow-hidden rounded-l">
            <Image
              src={team.image.src}
              alt={team.image.alt}
              fill
              sizes="(min-width: 1024px) 731px, 100vw"
              className="object-cover"
            />
          </div>
          <div data-reveal="right" className="type-body-l flex flex-col gap-(--space-24) text-fg-muted">
            <p>{team.intro}</p>
            <div className="flex flex-col gap-(--space-8)">
              <p>{team.listTitle}</p>
              <ul className="list-disc ps-8">
                {team.list.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ul>
            </div>
            <p>{team.outro}</p>
          </div>
        </div>

        <ul data-reveal-group className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-3">
          {team.traits.map((trait) => (
            <li key={trait.title} className="flex flex-col gap-(--space-12) p-(--space-24)">
              <div className="flex items-center gap-(--space-8)">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/dna/list-icon.svg" alt="" aria-hidden className="dna-pop size-6" />
                <h3 className="type-heading-m text-fg">{trait.title}</h3>
              </div>
              <p className="type-body-m px-(--space-32) text-fg">{trait.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
