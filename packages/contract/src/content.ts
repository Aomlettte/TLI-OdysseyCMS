import { z } from "zod";
import { Body } from "./blocks";
import { IsoDateTime, MediaRef, Slug } from "./primitives";

/** `post.format` (schema.sql `post_format`) plus the pseudo-format of a webtoon episode. */
export const CardFormat = z.enum(["article", "video_interview", "vlog", "webtoon_episode"]);

export const Interviewee = z.object({ name: z.string(), title: z.string().nullable() });

/**
 * One tile in any grid or curated slot — the contract form of `v_card`.
 * Home › Discover mixes posts and webtoon episodes, so both collapse to this.
 */
export const Card = z.object({
  kind: z.enum(["post", "webtoon_episode"]),
  slug: z.string(),
  format: CardFormat,
  title: z.string(),
  preview: z.string().nullable(),
  /** video_interview cards show the interviewee instead of the preview. */
  interviewee: Interviewee.nullable(),
  /** Category name shown on the card ("Knowledge", "Executive interview"). */
  label: z.string(),
  publishAt: IsoDateTime,
  cover: MediaRef.nullable(),
  hasPlayIcon: z.boolean(),
  /** Set when the card leaves the site (vlog → TikTok, webtoon → reader). */
  linkUrl: z.string().nullable(),
  likeCount: z.number().int().nonnegative().nullable(),
  /** "New!" badge — latest published episode of a series. */
  isNew: z.boolean(),
  /** A webtoon episode's number ("ตอนที่ 22"); null for a post. */
  episodeNumber: z.number().int().nonnegative().nullable(),
  /** Where the card navigates to: internal path, or `linkUrl` when external. */
  href: z.string(),
});
export type Card = z.infer<typeof Card>;

export const CategoryRef = z.object({ slug: Slug, name: z.string() });
export type CategoryRef = z.infer<typeof CategoryRef>;

export const Author = z.object({ name: z.string(), avatar: MediaRef.nullable() });

export const PostDetail = z.object({
  slug: Slug,
  format: z.enum(["article", "video_interview", "vlog"]),
  section: CategoryRef,
  /** Card/breadcrumb label = the post's own category (chip when it has one). */
  label: z.string(),
  publishAt: IsoDateTime,
  title: z.string(),
  preview: z.string().nullable(),
  body: Body,
  cover: MediaRef.nullable(),
  coverVideo: MediaRef.nullable(),
  videoUrl: z.string().nullable(),
  interviewee: Interviewee.nullable(),
  viewCount: z.number().int().nonnegative(),
  author: Author.nullable(),
  tags: z.array(CategoryRef),
  gallery: z.array(MediaRef),
  seo: z.object({ title: z.string(), description: z.string().nullable() }),
  href: z.string(),
});
export type PostDetail = z.infer<typeof PostDetail>;

export const WebtoonEpisode = z.object({
  number: z.number().int().nonnegative(),
  title: z.string(),
  preview: z.string().nullable(),
  readUrl: z.string(),
  cover: MediaRef.nullable(),
  publishAt: IsoDateTime,
  isNew: z.boolean(),
});

export type WebtoonEpisode = z.infer<typeof WebtoonEpisode>;

export const WebtoonSeries = z.object({
  slug: Slug,
  title: z.string(),
  tagline: z.string().nullable(),
  description: z.string().nullable(),
  logo: MediaRef.nullable(),
  cover: MediaRef.nullable(),
  homeUrl: z.string().nullable(),
  /** Category people file the series under — a label only ("Knowledge"). */
  label: z.string().nullable(),
  episodes: z.array(WebtoonEpisode),
});
export type WebtoonSeries = z.infer<typeof WebtoonSeries>;

export const Testimonial = z.object({
  name: z.string(),
  team: z.string().nullable(),
  quote: z.string(),
  photo: MediaRef.nullable(),
  accentColor: z.string().nullable(),
});
export type Testimonial = z.infer<typeof Testimonial>;
