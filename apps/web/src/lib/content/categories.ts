import type { Post } from "./types";

/**
 * Section slugs, as the CMS spells them.
 *
 * Labels come from the data (`card.label`, `section.name`) so renaming a
 * section in the back office renames it on the site. What lives here is only
 * what the code itself has to know: which slug each page links to.
 */
export const SECTIONS = {
  news: "news-update",
  vlog: "odyssey-vlog",
  story: "story",
  knowledge: "knowledge",
  innovation: "innovation-project",
  portfolio: "portfolio",
} as const;

/** The chip under Story that the design calls "Executive interview". */
export const INTERVIEW_CHIP = "executive-interview";

export const sectionHref = (slug: string) => `/discover/${slug}`;

/**
 * Fallback labels for the few places that name a section before any data has
 * been fetched. Anything rendering a card uses `post.label` instead.
 */
export const categories: Record<string, { label: string; href: string }> = {
  [SECTIONS.news]: { label: "News & Update", href: sectionHref(SECTIONS.news) },
  [SECTIONS.vlog]: { label: "Odyssey Vlog", href: sectionHref(SECTIONS.vlog) },
  [SECTIONS.story]: { label: "Story in Thai Life Insurance", href: sectionHref(SECTIONS.story) },
  [SECTIONS.knowledge]: { label: "Knowledge", href: sectionHref(SECTIONS.knowledge) },
  [SECTIONS.innovation]: { label: "Innovation Projects", href: "/innovation" },
  [SECTIONS.portfolio]: { label: "Portfolios", href: "/portfolios" },
};

export const categoryLabel = (slug: string) => categories[slug]?.label ?? slug;

/** Where a card goes. The BFF decides; this is the fallback for local data. */
export function postHref(post: Pick<Post, "category" | "slug" | "href">) {
  return post.href ?? `/discover/${post.category}/${post.slug}`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Bangkok",
  });
}
