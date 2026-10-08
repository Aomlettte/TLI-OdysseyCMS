/**
 * @odyssey/ui — the Odyssey layer on top of the TLI design system: brand
 * modes (tokens.css), utilities, motion and the components that are
 * Odyssey's own. Design-system components (buttons, carousel, skeleton …)
 * stay in the app, on the generated --ds-* tokens.
 *
 * CSS: @import "@odyssey/ui/tokens.css" | "/utilities.css" | "/motion.css",
 * and @source this package so Tailwind sees the classes its components use.
 */
export { NewTag } from "./components/NewTag";
export { SectionHeading } from "./components/SectionHeading";
export { cutCornerPolygon } from "./cut-corner";
export { BRAND_MODES, brandAttribute, type BrandMode } from "./brand";
