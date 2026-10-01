"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { preconnect } from "react-dom";
import { youTubeId, youTubeStart } from "@odyssey/contract";
import type { Media } from "@/lib/content";
import { announcePlay, onOtherPlay } from "@/lib/clip-bus";
import { useT } from "@/i18n/LocaleProvider";

/**
 * Figma 658:14798 — the interview clip, played on this page.
 *
 * A "facade": until someone presses play, this is the cover and a play button,
 * not YouTube. The embed costs ~1 MB of script and sets YouTube cookies, so it
 * loads only for people who actually watch. Pressing play swaps in the
 * youtube-nocookie player with autoplay, so it is one tap, not two.
 *
 * - Hovering or focusing the button warms the connection to YouTube, so the
 *   player is already on its way when the click lands.
 * - The facade is a real link to the video: without JavaScript it still opens
 *   the clip on YouTube.
 * - `playsinline` keeps iPhones from jumping to fullscreen; fullscreen stays
 *   one button away in the player itself.
 * - `referrerpolicy` has to allow the origin: YouTube refuses to play an embed
 *   it cannot attribute (error 153).
 * - Focus moves into the player once it loads, so keyboard users can pause
 *   with Space straight away.
 * - A URL that is not YouTube falls back to the cover linking out.
 */
export function VideoPlayer({
  videoUrl,
  title,
  cover,
  priority = false,
  sizes = "(min-width: 1440px) 1276px, 100vw",
}: {
  videoUrl: string;
  title: string;
  cover: Media;
  priority?: boolean;
  sizes?: string;
}) {
  const t = useT();
  const id = youTubeId(videoUrl);
  const start = youTubeStart(videoUrl);
  const [playing, setPlaying] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const key = useId();

  // One clip at a time: another video starting sends this one back to its cover.
  useEffect(() => onOtherPlay(key, () => setPlaying(false)), [key]);

  const warm = () => {
    preconnect("https://www.youtube-nocookie.com");
    preconnect("https://www.google.com");
    preconnect("https://i.ytimg.com");
  };

  const embed = id
    ? `https://www.youtube-nocookie.com/embed/${id}?${new URLSearchParams({
        autoplay: "1",
        playsinline: "1",
        rel: "0",
        ...(start ? { start: String(start) } : {}),
      })}`
    : null;

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-surface-inverse">
      {playing && embed ? (
        <iframe
          ref={frame}
          src={embed}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => frame.current?.focus()}
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <a
          href={id ? `https://www.youtube.com/watch?v=${id}` : videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.playVideo(title)}
          onPointerEnter={warm}
          onFocus={warm}
          onClick={(event) => {
            if (!embed) return; // not YouTube: let the link open it
            event.preventDefault();
            announcePlay(key);
            setPlaying(true);
          }}
          className="group absolute inset-0 block [--focus-ring:var(--ds-focus-ring-color-invert)] focus-visible:outline-offset-[-4px]"
        >
          <Image
            src={cover.src}
            alt=""
            fill
            priority={priority}
            sizes={sizes}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          {/* Figma "Play button": a 30% black disc, 88px on the 1276px frame. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/discover/play-button.svg"
            alt=""
            aria-hidden
            className="absolute top-1/2 left-1/2 w-[clamp(56px,6.9%,88px)] -translate-x-1/2 -translate-y-1/2 transition-transform duration-200 group-hover:scale-110 group-active:scale-95"
          />
        </a>
      )}
    </div>
  );
}
