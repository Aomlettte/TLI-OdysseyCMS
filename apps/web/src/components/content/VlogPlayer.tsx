"use client";

import Image from "next/image";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { VlogClip } from "@/lib/content";
import { Icon } from "@/components/ui/Icon";
import { useT } from "@/i18n/LocaleProvider";

/**
 * Plays Odyssey Vlog clips on the site, laid out like TikTok's own web player
 * so it works the way people already expect:
 *
 *   - a black full-screen stage, the clip as tall as the screen allows
 *   - close at the top left, ↑ / ↓ on the right to move through the clips
 *   - the account, a Follow button and the caption at the bottom left
 *   - a panel of every clip on the right (desktop), the playing one marked —
 *     where TikTok shows comments, which its embed does not give out
 *
 * ↑/↓ (and ←/→), the mouse wheel over the stage and a clip that finishes all
 * move to the next or previous clip; Esc closes. The video is TikTok's own
 * embed player (tiktok.com/player/v1/<id>), so nothing is re-hosted and TikTok
 * still counts the view. A clip whose URL has no video id (a vm.tiktok.com
 * short link, say) cannot be embedded, and its card keeps linking out.
 */
type Player = { open: (clipId: string) => boolean };

const PlayerContext = createContext<Player | null>(null);

export const useVlogPlayer = () => useContext(PlayerContext);

/** The numeric id in a TikTok video URL, or null. */
export function tiktokVideoId(url: string | undefined): string | null {
  return (
    url?.match(
      /tiktok\.com\/(?:@[^/]+\/video|v|embed(?:\/v2)?|player\/v1)\/(\d{6,})/,
    )?.[1] ?? null
  );
}

/** "@thailifeinsurance" from a clip URL, for the account line. */
const handleOf = (url: string | undefined) =>
  url?.match(/tiktok\.com\/(@[^/?#]+)/)?.[1] ?? null;

const playerSrc = (id: string) =>
  `https://www.tiktok.com/player/v1/${id}?autoplay=1&music_info=1&description=1&rel=0&loop=0`;

/** How long the wheel is ignored after it moved one clip, as TikTok does. */
const WHEEL_COOLDOWN_MS = 700;

/** Round dark button on the black stage (TikTok's close and ↑/↓). */
const STAGE_BUTTON =
  "grid size-12 shrink-0 place-items-center rounded-circle bg-white/15 text-white transition-colors [--focus-ring:var(--ds-focus-ring-color-invert)] hover:bg-white/25 active:bg-white/35 disabled:pointer-events-none disabled:opacity-30";

export function VlogPlayer({
  clips,
  children,
}: {
  clips: VlogClip[];
  children: ReactNode;
}) {
  const t = useT();
  const playable = clips.filter((clip) => tiktokVideoId(clip.videoUrl));
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const wheelAt = useRef(0);

  const open = useCallback(
    (clipId: string) => {
      const at = playable.findIndex((clip) => clip.id === clipId);
      if (at < 0) return false;
      setIndex(at);
      return true;
    },
    [playable],
  );

  const last = playable.length - 1;
  const go = useCallback(
    (to: number) =>
      setIndex((at) => (at === null ? at : Math.min(Math.max(to, 0), last))),
    [last],
  );
  const step = useCallback(
    (by: number) =>
      setIndex((at) =>
        at === null ? at : Math.min(Math.max(at + by, 0), last),
      ),
    [last],
  );

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (index !== null && !node.open) {
      node.showModal();
      document.documentElement.style.overflow = "hidden";
      // Focus the stage, not the first button: the keys work at once and no
      // control opens looking pressed.
      stage.current?.focus();
    }
    if (index === null && node.open) node.close();
  }, [index]);

  // TikTok's player posts its state to the parent; 0 = the clip ended.
  useEffect(() => {
    if (index === null) return;
    const onMessage = (event: MessageEvent) => {
      if (!/^https:\/\/www\.tiktok\.com$/.test(event.origin)) return;
      let data = event.data as { type?: string; value?: number } | string;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (
        typeof data === "object" &&
        data?.type === "onStateChange" &&
        data.value === 0 &&
        index < last
      )
        step(1);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [index, last, step]);

  const close = () => setIndex(null);
  const clip = index === null ? null : playable[index];
  const id = tiktokVideoId(clip?.videoUrl);
  const handle = handleOf(clip?.videoUrl);
  const hasPrev = index !== null && index > 0;
  const hasNext = index !== null && index < last;
  const title = clip?.title || "Odyssey Vlog";

  return (
    <PlayerContext.Provider value={{ open }}>
      {children}
      <dialog
        ref={dialog}
        aria-label={title}
        onClose={() => {
          document.documentElement.style.overflow = "";
          setIndex(null);
        }}
        onKeyDown={(event) => {
          const by = {
            ArrowRight: 1,
            ArrowDown: 1,
            ArrowLeft: -1,
            ArrowUp: -1,
          }[event.key];
          if (!by) return;
          event.preventDefault();
          step(by);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-black p-0 text-white backdrop:bg-black"
      >
        {clip && id && index !== null && (
          <div className="flex size-full">
            {/* The stage: the clip, close, ↑/↓, account and caption. */}
            <div
              ref={stage}
              tabIndex={-1}
              onWheel={(event) => {
                if (Math.abs(event.deltaY) < 30) return;
                const now = Date.now();
                if (now - wheelAt.current < WHEEL_COOLDOWN_MS) return;
                wheelAt.current = now;
                step(event.deltaY > 0 ? 1 : -1);
              }}
              className="relative flex min-w-0 flex-1 flex-col items-center outline-none lg:justify-center"
            >
              <button
                type="button"
                onClick={close}
                aria-label={t.close}
                className={`${STAGE_BUTTON} absolute top-(--space-16) left-(--space-16) z-10 lg:top-(--space-24) lg:left-(--space-24)`}
              >
                <Icon name="x" size={24} />
              </button>

              <div className="relative mt-(--space-16) aspect-[9/16.8] h-[calc(100dvh-104px)] max-w-[calc(100%-32px)] overflow-hidden rounded-(--ds-sizing-12) bg-black lg:mt-0 lg:h-[calc(100dvh-48px)] lg:max-w-[calc(100%-240px)]">
                <iframe
                  key={id}
                  src={playerSrc(id)}
                  title={title}
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 size-full border-0"
                />
              </div>

              {/* ↑ / ↓ at the right of the stage, as on TikTok (desktop). */}
              <div className="absolute top-1/2 right-(--space-24) hidden -translate-y-1/2 flex-col gap-(--space-16) lg:flex">
                <button
                  type="button"
                  aria-label={t.prevClip}
                  onClick={() => step(-1)}
                  disabled={!hasPrev}
                  className={STAGE_BUTTON}
                >
                  <Icon name="arrow-up" size={24} />
                </button>
                <button
                  type="button"
                  aria-label={t.nextClip}
                  onClick={() => step(1)}
                  disabled={!hasNext}
                  className={STAGE_BUTTON}
                >
                  <Icon name="arrow-down" size={24} />
                </button>
              </div>

              {/* Account, Follow and caption, bottom left (wide screens). */}
              <div className="absolute bottom-(--space-32) left-(--space-24) hidden w-[calc((100%-(100dvh-48px)*9/16.8)/2-48px)] max-w-[360px] flex-col gap-(--space-12) 2xl:flex">
                <AccountLine handle={handle} />
                <p className="type-body-s line-clamp-3 text-white/90">
                  {title}
                </p>
                <OpenOnTikTok href={clip.videoUrl} />
              </div>

              {/* Phones and tablets: the same controls in a row under the clip. */}
              <div className="flex h-[72px] w-full max-w-[calc((100dvh-104px)*9/16.8)] items-center justify-between gap-(--space-12) px-(--space-16) lg:hidden">
                <OpenOnTikTok href={clip.videoUrl} />
                <span className="flex gap-(--space-12)">
                  <button
                    type="button"
                    aria-label={t.prevClip}
                    onClick={() => step(-1)}
                    disabled={!hasPrev}
                    className={STAGE_BUTTON}
                  >
                    <Icon name="arrow-up" size={24} />
                  </button>
                  <button
                    type="button"
                    aria-label={t.nextClip}
                    onClick={() => step(1)}
                    disabled={!hasNext}
                    className={STAGE_BUTTON}
                  >
                    <Icon name="arrow-down" size={24} />
                  </button>
                </span>
              </div>
            </div>

            {/* Every clip, the playing one marked — where TikTok has comments. */}
            <aside
              aria-label={t.allClips}
              className="my-(--space-24) mr-(--space-24) hidden w-[400px] shrink-0 flex-col overflow-hidden rounded-(--ds-sizing-16) bg-(--ds-color-neutral-bg-lv1) text-fg lg:flex"
            >
              <div className="flex items-end justify-between gap-(--space-24) border-b border-(--ds-color-neutral-border-quaternary) px-(--space-24) pt-(--space-24)">
                <span className="type-label-m-strong border-b-2 border-fg pb-(--space-12)">
                  {t.allClips}
                </span>
                <span className="type-label-m pb-(--space-12) text-fg-subtle">
                  {t.clipCount(playable.length)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-(--space-12) px-(--space-24) py-(--space-16) 2xl:hidden">
                <AccountLine handle={handle} dark />
              </div>
              <ul className="grid flex-1 auto-rows-max grid-cols-3 gap-(--space-8) overflow-y-auto px-(--space-24) pb-(--space-24) 2xl:pt-(--space-16)">
                {playable.map((item, at) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => go(at)}
                      aria-current={at === index ? "true" : undefined}
                      aria-label={t.playClip(item.title || "Odyssey Vlog")}
                      // The list scrolls, so anything drawn outside a tile
                      // (an outline, a focus ring) is cut off at its edge:
                      // both are drawn inside the tile instead.
                      className="group relative block aspect-[9/16] w-full overflow-hidden rounded-(--ds-sizing-8) bg-(--ds-color-neutral-bg-lv2) focus-visible:outline-offset-[-3px]"
                    >
                      <Image
                        src={item.thumb.src}
                        alt=""
                        fill
                        sizes="120px"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      {at === index && (
                        <>
                          <span className="pointer-events-none absolute inset-0 rounded-(--ds-sizing-8) border-[3px] border-(--ds-color-accent-action-bg-based)" />
                          <span className="type-label-s absolute inset-x-[3px] bottom-[3px] rounded-b-[5px] bg-black/60 py-(--space-4) text-center text-white">
                            {t.nowPlaying}
                          </span>
                        </>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        )}
      </dialog>
    </PlayerContext.Provider>
  );
}

/** "(avatar) @handle  [Follow]" — Follow opens the account on TikTok. */
function AccountLine({
  handle,
  dark = false,
}: {
  handle: string | null;
  dark?: boolean;
}) {
  if (!handle) return null;
  return (
    <div className="flex items-center gap-(--space-8)">
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-circle ${dark ? "bg-fg text-white" : "bg-white text-black"}`}
      >
        <Icon name="tiktok" size={18} />
      </span>
      <span
        className={`type-label-m-strong min-w-0 truncate ${dark ? "text-fg" : "text-white"}`}
      >
        {handle}
      </span>
      <a
        href={`https://www.tiktok.com/${handle}`}
        target="_blank"
        rel="noopener noreferrer"
        className="type-label-m-strong shrink-0 rounded-(--ds-sizing-8) bg-[#fe2c55] px-(--space-16) py-(--space-4) text-white transition-opacity hover:opacity-90"
      >
        Follow
      </a>
    </div>
  );
}

function OpenOnTikTok({ href }: { href: string | undefined }) {
  const t = useT();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="type-label-m-strong inline-flex w-fit items-center gap-(--space-4) rounded-(--ds-sizing-8) py-(--space-4) text-white/90 transition-colors hover:text-white"
    >
      <Icon name="tiktok" size={16} />
      {t.openInTikTok}
    </a>
  );
}
