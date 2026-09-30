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

/**
 * Plays Odyssey Vlog clips on the site instead of sending people to TikTok.
 *
 * Wrap a list of clips in <VlogPlayer clips={...}>; every TikTokClip inside
 * then opens this full-screen viewer on its clip — a dark stage like a story
 * viewer: one segment per clip along the top, the clip as large as the screen
 * allows, the neighbouring covers peeking at the sides (desktop), and DS
 * carousel navigation (invert) beside it. ←/→ (or ↑/↓) step, Esc closes, and
 * a clip that finishes moves on to the next one.
 *
 * The video is TikTok's own embed player (tiktok.com/player/v1/<id>), so
 * nothing is re-hosted and TikTok still counts the view. A clip whose URL has
 * no video id (a vm.tiktok.com short link, say) cannot be embedded, and its
 * card keeps linking out.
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

const playerSrc = (id: string) =>
  `https://www.tiktok.com/player/v1/${id}?autoplay=1&music_info=1&description=1&rel=0&loop=0`;

/** DS carousel/navigation, invert (on the dark stage), size L. */
const NAV =
  "grid size-12 shrink-0 place-items-center rounded-circle border-(length:--ds-carousel-navigation-sizing-default-size-l-border-width) border-(--ds-carousel-navigation-color-default-border-color-invert) bg-(--ds-carousel-navigation-color-default-bg-color-invert) text-(--ds-carousel-navigation-color-default-icon-color-invert) shadow-(--ds-shadow-lv2) transition-colors [--focus-ring:var(--ds-focus-ring-color-invert)] hover:bg-(--ds-carousel-navigation-color-on-hover-bg-color-invert) active:bg-(--ds-carousel-navigation-color-on-press-bg-color-invert)";

export function VlogPlayer({
  clips,
  children,
}: {
  clips: VlogClip[];
  children: ReactNode;
}) {
  const playable = clips.filter((clip) => tiktokVideoId(clip.videoUrl));
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);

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
  const prev = index !== null && index > 0 ? playable[index - 1] : null;
  const next = index !== null && index < last ? playable[index + 1] : null;

  return (
    <PlayerContext.Provider value={{ open }}>
      {children}
      <dialog
        ref={dialog}
        aria-label={clip?.title || "Odyssey Vlog"}
        onClose={() => {
          document.documentElement.style.overflow = "";
          setIndex(null);
        }}
        onKeyDown={(event) => {
          const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          if (!by) return;
          event.preventDefault();
          step(by);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-fg-invert backdrop:bg-(--ds-color-accent-bg-overlay) backdrop:backdrop-blur-md"
      >
        {clip && id && index !== null && (
          <div
            ref={stage}
            tabIndex={-1}
            onClick={(event) => {
              // Empty stage around the clip closes, as a backdrop would.
              if (event.target === event.currentTarget) close();
            }}
            className="relative flex size-full flex-col items-center justify-center gap-(--space-16) bg-black/70 px-(--space-16) pt-[76px] pb-(--space-16) outline-none sm:py-(--space-24)"
          >
            <button
              type="button"
              onClick={close}
              aria-label="ปิด"
              className="absolute top-(--space-16) right-(--space-16) z-10 grid size-12 place-items-center rounded-circle bg-white/10 text-(--ds-icon-button-color-ghost-default-icon-color-invert) transition-colors [--focus-ring:var(--ds-focus-ring-color-invert)] hover:bg-(--ds-icon-button-color-ghost-on-hover-bg-color-invert) active:bg-(--ds-icon-button-color-ghost-on-press-bg-color-invert) sm:top-(--space-24) sm:right-(--space-24)"
            >
              <Icon name="x" size={24} />
            </button>

            {/* The clip, one segment per clip above it, the neighbours at the sides. */}
            <div className="pointer-events-none flex w-full items-center justify-center gap-(--space-24) lg:gap-(--space-32)">
              <Peek clip={prev} onClick={() => step(-1)} side="prev" />
              <div className="pointer-events-auto hidden w-12 sm:block">
                {prev && (
                  <button
                    type="button"
                    aria-label="คลิปก่อนหน้า"
                    onClick={() => step(-1)}
                    className={NAV}
                  >
                    <Icon
                      name="caret-left"
                      size="var(--ds-carousel-navigation-sizing-default-size-l-icon-size)"
                    />
                  </button>
                )}
              </div>

              <div className="pointer-events-auto flex w-[min(100%,calc((100dvh-290px)*9/16.8),440px)] sm:w-[min(100%,calc((100dvh-200px)*9/16.8),440px)] flex-col gap-(--space-12)">
                {playable.length > 1 && (
                  <div
                    className="flex gap-(--space-4)"
                    role="tablist"
                    aria-label="คลิป"
                  >
                    {playable.map((item, at) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={at === index}
                        aria-label={`คลิปที่ ${at + 1}: ${item.title || "Odyssey Vlog"}`}
                        onClick={() => go(at)}
                        className="group flex h-4 flex-1 items-center [--focus-ring:var(--ds-focus-ring-color-invert)]"
                      >
                        <span
                          className={`h-[3px] w-full rounded-full transition-colors ${
                            at <= index
                              ? "bg-white"
                              : "bg-white/30 group-hover:bg-white/60"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div className="relative aspect-[9/16.8] w-full overflow-hidden rounded-(--ds-sizing-16) bg-black shadow-(--ds-shadow-lv3)">
                  <iframe
                    key={id}
                    src={playerSrc(id)}
                    title={clip.title || "Odyssey Vlog"}
                    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 size-full border-0"
                  />
                </div>

                <div className="flex items-start justify-between gap-(--space-12)">
                  <p className="type-label-m min-w-0 line-clamp-2 text-fg-invert/90">
                    {clip.title || "Odyssey Vlog"}
                  </p>
                  <a
                    href={clip.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="type-label-m-strong inline-flex shrink-0 items-center gap-(--space-4) rounded-(--ds-sizing-8) px-(--space-8) py-(--space-2) text-(--ds-tertiary-button-color-default-text-color-invert) transition-colors [--focus-ring:var(--ds-focus-ring-color-invert)] hover:bg-white/10"
                  >
                    <Icon name="tiktok" size={16} />
                    เปิดใน TikTok
                  </a>
                </div>

                {/* Phones: no room beside the clip, so the controls sit under it. */}
                <div className="flex items-center justify-between sm:hidden">
                  <button
                    type="button"
                    aria-label="คลิปก่อนหน้า"
                    onClick={() => step(-1)}
                    disabled={!prev}
                    className={`${NAV} disabled:invisible`}
                  >
                    <Icon
                      name="caret-left"
                      size="var(--ds-carousel-navigation-sizing-default-size-l-icon-size)"
                    />
                  </button>
                  <span
                    className="type-label-m tabular-nums"
                    aria-live="polite"
                  >
                    {index + 1} / {playable.length}
                  </span>
                  <button
                    type="button"
                    aria-label="คลิปถัดไป"
                    onClick={() => step(1)}
                    disabled={!next}
                    className={`${NAV} disabled:invisible`}
                  >
                    <Icon
                      name="caret-right"
                      size="var(--ds-carousel-navigation-sizing-default-size-l-icon-size)"
                    />
                  </button>
                </div>
              </div>

              <div className="pointer-events-auto hidden w-12 sm:block">
                {next && (
                  <button
                    type="button"
                    aria-label="คลิปถัดไป"
                    onClick={() => step(1)}
                    className={NAV}
                  >
                    <Icon
                      name="caret-right"
                      size="var(--ds-carousel-navigation-sizing-default-size-l-icon-size)"
                    />
                  </button>
                )}
              </div>
              <Peek clip={next} onClick={() => step(1)} side="next" />
            </div>
          </div>
        )}
      </dialog>
    </PlayerContext.Provider>
  );
}

/** The neighbouring clip's cover, dimmed, at the side of the stage (desktop). */
function Peek({
  clip,
  onClick,
  side,
}: {
  clip: VlogClip | null;
  onClick: () => void;
  side: "prev" | "next";
}) {
  return (
    <div className="hidden w-[180px] shrink-0 lg:block">
      {clip && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={onClick}
          className="pointer-events-auto relative block aspect-[9/16] w-full overflow-hidden rounded-(--ds-sizing-12) opacity-50 transition-opacity hover:opacity-80"
          title={side === "prev" ? "คลิปก่อนหน้า" : "คลิปถัดไป"}
        >
          <Image
            src={clip.thumb.src}
            alt=""
            fill
            sizes="180px"
            className="object-cover"
          />
        </button>
      )}
    </div>
  );
}
