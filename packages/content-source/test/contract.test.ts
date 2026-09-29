import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, describe, expect, inject, it } from "vitest";
import {
  DiscoverPage,
  HomePage,
  PostDetail,
  SectionPage,
  TagPage,
  WebtoonSeries,
  type Card,
} from "@odyssey/contract";
import type { ContentReader } from "../src/reader.js";
import { FixtureSource } from "../src/adapters/fixture.js";
import { PostgresSource } from "../src/adapters/postgres.js";

// The same default `fixtures:generate` uses, so the two adapters agree.
const CDN = "/media";
const FIXTURES = resolve(import.meta.dirname, "../../../fixtures");

/**
 * One suite, every adapter.
 *
 * The point is not only that each backend works, but that they are
 * interchangeable: the same call returns the same bytes whether it came from
 * PostgreSQL or from a JSON file. That is what makes swapping in Strapi later
 * a contained change.
 */
const adapters: { name: string; create: () => ContentReader }[] = [
  {
    name: "postgres",
    create: () => new PostgresSource({ databaseUrl: inject("databaseUrl"), cdnBaseUrl: CDN }),
  },
];

// Added by `pnpm fixtures:generate`; skipped until the files exist.
if (existsSync(resolve(FIXTURES, "index.json"))) {
  adapters.push({ name: "fixture", create: () => new FixtureSource({ dir: FIXTURES }) });
}

const readers = new Map<string, ContentReader>();
function reader(name: string): ContentReader {
  const existing = readers.get(name);
  if (existing) return existing;
  const created = adapters.find((a) => a.name === name)!.create();
  readers.set(name, created);
  return created;
}

afterAll(async () => {
  for (const r of readers.values()) await r.close?.();
});

describe.each(adapters.map((a) => a.name))("ContentReader: %s", (name) => {
  const source = () => reader(name);

  it("home returns 3 discover + 3 innovation cards and passes the contract", async () => {
    const home = await source().getHome({ locale: "th" });
    expect(() => HomePage.parse(home)).not.toThrow();
    expect(home.discover).toHaveLength(3);
    expect(home.innovation).toHaveLength(3);
    expect(home.testimonials.length).toBeGreaterThan(0);
  });

  it("labels a webtoon card 'Knowledge'", async () => {
    const home = await source().getHome({ locale: "th" });
    const episode = home.discover.find((c) => c.kind === "webtoon_episode");
    expect(episode, "home.discover should mix in a webtoon episode").toBeDefined();
    expect(episode!.label).toBe("Knowledge");
    // It links straight out to the reader rather than to an article page.
    expect(episode!.href).toMatch(/^https:\/\//);
  });

  it("discover passes the contract and carries the webtoon block", async () => {
    const discover = await source().getDiscover({ locale: "th" });
    expect(() => DiscoverPage.parse(discover)).not.toThrow();
    expect(discover.webtoon?.episodes).toHaveLength(3);
    expect(discover.webtoon?.episodes[0]?.isNew).toBe(true);
  });

  it("filters a section by chip", async () => {
    const all = await source().getSection({ section: "knowledge", page: 1, locale: "th" });
    const ai = await source().getSection({ section: "knowledge", chip: "ai", page: 1, locale: "th" });

    expect(() => SectionPage.parse(ai)).not.toThrow();
    expect(ai.chips.length).toBe(8);
    expect(ai.activeChip).toBe("ai");
    expect(ai.total).toBeLessThan(all.total);
    expect(ai.cards.length).toBe(ai.total);
    expect(ai.cards.every((c) => c.label === "AI")).toBe(true);
  });

  it("returns the full AI Adventurist article", async () => {
    const result = await source().resolvePost({ slug: "ai-adventurist-2026", locale: "th" });
    expect(result.type).toBe("ok");
    if (result.type !== "ok") return;

    expect(() => PostDetail.parse(result.post)).not.toThrow();
    expect(result.post.body.length).toBeGreaterThan(0);
    expect(result.post.gallery).toHaveLength(5);
    expect(result.post.tags.map((t) => t.slug).sort()).toEqual([
      "creative",
      "sustainability-tech",
      "technology",
    ]);
    expect(result.post.href).toBe("/discover/news-update/ai-adventurist-2026");
    // Images arrive resolved: a URL, never a storage key or a bare media id.
    expect(result.post.cover?.url.startsWith(CDN)).toBe(true);
    expect(JSON.stringify(result.post)).not.toContain("media_id");
  });

  it("renders every block type the seed uses, with media resolved", async () => {
    const result = await source().resolvePost({ slug: "ai-adventurist-2026", locale: "th" });
    if (result.type !== "ok") throw new Error("expected the post");

    const types = new Set<string>();
    for (const block of result.post.body) {
      types.add(block.type);
      if (block.type === "section") for (const inner of block.blocks) types.add(inner.type);
      if (block.type === "image") expect(block.media.url.startsWith(CDN)).toBe(true);
      if (block.type === "image_row") expect(block.media.length).toBeGreaterThanOrEqual(2);
    }
    expect(types.has("paragraph")).toBe(true);
    expect(types.has("section")).toBe(true);
  });

  it("301s an old slug to the current URL", async () => {
    const result = await source().resolvePost({ slug: "unfading-love-5-awards", locale: "th" });
    expect(result).toEqual({
      type: "redirect",
      href: "/discover/news-update/unfading-love-wins-5-awards",
    });
  });

  it("301s when the section in the URL is not where the post lives", async () => {
    const result = await source().resolvePost({
      slug: "ai-adventurist-2026",
      section: "knowledge",
      locale: "th",
    });
    expect(result).toEqual({ type: "redirect", href: "/discover/news-update/ai-adventurist-2026" });
  });

  it("hides drafts and unknown slugs", async () => {
    expect(await source().resolvePost({ slug: "draft-portfolio-example", locale: "th" })).toEqual({
      type: "not_found",
    });
    expect(await source().resolvePost({ slug: "no-such-post", locale: "th" })).toEqual({
      type: "not_found",
    });

    const portfolio = await source().getSection({ section: "portfolio", page: 1, locale: "th" });
    expect(portfolio.cards.some((c) => c.slug === "draft-portfolio-example")).toBe(false);
  });

  it("falls back to Thai when a field has no English", async () => {
    const th = await source().getSection({ section: "news-update", page: 1, locale: "th" });
    const en = await source().getSection({ section: "news-update", page: 1, locale: "en" });

    // Same number of posts in both languages — a missing translation never
    // hides a row (DATA_MODEL.md §7).
    expect(en.total).toBe(th.total);
    expect(en.cards.map((c) => c.slug)).toEqual(th.cards.map((c) => c.slug));

    const thaiOnly = en.cards.find((c) => /[฀-๿]/.test(c.title));
    expect(thaiOnly, "seed should contain a post without an English title").toBeDefined();
  });

  it("lists a hashtag across sections", async () => {
    const tag = await source().getTag({ slug: "technology", locale: "th" });
    expect(tag).not.toBeNull();
    expect(() => TagPage.parse(tag)).not.toThrow();
    expect(tag!.cards.length).toBeGreaterThan(0);
    expect(await source().getTag({ slug: "not-a-tag", locale: "th" })).toBeNull();
  });

  it("returns a webtoon series with only the newest episode flagged new", async () => {
    const series = await source().getWebtoon({ series: "the-boo-buddies", locale: "th" });
    expect(() => WebtoonSeries.parse(series)).not.toThrow();
    expect(series!.episodes.filter((e) => e.isNew)).toHaveLength(1);
    expect(series!.label).toBe("Knowledge");
    expect(await source().getWebtoon({ series: "nope", locale: "th" })).toBeNull();
  });

  it("orders related posts by shared hashtags", async () => {
    const related = await source().getRelated({ slug: "ai-adventurist-2026", locale: "th" });
    expect(related).toHaveLength(3);
    expect(related.every((c: Card) => c.slug !== "ai-adventurist-2026")).toBe(true);
    expect(related.every((c: Card) => c.format !== "vlog")).toBe(true);
  });
});

/**
 * The adapters must be indistinguishable. Runs only once both exist, so it is
 * silent until `pnpm fixtures:generate` has been run.
 */
describe.runIf(adapters.length > 1)("adapters agree", () => {
  const [first, second] = adapters.map((a) => a.name) as [string, string];

  const calls: { name: string; run: (r: ContentReader) => Promise<unknown> }[] = [
    { name: "home th", run: (r) => r.getHome({ locale: "th" }) },
    { name: "home en", run: (r) => r.getHome({ locale: "en" }) },
    { name: "discover th", run: (r) => r.getDiscover({ locale: "th" }) },
    { name: "knowledge p1", run: (r) => r.getSection({ section: "knowledge", page: 1, locale: "th" }) },
    { name: "knowledge chip ai", run: (r) => r.getSection({ section: "knowledge", chip: "ai", page: 1, locale: "th" }) },
    { name: "detail", run: (r) => r.resolvePost({ slug: "ai-adventurist-2026", locale: "th" }) },
    { name: "redirect", run: (r) => r.resolvePost({ slug: "unfading-love-5-awards", locale: "th" }) },
    { name: "related", run: (r) => r.getRelated({ slug: "ai-adventurist-2026", locale: "th" }) },
    { name: "tag", run: (r) => r.getTag({ slug: "technology", locale: "th" }) },
    { name: "webtoon", run: (r) => r.getWebtoon({ series: "the-boo-buddies", locale: "th" }) },
  ];

  it.each(calls.map((c) => c.name))("%s matches", async (name) => {
    const call = calls.find((c) => c.name === name)!;
    expect(await call.run(reader(second))).toEqual(await call.run(reader(first)));
  });
});
