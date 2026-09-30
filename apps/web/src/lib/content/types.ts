/**
 * Content model — the shape every content source must return.
 *
 * The Discover chain is served by the BFF (see ./bff.ts and ./from-bff.ts); the
 * pages that are pure design — Our DNA, Let's Talk, and the framework block on
 * Portfolios — still read the local files next to this one, because they have
 * no table behind them.
 *
 * Components depend only on these types, never on a CMS SDK, so changing where
 * content comes from means rewriting one adapter and no UI.
 */
import type { Block, Card } from "@odyssey/contract";

export type { Block };

export type Media = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** CSS object-position, lets editors choose the focal point. */
  focus?: string;
};

/**
 * A Figma image crop expressed in % of its frame: the picture is sized to
 * width/height and offset by left/top, exactly like Figma's CROP fill.
 */
export type ImageCrop = { width: number; height: number; left: number; top: number };

/**
 * The section a post lives in — the slug of a root category in the CMS
 * ("news-update", "knowledge", "story", ...). It is a string rather than a
 * union because sections are content: adding one in the back office must not
 * need a code change.
 */
export type PostCategory = string;

export type Post = {
  slug: string;
  category: PostCategory;
  /** What the card prints: the post's own chip, or its section. */
  label?: string;
  title: string;
  excerpt: string;
  /** ISO date, e.g. "2026-08-08" */
  publishedAt: string;
  cover: Media;
  /** Series name for episodic content, e.g. webtoon "The Boo Buddies". */
  series?: string;
  /** Video posts (interview clips, vlog) — YouTube/Vimeo/MP4 URL. */
  videoUrl?: string;
  /** The content is a clip (interview video, vlog): cards show a play button. */
  isClip?: boolean;
  /** Where the card goes. External for vlog and webtoon; otherwise a site path. */
  href?: string;
};

/**
 * A post's own page: everything on the card, plus the parts only the detail
 * view shows. `body` is the stored block list with its pictures resolved.
 */
export type PostFull = Post & {
  /** Decides the page layout: an interview is a player, not an article. */
  format: "article" | "video_interview" | "vlog";
  section: { slug: string; name: string };
  body: Block[];
  gallery: Media[];
  tags: { slug: string; name: string }[];
  author: { name: string; avatar: Media | null } | null;
  /** From `post_stat`, written by the backend — never an editor field. */
  viewCount: number;
  videoUrl?: string;
  interviewee: { name: string; title: string | null } | null;
  seo: { title: string; description: string | null };
  related: Post[];
};

export type Project = {
  slug: string;
  name: string;
  summary: string;
  href?: string;
  /** ISO date, shown above the title on the Innovation Projects page. */
  publishedAt: string;
  cover: Media;
  /** Figma CROP fill, in % of the card. Omitted → the image covers the card. */
  crop?: ImageCrop;
};

export type Testimonial = {
  id: string;
  name: string;
  role: string;
  quote: string;
  avatar: Media;
  avatarShape: "circle" | "rounded";
  avatarTone: AvatarTone;
  /**
   * How the portrait sits inside its frame. Figma positions each one by hand,
   * so the numbers (% of the frame) come straight from the design.
   * Omitted → the image fills the frame (Figma default image fill).
   */
  avatarCrop?: ImageCrop;
  /**
   * Frame geometry in % of the card width (Figma places a few of them by
   * hand — Fai's tile is 231px and sits 9px lower than the circles).
   * Omitted → a 240/295 frame, centred.
   */
  avatarBox?: { size: number; left: number; top: number };
};

export type AvatarTone =
  | "blossom"
  | "green"
  | "blue"
  | "iris"
  | "sky"
  | "midnight"
  | "sand"
  | "mint"
  | "ocean";

/**
 * Rich text for statements.
 *   highlight  paint the run in the brand green
 *   small      Figma sets some runs one step down (48 → 42)
 */
export type TextRun = { text: string; highlight?: boolean; small?: boolean };

export type Pillar = {
  id: "vision" | "mission" | "dna";
  label: string;
  statement: TextRun[];
  /** Figma: 740px for Vision/Mission, full container width for Our DNA. */
  width?: "narrow" | "wide";
  /** Base type size for the whole statement. */
  size?: "lg" | "sm";
};

/** Short vertical video (Odyssey Vlog). */
export type VlogClip = {
  id: string;
  title: string;
  thumb: Media;
  likes: number;
  videoUrl?: string;
};

/** Webtoon episode card (The Boo Buddies). */
export type WebtoonEpisode = {
  slug: string;
  /** "EP.21 คิดก่อนโพสต์ !" — the card heading. */
  label: string;
  /** Number and title apart, for the list row "EP.21 : คิดก่อนโพสต์ !". */
  number?: number;
  title?: string;
  excerpt: string;
  publishedAt: string;
  cover: Media;
  isNew?: boolean;
  /** The reader this episode opens in. */
  href?: string;
};

/** Hero video of the "Story in Thai Life Insurance" section. */
export type FeatureVideo = {
  title: string;
  publishedAt: string;
  person: { name: string; role: string };
  thumb: Media;
  videoUrl?: string;
  href: string;
};

/** Let's Talk page — static content (Figma 279:6862). */
export type ContactPage = {
  headline: TextRun[];
  lead: { title: string; body: string };
  details: { label: string; value: string; href?: string }[];
  social: { label: string };
  join: { label: string; cta: { label: string; href: string } };
};

/** Our DNA page — static content (Figma 140:11130). */
export type DnaPage = {
  hero: { title: string[]; description: string; image: Media };
  vision: { label: string; statement: TextRun[] };
  mission: { label: string; items: { title: string; description: string; image: Media }[] };
  brand: { title: string; paragraphs: string[]; image: Media };
  team: {
    headline: string[];
    image: Media;
    intro: string;
    listTitle: string;
    list: string[];
    outro: string;
    traits: { title: string; description: string }[];
  };
};

export type DiscoverPage = {
  news: { title: string; href: string; posts: Post[] };
  vlog: { title: string; description: string; href: string; clips: VlogClip[] };
  story: {
    title: string;
    href: string;
    feature: FeatureVideo;
    teaser: {
      title: string;
      description: string;
      publishedAt: string;
      cover: Media;
      href: string;
    };
  };
  knowledge: { title: string; href: string; posts: Post[] };
  webtoon: {
    title: string;
    href: string;
    tagline: { lead: string; join: string };
    episodesLabel: string;
    episodes: WebtoonEpisode[];
  };
};

export type HomePage = {
  hero: {
    headline: string[];
    intro: string;
    cta: { label: string; href: string };
  };
  pillars: Pillar[];
  discover: { title: string; description: string; posts: Post[] };
  innovation: { title: string; projects: Project[] };
  testimonials: { title: string; description: string; items: Testimonial[] };
  journey: { message: string; cta: { label: string; href: string } };
};

export type PortfolioStep = {
  /** "01" … "05" — shown inside the badge. */
  number: string;
  title: string;
  description: string;
  /** Window onto the shared badge-icon sprite. */
  iconCrop: ImageCrop;
};

export type PortfolioItem = {
  slug: string;
  /** The post's detail page (`/discover/portfolio/<slug>`). */
  href: string;
  title: string;
  description: string;
  publishedAt: string;
  image: Media;
  /** Figma's hand crop for a seeded cover; omitted → the image covers the frame. */
  crop?: ImageCrop;
};

export type PortfolioPage = {
  framework: { title: string; steps: PortfolioStep[] };
  projects: { title: string; items: PortfolioItem[] };
};

export type InnovationPage = {
  /** Figma 243:17324 — statement band over the star field. */
  showcase: { statement: string; image: Media };
};

/** A section listing page (Knowledge, News & Update, ...) with its filter chips. */
export type SectionListing = {
  section: { slug: string; name: string; description: string | null };
  chips: { slug: string; name: string }[];
  activeChip: string | null;
  posts: Post[];
  /** The same cards as vertical clips — filled for a vlog section only. */
  clips: VlogClip[];
  /** The contract cards themselves, for lists that map them their own way (projects, portfolio). */
  cards: Card[];
  page: number;
  totalPages: number;
  total: number;
};

/** A Boo Buddies character (Figma 834:28665): avatar tile, card, profile. */
export type BooCharacter = {
  id: string;
  name: string;
  /** Full-body drawing placed in an 80px tile: size, offset from centre, top. */
  avatar: { src: string; bg: string; box: { width: number; height: number; dx: number; top: number } };
  /** "Who's in" card art (240×160). */
  card: string;
  /** Profile banner (512×136 SVG) at the top of the character modal. */
  banner: string;
  /** Background of the profile panel. */
  tint: string;
  /**
   * Where the character's Chat tile goes (e.g. its AI Companion chat). Unset:
   * the tile is a picture, not a link — a control that goes nowhere is worse
   * than none. External URLs open in a new tab.
   */
  chatHref?: string;
  profile: { label: string; value: string }[];
};

/** The design-only half of the page: copy and characters. */
export type BooBuddiesChrome = {
  chat: { title: string; description: string };
  about: { name: string; text: string; cta: string; qrAlt: string };
  whoTitle: string;
  chatOrder: string[];
  characters: BooCharacter[];
};

export type BooEpisode = { number: number; title: string; readUrl: string; isNew: boolean };

export type BooBuddiesPage = BooBuddiesChrome & {
  title: string;
  /** Where "Join the community" and the QR banner go (series.home_url). */
  homeUrl: string | null;
  /** Newest first, as the BFF sends them. */
  episodes: BooEpisode[];
};
