import type { BrandMode } from "@odyssey/ui";

/**
 * The site's brand mode — the one line to change:
 *
 *   "odyssey"  Odyssey Nebula + Aurora on brand surfaces, gradients and
 *              highlights (the Odyssey website as designed)
 *   "default"  the TLI design system's own primary in their place
 *
 * Only colour changes; layout, effects and motion stay. Buttons and links
 * use the design system's action colour in both. See @odyssey/ui tokens.css.
 */
export const BRAND_MODE: BrandMode = "odyssey";
