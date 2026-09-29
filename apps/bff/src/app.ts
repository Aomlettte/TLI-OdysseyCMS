import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";
import {
  DiscoverPage,
  HomePage,
  Locale,
  PAGE_SIZE,
  RelatedList,
  SectionPage,
  TagPage,
  WebtoonSeries,
  PostDetail,
} from "@odyssey/contract";
import { NoViewCounter, type ContentReader, type ViewCounter } from "@odyssey/content-source";

/**
 * The HTTP face of ContentReader.
 *
 * Two rules hold for every read route:
 *   1. the response is validated against @odyssey/contract before it is sent,
 *      so a backend that drifts fails here instead of in the browser;
 *   2. `Cache-Control` is set explicitly, and a 301 gets a shorter TTL than a
 *      200 because an old slug can be reclaimed by a new post
 *      (data-model/DATA_MODEL.md §6.1).
 */

const OK_CACHE = "public, max-age=60, s-maxage=300, stale-while-revalidate=600";
const REDIRECT_CACHE = "public, max-age=30, s-maxage=60";
const NO_CACHE = "no-store";

const localeQuery = z.union([Locale, z.literal("")]).optional();
const pageQuery = z.coerce.number().int().positive().max(1000).optional();

class BadRequest extends Error {}

function readLocale(c: Context): Locale {
  const parsed = localeQuery.safeParse(c.req.query("locale"));
  if (!parsed.success) throw new BadRequest("locale must be th or en");
  return parsed.data === undefined || parsed.data === "" ? "th" : parsed.data;
}

/** Validate before sending: the contract is the promise, not the intention. */
function send<T>(c: Context, schema: z.ZodType<T>, value: unknown) {
  const result = schema.safeParse(value);
  if (!result.success) {
    console.error("contract violation on %s: %s", c.req.path, result.error.message);
    return c.json({ error: { code: "internal", message: "response failed contract validation" } }, 500);
  }
  c.header("Cache-Control", OK_CACHE);
  return c.json(result.data as object);
}

function notFound(c: Context, message: string) {
  c.header("Cache-Control", NO_CACHE);
  return c.json({ error: { code: "not_found", message } }, 404);
}

export function createApp(reader: ContentReader, views: ViewCounter = new NoViewCounter()) {
  const app = new Hono();

  app.get("/healthz", (c) => c.json({ ok: true }));

  app.get("/api/home", async (c) => send(c, HomePage, await reader.getHome({ locale: readLocale(c) })));

  app.get("/api/discover", async (c) =>
    send(c, DiscoverPage, await reader.getDiscover({ locale: readLocale(c) })),
  );

  app.get("/api/sections/:section", async (c) => {
    const parsedPage = pageQuery.safeParse(c.req.query("page"));
    if (!parsedPage.success) throw new BadRequest("page must be a positive integer");
    const chip = c.req.query("chip");

    const page = await reader.getSection({
      section: c.req.param("section"),
      chip: chip === "" ? undefined : chip,
      page: parsedPage.data ?? 1,
      locale: readLocale(c),
    });
    // Page 1 of an empty section is a real (empty) page; anything past the end
    // is a dead URL and should say so rather than render nothing.
    if (page.page > 1 && page.page > page.totalPages) return notFound(c, "page out of range");
    return send(c, SectionPage, page);
  });

  app.get("/api/posts/:slug/related", async (c) =>
    send(c, RelatedList, await reader.getRelated({ slug: c.req.param("slug"), locale: readLocale(c) })),
  );

  app.get("/api/posts/:slug", async (c) => {
    const section = c.req.query("section");
    const result = await reader.resolvePost({
      slug: c.req.param("slug"),
      section: section === "" ? undefined : section,
      locale: readLocale(c),
    });

    switch (result.type) {
      case "ok":
        return send(c, PostDetail, result.post);
      case "redirect":
        // Shorter TTL than a 200: a retired slug may be reused later.
        c.header("Cache-Control", REDIRECT_CACHE);
        c.header("Location", result.href);
        return c.body(null, 301);
      case "not_found":
        return notFound(c, `no post "${c.req.param("slug")}"`);
    }
  });

  // The one write: a page view. 204 whether or not it was counted (fixtures do
  // not count), 404 when there is no visible post by that slug to count.
  app.post("/api/posts/:slug/view", async (c) => {
    c.header("Cache-Control", NO_CACHE);
    const counted = await views.record(c.req.param("slug"));
    if (!counted && !(views instanceof NoViewCounter)) return notFound(c, `no post "${c.req.param("slug")}"`);
    return c.body(null, 204);
  });

  app.get("/api/tags/:slug", async (c) => {
    const tag = await reader.getTag({ slug: c.req.param("slug"), locale: readLocale(c) });
    if (!tag) return notFound(c, `no hashtag "${c.req.param("slug")}"`);
    return send(c, TagPage, tag);
  });

  app.get("/api/webtoon/:series", async (c) => {
    const series = await reader.getWebtoon({ series: c.req.param("series"), locale: readLocale(c) });
    if (!series) return notFound(c, `no webtoon series "${c.req.param("series")}"`);
    return send(c, WebtoonSeries, series);
  });

  app.notFound((c) => notFound(c, "unknown endpoint"));

  app.onError((err, c) => {
    if (err instanceof BadRequest) {
      c.header("Cache-Control", NO_CACHE);
      return c.json({ error: { code: "bad_request", message: err.message } }, 400);
    }
    // An unknown section is a URL the visitor typed, not a server fault.
    if (err.name === "SectionNotFound") return notFound(c, err.message);

    console.error("unhandled error on %s", c.req.path, err);
    c.header("Cache-Control", NO_CACHE);
    return c.json({ error: { code: "internal", message: "internal error" } }, 500);
  });

  return app;
}

export { PAGE_SIZE };
