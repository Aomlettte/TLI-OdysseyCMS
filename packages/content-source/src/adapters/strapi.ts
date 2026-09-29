import type { Card, DiscoverPage, HomePage, SectionPage, TagPage, WebtoonSeries } from "@odyssey/contract";
import {
  NotImplementedError,
  type ContentReader,
  type LocaleOptions,
  type PostResolution,
  type SectionQuery,
  type WebtoonQuery,
} from "../reader";

export type StrapiOptions = { url: string; token?: string | undefined };

/**
 * Placeholder for the day content moves into Strapi 5.
 *
 * Every method throws; the TODOs record the mapping agreed in
 * data-model/DATA_MODEL.md §9 so whoever picks this up does not have to
 * re-derive it. The point of this file existing at all is that the interface,
 * not the database, is what the site depends on.
 *
 * Global mappings:
 *   post + format        → collection `post` + enum + a component per format
 *   {"th","en"} fields   → i18n plugin (one entry per locale, same documentId)
 *   post.body blocks     → dynamic zone; keep block names identical
 *   media.storage_key    → upload provider S3 pointed at the same bucket
 *   v_* views            → custom controllers (Strapi has no views)
 * Whatever it looks like inside Strapi, this adapter must still return the
 * @odyssey/contract shapes — that is what keeps the frontend untouched.
 */
export class StrapiSource implements ContentReader {
  constructor(private readonly options: StrapiOptions) {}

  /** TODO: single type `home-page` with a relation per curated slot + `testimonial` collection. */
  getHome(_options: LocaleOptions): Promise<HomePage> {
    throw new NotImplementedError("StrapiSource", "getHome");
  }

  /** TODO: single type `discover-page` (slots discover.news/vlog/story/knowledge) + webtoon series. */
  getDiscover(_options: LocaleOptions): Promise<DiscoverPage> {
    throw new NotImplementedError("StrapiSource", "getDiscover");
  }

  /**
   * TODO: `GET /api/posts?filters[category][parent][slug]=<section>` with
   * `filters[category][slug]=<chip>`, `pagination[pageSize]=9`, sorted by
   * publishAt desc. Chips come from the `category` collection (self relation).
   */
  getSection(_query: SectionQuery): Promise<SectionPage> {
    throw new NotImplementedError("StrapiSource", "getSection");
  }

  /**
   * TODO: `GET /api/posts?filters[slug]=<slug>&populate=deep`. Old slugs need a
   * `beforeUpdate` lifecycle hook writing to a `slug-redirect` collection —
   * Strapi has no equivalent of the `post_slug_history` trigger.
   */
  resolvePost(
    _query: LocaleOptions & { slug: string; section?: string | undefined },
  ): Promise<PostResolution> {
    throw new NotImplementedError("StrapiSource", "resolvePost");
  }

  /** TODO: custom controller — Strapi cannot express "most shared tags first" in a REST filter. */
  getRelated(_query: LocaleOptions & { slug: string }): Promise<Card[]> {
    throw new NotImplementedError("StrapiSource", "getRelated");
  }

  /** TODO: `post_tag` becomes a many-to-many to `category`, filtered to chips of the tag-source section. */
  getTag(_query: LocaleOptions & { slug: string }): Promise<TagPage | null> {
    throw new NotImplementedError("StrapiSource", "getTag");
  }

  /** TODO: collections `webtoon-series` + `webtoon-episode`; `isNew` stays computed, never a checkbox. */
  getWebtoon(_query: WebtoonQuery): Promise<WebtoonSeries | null> {
    throw new NotImplementedError("StrapiSource", "getWebtoon");
  }
}
