import Image from "next/image";
import type { AvatarTone, Testimonial } from "@/lib/content";

const toneBg: Record<AvatarTone, string> = {
  blossom: "bg-tone-blossom",
  green: "bg-tone-green",
  blue: "bg-tone-blue",
  iris: "bg-tone-iris",
  sky: "bg-tone-sky",
  midnight: "bg-tone-midnight",
  sand: "bg-tone-sand",
  mint: "bg-tone-mint",
  ocean: "bg-tone-ocean",
};

/**
 * Figma: Testimonial Card — cut-out portrait on a pastel frame (circle or
 * 42px squircle), name, role, quote.
 * Each portrait is placed by hand in Figma, so `avatarCrop` carries its size
 * and offset in % of the frame; without it the image fills the frame, top
 * edge aligned. The shape alternates circle / 42px square by list position.
 */
export function TestimonialCard({ item }: { item: Testimonial }) {
  // `rounded-l` would be Tailwind's left-side radius (4px), not the 42px token.
  const shape = item.avatarShape === "circle" ? "rounded-circle" : "rounded-(--radius-l)";
  const crop = item.avatarCrop;
  // Figma frame, in % of the card width. Default: the 240px tile on a 295 card.
  const box = item.avatarBox ?? { size: 81.356, left: 9.322, top: 0 };

  return (
    <figure className="flex w-(--testimonial-card-width) shrink-0 snap-start flex-col items-center">
      {/* 240/295 band: every card's text starts at the same line, whatever the
          frame inside does (Figma drops Fai's tile 9px and shrinks it). The
          frame is square by aspect-ratio and offset with a margin, because a
          % height or top would resolve against the band's height, not the
          card's width, and squash the circle into an ellipse. */}
      <div className="relative aspect-[295/240] max-h-[240px] w-full">
        <div
          className={`absolute aspect-square overflow-hidden ${shape} ${toneBg[item.avatarTone]}`}
          // Never larger than 240px; when capped, it keeps its centre.
          style={{
            width: `min(${box.size}%, 240px)`,
            left: `calc(${box.left + box.size / 2}% - min(${box.size}%, 240px) / 2)`,
            marginTop: `${box.top}%`,
          }}
        >
          <Image
            src={item.avatar.src}
            alt={item.avatar.alt}
            width={item.avatar.width}
            height={item.avatar.height}
            sizes="240px"
            // Top edge of the upload pinned to the top of the frame: heads
            // stay in, and any excess is cropped off the bottom.
            className="absolute max-w-none object-cover object-top"
            style={{
              width: `${crop?.width ?? 100}%`,
              height: `${crop?.height ?? 100}%`,
              left: `${crop?.left ?? 0}%`,
              top: `${crop?.top ?? 0}%`,
            }}
          />
        </div>
      </div>
      <div className="flex w-full flex-col gap-(--space-16) px-(--space-24) py-(--space-16)">
        <figcaption className="flex flex-col gap-(--space-4)">
          <span className="type-heading-l text-highlight">{item.name}</span>
          <span className="type-metadata-m text-fg-invert/80">{item.role}</span>
        </figcaption>
        <blockquote className="type-body-m text-fg-invert">{item.quote}</blockquote>
      </div>
    </figure>
  );
}
