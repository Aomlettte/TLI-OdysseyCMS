import type { ReactNode } from "react";
import type { SectionListing } from "@/lib/content";
import { socialLinks } from "@/config/site";
import { TikTokClip } from "@/components/content/TikTokClip";
import { VlogPlayer } from "@/components/content/VlogPlayer";

const TIKTOK =
  socialLinks.find((link) => link.icon === "tiktok")?.href ??
  "https://www.tiktok.com/";

/**
 * Figma 645:12071 "List vlog" — the Odyssey Vlog section page.
 *
 * A brand-blue band with the section's name and description, then "Our Vlog"
 * with the Follow-us box, then every clip as a 9:16 card that plays in the
 * VlogPlayer modal, next/previous through this page's clips (four across at
 * 1440: 295 + 32 gap). The grid is the section listing, so a
 * clip published in the back office appears here; `pagination` is the shared
 * pager from the section route.
 */
export function VlogListing({
  listing,
  pagination,
}: {
  listing: SectionListing;
  pagination: ReactNode;
}) {
  return (
    <>
      {/* Figma 645:12719 — 295px band: texture at 15%, the wave line on top. */}
      <section className="relative isolate overflow-hidden bg-brand text-fg-invert">
        {/* eslint-disable @next/next/no-img-element -- decorative art, drawn as in Figma */}
        <img
          src="/images/vlog/header-texture.jpg"
          alt=""
          aria-hidden
          className="absolute top-[-270.79%] left-[-10.07%] -z-10 h-[391.16%] w-[120.14%] max-w-none opacity-15"
        />
        <img
          src="/images/vlog/header-wave.svg"
          alt=""
          aria-hidden
          className="absolute top-[46px] left-0 -z-10 h-[249px] w-full max-w-none"
        />
        {/* eslint-enable @next/next/no-img-element */}
        <div className="container-page flex min-h-[220px] flex-col items-center justify-center gap-(--space-2) py-(--space-48) text-center lg:h-[295px] lg:py-(--space-72)">
          <h1 className="type-heading-xl">{listing.section.name}</h1>
          {listing.section.description && (
            <p className="type-label-l max-w-[900px] text-balance">
              {listing.section.description}
            </p>
          )}
        </div>
      </section>

      <section className="bg-surface text-fg">
        <div className="container-page flex flex-col gap-(--space-32) py-(--space-48) lg:py-(--space-72)">
          <div className="flex flex-col gap-(--space-24) sm:flex-row sm:items-center sm:justify-between">
            <h2 className="type-heading-xl">Our Vlog</h2>
            <FollowUs />
          </div>

          {listing.clips.length === 0 ? (
            <p className="type-body-m text-fg-muted">ยังไม่มีคลิป</p>
          ) : (
            <VlogPlayer clips={listing.clips}>
              <ul className="grid grid-cols-2 gap-x-(--space-16) gap-y-(--space-32) sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-(--space-32) lg:gap-y-(--space-72)">
                {listing.clips.map((clip, index) => (
                  <li key={clip.id}>
                    <TikTokClip
                      clip={clip}
                      priority={index < 4}
                      sizes="(min-width: 1024px) 295px, (min-width: 640px) 33vw, 50vw"
                    />
                  </li>
                ))}
              </ul>
            </VlogPlayer>
          )}

          {pagination}
        </div>
      </section>
    </>
  );
}

/**
 * Figma 656:13376 — "Follow us: [TikTok] | (logo) Odyssey" on the brand's
 * darkest ocean, radius 16. One link: it all means "follow us on TikTok".
 */
function FollowUs() {
  return (
    <a
      href={TIKTOK}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Follow Odyssey on TikTok"
      className="flex w-full items-center justify-between gap-(--space-16) rounded-(--ds-sizing-16) bg-surface-inverse p-(--space-24) text-fg-invert transition-opacity [--focus-ring:var(--ds-focus-ring-color-primary)] hover:opacity-90 sm:w-[404px]"
    >
      <span className="flex items-center gap-(--space-8)">
        <span className="type-heading-s whitespace-nowrap">Follow us:</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/vlog/tiktok-badge.png"
          alt="TikTok"
          width={111}
          height={48}
          className="h-12 w-[111px] rounded-(--ds-sizing-8) border border-(--ds-brand-secondary-innovation-mist-000)"
        />
      </span>
      <span
        aria-hidden
        className="h-6 w-px shrink-0 bg-(--ds-brand-secondary-innovation-mist-000)"
      />
      <span className="flex items-center gap-(--space-8)">
        <span className="grid size-8 shrink-0 place-items-center rounded-circle bg-(--ds-brand-secondary-crystal-white)">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark.svg" alt="" className="w-[25.3px]" />
        </span>
        <span className="type-heading-m whitespace-nowrap">Odyssey</span>
      </span>
    </a>
  );
}
