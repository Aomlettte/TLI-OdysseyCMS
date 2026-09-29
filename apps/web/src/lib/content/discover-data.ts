import type { DiscoverPage, Post } from "./types";

/*
 * Discover page content, copied from Figma node 135:10195.
 * Replace with CMS data by rewriting getDiscoverPage() in ./index.ts.
 */

export const newsPosts: Post[] = [
  {
    slug: "ai-adventurist-2026",
    category: "news",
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
    slug: "utility-green-tariff-1",
    category: "news",
    title: "Utility Green Tariff 1 (UGT1)",
    excerpt:
      "กระดับการดำเนินธุรกิจควบคู่กับการดูแลสิ่งแวดล้อม ด้วยการใช้ไฟฟ้าสีเขียวแบบไม่เจาะจงแหล่งที่มา ภายในอาคารไทยประกันชีวิต สำนักงานใหญ่",
    publishedAt: "2026-08-08",
    cover: {
      src: "/mock/posts/utility-green-tariff.webp",
      alt: "ไทยประกันชีวิต สนับสนุนการใช้ไฟฟ้าสีเขียว",
      width: 590,
      height: 392,
    },
  },
  {
    slug: "lifewiz",
    category: "news",
    title: "ไลฟ์วิซ",
    excerpt: "ประกันชีวิต ไลฟ์วิซ กรมธรรม์เดียว ที่ตอบโจทย์ทุกความต้องการของคุณ",
    publishedAt: "2026-08-08",
    cover: {
      src: "/mock/posts/lifewiz.webp",
      alt: "แคมเปญประกันชีวิตไลฟ์วิซ",
      width: 590,
      height: 392,
    },
  },
];

export const knowledgePosts: Post[] = [
  {
    slug: "how-curiosity-shapes-better-ideas",
    category: "knowledge",
    title: "How Curiosity Shapes Better Ideas",
    excerpt:
      "แรงบันดาลใจที่ดีที่สุด มักเริ่มจากคำถามง่าย ๆ ที่ยังไม่มีคำตอบ ความสงสัยจึงเป็นพลังที่ผลักให้เราเดินไปสู่สิ่งใหม่",
    publishedAt: "2026-08-08",
    cover: { src: "/mock/knowledge/curiosity.webp", alt: "Curiosity", width: 499, height: 688 },
  },
  {
    slug: "why-collaboration-beats-lone-genius",
    category: "knowledge",
    title: "Why Collaboration Beats Lone Genius",
    excerpt:
      "นวัตกรรมไม่ได้เกิดจากคนเก่งเพียงคนเดียว แต่เกิดจากทีมที่เปิดใจ แลกเปลี่ยน และเสริมพลังกันจนเกิดไอเดียที่ใหญ่กว่าเดิม",
    publishedAt: "2026-08-08",
    cover: { src: "/mock/knowledge/collaboration.webp", alt: "Collaboration", width: 1200, height: 627 },
  },
  {
    slug: "start-before-youre-ready",
    category: "knowledge",
    title: "Start Before You're Ready: The Future Belongs to Action Takers Blog",
    excerpt:
      "ไม่จำเป็นต้องพร้อม 100% ก่อนจะเริ่ม เพราะความสำเร็จมักมาจากการลงมือก่อนเรียนรู้ทีหลัง และปรับปรุงระหว่างทาง",
    publishedAt: "2026-08-08",
    cover: { src: "/mock/knowledge/start-before-ready.webp", alt: "Start before you are ready", width: 1199, height: 696 },
  },
];

export const discoverPage: DiscoverPage = {
  news: { title: "News & Update", href: "/discover/news-update", posts: newsPosts },
  vlog: {
    title: "Odyssey Vlog",
    description:
      "Explore highlights from Odyssey activities and discover moments that inspire learning and connection.",
    href: "/discover/odyssey-vlog",
    clips: [1, 2, 3, 4, 5].map((n) => ({
      id: `clip-${n}`,
      title: `Odyssey activity clip ${n}`,
      likes: 123,
      thumb: { src: `/mock/vlog/clip-${n}.webp`, alt: `Odyssey vlog clip ${n}`, width: 1044, height: 1730 },
    })),
  },
  story: {
    title: "Story In Thai Life Insurance",
    href: "/discover/story", // the whole section; "All" is the default chip
    feature: {
      title: "Shaping the Future with AI",
      publishedAt: "2026-08-08",
      person: {
        name: "Mr.Chor Ee Tan",
        role: "(Senior Executive Vice President and Chief Strategy and Innovation Officer)",
      },
      thumb: {
        src: "/mock/posts/shaping-the-future-with-ai-wide.webp",
        alt: "Mr.Chor Ee Tan during the interview",
        width: 1263,
        height: 842,
      },
      href: "/discover/interview/shaping-the-future-with-ai",
    },
    teaser: {
      title: "The boo buddies Webtoon",
      description:
        "Discover the inspiration behind the characters and explore how ideas evolve into compelling Webtoon stories.",
      publishedAt: "2026-08-08",
      cover: {
        src: "/mock/webtoon/behind-the-stories.webp",
        alt: "Behind our success — the stories",
        width: 500,
        height: 334,
      },
      href: "/discover/knowledge/webtoon",
    },
  },
  knowledge: { title: "Knowledge", href: "/discover/knowledge", posts: knowledgePosts },
  webtoon: {
    title: "Webtoon The Boo Buddies",
    href: "/discover/knowledge/webtoon",
    tagline: { lead: "Read Comment and Play", join: "let’s join The boo buddies Universe" },
    episodesLabel: "Episodes",
    episodes: [
      {
        slug: "ep-17",
        label: "ตอนที่ 17",
        excerpt: "ข้อมูลมีค่า อย่าปล่อยให้รั่วไหล",
        publishedAt: "2026-08-08",
        isNew: true,
        cover: { src: "/mock/posts/boo-buddies-ep17.webp", alt: "The Boo Buddies ตอนที่ 17", width: 590, height: 392 },
      },
      {
        slug: "ep-16",
        label: "ตอนที่ 16",
        excerpt: "ยืมเงินเพื่อนอย่างไรให้ได้คืน",
        publishedAt: "2026-08-08",
        cover: { src: "/mock/posts/news-3.webp", alt: "The Boo Buddies ตอนที่ 16", width: 590, height: 392 },
      },
      {
        slug: "ep-15",
        label: "ตอนที่ 15",
        excerpt: "A Guide to Healthy Saving",
        publishedAt: "2026-08-08",
        cover: { src: "/mock/posts/shaping-the-future-with-ai.webp", alt: "The Boo Buddies ตอนที่ 15", width: 590, height: 392 },
      },
    ],
  },
};
