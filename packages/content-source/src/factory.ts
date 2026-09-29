import type { ContentReader } from "./reader";
import { FixtureSource } from "./adapters/fixture";
import { PostgresSource } from "./adapters/postgres";
import { StrapiSource } from "./adapters/strapi";

export type ContentSourceEnv = {
  CONTENT_SOURCE?: string | undefined;
  DATABASE_URL?: string | undefined;
  CDN_BASE_URL?: string | undefined;
  FIXTURES_DIR?: string | undefined;
  STRAPI_URL?: string | undefined;
  STRAPI_TOKEN?: string | undefined;
};

function required(env: ContentSourceEnv, key: keyof ContentSourceEnv): string {
  const value = env[key];
  if (!value) throw new Error(`${key} is required for CONTENT_SOURCE=${env.CONTENT_SOURCE}`);
  return value;
}

/** Build the reader named by `CONTENT_SOURCE` (default: fixture — no database needed). */
export function createContentReader(env: ContentSourceEnv): ContentReader {
  const source = env.CONTENT_SOURCE ?? "fixture";
  switch (source) {
    case "fixture":
      return new FixtureSource({ dir: required(env, "FIXTURES_DIR") });
    case "postgres":
      return new PostgresSource({
        databaseUrl: required(env, "DATABASE_URL"),
        cdnBaseUrl: required(env, "CDN_BASE_URL"),
      });
    case "strapi":
      return new StrapiSource({
        url: required(env, "STRAPI_URL"),
        token: env.STRAPI_TOKEN,
      });
    default:
      throw new Error(`unknown CONTENT_SOURCE "${source}" (fixture | postgres | strapi)`);
  }
}
