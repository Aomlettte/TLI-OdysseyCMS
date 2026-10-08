/**
 * The two brand modes (styles/tokens.css). An app picks one and puts
 * `brandAttribute(mode)` on its <html>. The page stays Odyssey in both; only
 * the design-system components change colour:
 *
 *   <html {...brandAttribute("odyssey")}>  → data-brand + data-primary="odyssey":
 *                                            Nebula on light, Aurora on dark
 *   <html {...brandAttribute("default")}>  → the design system as it is
 *                                            (Ocean Depths, white on dark)
 *
 * data-primary="odyssey" turns on the generated ds/primary-odyssey.css, which
 * the app must import.
 */
export const BRAND_MODES = ["default", "odyssey"] as const;
export type BrandMode = (typeof BRAND_MODES)[number];

export const brandAttribute = (
  mode: BrandMode,
): { "data-brand"?: "odyssey"; "data-primary"?: "odyssey" } =>
  mode === "odyssey" ? { "data-brand": "odyssey", "data-primary": "odyssey" } : {};
