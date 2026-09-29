/**
 * Page header band content + art placement, straight from Figma.
 * Coordinates are Figma pixels inside the 1440×160 band; PageHeader scales them.
 */
type Art = {
  src: string;
  left: number;
  top: number;
  width: number;
  height: number;
  /** CSS transform applied to the window (mirroring / rotation in Figma). */
  transform?: string;
  /** Image placement inside the window, in % (Figma image fill crop). */
  inner?: { left: number; top: number; width: number; height: number };
};

export type PageHeaderKey = "discover" | "ourDna" | "innovation" | "portfolios" | "letsTalk";

type PageHeaderConfig = {
  title: string;
  description: string;
  art: Art;
  orb: { src: string; left: number; top: number };
};

const A = "/images/page-header";

export const pageHeaders: Record<PageHeaderKey, PageHeaderConfig> = {
  discover: {
    // Figma 106:5972
    title: "Discover",
    description: "Advancing innovation — powered by every step we take together.",
    art: {
      src: `${A}/discover.webp`,
      left: 1003,
      top: -85,
      width: 355,
      height: 253,
      transform: "scaleX(-1)",
      inner: { left: 3.66, top: -4.96, width: 92.6, height: 153.8 },
    },
    orb: { src: `${A}/discover-orb.webp`, left: 1062.86, top: 11.06 },
  },
  ourDna: {
    // Figma 140:11124
    title: "Our DNA",
    description: "The mindset that shapes how we think, create, and grow.",
    art: {
      src: `${A}/our-dna.webp`,
      left: 1064,
      top: 10,
      width: 290,
      height: 150,
      inner: { left: 1.21, top: 4.06, width: 96.25, height: 143.39 },
    },
    orb: { src: `${A}/our-dna-orb.webp`, left: 988.2, top: 109 },
  },
  innovation: {
    // Figma 171:9952
    title: "Innovation Projects",
    description: "From inspiration to implementation—explore projects driving meaningful change.",
    art: { src: `${A}/innovation.webp`, left: 1052, top: -23, width: 275, height: 236 },
    orb: { src: `${A}/innovation-orb.webp`, left: 1190, top: 47 },
  },
  portfolios: {
    // Figma 619:7739
    title: "Portfolios",
    description: "A collection of projects, ideas, and innovations that make a difference.",
    art: { src: `${A}/portfolios.webp`, left: 1106, top: -38, width: 215, height: 259 },
    orb: { src: `${A}/portfolios-orb.webp`, left: 1051, top: 26 },
  },
  letsTalk: {
    // Figma 279:8440
    title: "Let’s Talks!",
    description: "Connect with Us. Create What's Next.",
    art: {
      src: `${A}/lets-talk.webp`,
      left: 1032,
      top: 0,
      width: 267.306,
      height: 396.547,
      transform: "rotate(175.26deg) scaleY(-1)",
    },
    orb: { src: `${A}/lets-talk-orb.webp`, left: 1079, top: -30 },
  },
};
