import postgres from "postgres";
import type {
  Card,
  DiscoverPage,
  HomePage,
  Locale,
  MediaRef,
  PostDetail,
  SectionPage,
  TagPage,
  WebtoonSeries,
} from "@odyssey/contract";
import { PAGE_SIZE } from "@odyssey/contract";
import {
  mediaOf,
  pickLocale,
  pickLocaleRequired,
  postHref,
  toMediaRef,
  type LocalizedText,
  type MediaRow,
} from "../localized";
import {
  SectionNotFound,
  type ContentReader,
  type LocaleOptions,
  type PostResolution,
  type SectionQuery,
  type WebtoonQuery,
} from "../reader";
import { bodyMediaIds, toBody } from "./body";
import { cardMediaIds, toCard, type CardRow } from "./rows";

export type PostgresOptions = { databaseUrl: string; cdnBaseUrl: string };

/**
 * Columns every card needs, from `v_card` or `v_post_public` (they expose the
 * same set). `prefix` lets the identical list work inside a join.
 */
function cardColumns(prefix = ""): string {
  const p = prefix ? `${prefix}.` : "";
  return `${p}id, ${p}slug, ${p}format::text AS format, ${p}title, ${p}preview,
    ${p}interviewee_name, ${p}interviewee_title, ${p}card_label, ${p}publish_at,
    ${p}cover_media_id, (${p}format = 'video_interview') AS has_play_icon,
    ${p}external_url AS link_url, ${p}like_count, ${p}section_slug, false AS is_new`;
}

/**
 * The MVP backend: PostgreSQL 16 as described in data-model/.
 *
 * Reads go through the public views only (`v_post_public`, `v_post_tag`,
 * `v_webtoon_episode_public`, `v_card`) — "what is visible" is defined in the
 * database, once (AGENTS.md invariant 7). Queries are ported from
 * data-model/queries.sql; column lists are wider than the reference queries
 * because a card also needs its cover, which Q1/Q3 leave to the API.
 */
export class PostgresSource implements ContentReader {
  private readonly sql: postgres.Sql;
  private readonly cdnBaseUrl: string;

  constructor(options: PostgresOptions) {
    this.sql = postgres(options.databaseUrl, { onnotice: () => {} });
    this.cdnBaseUrl = options.cdnBaseUrl;
  }

  async close(): Promise<void> {
    await this.sql.end({ timeout: 5 });
  }

  // ---------------------------------------------------------------- media --

  /** Resolve a set of media ids in one round trip (queries.sql Q4, 2nd query). */
  private async loadMedia(ids: readonly (string | null)[], locale: Locale): Promise<Map<string, MediaRef>> {
    const unique = [...new Set(ids.filter((id): id is string => typeof id === "string"))];
    const map = new Map<string, MediaRef>();
    if (unique.length === 0) return map;

    const rows = await this.sql<MediaRow[]>`
      SELECT id, storage_key, width, height, alt
      FROM media
      WHERE id = ANY(${unique}::uuid[]) AND deleted_at IS NULL`;

    for (const row of rows) map.set(row.id, toMediaRef(row, this.cdnBaseUrl, locale));
    return map;
  }

  private async toCards(rows: CardRow[], locale: Locale): Promise<Card[]> {
    const media = await this.loadMedia(cardMediaIds(rows), locale);
    return rows.map((row) => toCard(row, media, locale));
  }

  // ----------------------------------------------------------------- slots --

  /**
   * queries.sql Q1 — a curated slot with the empty positions filled by the
   * latest posts of the slot's section, so the page never shows a hole even
   * when an editor picked nothing (DATA_MODEL.md §6).
   */
  private async slot(key: string, locale: Locale): Promise<Card[]> {
    const rows = await this.sql<CardRow[]>`
      WITH s AS (
        SELECT * FROM featured_slot WHERE key = ${key}
      ), picked AS (
        SELECT 0 AS src, fi.position AS pos, c.*
        FROM featured_item fi
        -- A picked episode stands for its series: the card is always the
        -- newest published episode, so "New! Episode" never goes stale.
        JOIN v_card c ON c.id = coalesce(fi.post_id, (
          SELECT l.id FROM webtoon_episode e
          JOIN v_webtoon_episode_public l ON l.series_id = e.series_id AND l.is_latest
          WHERE e.id = fi.webtoon_episode_id))
        WHERE fi.slot_key = ${key}
      ), fallback AS (
        SELECT 1 AS src, NULL::int AS pos, c.*
        FROM v_card c, s
        WHERE c.kind = 'post'
          AND (s.section_category_id IS NULL OR c.section_id = s.section_category_id)
          AND c.id NOT IN (SELECT id FROM picked)
        ORDER BY c.publish_at DESC
        LIMIT (SELECT max_items FROM s)
      ), merged AS (
        SELECT * FROM picked UNION ALL SELECT * FROM fallback
      )
      SELECT kind, id, slug, format, title, preview, interviewee_name, interviewee_title,
             card_label, publish_at, cover_media_id, has_play_icon, link_url, like_count,
             section_slug, is_new
      FROM merged
      ORDER BY src, pos, publish_at DESC
      LIMIT (SELECT max_items FROM s)`;

    return this.toCards(rows, locale);
  }

  // ----------------------------------------------------------------- pages --

  async getHome({ locale }: LocaleOptions): Promise<HomePage> {
    const [discover, innovation, testimonials] = await Promise.all([
      this.slot("home.discover", locale),
      this.slot("home.innovation", locale),
      this.getTestimonials(locale),
    ]);
    return { discover, innovation, testimonials };
  }

  /** queries.sql Q7. */
  private async getTestimonials(locale: Locale): Promise<HomePage["testimonials"]> {
    type Row = {
      person_name: LocalizedText;
      team: LocalizedText;
      quote: LocalizedText;
      photo_media_id: string | null;
      accent_color: string | null;
    };
    const rows = await this.sql<Row[]>`
      SELECT person_name, team, quote, photo_media_id, accent_color
      FROM testimonial
      WHERE status = 'published' AND deleted_at IS NULL
      ORDER BY sort_order`;

    const media = await this.loadMedia(rows.map((r) => r.photo_media_id), locale);

    return rows.map((row) => ({
      name: pickLocaleRequired(row.person_name, locale, "testimonial.person_name"),
      team: pickLocale(row.team, locale),
      quote: pickLocaleRequired(row.quote, locale, "testimonial.quote"),
      photo: mediaOf(media, row.photo_media_id),
      accentColor: row.accent_color,
    }));
  }

  async getDiscover({ locale }: LocaleOptions): Promise<DiscoverPage> {
    const [news, vlog, story, knowledge, webtoon] = await Promise.all([
      this.slot("discover.news", locale),
      this.slot("discover.vlog", locale),
      this.slot("discover.story", locale),
      this.slot("discover.knowledge", locale),
      // The Discover block shows the three newest episodes (queries.sql Q6).
      this.getWebtoon({ series: "the-boo-buddies", locale, limit: 3 }),
    ]);
    return { news, vlog, story, knowledge, webtoon };
  }

  /** queries.sql Q2 + Q3. */
  async getSection({ section, chip, page, locale }: SectionQuery): Promise<SectionPage> {
    type SectionRow = { slug: string; name: LocalizedText; description: LocalizedText };
    const [sectionRow] = await this.sql<SectionRow[]>`
      SELECT slug, name, description FROM category
      WHERE slug = ${section} AND parent_id IS NULL AND is_active`;
    if (!sectionRow) throw new SectionNotFound(section);

    type ChipRow = { slug: string; name: LocalizedText };
    const chipRows = await this.sql<ChipRow[]>`
      SELECT c.slug, c.name
      FROM category c
      JOIN category sec ON sec.id = c.parent_id AND sec.slug = ${section} AND sec.parent_id IS NULL
      WHERE c.is_active
      ORDER BY c.sort_order, c.slug`;

    const filter = chip ?? "";
    const rows = await this.sql<(CardRow & { total: string })[]>`
      SELECT ${this.sql.unsafe(cardColumns())}, count(*) OVER () AS total
      FROM v_post_public
      WHERE section_slug = ${section}
        AND (${filter} = '' OR subcategory_slug = ${filter})
      ORDER BY publish_at DESC, id
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`;

    const first = rows[0];
    const total = first ? Number(first.total) : 0;

    return {
      section: {
        slug: sectionRow.slug,
        name: pickLocaleRequired(sectionRow.name, locale, "section.name"),
        description: pickLocale(sectionRow.description, locale),
      },
      chips: chipRows.map((c) => ({
        slug: c.slug,
        name: pickLocaleRequired(c.name, locale, "chip.name"),
      })),
      activeChip: chip ?? null,
      cards: await this.toCards(rows, locale),
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.ceil(total / PAGE_SIZE),
    };
  }

  // ---------------------------------------------------------------- detail --

  /** queries.sql Q4 + Q9. */
  async resolvePost({
    slug,
    section,
    locale,
  }: LocaleOptions & { slug: string; section?: string | undefined }): Promise<PostResolution> {
    type Row = CardRow & {
      section_name: LocalizedText;
      body: { th?: unknown; en?: unknown } | null;
      cover_video_media_id: string | null;
      video_url: string | null;
      view_count: string | number;
      author_id: string | null;
      seo_title: LocalizedText;
      seo_description: LocalizedText;
    };

    const [row] = await this.sql<Row[]>`
      SELECT ${this.sql.unsafe(cardColumns())}, section_name, body,
             cover_video_media_id, video_url, view_count, author_id,
             seo_title, seo_description
      FROM v_post_public WHERE slug = ${slug}`;

    if (!row) {
      // An old slug → 301 to wherever the post lives now (DATA_MODEL.md §6.1).
      type RedirectRow = { section_slug: string; slug: string };
      const [redirect] = await this.sql<RedirectRow[]>`
        SELECT p.section_slug, p.slug
        FROM slug_redirect r JOIN v_post_public p ON p.id = r.post_id
        WHERE r.old_slug = ${slug}
        LIMIT 1`;
      if (redirect) return { type: "redirect", href: postHref(redirect.section_slug, redirect.slug) };
      return { type: "not_found" };
    }

    const sectionSlug = row.section_slug ?? "";
    // Right post, wrong section in the URL (it was moved) → 301.
    if (section && section !== sectionSlug) {
      return { type: "redirect", href: postHref(sectionSlug, row.slug) };
    }

    const blocks = (row.body?.[locale] ?? row.body?.th ?? []) as unknown;

    type TagRow = { slug: string; name: LocalizedText };
    type GalleryRow = { media_id: string };
    type AuthorRow = { name: LocalizedText; avatar_media_id: string | null };

    const [tagRows, galleryRows, authorRows] = await Promise.all([
      this.sql<TagRow[]>`
        SELECT slug, name FROM v_post_tag
        WHERE post_id = ${row.id} ORDER BY is_primary DESC, sort_order`,
      this.sql<GalleryRow[]>`
        SELECT media_id FROM post_media WHERE post_id = ${row.id} ORDER BY position`,
      row.author_id
        ? this.sql<AuthorRow[]>`SELECT name, avatar_media_id FROM author WHERE id = ${row.author_id}`
        : Promise.resolve([] as unknown as AuthorRow[]),
    ]);

    const author = authorRows[0];
    const media = await this.loadMedia(
      [
        row.cover_media_id,
        row.cover_video_media_id,
        author?.avatar_media_id ?? null,
        ...galleryRows.map((g) => g.media_id),
        ...bodyMediaIds(blocks),
      ],
      locale,
    );

    const title = pickLocaleRequired(row.title, locale, `post.title (${row.slug})`);
    const preview = pickLocale(row.preview, locale);
    const intervieweeName = pickLocale(row.interviewee_name, locale);

    const post: PostDetail = {
      slug: row.slug,
      format: row.format as PostDetail["format"],
      section: {
        slug: sectionSlug,
        name: pickLocaleRequired(row.section_name, locale, "section.name"),
      },
      label: pickLocale(row.card_label, locale) ?? "",
      publishAt: row.publish_at.toISOString(),
      title,
      preview,
      body: toBody(blocks, media, locale),
      cover: mediaOf(media, row.cover_media_id),
      coverVideo: mediaOf(media, row.cover_video_media_id),
      videoUrl: row.video_url,
      interviewee:
        intervieweeName === null
          ? null
          : { name: intervieweeName, title: pickLocale(row.interviewee_title, locale) },
      viewCount: Number(row.view_count),
      author: author
        ? {
            name: pickLocaleRequired(author.name, locale, "author.name"),
            avatar: mediaOf(media, author.avatar_media_id),
          }
        : null,
      tags: tagRows.map((t) => ({ slug: t.slug, name: pickLocaleRequired(t.name, locale, "tag.name") })),
      gallery: galleryRows
        .map((g) => mediaOf(media, g.media_id))
        .filter((m): m is MediaRef => m !== null),
      seo: {
        title: pickLocale(row.seo_title, locale) ?? title,
        description: pickLocale(row.seo_description, locale) ?? preview,
      },
      href: postHref(sectionSlug, row.slug),
    };

    return { type: "ok", post };
  }

  /** queries.sql Q5 — shared hashtags first, then same section, then newest. */
  async getRelated({ slug, locale }: LocaleOptions & { slug: string }): Promise<Card[]> {
    const rows = await this.sql<CardRow[]>`
      WITH me AS (SELECT id, section_id FROM v_post_public WHERE slug = ${slug})
      SELECT ${this.sql.unsafe(cardColumns("c"))}
      FROM v_post_public c, me
      WHERE c.id <> me.id AND c.format <> 'vlog'
      ORDER BY (SELECT count(*) FROM v_post_tag a JOIN v_post_tag b ON a.category_id = b.category_id
                 WHERE a.post_id = me.id AND b.post_id = c.id) DESC,
               (c.section_id = me.section_id) DESC,
               c.publish_at DESC, c.id
      LIMIT 3`;
    return this.toCards(rows, locale);
  }

  /** queries.sql Q8 — every post carrying the hashtag, from any section. */
  async getTag({ slug, locale }: LocaleOptions & { slug: string }): Promise<TagPage | null> {
    type TagRow = { slug: string; name: LocalizedText };
    const [tag] = await this.sql<TagRow[]>`
      SELECT c.slug, c.name FROM category c
      JOIN category sec ON sec.id = c.parent_id AND sec.is_tag_source
      WHERE c.slug = ${slug} AND c.is_active`;
    if (!tag) return null;

    const rows = await this.sql<CardRow[]>`
      SELECT ${this.sql.unsafe(cardColumns("p"))}
      FROM v_post_public p
      JOIN v_post_tag t ON t.post_id = p.id AND t.slug = ${slug}
      ORDER BY p.publish_at DESC, p.id`;

    return {
      tag: { slug: tag.slug, name: pickLocaleRequired(tag.name, locale, "tag.name") },
      cards: await this.toCards(rows, locale),
    };
  }

  /** queries.sql Q6. */
  async getWebtoon({ series, locale, limit }: WebtoonQuery): Promise<WebtoonSeries | null> {
    type SeriesRow = {
      slug: string;
      title: LocalizedText;
      tagline: LocalizedText;
      description: LocalizedText;
      logo_media_id: string | null;
      cover_media_id: string | null;
      home_url: string | null;
      label: LocalizedText;
    };
    const [row] = await this.sql<SeriesRow[]>`
      SELECT s.slug, s.title, s.tagline, s.description, s.logo_media_id, s.cover_media_id,
             s.home_url, c.name AS label
      FROM webtoon_series s
      LEFT JOIN category c ON c.id = s.category_id
      WHERE s.slug = ${series} AND s.status = 'published' AND s.deleted_at IS NULL`;
    if (!row) return null;

    type EpisodeRow = {
      episode_number: number;
      title: LocalizedText;
      preview: LocalizedText;
      read_url: string;
      cover_media_id: string | null;
      publish_at: Date;
      is_latest: boolean;
    };
    const episodes = await this.sql<EpisodeRow[]>`
      SELECT episode_number, title, preview, read_url, cover_media_id, publish_at, is_latest
      FROM v_webtoon_episode_public
      WHERE series_slug = ${series}
      ORDER BY episode_number DESC
      LIMIT ${limit ?? null}`;

    const media = await this.loadMedia(
      [row.logo_media_id, row.cover_media_id, ...episodes.map((e) => e.cover_media_id)],
      locale,
    );

    return {
      slug: row.slug,
      title: pickLocaleRequired(row.title, locale, "webtoon.title"),
      tagline: pickLocale(row.tagline, locale),
      description: pickLocale(row.description, locale),
      logo: mediaOf(media, row.logo_media_id),
      cover: mediaOf(media, row.cover_media_id),
      homeUrl: row.home_url,
      label: pickLocale(row.label, locale),
      episodes: episodes.map((e) => ({
        number: e.episode_number,
        title: pickLocaleRequired(e.title, locale, "episode.title"),
        preview: pickLocale(e.preview, locale),
        readUrl: e.read_url,
        cover: mediaOf(media, e.cover_media_id),
        publishAt: e.publish_at.toISOString(),
        isNew: e.is_latest,
      })),
    };
  }
}
