/**
 * @odyssey/contract — the shape of every BFF response.
 *
 * Responses are already localized (one language, `th` fallback) and every
 * picture is a `MediaRef` with a ready-to-use URL. Nothing here leaks a
 * storage key, a raw `{"th","en"}` object, or any other CMS-internal detail,
 * so swapping Postgres for Strapi later changes only the adapter.
 */
export * from "./primitives";
export * from "./blocks";
export * from "./blocks-storage";
export * from "./content";
export * from "./pages";
export * from "./youtube";
export * from "./tiktok";
export * from "./reading-time";
