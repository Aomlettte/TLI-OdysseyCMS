# Instructions for AI agents working on the Odyssey data model

Read `DATA_MODEL.md` first. `schema.sql` is the source of truth; if docs and schema disagree, the schema wins and the doc must be fixed in the same change.

## Invariants — never break these
1. Every listable content item is a row in `post`. Do not add per-type tables (news, knowledge, ...). A new kind of form = new `post_format` value + nullable columns + a `post_<format>_fields` CHECK.
2. Where content appears = `post.category_id` (a leaf). What fields it has = `post.format`. Keep these separate.
3. Category tree is exactly 2 levels (section → chip). Posts sit on leaves only.
4. Translatable text is `jsonb {"th": string, "en"?: string}`; validate with `is_localized_text()`. `th` required when published (`has_th()`).
5. `post.body` is `{"th": Block[], "en"?: Block[]}` per `body-blocks.schema.json`. Never store HTML. Images are `media_id` UUIDs, never URLs. Adding a block type = update the JSON Schema AND the type list in `is_localized_blocks()`.
6. Files: store `media.storage_key` only. URLs are built at read time from `CDN_BASE_URL`.
7. Public reads go through `v_post_public`, `v_webtoon_episode_public`, `v_card`. Do not re-implement the visibility rule elsewhere.
8. Drafts may be incomplete; publish-time requirements are CHECK constraints named `post_published_*` / `post_<format>_fields`. Keep that pattern.
9. IDs are UUID; URLs use `slug` (`^[a-z0-9]+(-[a-z0-9]+)*$`). Never expose serial IDs.
10. View/like counters are not editor fields; views live in `post_stat`.
11. Hashtags are the chips of the section with `is_tag_source` (Knowledge). There is no separate tag table. Read a post's hashtags from `v_post_tag`.
12. Never write to `slug_redirect` by hand; the `post_slug_history` trigger maintains it.

## When you change the schema
- Update, in the same change: `schema.sql`, `seed.sql` (keep it loading), `queries.sql` (if a page is affected), `tests.sql` (add a case for any new rule), and `DATA_MODEL.md`.
- Verify: `schema.sql` → `seed.sql` → `queries.sql` → `tests.sql` all run with `-v ON_ERROR_STOP=1` on a fresh PostgreSQL 16 database, and every test prints PASS.
- Add `COMMENT ON` for new tables/columns explaining what the field is on the page.
- Prefer additive changes (new nullable column, new enum value). Renames/drops need a migration note in `DATA_MODEL.md`.

## When generating content (seed data, imports, AI-written posts)
- Pick `category_id` from leaves only (see query B1 in `queries.sql`); respect `allowed_formats`.
- Create posts as `draft` unless told to publish; a human publishes.
- Validate `body` against `body-blocks.schema.json` before writing.
