import Image from "next/image";
import type { VlogClip } from "@/lib/content";

/**
 * Figma 645:12071 — a vertical TikTok clip card (9:16, radius 16).
 *
 * The card is a link to the clip on TikTok, opened in a new tab; on a phone
 * with the app installed, TikTok's universal link opens it in the app. The
 * page itself loads nothing from TikTok: the cover is ours.
 *
 * Figma shows a like count in the corner; it is left out until there is a real
 * number to show. TikTok's public oEmbed does not expose likes (the Display API
 * does, after app review), and `like_count` is still read, just not drawn.
 */
export function TikTokClip({
  clip,
  sizes,
  priority = false,
}: {
  clip: VlogClip;
  sizes: string;
  priority?: boolean;
}) {
  const title = clip.title || "Odyssey Vlog";
  return (
    <a
      href={clip.videoUrl ?? "https://www.tiktok.com/"}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`ดูบน TikTok: ${title} (เปิดในแท็บใหม่)`}
      className="group relative block aspect-[9/16] w-full overflow-hidden rounded-(--ds-sizing-16) bg-surface-inverse [container-type:inline-size] focus-visible:outline-offset-[-4px]"
    >
      <Image
        src={clip.thumb.src}
        alt=""
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/discover/play-button.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 w-[12.4%] min-w-8 -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 group-hover:scale-110"
      />
    </a>
  );
}
