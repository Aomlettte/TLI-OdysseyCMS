/**
 * Content source — the ONLY module pages import content from.
 *
 * Discover (news, vlog, story, knowledge, webtoon), the Home cards and the
 * Innovation projects come from the BFF. The pages that are pure design — Our
 * DNA, Portfolios, Let's Talk, and the copy around each Discover section — stay
 * in the files next to this one, because no table stands behind them.
 */
import "server-only";
import { bff } from "./bff";
import { SECTIONS } from "./categories";
import { contactPage } from "./contact-data";
import { discoverPage as discoverChrome } from "./discover-data";
import { dnaPage } from "./dna-data";
import {
  cardToPortfolioItem,
  cardToProject,
  cardToVlogClip,
  cardsToPosts,
  seriesToEpisodes,
  toMedia,
  toTestimonial,
} from "./from-bff";
import { booBuddies } from "./boo-buddies-data";
import { innovationPage } from "./innovation-data";
import { homePage as homeChrome } from "./mock-data";
import { portfolioCoverCrops, portfolioPage } from "./portfolio-data";
import type {
  ContactPage,
  DiscoverPage,
  DnaPage,
  HomePage,
  BooBuddiesPage,
  InnovationPage,
  PortfolioItem,
  PortfolioPage,
  Post,
  PostFull,
  Project,
  SectionListing,
  Testimonial,
} from "./types";

export type * from "./types";
export { categories, categoryLabel, formatDate, postHref, sectionHref, SECTIONS } from "./categories";

// --------------------------------------------------------------- pages ----

export async function getHomePage(): Promise<HomePage> {
  const page = await bff.home();

  return {
    ...homeChrome,
    discover: {
      ...homeChrome.discover,
      // The curated slot decides these three, falling back to the newest posts.
      posts: cardsToPosts(page.discover, SECTIONS.news),
    },
    innovation: {
      ...homeChrome.innovation,
      projects: page.innovation
        .map(cardToProject)
        .filter((project): project is Project => project !== null),
    },
    testimonials: {
      ...homeChrome.testimonials,
      // Frames alternate circle → 42px rounded square → circle …, counted
      // after dropping entries without a photo so the rhythm never breaks.
      items: page.testimonials
        .map(toTestimonial)
        .filter((item): item is Testimonial => item !== null)
        .map((item, index) => ({ ...item, avatarShape: index % 2 === 0 ? "circle" : "rounded" })),
    },
  };
}

export async function getDiscoverPage(): Promise<DiscoverPage> {
  const page = await bff.discover();

  const storyPosts = cardsToPosts(page.story, SECTIONS.story);
  const [feature, teaser] = storyPosts;
  const episodes = seriesToEpisodes(page.webtoon);

  return {
    news: { ...discoverChrome.news, posts: cardsToPosts(page.news, SECTIONS.news) },
    vlog: {
      ...discoverChrome.vlog,
      clips: page.vlog.map(cardToVlogClip).filter((clip) => clip !== null),
    },
    story: {
      ...discoverChrome.story,
      // The section leads with one post and trails a second. The cover is the
      // editor's picture alone — no words are laid over it.
      feature: feature
        ? {
            ...discoverChrome.story.feature,
            title: feature.title,
            publishedAt: feature.publishedAt,
            thumb: feature.cover,
            href: feature.href ?? discoverChrome.story.feature.href,
            person: splitInterviewee(feature.excerpt, discoverChrome.story.feature.person),
            ...(feature.videoUrl ? { videoUrl: feature.videoUrl } : {}),
          }
        : discoverChrome.story.feature,
      teaser: teaser
        ? {
            ...discoverChrome.story.teaser,
            title: teaser.title,
            description: teaser.excerpt,
            publishedAt: teaser.publishedAt,
            cover: teaser.cover,
            href: teaser.href ?? discoverChrome.story.teaser.href,
          }
        : discoverChrome.story.teaser,
    },
    knowledge: {
      ...discoverChrome.knowledge,
      posts: cardsToPosts(page.knowledge, SECTIONS.knowledge),
    },
    webtoon: {
      ...discoverChrome.webtoon,
      ...(page.webtoon?.title ? { title: page.webtoon.title } : {}),
      episodes: episodes.length > 0 ? episodes : discoverChrome.webtoon.episodes,
    },
  };
}

/** "ชื่อ · ตำแหน่ง" from a video_interview card, back into two fields. */
function splitInterviewee(
  value: string,
  fallback: { name: string; role: string },
): { name: string; role: string } {
  const [name, role] = value.split(" · ");
  return name ? { name, role: role ?? "" } : fallback;
}

/** A section listing page: chips, cards and paging, straight from the BFF. */
export async function getSectionPage(
  section: string,
  params: { chip?: string; page?: string } = {},
): Promise<SectionListing> {
  const page = await bff.section(section, params);
  return {
    section: page.section,
    chips: page.chips,
    activeChip: page.activeChip,
    posts: cardsToPosts(page.cards, page.section.slug),
    clips: page.cards
      .filter((card) => card.format === "vlog")
      .map(cardToVlogClip)
      .filter((clip) => clip !== null),
    page: page.page,
    totalPages: page.totalPages,
    total: page.total,
  };
}

export async function getPost(section: string, slug: string): Promise<PostFull | undefined> {
  const [post, related] = await Promise.all([bff.post(slug, section), bff.related(slug)]);
  const cover = toMedia(post.cover, post.title);
  if (!cover) return undefined;

  return {
    slug: post.slug,
    format: post.format,
    category: post.section.slug,
    section: post.section,
    label: post.label,
    title: post.title,
    excerpt: post.preview ?? "",
    publishedAt: post.publishAt.slice(0, 10),
    cover,
    href: post.href,
    body: post.body,
    gallery: post.gallery.flatMap((ref) => {
      const media = toMedia(ref);
      return media ? [media] : [];
    }),
    tags: post.tags,
    author: post.author
      ? { name: post.author.name, avatar: toMedia(post.author.avatar) }
      : null,
    viewCount: post.viewCount,
    ...(post.videoUrl ? { videoUrl: post.videoUrl } : {}),
    interviewee: post.interviewee,
    seo: post.seo,
    related: cardsToPosts(related, post.section.slug),
  };
}

export async function listPosts(section?: string): Promise<Post[]> {
  if (!section) {
    // Only used for sitemaps and prefetching; the Discover sections cover it.
    const page = await bff.discover();
    return [
      ...cardsToPosts(page.news, SECTIONS.news),
      ...cardsToPosts(page.knowledge, SECTIONS.knowledge),
      ...cardsToPosts(page.story, SECTIONS.story),
    ];
  }
  return (await getSectionPage(section)).posts;
}

/**
 * Every innovation project, for the Innovation Projects page.
 *
 * Not the `home.innovation` slot — that is a curated three for the Home page.
 * This page lists the section, so a project added in the back office shows up
 * here without anyone having to pin it.
 */
export async function listProjects(): Promise<Project[]> {
  const page = await bff.section(SECTIONS.innovation);
  return page.cards.map(cardToProject).filter((project): project is Project => project !== null);
}

/**
 * Portfolios: the framework block is design copy; the grid is every post in
 * the `portfolio` section. The page has no pagination, so every page of the
 * listing is read.
 */
export async function getPortfolioPage(): Promise<PortfolioPage> {
  const first = await bff.section(SECTIONS.portfolio);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) =>
      bff.section(SECTIONS.portfolio, { page: String(i + 2) }),
    ),
  );
  const items = [first, ...rest]
    .flatMap((page) => page.cards)
    .map((card) => cardToPortfolioItem(card, portfolioCoverCrops))
    .filter((item): item is PortfolioItem => item !== null);

  return { ...portfolioPage, projects: { ...portfolioPage.projects, items } };
}

/**
 * The Boo Buddies page: its characters and copy are design (no table), its
 * episodes and links are the webtoon series in the CMS. Every episode, not the
 * few the Discover block shows; each one opens on the reader's site.
 */
export async function getBooBuddiesPage(): Promise<BooBuddiesPage> {
  const series = await bff.webtoon(BOO_BUDDIES);
  return {
    ...booBuddies,
    title: series?.title ?? "The Boo Buddies",
    homeUrl: series?.homeUrl ?? null,
    episodes: (series?.episodes ?? []).map((episode) => ({
      number: episode.number,
      title: episode.title,
      readUrl: episode.readUrl,
      isNew: episode.isNew,
    })),
  };
}

/** The series slug in the CMS. */
export const BOO_BUDDIES = "the-boo-buddies";

// ------------------------------------------------- pages with no table ----

export async function getContactPage(): Promise<ContactPage> {
  return contactPage;
}

export async function getDnaPage(): Promise<DnaPage> {
  return dnaPage;
}


export async function getInnovationPage(): Promise<InnovationPage> {
  return innovationPage;
}
