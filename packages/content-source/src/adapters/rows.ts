import type { Card, Locale, MediaRef } from "@odyssey/contract";
import { mediaOf, pickLocale, pickLocaleRequired, postHref, type LocalizedText, type MediaMap } from "../localized";

/**
 * The columns every card needs. `v_card` and `v_post_public` expose the same
 * set, so one mapper covers grids, curated slots, related posts and tag pages.
 */
export type CardRow = {
  kind?: string;
  id: string;
  slug: string;
  format: string;
  title: LocalizedText;
  preview: LocalizedText;
  interviewee_name: LocalizedText;
  interviewee_title: LocalizedText;
  card_label: LocalizedText;
  publish_at: Date;
  cover_media_id: string | null;
  has_play_icon: boolean;
  link_url: string | null;
  like_count: number | null;
  section_slug: string | null;
  is_new: boolean;
};

export function toCard(row: CardRow, media: MediaMap, locale: Locale): Card {
  const kind = row.kind === "webtoon_episode" ? "webtoon_episode" : "post";
  const name = pickLocale(row.interviewee_name, locale);

  return {
    kind,
    slug: row.slug,
    format: row.format as Card["format"],
    title: pickLocaleRequired(row.title, locale, `card title (${row.slug})`),
    preview: pickLocale(row.preview, locale),
    interviewee: name === null ? null : { name, title: pickLocale(row.interviewee_title, locale) },
    label: pickLocale(row.card_label, locale) ?? "",
    publishAt: row.publish_at.toISOString(),
    cover: mediaOf(media, row.cover_media_id),
    hasPlayIcon: row.has_play_icon,
    linkUrl: row.link_url,
    likeCount: row.like_count,
    isNew: row.is_new,
    // vlog and webtoon cards leave the site; everything else opens the article.
    href:
      kind === "webtoon_episode" || row.format === "vlog"
        ? (row.link_url ?? "#")
        : postHref(row.section_slug ?? "", row.slug),
  };
}

/** Media ids a set of card rows needs resolved. */
export function cardMediaIds(rows: readonly CardRow[]): string[] {
  return rows.map((r) => r.cover_media_id).filter((id): id is string => id !== null);
}

export type MediaRefMap = Map<string, MediaRef>;
