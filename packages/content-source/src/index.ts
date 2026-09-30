/**
 * @odyssey/content-source — one interface, several backends.
 *
 * `CONTENT_SOURCE` picks the adapter:
 *   fixture   JSON in fixtures/ (no database, used by tests and `dev:web`)
 *   postgres  the MVP database described in data-model/
 *   strapi    stub for the future CMS
 *
 * To add a backend: implement `ContentReader`, then add a case to
 * `createContentReader` below. No other file changes.
 */
export type { ContentReader, PostResolution, SectionQuery, WebtoonQuery, LocaleOptions } from "./reader";
export { NotImplementedError, SectionNotFound } from "./reader";
export { pickLocale, toMediaRef, mediaOf, postHref } from "./localized";
export { toBody, bodyMediaIds } from "./adapters/body";
export type { LocalizedText, MediaRow, MediaMap } from "./localized";

export { createContentReader, type ContentSourceEnv } from "./factory";
export { createViewCounter, NoViewCounter, PostgresViewCounter, type ViewCounter } from "./views";
export { sectionKey, type FixtureIndex } from "./adapters/fixture";
export { PostgresSource } from "./adapters/postgres";
