import type { ImageCrop, PortfolioPage } from "./types";

/*
 * Portfolios page — the parts of Figma node 591:10155 with no table behind
 * them. The portfolio items themselves are posts in the `portfolio` section.
 *
 * `iconCrop` / `crop` are Figma's CROP fills converted to % of their frame
 * (see ImageCrop). The five badge icons all come from one sprite,
 * public/images/portfolios/framework-icons.webp.
 */
const LOREM_LONG =
  "There are many variations of passages of Lorem Ipsum available, but the majority have suffered alteration in some form, by injected humour, or randomised words which don't look even slightly believable.";
const LOREM_SHORT =
  "There are many variations of passages of Lorem Ipsum available, but the majority have suffered alteration in some form";
const LOREM_MID =
  "There are many variations of passages of Lorem Ipsum available, but the majority have suffered alteration in some form, by injected humour";

/** The framework block and the heading are pure design; the items come from the BFF. */
export const portfolioPage: Omit<PortfolioPage, "projects"> & { projects: { title: string } } = {
  framework: {
    title: "Our Innovation Framework",
    steps: [
      { number: "01", title: "DISCOVERY", description: LOREM_LONG, iconCrop: { width: 579.62, height: 426.67, left: -315.1, top: -85.04 } },
      { number: "02", title: "DISCOVERY", description: LOREM_SHORT, iconCrop: { width: 579.62, height: 426.67, left: -460.83, top: -83.92 } },
      { number: "03", title: "DISCOVERY", description: LOREM_MID, iconCrop: { width: 579.62, height: 426.67, left: -21.23, top: -241.14 } },
      { number: "04", title: "DISCOVERY", description: LOREM_LONG, iconCrop: { width: 579.62, height: 426.67, left: -168.64, top: -243.32 } },
      { number: "05", title: "DISCOVERY", description: LOREM_SHORT, iconCrop: { width: 579.62, height: 426.67, left: -314.81, top: -241.89 } },
    ],
  },
  projects: { title: "Our Portfolios" },
};

/**
 * Figma frames each seeded cover by hand (a CROP fill, as % of the frame).
 * That is art direction for one particular picture, so it is keyed by the
 * picture's storage key, not by the post: when an editor swaps the cover, the
 * new one simply fills the frame instead of inheriting a crop made for another.
 */
export const portfolioCoverCrops: Record<string, ImageCrop> = {
  "sample/portfolio-1.jpg": { width: 131.19, height: 110.12, left: -11.06, top: 0 },
  "sample/portfolio-2.jpg": { width: 164.75, height: 138.79, left: -6.45, top: -18.16 },
  "sample/portfolio-3.jpg": { width: 209.57, height: 132.94, left: -76.96, top: -18.2 },
  "sample/portfolio-4.jpg": { width: 134.16, height: 112.59, left: -11.88, top: -10.62 },
  "sample/portfolio-5.jpg": { width: 145.71, height: 145.63, left: -34.82, top: -25.65 },
};
