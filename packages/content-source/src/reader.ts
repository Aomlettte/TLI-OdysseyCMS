import type {
  Card,
  DiscoverPage,
  HomePage,
  Locale,
  PostDetail,
  SectionPage,
  TagPage,
  WebtoonSeries,
} from "@odyssey/contract";

/**
 * How a post URL resolves. `/discover/<section>/<slug>` is canonical; an old
 * slug, or the right slug under the wrong section, redirects to it
 * (data-model/DATA_MODEL.md §6.1, queries.sql Q9).
 */
export type PostResolution =
  | { type: "ok"; post: PostDetail }
  | { type: "redirect"; href: string }
  | { type: "not_found" };

export type LocaleOptions = { locale: Locale };

export type SectionQuery = LocaleOptions & {
  section: string;
  chip?: string | undefined;
  page: number;
};

export type WebtoonQuery = LocaleOptions & {
  series: string;
  /** Discover shows only the newest few; the series page shows them all. */
  limit?: number | undefined;
};

/**
 * The only way the site reads content.
 *
 * One method per screen, each mirroring a query in data-model/queries.sql.
 * Implement this interface and register it in `createContentReader` to add a
 * new backend — nothing else in the codebase needs to change.
 */
export interface ContentReader {
  /** Home: curated slots `home.discover` + `home.innovation`, testimonials (Q1, Q7). */
  getHome(options: LocaleOptions): Promise<HomePage>;
  /** Discover: curated slots `discover.*` plus the webtoon block (Q1, Q6). */
  getDiscover(options: LocaleOptions): Promise<DiscoverPage>;
  /** Section listing with chips and pagination (Q2, Q3). */
  getSection(query: SectionQuery): Promise<SectionPage>;
  /** Detail page, or the redirect/404 decision for the URL (Q4, Q9). */
  resolvePost(
    query: LocaleOptions & { slug: string; section?: string | undefined },
  ): Promise<PostResolution>;
  /** Bottom of the detail page: shared tags → same section → newest (Q5). */
  getRelated(query: LocaleOptions & { slug: string }): Promise<Card[]>;
  /** Hashtag page — every post carrying the tag, from any section (Q8). */
  getTag(query: LocaleOptions & { slug: string }): Promise<TagPage | null>;
  /** A webtoon series with its published episodes, newest first (Q6). */
  getWebtoon(query: WebtoonQuery): Promise<WebtoonSeries | null>;
  /** Release any resources (database pool, file handles). */
  close?(): Promise<void>;
}

/** The URL names a section that does not exist (or is no longer active). */
export class SectionNotFound extends Error {
  constructor(section: string) {
    super(`unknown section "${section}"`);
    this.name = "SectionNotFound";
  }
}

export class NotImplementedError extends Error {
  constructor(source: string, method: string) {
    super(`${source} does not implement ${method}() yet`);
    this.name = "NotImplementedError";
  }
}
