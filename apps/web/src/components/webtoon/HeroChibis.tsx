"use client";

import { useState } from "react";

/**
 * The six little chibis on the hero's hills, cut out of the ground art so the
 * mouse can play with them: pointing at one makes it hop (squash and
 * stretch), clicking or tapping one makes it flip.
 * Boxes are Figma pixels on the 1280×609 frame, like BooHero's parts. Purely
 * decorative: hidden from assistive tech, and nothing moves for anyone who asks
 * for reduced motion.
 */
type Chibi = { id: string; x: number; y: number; w: number; h: number };

const chibis: Chibi[] = [
  { id: "sunny", x: 43.3, y: 271.6, w: 65.2, h: 81.4 },
  { id: "cat", x: 262.7, y: 492.9, w: 83.9, h: 89.5 },
  { id: "ghost", x: 636.9, y: 502.7, w: 80, h: 78.8 },
  { id: "bunny", x: 965.8, y: 458.2, w: 67.6, h: 92.3 },
  { id: "headphones", x: 1058.2, y: 355.1, w: 70.1, h: 82.5 },
  { id: "grey", x: 1197.8, y: 298.2, w: 54.6, h: 72.2 },
];

const px = (n: number) => `calc(${n} * var(--u))`;

export function HeroChibis() {
  const [flipping, setFlipping] = useState<string | null>(null);

  return (
    <div aria-hidden className="absolute inset-0">
      {chibis.map((chibi) => (
        <span
          key={chibi.id}
          className="group absolute cursor-pointer"
          style={{
            left: px(chibi.x),
            top: px(chibi.y),
            width: px(chibi.w),
            height: px(chibi.h),
          }}
          onClick={() => setFlipping(chibi.id)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- vector, cut from the hero art */}
          <img
            src={`/images/boo-buddies/hero/chibi/${chibi.id}.svg`}
            alt=""
            width={chibi.w}
            height={chibi.h}
            draggable={false}
            onAnimationEnd={() => setFlipping((id) => (id === chibi.id ? null : id))}
            className={`size-full max-w-none select-none motion-reduce:animate-none ${
              flipping === chibi.id
                ? "origin-center animate-[boo-flip_700ms_cubic-bezier(.34,1.3,.64,1)]"
                : "origin-bottom group-hover:animate-[boo-hop_650ms_ease-out]"
            }`}
          />
        </span>
      ))}
    </div>
  );
}
