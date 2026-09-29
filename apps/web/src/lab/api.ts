import { notFound, permanentRedirect } from "next/navigation";
import type {
  Card,
  DiscoverPage,
  HomePage,
  PostDetail,
  SectionPage,
  WebtoonSeries,
} from "@odyssey/contract";

/**
 * The /lab pages talk to the BFF over HTTP — the same way the real site will.
 * Nothing here knows whether the answer came from PostgreSQL or from the
 * fixture files; that is decided by `CONTENT_SOURCE` on the BFF.
 */
const BFF_URL = (process.env["BFF_URL"] ?? "http://localhost:3001").replace(/\/+$/, "");

type FetchOptions = { locale?: string; searchParams?: Record<string, string | undefined> };

async function get<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const url = new URL(`${BFF_URL}${path}`);
  url.searchParams.set("locale", options.locale ?? "th");
  for (const [key, value] of Object.entries(options.searchParams ?? {})) {
    if (value) url.searchParams.set(key, value);
  }

  // `manual` so the BFF's 301 becomes a Next redirect instead of being
  // followed invisibly — the visitor's URL should change too.
  const response = await fetch(url, { redirect: "manual", cache: "no-store" });

  if (response.status === 301) {
    const location = response.headers.get("location");
    // Permanent, like the BFF's own 301: the old URL is never coming back.
    if (location) permanentRedirect(`/lab${location}`);
  }
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`${path} failed: ${response.status}`);

  return (await response.json()) as T;
}

export const api = {
  home: (locale?: string) => get<HomePage>("/api/home", { locale }),
  discover: (locale?: string) => get<DiscoverPage>("/api/discover", { locale }),
  section: (section: string, params: { chip?: string; page?: string; locale?: string }) =>
    get<SectionPage>(`/api/sections/${section}`, {
      locale: params.locale,
      searchParams: { chip: params.chip, page: params.page },
    }),
  post: (slug: string, params: { section?: string; locale?: string } = {}) =>
    get<PostDetail>(`/api/posts/${slug}`, {
      locale: params.locale,
      searchParams: { section: params.section },
    }),
  related: (slug: string, locale?: string) => get<Card[]>(`/api/posts/${slug}/related`, { locale }),
  webtoon: (series: string, locale?: string) => get<WebtoonSeries>(`/api/webtoon/${series}`, { locale }),
};

export type { Card, DiscoverPage, HomePage, PostDetail, SectionPage, WebtoonSeries };
