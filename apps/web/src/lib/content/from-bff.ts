import type { Card, MediaRef, PostDetail, Testimonial as ApiTestimonial, WebtoonSeries } from "@odyssey/contract";
import type {
  AvatarTone,
  ImageCrop,
  Media,
  PortfolioItem,
  Post,
  PostFull,
  Project,
  Testimonial,
  VlogClip,
  WebtoonEpisode,
} from "./types";
import { dictionary, type Locale } from "@/i18n";

/**
 * Contract shapes -> the shapes the Figma components already take.
 *
 * The components are the design; they do not change because the data moved.
 * What the CMS has no column for — a focal point, a hand-placed crop, the tone
 * behind a portrait — is presentation, and keeps its default here rather than
 * becoming a field an editor has to fill in.
 */

/** Published posts always have a cover (a CHECK constraint says so). */
export function toMedia(ref: MediaRef | null, fallbackAlt = ""): Media | null {
  if (!ref) return null;
  return {
    src: ref.url,
    alt: ref.alt ?? fallbackAlt,
    // Non-images have no dimensions; 3:2 matches the card frames.
    width: ref.width ?? 1200,
    height: ref.height ?? 800,
  };
}

/** ISO timestamp -> the `YYYY-MM-DD` the cards format. */
const day = (iso: string) => iso.slice(0, 10);

export function cardToPost(card: Card, section: string, locale: Locale): Post | null {
  const cover = toMedia(card.cover, card.title);
  // A card with no picture would break the layout; skip rather than render a hole.
  if (!cover) return null;

  // A webtoon episode reads as Figma's "New! Episode: ตอนที่ 17" ("New! Episode
  // 17" in English), its own
  // title underneath. A curated slot always serves the series' newest episode.
  const episode = card.kind === "webtoon_episode" && card.episodeNumber !== null ? card.episodeNumber : null;

  return {
    slug: card.slug,
    category: section,
    label: card.label,
    title: episode === null ? card.title : dictionary(locale).episodeCard(episode, card.isNew),
    // video_interview cards show the interviewee where the preview would go.
    excerpt:
      episode !== null
        ? card.title
        : card.interviewee
          ? [card.interviewee.name, card.interviewee.title].filter(Boolean).join(" · ")
          : (card.preview ?? ""),
    publishedAt: day(card.publishAt),
    cover,
    ...(card.linkUrl ? { videoUrl: card.linkUrl } : {}),
    // hasPlayIcon is the interview flag from v_card; a vlog is a clip too.
    ...(card.hasPlayIcon || card.format === "vlog" ? { isClip: true } : {}),
    href: card.href,
  };
}

export const cardsToPosts = (cards: Card[], section: string, locale: Locale): Post[] =>
  cards.map((card) => cardToPost(card, section, locale)).filter((post): post is Post => post !== null);

/**
 * A post as the detail page shows it. Shared by the page and the back office's
 * preview, so the preview cannot drift from what gets published. `cover`
 * stands in when the post has none (only a draft can: publishing needs one).
 */
export function detailToPostFull(
  post: PostDetail,
  related: Card[],
  locale: Locale,
  cover: Media | null = toMedia(post.cover, post.title),
): PostFull | null {
  if (!cover) return null;
  return {
    slug: post.slug,
    format: post.format,
    category: post.section.slug,
    section: post.section,
    label: post.label,
    title: post.title,
    excerpt: post.preview ?? "",
    publishedAt: day(post.publishAt),
    cover,
    href: post.href,
    body: post.body,
    gallery: post.gallery.flatMap((ref) => {
      const media = toMedia(ref);
      return media ? [media] : [];
    }),
    tags: post.tags,
    author: post.author ? { name: post.author.name, avatar: toMedia(post.author.avatar) } : null,
    viewCount: post.viewCount,
    ...(post.videoUrl ? { videoUrl: post.videoUrl } : {}),
    interviewee: post.interviewee,
    seo: post.seo,
    related: cardsToPosts(related, post.section.slug, locale),
  };
}

export function cardToVlogClip(card: Card): VlogClip | null {
  const thumb = toMedia(card.cover, card.title);
  if (!thumb) return null;
  return {
    id: card.slug,
    title: card.title,
    thumb,
    likes: card.likeCount ?? 0,
    ...(card.linkUrl ? { videoUrl: card.linkUrl } : {}),
  };
}

export function cardToProject(card: Card): Project | null {
  const cover = toMedia(card.cover, card.title);
  if (!cover) return null;
  return {
    slug: card.slug,
    name: card.title,
    summary: card.preview ?? "",
    publishedAt: day(card.publishAt),
    cover,
    href: card.href,
  };
}

/**
 * A card in the `portfolio` section -> a Portfolios grid item. `crops` is the
 * Figma art direction, looked up by the picture's storage key (the tail of its
 * URL), so only the seeded pictures get it.
 */
export function cardToPortfolioItem(
  card: Card,
  crops: Record<string, ImageCrop>,
): PortfolioItem | null {
  const image = toMedia(card.cover, card.title);
  if (!image) return null;
  const crop = Object.entries(crops).find(([key]) => image.src.endsWith(`/${key}`))?.[1];
  return {
    slug: card.slug,
    href: card.href,
    title: card.title,
    description: card.preview ?? "",
    publishedAt: day(card.publishAt),
    image,
    ...(crop ? { crop } : {}),
  };
}

export function seriesToEpisodes(series: WebtoonSeries | null): WebtoonEpisode[] {
  if (!series) return [];
  return series.episodes.flatMap((episode) => {
    const cover = toMedia(episode.cover ?? series.cover, episode.title);
    if (!cover) return [];
    return [
      {
        slug: `${series.slug}-${episode.number}`,
        label: `EP.${episode.number} ${episode.title}`,
        number: episode.number,
        title: episode.title,
        excerpt: episode.preview ?? "",
        publishedAt: day(episode.publishAt),
        cover,
        isNew: episode.isNew,
        href: episode.readUrl,
      },
    ];
  });
}

/**
 * Portrait tint. The schema stores one hex (`testimonial.accent_color`); the
 * design names a palette. Map to the nearest named tone so editors keep picking
 * a colour rather than learning the design system's vocabulary.
 */
const TONES: Record<AvatarTone, [number, number, number]> = {
  blossom: [0xff, 0xc0, 0xd9],
  green: [0x0b, 0xff, 0x8d],
  blue: [0x1e, 0x52, 0xff],
  iris: [0x8b, 0x7c, 0xff],
  sky: [0x9e, 0xd8, 0xff],
  midnight: [0x10, 0x18, 0x40],
  sand: [0xf2, 0xd9, 0xa8],
  mint: [0xb8, 0xf5, 0xd8],
  ocean: [0x0e, 0x7c, 0x9c],
};

export function toneFor(hex: string | null): AvatarTone {
  if (!hex) return "blossom";
  const value = hex.replace("#", "");
  const rgb: [number, number, number] = [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
  if (rgb.some(Number.isNaN)) return "blossom";

  let best: AvatarTone = "blossom";
  let bestDistance = Infinity;
  for (const [name, target] of Object.entries(TONES) as [AvatarTone, [number, number, number]][]) {
    const distance =
      (rgb[0] - target[0]) ** 2 + (rgb[1] - target[1]) ** 2 + (rgb[2] - target[2]) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = name;
    }
  }
  return best;
}

export function toTestimonial(item: ApiTestimonial, index: number): Testimonial | null {
  const avatar = toMedia(item.photo, item.name);
  if (!avatar) return null;
  return {
    id: `${index}-${item.name}`,
    name: item.name,
    role: item.team ?? "",
    quote: item.quote,
    avatar,
    // Shape and frame geometry are Figma's, not the editor's. The list sets
    // the real shape by position (getHomePage); this is only a default.
    avatarShape: "circle",
    avatarTone: toneFor(item.accentColor),
  };
}
