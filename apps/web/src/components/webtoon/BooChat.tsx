"use client";

import { useEffect, useRef, useState } from "react";
import type { BooCharacter } from "@/lib/content";
import { isTouchDevice, teamsLink, type TeamsLink } from "@/lib/teams";
import { Reveal } from "./Reveal";
import { useT } from "@/i18n/LocaleProvider";

/** Touch screens, and anything narrower than the desktop layout. */
const AUTO_QUERY = "(hover: none), (max-width: 1023px)";
/** How long a bubble stays out, and the pause before the next one. */
const SHOW_MS = 1800;
const GAP_MS = 500;
/** How long the "no Teams app?" line stays after a desktop click. */
const HINT_MS = 12000;

/**
 * Figma 834:28683 — the Chat row: six avatar tiles.
 *
 * With a mouse, a tile's doodle chat bubble pops out on hover. On a tablet or
 * phone there is no hover to discover it with, so while the row is on screen
 * the bubbles pop out by themselves, one tile at a time: the first tile first,
 * then in random order (never the same tile twice running). Scrolling the row
 * out of view and back starts again from the first tile.
 *
 * A tile opens the character's chat in the Microsoft Teams app (lib/teams):
 * on a desktop the browser asks "Open Microsoft Teams?" straight away, and a
 * line under the row offers Teams on the web for anyone without the app; on a
 * phone or tablet the link goes to the app directly.
 */
export function BooChat({ characters }: { characters: BooCharacter[] }) {
  const t = useT();
  const row = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [opening, setOpening] = useState<{ name: string; web: string } | null>(
    null,
  );
  const hint = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(hint.current), []);

  const openTeams = (name: string, link: TeamsLink) => {
    window.location.href = link.app;
    setOpening({ name, web: link.web });
    clearTimeout(hint.current);
    hint.current = setTimeout(() => setOpening(null), HINT_MS);
  };

  useEffect(() => {
    const el = row.current;
    if (!el || characters.length === 0) return;
    const media = window.matchMedia(AUTO_QUERY);
    let visible = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let last = -1;

    const stop = () => {
      clearTimeout(timer);
      timer = undefined;
      last = -1;
      setActive(null);
    };
    const next = () => {
      // The first tile always opens the round; after that, random.
      let i = last === -1 ? 0 : Math.floor(Math.random() * characters.length);
      if (last !== -1 && characters.length > 1 && i === last)
        i = (i + 1) % characters.length;
      last = i;
      setActive(characters[i].id);
      timer = setTimeout(() => {
        setActive(null);
        timer = setTimeout(next, GAP_MS);
      }, SHOW_MS);
    };
    const sync = () => {
      if (media.matches && visible) {
        if (timer === undefined) timer = setTimeout(next, GAP_MS);
      } else stop();
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    media.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
      clearTimeout(timer);
    };
  }, [characters]);

  return (
    <>
      <ul
        ref={row}
        className="grid grid-cols-2 gap-(--space-32) sm:grid-cols-6"
      >
        {characters.map((character, i) => (
          // Staggered after the heading and description above.
          <Reveal as="li" key={character.id} delay={240 + i * 70}>
            <AvatarTile
              character={character}
              active={active === character.id}
              onOpenTeams={openTeams}
            />
          </Reveal>
        ))}
      </ul>
      <p role="status" className="type-body-s min-h-6 text-center text-fg">
        {opening && (
          <>
            {t.openingTeams(opening.name)}{" "}
            <a
              href={opening.web}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-2 hover:no-underline"
            >
              {t.openTeamsWeb}
            </a>
          </>
        )}
      </p>
    </>
  );
}

/**
 * Figma 834:28684 — a 96×136 white tile: the character's drawing cropped to the
 * face in an 80px pastel square, the name under it.
 *
 * It opens the character's chat (`chatHref`). A Teams link opens in the Teams
 * app — see BooChat; anything else opens in a new tab. On hover, keyboard focus or `active` a doodle chat bubble pops out of
 * its top-right corner to say "you can chat". Until the link is set the tile
 * still reacts, but is an `<a>` with no href: not focusable, goes nowhere.
 */
function AvatarTile({
  character,
  active,
  onOpenTeams,
}: {
  character: BooCharacter;
  active: boolean;
  onOpenTeams: (name: string, link: TeamsLink) => void;
}) {
  const t = useT();
  const { box } = character.avatar;
  const teams = teamsLink(character.chatHref);
  // The https deep link, not the launcher page: a phone hands it to the app.
  const href = teams?.web ?? character.chatHref;
  const external = Boolean(href && /^https?:\/\//.test(href));
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={(event) => {
        // Desktop: ask the browser to open the app now, no page in between.
        // A modified click (new tab, new window) keeps the plain link.
        if (!teams || isTouchDevice()) return;
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        )
          return;
        event.preventDefault();
        onOpenTeams(character.name, teams);
      }}
      aria-label={
        href
          ? t.chatWith(character.name, teams ? "teams" : external ? "newTab" : null)
          : undefined
      }
      data-active={active || undefined}
      className="group relative flex w-24 cursor-pointer flex-col items-center gap-(--space-4) rounded-(--ds-sizing-24) bg-surface p-(--space-8) transition-[box-shadow,translate] duration-200 hover:-translate-y-1 hover:shadow-(--ds-shadow-lv2) focus-visible:-translate-y-1 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- doodle, vector */}
      <img
        src="/images/boo-buddies/chat-doodle.svg"
        alt=""
        aria-hidden
        width={44}
        height={38}
        className="pointer-events-none absolute -top-4 -right-5 z-10 origin-bottom-left scale-0 -rotate-45 opacity-0 transition-[scale,rotate,opacity] duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:scale-100 group-hover:rotate-6 group-hover:opacity-100 group-hover:animate-[boo-wiggle_1.6s_ease-in-out_.3s_infinite] group-focus-visible:scale-100 group-focus-visible:rotate-6 group-focus-visible:opacity-100 group-data-active:scale-100 group-data-active:rotate-6 group-data-active:opacity-100 motion-reduce:transition-opacity motion-reduce:group-hover:animate-none"
      />
      <span
        className="relative block size-20 overflow-hidden rounded-(--ds-sizing-16)"
        style={{ backgroundColor: character.avatar.bg }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- vector, placed as in Figma */}
        <img
          src={character.avatar.src}
          alt=""
          className="absolute max-w-none transition-transform duration-300 group-hover:scale-105"
          style={{
            width: box.width,
            height: box.height,
            top: box.top,
            left: `calc(50% + ${box.dx}px)`,
            transform: "translateX(-50%)",
            transformOrigin: "50% 0",
          }}
        />
      </span>
      <span className="w-20 text-center font-display text-[26px] leading-[32px]">
        {character.name}
      </span>
    </a>
  );
}
