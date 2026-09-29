/**
 * Site-wide settings: navigation, footer, social links.
 * Routes follow the sitemap (Home / Discover / Innovation project / Our DNA / Let's Talk).
 */

export type NavItem = { label: string; href: string };

export const mainNav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Discover", href: "/discover" },
  { label: "Our DNA", href: "/our-dna" },
  { label: "Innovation Projects", href: "/innovation" },
  { label: "Portfolios", href: "/portfolios" },
  { label: "Let’s Talks!", href: "/lets-talk" },
];

export const discoverNav: NavItem[] = [
  { label: "News & Update", href: "/discover/news-update" },
  { label: "Executive interview", href: "/discover/story?chip=executive-interview" },
  { label: "Knowledge", href: "/discover/knowledge" },
  { label: "Webtoon", href: "/discover/knowledge/webtoon" },
  { label: "Odyssey activity (Vlog)", href: "/discover/odyssey-vlog" },
];

export const employeeLink: NavItem = { label: "Employee", href: "/employee" };

export const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/thailifeinsurance/", icon: "instagram" },
  { label: "Facebook", href: "https://www.facebook.com/thailifepage/", icon: "facebook" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/thailifeinsurance/", icon: "linkedin" },
  { label: "TikTok", href: "https://www.tiktok.com/@thailifeinsurance", icon: "tiktok" },
] as const;

export const footer = {
  copyright: "© All right Reserve by Thailife",
  ownerPrefix: "สงวนสิทธิ์โดย",
  owner: { label: "บริษัท ไทยประกันชีวิต จำกัด (มหาชน)", href: "http://www.thailife.com/" },
  address: "123 ถนนรัชดาภิเษก ดินแดง กรุงเทพฯ 10400 โทร. 02 247 0247",
};
