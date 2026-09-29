/**
 * Render every page the site can ask for into `fixtures/`, straight from the
 * seed database, so the app and the contract tests can run without Postgres.
 *
 *   pnpm fixtures:generate
 *
 * It starts a throwaway PostgreSQL, loads data-model/schema.sql + seed.sql,
 * walks the routes with PostgresSource and writes the JSON. Because the files
 * are produced by the real adapter, "fixture" and "postgres" cannot disagree —
 * and the contract suite asserts exactly that.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import postgres from "postgres";
import type { Locale } from "@odyssey/contract";
import { PAGE_SIZE } from "@odyssey/contract";
import { PostgresSource, sectionKey, type FixtureIndex } from "@odyssey/content-source";
import { startSeededPostgres } from "./lib/pg-container.js";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = join(ROOT, "fixtures");
const LOCALES: Locale[] = ["th", "en"];

/** Fixtures must be reproducible, so the URL is fixed rather than environmental. */
// Default to the site-relative path the apps serve pictures on, so fixtures
// work the same way a live response does (see apps/web/src/app/media).
const CDN_BASE_URL = process.env["CDN_BASE_URL"] ?? "/media";

function write(relativePath: string, value: unknown): void {
  const file = join(OUT, relativePath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

async function main(): Promise<void> {
  const { url, stop } = await startSeededPostgres();
  const sql = postgres(url, { onnotice: () => {} });
  const source = new PostgresSource({ databaseUrl: url, cdnBaseUrl: CDN_BASE_URL });

  try {
    rmSync(OUT, { recursive: true, force: true });

    // ---- what exists, asked of the database once -------------------------
    const sections = await sql<{ slug: string }[]>`
      SELECT slug FROM category WHERE parent_id IS NULL AND is_active ORDER BY sort_order, slug`;
    const chips = await sql<{ section: string; slug: string }[]>`
      SELECT sec.slug AS section, c.slug
      FROM category c JOIN category sec ON sec.id = c.parent_id
      WHERE c.is_active AND sec.is_active
      ORDER BY sec.sort_order, c.sort_order`;
    const posts = await sql<{ slug: string; section_slug: string }[]>`
      SELECT slug, section_slug FROM v_post_public ORDER BY slug`;
    const tags = await sql<{ slug: string }[]>`
      SELECT c.slug FROM category c JOIN category sec ON sec.id = c.parent_id AND sec.is_tag_source
      WHERE c.is_active ORDER BY c.sort_order`;
    const series = await sql<{ slug: string }[]>`
      SELECT slug FROM webtoon_series WHERE status = 'published' AND deleted_at IS NULL ORDER BY sort_order`;
    const redirects = await sql<{ old_slug: string; section_slug: string; slug: string }[]>`
      SELECT r.old_slug, p.section_slug, p.slug
      FROM slug_redirect r JOIN v_post_public p ON p.id = r.post_id`;

    const index: FixtureIndex = {
      locales: LOCALES,
      sections: sections.map((s) => ({
        slug: s.slug,
        chips: chips.filter((c) => c.section === s.slug).map((c) => c.slug),
        pages: {},
      })),
      posts: posts.map((p) => ({ slug: p.slug, section: p.section_slug })),
      tags: tags.map((t) => t.slug),
      webtoon: series.map((s) => s.slug),
    };

    // ---- render ----------------------------------------------------------
    for (const locale of LOCALES) {
      write(`${locale}/home.json`, await source.getHome({ locale }));
      write(`${locale}/discover.json`, await source.getDiscover({ locale }));

      for (const section of index.sections) {
        for (const chip of [undefined, ...section.chips]) {
          const first = await source.getSection({ section: section.slug, chip, page: 1, locale });
          const pages = Math.max(1, Math.ceil(first.total / PAGE_SIZE));
          section.pages[chip ?? "all"] = pages;

          write(`${locale}/sections/${sectionKey(section.slug, chip, 1)}.json`, first);
          for (let page = 2; page <= pages; page++) {
            const next = await source.getSection({ section: section.slug, chip, page, locale });
            write(`${locale}/sections/${sectionKey(section.slug, chip, page)}.json`, next);
          }
        }
      }

      for (const post of index.posts) {
        const result = await source.resolvePost({ slug: post.slug, locale });
        if (result.type !== "ok") throw new Error(`post ${post.slug} did not resolve`);
        write(`${locale}/posts/${post.slug}.json`, result.post);
        write(`${locale}/related/${post.slug}.json`, await source.getRelated({ slug: post.slug, locale }));
      }

      for (const tag of index.tags) {
        write(`${locale}/tags/${tag}.json`, await source.getTag({ slug: tag, locale }));
      }

      for (const slug of index.webtoon) {
        write(`${locale}/webtoon/${slug}.json`, await source.getWebtoon({ series: slug, locale }));
      }
    }

    write(
      "redirects.json",
      Object.fromEntries(redirects.map((r) => [r.old_slug, `/discover/${r.section_slug}/${r.slug}`])),
    );
    write("index.json", index);

    console.log(
      `fixtures written: ${LOCALES.length} locales, ${index.posts.length} posts, ` +
        `${index.sections.length} sections, ${index.tags.length} tags`,
    );
  } finally {
    await source.close();
    await sql.end({ timeout: 5 });
    stop();
  }
}

await main();
