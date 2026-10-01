/**
 * The site's two languages. Thai is the default; English is a switch.
 *
 * The locale is kept in a cookie, not the URL: `proxy.ts` rewrites every page
 * request to `app/[locale]/…` by that cookie, so links stay as they are and
 * each page is still prerendered once per language. `/en/<path>` (and
 * `/th/<path>`) is the shareable form — it sets the cookie and redirects to
 * `<path>`.
 *
 * Content comes from the BFF in the chosen language and falls back to Thai
 * where an editor wrote no English (`pickLocale()` in content-source). The
 * design copy is English in both languages, on purpose; only the words below,
 * which are Thai on the Thai site, change. Client-safe: no server imports.
 */

export const LOCALES = ["th", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "th";
export const LOCALE_COOKIE = "locale";

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);
export const toLocale = (value: unknown): Locale => (isLocale(value) ? value : DEFAULT_LOCALE);

const th = {
  loading: "กำลังโหลด",
  loadingMore: "กำลังโหลดเนื้อหาเพิ่ม",
  loadFailed: "โหลดไม่สำเร็จ · ลองอีกครั้ง",
  filterByTopic: "กรองตามหมวดย่อย",
  noPosts: "ยังไม่มีเนื้อหาในหมวดนี้",
  noProjects: "ยังไม่มีโปรเจกต์",
  noClips: "ยังไม่มีคลิป",
  noEpisodes: "ยังไม่มีตอน",
  previewFailed: "แสดงตัวอย่างไม่ได้",
  video: "วิดีโอ: ",
  newTab: " (เปิดในแท็บใหม่)",
  close: "ปิด",
  prevClip: "คลิปก่อนหน้า",
  nextClip: "คลิปถัดไป",
  allClips: "คลิปทั้งหมด",
  clipCount: (n: number) => `${n} คลิป`,
  playClip: (title: string) => `เล่นคลิป: ${title}`,
  nowPlaying: "กำลังเล่น",
  openInTikTok: "เปิดใน TikTok",
  watchOnTikTok: (title: string) => `ดูบน TikTok: ${title} (เปิดในแท็บใหม่)`,
  playVideo: (title: string) => `เล่นวิดีโอ: ${title}`,
  galleryPage: (page: number, pages: number) => `หน้า ${page} ของ ${pages}`,
  prevImage: "รูปก่อนหน้า",
  nextImage: "รูปถัดไป",
  copied: "คัดลอกแล้ว",
  copiedForInstagram: "คัดลอกลิงก์แล้ว วางใน IG ได้เลย",
  copyLink: "คัดลอกลิงก์",
  shareTo: (network: string) => `แชร์ไปที่ ${network}`,
  openingTeams: (name: string) => `กำลังเปิด Microsoft Teams เพื่อคุยกับ${name} · ไม่มีแอป?`,
  openTeamsWeb: "เปิดใน Teams บนเว็บ",
  chatWith: (name: string, where: "teams" | "newTab" | null) =>
    `คุยกับ ${name}${where === "teams" ? " ใน Microsoft Teams" : where === "newTab" ? " (เปิดในแท็บใหม่)" : ""}`,
  meet: (name: string) => `รู้จักกับ ${name}`,
  /** The webtoon list row, before the episode's title: "ตอนที่ 17 : ". */
  episodeRow: (n: number) => `ตอนที่ ${n} : `,
  /** A webtoon card's heading (Figma: "New! Episode: ตอนที่ 17"). */
  episodeCard: (n: number, isNew: boolean) => `${isNew ? "New! " : ""}Episode: ตอนที่ ${n}`,
  switchLanguage: "Switch to English",
  footerOwnerPrefix: "สงวนสิทธิ์โดย",
  footerOwner: "บริษัท ไทยประกันชีวิต จำกัด (มหาชน)",
  footerAddress: "123 ถนนรัชดาภิเษก ดินแดง กรุงเทพฯ 10400 โทร. 02 247 0247",
  webtoonDescription: "The Boo Buddies — Webtoon, AI Companion และตัวละครทั้งหก",
};

export type Dictionary = typeof th;

const en: Dictionary = {
  loading: "Loading",
  loadingMore: "Loading more",
  loadFailed: "Couldn’t load · Try again",
  filterByTopic: "Filter by topic",
  noPosts: "Nothing here yet",
  noProjects: "No projects yet",
  noClips: "No clips yet",
  noEpisodes: "No episodes yet",
  previewFailed: "Preview unavailable",
  video: "Video: ",
  newTab: " (opens in a new tab)",
  close: "Close",
  prevClip: "Previous clip",
  nextClip: "Next clip",
  allClips: "All clips",
  clipCount: (n) => `${n} ${n === 1 ? "clip" : "clips"}`,
  playClip: (title) => `Play clip: ${title}`,
  nowPlaying: "Now playing",
  openInTikTok: "Open in TikTok",
  watchOnTikTok: (title) => `Watch on TikTok: ${title} (opens in a new tab)`,
  playVideo: (title) => `Play video: ${title}`,
  galleryPage: (page, pages) => `Page ${page} of ${pages}`,
  prevImage: "Previous image",
  nextImage: "Next image",
  copied: "Copied",
  copiedForInstagram: "Link copied — paste it in IG",
  copyLink: "Copy link",
  shareTo: (network) => `Share to ${network}`,
  openingTeams: (name) => `Opening Microsoft Teams to chat with ${name} · No app?`,
  openTeamsWeb: "Open Teams on the web",
  chatWith: (name, where) =>
    `Chat with ${name}${where === "teams" ? " in Microsoft Teams" : where === "newTab" ? " (opens in a new tab)" : ""}`,
  meet: (name) => `Meet ${name}`,
  episodeRow: (n) => `Episode ${n} : `,
  episodeCard: (n, isNew) => `${isNew ? "New! " : ""}Episode ${n}`,
  switchLanguage: "เปลี่ยนเป็นภาษาไทย",
  footerOwnerPrefix: "Owned by",
  footerOwner: "Thai Life Insurance Public Company Limited",
  footerAddress: "123 Ratchadaphisek Road, Din Daeng, Bangkok 10400 Tel. 02 247 0247",
  webtoonDescription: "The Boo Buddies — Webtoon, AI Companion and the six characters",
};

const dictionaries: Record<Locale, Dictionary> = { th, en };

export const dictionary = (locale: Locale): Dictionary => dictionaries[locale];
