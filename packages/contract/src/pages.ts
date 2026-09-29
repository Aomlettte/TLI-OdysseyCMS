import { z } from "zod";
import { Card, CategoryRef, Testimonial, WebtoonSeries } from "./content";
import { Slug } from "./primitives";

/** Listing page size, from queries.sql Q3. */
export const PAGE_SIZE = 9;

export const HomePage = z.object({
  /** Curated slot `home.discover` — posts and webtoon episodes mixed. */
  discover: z.array(Card),
  /** Curated slot `home.innovation`. */
  innovation: z.array(Card),
  testimonials: z.array(Testimonial),
});
export type HomePage = z.infer<typeof HomePage>;

export const DiscoverPage = z.object({
  news: z.array(Card),
  vlog: z.array(Card),
  story: z.array(Card),
  knowledge: z.array(Card),
  webtoon: WebtoonSeries.nullable(),
});
export type DiscoverPage = z.infer<typeof DiscoverPage>;

export const SectionPage = z.object({
  section: z.object({
    slug: Slug,
    name: z.string(),
    description: z.string().nullable(),
  }),
  /** Filter chips; the frontend prepends "All" itself (queries.sql Q2). */
  chips: z.array(CategoryRef),
  activeChip: Slug.nullable(),
  cards: z.array(Card),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export type SectionPage = z.infer<typeof SectionPage>;

export const TagPage = z.object({
  tag: CategoryRef,
  cards: z.array(Card),
});
export type TagPage = z.infer<typeof TagPage>;

export const RelatedList = z.array(Card);
export type RelatedList = z.infer<typeof RelatedList>;
