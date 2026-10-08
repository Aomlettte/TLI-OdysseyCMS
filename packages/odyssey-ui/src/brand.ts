/**
 * The two brand modes (styles/tokens.css). An app picks one and puts
 * `brandAttribute(mode)` on its <html>:
 *
 *   <html {...brandAttribute("odyssey")}>   → data-brand="odyssey"
 *   <html {...brandAttribute("default")}>   → the design system as it is
 */
export const BRAND_MODES = ["default", "odyssey"] as const;
export type BrandMode = (typeof BRAND_MODES)[number];

export const brandAttribute = (mode: BrandMode): { "data-brand"?: "odyssey" } =>
  mode === "odyssey" ? { "data-brand": "odyssey" } : {};
