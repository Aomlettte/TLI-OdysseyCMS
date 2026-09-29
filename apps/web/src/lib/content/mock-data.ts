import type { HomePage, Post, Project, Testimonial } from "./types";

/*
 * Mock content copied from the Figma "HOME" frame. Stands in for the CMS
 * until one is connected — see src/lib/content/index.ts.
 */

export const posts: Post[] = [
  {
    slug: "ai-adventurist-2026",
    category: "innovation",
    title: "AI Adventurist 2026",
    excerpt:
      "AI Adventurist ran from January to July 2026 — a 9-day AI & Design Thinking journey structured as Learn → Build → Test → Pitch. It engaged 40 participants across 3 business functions (28 departments) in cross-functional teams, moving them from foundational training through hands-on prototyping to a final Bootcamp showcase judged by a panel.",
    publishedAt: "2026-07-03",
    cover: {
      src: "/mock/posts/ai-adventurist-2026.webp",
      alt: "AI Adventurist 2026 participants celebrating with award boards",
      width: 1898,
      height: 1266,
    },
  },
  {
    slug: "the-boo-buddies-ep-17",
    category: "knowledge",
    series: "The Boo Buddies",
    title: "New! Episode: ตอนที่ 17",
    excerpt: "ข้อมูลมีค่า อย่าปล่อยให้รั่วไหล",
    publishedAt: "2026-08-08",
    cover: {
      src: "/mock/posts/boo-buddies-ep17.webp",
      alt: "The Boo Buddies webtoon — new episode",
      width: 590,
      height: 392,
    },
  },
  {
    slug: "shaping-the-future-with-ai",
    category: "interview",
    title: "Shaping the Future with AI",
    excerpt: "How our vision for AI empowers people, transforms work, and creates lasting value.",
    publishedAt: "2026-08-08",
    videoUrl: "https://www.youtube.com/",
    cover: {
      src: "/mock/posts/shaping-the-future-with-ai.webp",
      alt: "Executive interview video thumbnail",
      width: 590,
      height: 392,
    },
  },
];

export const projects: Project[] = [
  {
    slug: "cleara",
    name: "Cleara",
    publishedAt: "2026-08-08",
    summary:
      "Build an AI-powered pipeline that standardizes customer medical data into a unified database for enterprise use across underwriting, claims, product, fraud, and more.",
    cover: { src: "/mock/projects/cleara.webp", alt: "Cleara team receiving award", width: 1154, height: 615 },
    crop: { width: 281.6, height: 100, left: -30.21, top: 0 },
  },
  {
    slug: "ai-platform",
    name: "AI Platform",
    publishedAt: "2026-08-08",
    summary:
      "A hands-on space to experiment with AI tools, discover new possibilities, and build practical skills through exploration.",
    cover: { src: "/mock/projects/ai-platform.webp", alt: "Isometric AI chip illustration", width: 3000, height: 1500 },
    crop: { width: 294.15, height: 104.46, left: -137.01, top: -4.46 },
  },
  {
    slug: "athena",
    name: "Athena",
    publishedAt: "2026-08-08",
    summary: "Adaptive Twin‑based Hypothetical Engine for Navigation & Analysis",
    cover: { src: "/mock/projects/athena.webp", alt: "Person reaching toward a purple light wave", width: 1450, height: 816 },
    crop: { width: 281.6, height: 100, left: -75.67, top: 0 },
  },
];

const avatar = {
  ikk: { src: "/mock/people/ikk-parada.png", alt: "Ikk Parada", width: 852, height: 1094 },
  fai: { src: "/mock/people/fai-monsicha.png", alt: "Fai Monsicha", width: 930, height: 1162 },
  korakit: { src: "/mock/people/korakit-saelee.png", alt: "Korakit Saelee", width: 1712, height: 2260 },
  gunner: { src: "/mock/people/gunner-suta.png", alt: "Gunner Suta", width: 1024, height: 1024 },
  tum: { src: "/mock/people/tum-aaritat.png", alt: "Tum Aaritat", width: 465, height: 445 },
  top: { src: "/mock/people/top.png", alt: "Top", width: 354, height: 506 },
};

/* Avatar frame from Figma (px on the 295px card) -> % of the card width. */
const box = {
  circle: { size: 81.356, left: 9.322, top: 0 },
  fai: { size: 78.305, left: 9.492, top: 3.051 },
  gunner: { size: 81.356, left: 10.508, top: 0 },
};

/* Portrait placement from Figma (% of the 240px frame). */
const crop = {
  ikk: { width: 94.45, height: 121.28, left: -1.7, top: 2.19 },
  fai: { width: 95.21, height: 118.96, left: 2.63, top: -0.07 },
  korakit: { width: 77.02, height: 101.68, left: 11.63, top: 4.06 },
  gunner: { width: 100, height: 100, left: 0, top: 0 },
};

const tum = {
  name: "Tum Aaritat",
  role: "Strategy & Innovation",
  quote: "It turns strategy into action. We see ideas come alive, not just stay in slides.",
  avatar: avatar.tum,
  avatarShape: "circle",
} as const;

const top = {
  name: "Top",
  role: "Engineering Lead",
  quote: "The ‘do-first’ culture lets anyone start, test fast, and enjoy building again.",
  avatar: avatar.top,
  avatarShape: "rounded",
} as const;

export const testimonials: Testimonial[] = [
  {
    id: "ikk-parada",
    name: "Ikk Parada",
    role: "Corporate Strategy Team",
    quote:
      "Odyssey inspires a culture of action — encouraging people to try, learn, and turn ideas into meaningful impact for the company.",
    avatar: avatar.ikk,
    avatarShape: "circle",
    avatarTone: "blossom",
    avatarCrop: crop.ikk,
    avatarBox: box.circle,
  },
  {
    id: "fai-monsicha",
    name: "Fai Monsicha",
    role: "Customer Relationship Management",
    quote: "Empowered people, united in driving organizational success together.",
    avatar: avatar.fai,
    avatarShape: "rounded",
    avatarTone: "green",
    avatarCrop: crop.fai,
    avatarBox: box.fai,
  },
  {
    id: "korakit-saelee",
    name: "Korakit Saelee",
    role: "Innovation Hub & Digital Solutions Team",
    quote:
      "Encourages people to challenge conventions, learn from experimentation, and work across boundaries to unlock new opportunities.",
    avatar: avatar.korakit,
    avatarShape: "circle",
    avatarTone: "blue",
    avatarCrop: crop.korakit,
    avatarBox: box.circle,
  },
  {
    id: "gunner-suta",
    name: "Gunner Suta",
    role: "IT Strategic Management And Planning",
    quote: "One team, bold ideas, real action - breaking barriers and making real impact happen.",
    avatar: avatar.gunner,
    avatarShape: "rounded",
    avatarTone: "sand",
    avatarCrop: crop.gunner,
    avatarBox: box.gunner,
  },
  { id: "tum-aaritat-1", ...tum, avatarTone: "iris" },
  { id: "top-1", ...top, avatarTone: "sky" },
  { id: "tum-aaritat-2", ...tum, avatarTone: "green" },
  { id: "top-2", ...top, avatarTone: "midnight" },
  { id: "tum-aaritat-3", ...tum, avatarTone: "sand" },
  { id: "top-3", ...top, avatarTone: "mint" },
  { id: "tum-aaritat-4", ...tum, avatarTone: "blossom" },
  { id: "top-4", ...top, avatarTone: "ocean" },
];

export const homePage: HomePage = {
  hero: {
    headline: ["FEEL THE SHIFT", "LIVE THE CHANGE"],
    intro: "We empower people to experiment, innovate,\nand turn possibilities into real impact.",
    cta: { label: "OUR DNA", href: "/our-dna" },
  },
  pillars: [
    {
      id: "vision",
      label: "VISION",
      statement: [
        { text: "To lead a " },
        { text: "continuous journey of innovation", highlight: true, small: true },
        { text: " where every step forward is made together." },
      ],
    },
    {
      id: "mission",
      label: "MISSION",
      statement: [
        { text: "Explore and Experiment Cultivate Innovation Culture Simplify Complexity", highlight: true },
      ],
    },
    {
      id: "dna",
      label: "OUR DNA",
      width: "wide",
      size: "sm",
      statement: [
        { text: "Our Brand DNA ", highlight: true },
        {
          text: "is the spirit that fuels who we are — creative, curious, bold, and human. It shapes how we think, how we work, and how we show up for each other every day. These are the attitudes that make our journey dynamic, fun, and full of possibility.",
        },
      ],
    },
  ],
  discover: {
    title: "Discover",
    description: "How our vision for AI empowers people, transforms work, and creates lasting value.",
    posts,
  },
  innovation: { title: "Innovation project", projects },
  testimonials: {
    title: "Testimonial",
    description: "Let’s begin this journey together",
    items: testimonials,
  },
  journey: {
    message: "The journey continues — and every step forward begins with you.",
    cta: { label: "Join The Journey", href: "/lets-talk" },
  },
};
