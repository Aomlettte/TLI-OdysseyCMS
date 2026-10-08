import type { BrandMode } from "@odyssey/ui";

/**
 * The site's brand mode — the one line to change. The page (Nebula hero and
 * bands, Aurora highlights, gradients) is Odyssey in both; only the design
 * system's components switch (buttons, icon buttons, links, carousel
 * indicator, chips, breadcrumb, focus ring):
 *
 *   "odyssey"  Nebula on light surfaces, Aurora on dark ones
 *   "default"  the TLI design system as it is: Ocean Depths, white on dark
 *
 * Figma "Odyssey Website", the *_TLI / *_Odyssey component sheets.
 */
export const BRAND_MODE: BrandMode = "odyssey";
