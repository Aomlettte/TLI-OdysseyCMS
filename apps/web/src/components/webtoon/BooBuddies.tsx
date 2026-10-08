import Image from "next/image";
import type { BooBuddiesPage, BooCharacter } from "@/lib/content";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { T } from "@/i18n/LocaleProvider";
import { BooCharacters } from "./BooCharacters";
import { BooChat } from "./BooChat";
import { BooHero } from "./BooHero";
import { Reveal } from "./Reveal";

/**
 * Figma 834:28665 (Desktop 1280) / 834:29932 (Tablet 800) / 834:31199 (Mobile
 * 375) — The Boo Buddies.
 *
 * The page sits on the design system's sunshine yellow. The hero is built
 * from its vector parts (BooHero); everything else is live markup so it
 * reflows:
 *   Chat         six avatar tiles, one row → two columns on a phone
 *   Episodes     from the CMS, newest first, each opening on the reader
 *   About        QR banner, the pitch, the community link
 *   Who's in     six character cards → a profile modal
 */
export function BooBuddies({ page }: { page: BooBuddiesPage }) {
  const byId = new Map(page.characters.map((c) => [c.id, c]));
  const chat = page.chatOrder.map((id) => byId.get(id)).filter((c): c is BooCharacter => Boolean(c));

  return (
    <div className="bg-(--ds-brand-secondary-sunshine-yellow-t300) text-fg">
      <h1 className="sr-only">{page.title}</h1>

      <BooHero />

      {/* Chat (Figma 834:28678) */}
      <section className="flex flex-col items-center gap-(--space-32) px-(--space-16) text-center">
        <div className="flex max-w-[570px] flex-col gap-(--space-8)">
          <Reveal as="h2" className="font-display text-[36px] leading-[44px] font-bold">
            {page.chat.title}
          </Reveal>
          <Reveal as="p" delay={120} className="font-body text-[18px] leading-[32px]">
            {page.chat.description}
          </Reveal>
        </div>
        <BooChat characters={chat} />
      </section>

      <div className="mx-auto grid max-w-[1280px] gap-(--space-32) px-(--space-16) py-(--space-72) sm:grid-cols-2 sm:px-(--ds-sizing-40) lg:grid-cols-[543fr_513fr] lg:gap-(--ds-sizing-64) lg:px-(--ds-sizing-80)">
        {/* Episodes (Figma 834:28712) */}
        <section className="flex min-w-0 flex-col gap-(--space-24)">
          <h2 className="font-display text-[30px] leading-[36px] font-bold">Episodes</h2>
          {page.episodes.length === 0 ? (
            <p className="type-body-m text-fg-muted"><T k="noEpisodes" /></p>
          ) : (
            <ol data-reveal-group className="flex flex-col gap-(--space-24)">
              {page.episodes.map((episode) => (
                <li key={episode.number}>
                  <a
                    href={episode.readUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-(--space-8) rounded-(--ds-sizing-16) bg-surface p-(--space-16) transition-shadow hover:shadow-(--ds-shadow-lv2)"
                  >
                    <Icon name="book" className="shrink-0" />
                    <span className="min-w-0 font-display">
                      <span className="text-[30px] leading-[36px] font-bold">
                        <T k="episodeRow" args={[episode.number]} />
                      </span>
                      <span className="text-[26px] leading-[32px]">{episode.title}</span>
                      <span className="sr-only">
                        <T k="newTab" />
                      </span>
                    </span>
                    {episode.isNew && <NewTag />}
                  </a>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* About + Who's in (Figma 834:28800). The 60px lines the banner up
            with the first episode, below the Episodes heading. */}
        <div className="flex min-w-0 flex-col gap-(--space-48) sm:pt-[60px]">
          <section className="flex flex-col gap-(--space-32)">
            <a
              href={page.homeUrl ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="block overflow-hidden rounded-(--ds-sizing-16)"
            >
              <Image
                src="/images/boo-buddies/qr-banner.png"
                alt={page.about.qrAlt}
                width={513}
                height={220}
                // The QR code has to stay scannable: served as the 3× PNG, not
                // re-encoded at q75 by the optimiser.
                unoptimized
                className="h-auto w-full"
              />
            </a>
            <div className="flex flex-col items-start gap-(--space-16)">
              <p className="font-body text-[16px] leading-[28px]">
                <span className="font-display text-[30px] leading-[36px] font-bold">{page.about.name}</span>{" "}
                {page.about.text}
              </p>
              <ButtonLink
                href={page.about.ctaHref}
                variant="solid"
                tone="invert"
                arrow
                target="_blank"
                rel="noopener noreferrer"
              >
                {page.about.cta}
                <span className="sr-only">
                  <T k="newTab" />
                </span>
              </ButtonLink>
            </div>
          </section>

          <hr className="border-0 border-t border-(--ds-brand-secondary-crystal-white)" />

          <BooCharacters title={page.whoTitle} characters={page.characters} />
        </div>
      </div>
    </div>
  );
}

/** Figma Tag_New — Odyssey aurora with nebula text, heading_s. */
function NewTag() {
  return (
    <span className="shrink-0 rounded-(--ds-sizing-24) bg-(--ds-color-odyssey-based-aurora) px-(--space-12) py-(--space-2) font-display text-[26px] leading-[32px] font-bold text-(--ds-color-odyssey-based-nebula)">
      New!
    </span>
  );
}
