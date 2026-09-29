import postgres from "postgres";
import type { ContentSourceEnv } from "./factory";

/**
 * The one thing the public side writes: a page view.
 *
 * Kept apart from ContentReader on purpose — the reader stays read-only, and a
 * backend that cannot count (fixtures, a CMS that counts on its own) simply
 * gets NoViewCounter.
 *
 * `record` counts a view of a *visible* post (looked up through
 * `v_post_public`, so a draft or a future post is never counted) and says
 * whether it found one. The count lives in `post_stat`, never in `post`, so a
 * hit does not bump `post.updated_at` (schema.sql, "View counter").
 */
export interface ViewCounter {
  record(slug: string): Promise<boolean>;
  close?(): Promise<void>;
}

export class NoViewCounter implements ViewCounter {
  async record(): Promise<boolean> {
    return false;
  }
}

export class PostgresViewCounter implements ViewCounter {
  private readonly sql: postgres.Sql;

  constructor(databaseUrl: string) {
    this.sql = postgres(databaseUrl, { max: 2 });
  }

  async record(slug: string): Promise<boolean> {
    // One statement: create the row on the first view, add one after that.
    const rows = await this.sql`
      INSERT INTO post_stat (post_id, view_count, updated_at)
      SELECT id, 1, now() FROM v_post_public WHERE slug = ${slug}
      ON CONFLICT (post_id)
      DO UPDATE SET view_count = post_stat.view_count + 1, updated_at = now()
      RETURNING post_id`;
    return rows.length > 0;
  }

  async close(): Promise<void> {
    await this.sql.end();
  }
}

/** Counts views where the content lives in PostgreSQL; elsewhere, not at all. */
export function createViewCounter(env: ContentSourceEnv): ViewCounter {
  if ((env.CONTENT_SOURCE ?? "fixture") === "postgres" && env.DATABASE_URL) {
    return new PostgresViewCounter(env.DATABASE_URL);
  }
  return new NoViewCounter();
}
