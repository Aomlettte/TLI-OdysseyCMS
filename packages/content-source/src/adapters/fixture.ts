import { readFileSync } from "node:fs";
import { join } from "node:path";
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
import {
  SectionNotFound,
  type ContentReader,
  type LocaleOptions,
  type PostResolution,
  type SectionQuery,
  type WebtoonQuery,
} from "../reader";

export type FixtureOptions = { dir: string };

/**
 * What `pnpm fixtures:generate` records so the files can answer the same
 * questions the database can (which slugs exist, how many pages a listing has).
 */
export type FixtureIndex = {
  locales: Locale[];
  sections: { slug: string; chips: string[]; pages: Record<string, number> }[];
  posts: { slug: string; section: string }[];
  tags: string[];
  webtoon: string[];
};

/**
 * Reads pre-rendered JSON from `fixtures/`, produced by running PostgresSource
 * against the seed database.
 *
 * Needs no database, which is what makes `CONTENT_SOURCE=fixture pnpm dev:web`
 * and the contract tests runnable on a laptop with nothing else started. The
 * contract tests also assert this adapter and PostgresSource return byte-equal
 * results, so the files cannot quietly drift from the schema.
 */
export class FixtureSource implements ContentReader {
  private readonly dir: string;
  private readonly cache = new Map<string, unknown>();

  constructor(options: FixtureOptions) {
    this.dir = options.dir;
  }

  private read<T>(relativePath: string): T | null {
    const cached = this.cache.get(relativePath);
    if (cached !== undefined) return cached as T | null;

    let value: T | null;
    try {
      value = JSON.parse(readFileSync(join(this.dir, relativePath), "utf8")) as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      value = null;
    }
    this.cache.set(relativePath, value);
    return value;
  }

  private require<T>(relativePath: string): T {
    const value = this.read<T>(relativePath);
    if (value === null) {
      throw new Error(`missing fixture ${relativePath} — run \`pnpm fixtures:generate\``);
    }
    return value;
  }

  private get index(): FixtureIndex {
    return this.require<FixtureIndex>("index.json");
  }

  async getHome({ locale }: LocaleOptions): Promise<HomePage> {
    return this.require<HomePage>(`${locale}/home.json`);
  }

  async getDiscover({ locale }: LocaleOptions): Promise<DiscoverPage> {
    return this.require<DiscoverPage>(`${locale}/discover.json`);
  }

  async getSection({ section, chip, page, locale }: SectionQuery): Promise<SectionPage> {
    if (!this.index.sections.some((s) => s.slug === section)) throw new SectionNotFound(section);
    const file = `${locale}/sections/${sectionKey(section, chip, page)}.json`;
    const found = this.read<SectionPage>(file);
    if (found) return found;

    // A page past the end: the database returns an empty page, not an error.
    const first = this.require<SectionPage>(`${locale}/sections/${sectionKey(section, chip, 1)}.json`);
    return { ...first, cards: [], page, total: first.total, totalPages: first.totalPages };
  }

  async resolvePost({
    slug,
    section,
    locale,
  }: LocaleOptions & { slug: string; section?: string | undefined }): Promise<PostResolution> {
    const post = this.read<PostDetail>(`${locale}/posts/${slug}.json`);
    if (post) {
      if (section && section !== post.section.slug) return { type: "redirect", href: post.href };
      return { type: "ok", post };
    }

    const redirects = this.require<Record<string, string>>("redirects.json");
    const href = redirects[slug];
    if (href) return { type: "redirect", href };
    return { type: "not_found" };
  }

  async getRelated({ slug, locale }: LocaleOptions & { slug: string }): Promise<Card[]> {
    return this.read<Card[]>(`${locale}/related/${slug}.json`) ?? [];
  }

  async getTag({ slug, locale }: LocaleOptions & { slug: string }): Promise<TagPage | null> {
    return this.read<TagPage>(`${locale}/tags/${slug}.json`);
  }

  async getWebtoon({ series, locale, limit }: WebtoonQuery): Promise<WebtoonSeries | null> {
    const found = this.read<WebtoonSeries>(`${locale}/webtoon/${series}.json`);
    if (!found) return null;
    return limit ? { ...found, episodes: found.episodes.slice(0, limit) } : found;
  }
}

/** File name of one listing page: `knowledge__ai__p1`, `news-update__all__p2`. */
export function sectionKey(section: string, chip: string | undefined, page: number): string {
  return `${section}__${chip && chip !== "" ? chip : "all"}__p${page}`;
}
