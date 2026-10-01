"use client";

import type { VlogClip } from "@/lib/content/types";
import { TikTokClip } from "@/components/content/TikTokClip";
import { VlogPlayer } from "@/components/content/VlogPlayer";
import { LoadMore, useInfinitePages } from "@/components/page/useInfinitePages";

/**
 * The vlog grid, nine clips at a time and more as you scroll. The player gets
 * every clip loaded so far, so next/previous runs across the pages too.
 */
const pickClips = (page: { clips: unknown[] }) => page.clips as VlogClip[];
const clipKey = (clip: VlogClip) => clip.id;

export function InfiniteVlogGrid({
  section,
  chip,
  page,
  totalPages,
  clips,
}: {
  section: string;
  chip: string | null;
  page: number;
  totalPages: number;
  clips: VlogClip[];
}) {
  const list = useInfinitePages({ section, chip, page, totalPages, initial: clips, pick: pickClips, keyOf: clipKey });
  return (
    <>
      <VlogPlayer clips={list.items}>
        <ul data-reveal-group className="grid grid-cols-2 gap-x-(--space-16) gap-y-(--space-32) sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-(--space-32) lg:gap-y-(--space-72)">
          {list.items.map((clip, index) => (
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
      <LoadMore loadMore={list.loadMore} state={list.state} done={list.done} />
    </>
  );
}
