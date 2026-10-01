import "server-only";
import { notFound, permanentRedirect } from "next/navigation";
import type { Locale } from "@/i18n";
import type {
  Card,
  DiscoverPage as ApiDiscoverPage,
  HomePage as ApiHomePage,
  PostDetail,
  SectionPage,
  WebtoonSeries,
} from "@odyssey/contract";

/**
 * The site's only link to the backend.
 *
 * Everything goes through the BFF over HTTP, exactly as `/lab/*` does — the
 * pages never see a database, a storage key or a `{"th","en"}` object. Swapping
 * PostgreSQL for another CMS changes an adapter behind this URL, not this file.
 */
const BFF_URL = (process.env["BFF_URL"] ?? "http://localhost:3001").replace(/\/+$/, "");

type Options = { locale: Locale; searchParams?: Record<string, string | undefined> };

/** Every BFF response carries this tag; /api/revalidate expires it. */
export const CONTENT_TAG = "content";
const REVALIDATE_SECONDS = 300;

async function get<T>(path: string, options: Options): Promise<T> {
  const url = new URL(`${BFF_URL}${path}`);
  // Part of the URL, so each language is cached apart (one tag expires both).
  url.searchParams.set("locale", options.locale);
  for (const [key, value] of Object.entries(options.searchParams ?? {})) {
    if (value) url.searchParams.set(key, value);
  }

  // Cached and tagged: the back office calls /api/revalidate after every save,
  // which expires CONTENT_TAG, so an editor still sees a change on the next
  // request. REVALIDATE_SECONDS is the safety net — and what makes a scheduled
  // post appear, since nothing is saved when its time comes.
  const response = await fetch(url, {
    redirect: "manual",
    next: { tags: [CONTENT_TAG], revalidate: REVALIDATE_SECONDS },
  });

  if (response.status === 301) {
    const location = response.headers.get("location");
    // The BFF resolved an old slug; send the visitor to the canonical URL too.
    if (location) permanentRedirect(location);
  }
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`${path} failed: ${response.status}`);

  return (await response.json()) as T;
}

export const bff = {
  home: (locale: Locale) => get<ApiHomePage>("/api/home", { locale }),
  discover: (locale: Locale) => get<ApiDiscoverPage>("/api/discover", { locale }),
  section: (locale: Locale, section: string, params: { chip?: string; page?: string } = {}) =>
    get<SectionPage>(`/api/sections/${section}`, { locale, searchParams: params }),
  post: (locale: Locale, slug: string, section?: string) =>
    get<PostDetail>(`/api/posts/${slug}`, { locale, searchParams: { section } }),
  related: (locale: Locale, slug: string) => get<Card[]>(`/api/posts/${slug}/related`, { locale }),
  webtoon: (locale: Locale, series: string) => get<WebtoonSeries>(`/api/webtoon/${series}`, { locale }),
};

export type { Card, PostDetail, SectionPage, WebtoonSeries };

/**
 * Count one view of a post. Never throws: a counter that is down must not
 * break the page, and nobody is waiting for the answer.
 */
export async function recordView(slug: string): Promise<void> {
  try {
    await fetch(`${BFF_URL}/api/posts/${encodeURIComponent(slug)}/view`, { method: "POST", cache: "no-store" });
  } catch (error) {
    console.error("view not recorded for %s", slug, error);
  }
}
