# Odyssey Web

Content site (News, Knowledge, Story, Vlog, Webtoon, Innovation, Portfolios).
The frontend never talks to a database: it calls the **BFF**, which calls a
**ContentReader**. Swapping PostgreSQL for Strapi later means writing one
adapter, not touching the UI.

```
apps/web ──HTTP──► apps/bff ──► ContentReader ──► FixtureSource  (JSON, no DB)
  (read)                                          PostgresSource (MVP)
                                                  StrapiSource   (stub)

apps/admin ──SQL──────────────────────────────►  PostgreSQL
  (write)
```
`CONTENT_SOURCE=fixture|postgres|strapi` picks the adapter.

The back office writes to the database directly and on purpose: the BFF only
ever returns published rows in one language, which is the opposite of what an
editor needs to see. There is no `ContentWriter` adapter — a real CMS would
replace `apps/admin` wholesale, not plug into it.

## Read first

| File | Why |
|---|---|
| `docs/HANDOFF.md` | The developer guide: architecture, run, deploy, common jobs |
| `data-model/AGENTS.md` | **Rules you may not break.** Read before touching anything data-related. |
| `data-model/DATA_MODEL.md` | Model, which page uses what, slug redirects (§6.1), decisions (§10) |
| `data-model/schema.sql` | **Source of truth.** Do not edit — ask first. |
| `data-model/queries.sql` | One query per screen; the adapters are ports of these |

## Layout

```
data-model/                schema, seed, reference queries, rule tests (29)
packages/contract/         zod schemas + types of every API response
packages/content-source/   ContentReader interface + adapters + contract tests
packages/odyssey-ui/       @odyssey/ui — the Odyssey layer on the design system:
                           brand modes + tokens, glass/text-outline, motion
                           (reveal, parallax, transitions), NewTag, SectionHeading
apps/bff/                  Hono API (read only, plus one write: the view counter)
apps/web/                  Next.js — the site. src/lib/content/ maps the
                           contract onto the Figma components; /lab/* is the
                           same chain in plain HTML, kept as a wiring probe
apps/admin/                Next.js back office — writes straight to PostgreSQL
                           src/server/ holds every SQL statement; the UI calls
                           server actions in src/server/actions.ts
fixtures/                  generated JSON, committed, lets the app run with no DB
design-tokens/             Figma design-system export (foundation + component)
scripts/                   test-db.sh, generate-fixtures.ts, seed-media.ts
```

## Commands

```bash
pnpm i
pnpm test:db          # schema → seed → tests.sql on a throwaway PG; 29 PASS
pnpm test:contract    # every adapter, same assertions, plus "they agree"
pnpm test:admin       # the back office write path against the real schema
pnpm fixtures:generate # re-render fixtures/ from the seed database
pnpm tokens:build     # design-tokens/*.tokens.json → apps/{web,admin}/src/styles/ds/
pnpm dev:web          # bff (fixture) + web together, no database needed
pnpm dev:admin        # back office on :3002 (needs a database)
pnpm dev:all          # bff + web + admin
# end to end; the admin half needs the compose stack and is skipped without it
E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_URL=http://localhost:3002 \
  pnpm --filter @odyssey/web test:e2e
docker compose up -d  # postgres + minio + placeholder images + bff + web + admin
docker compose down -v # wipe volumes; next `up` re-seeds
```

Needs Node 22, pnpm, Docker.

## Rules that bite

- **Never edit `data-model/schema.sql`.** If a change looks necessary, stop and ask.
- Read public content through the views only (`v_post_public`, `v_post_tag`,
  `v_webtoon_episode_public`, `v_card`). The "is it visible" rule lives there.
- Picture URLs are built at read time: `CDN_BASE_URL + "/" + media.storage_key`.
  A storage key must never reach the browser.
- `CDN_BASE_URL` is `/media`, a path on the site, not an absolute URL. Web and
  admin proxy `/media/*` to `MEDIA_ORIGIN` (`apps/*/src/app/media/[...path]`),
  because `next/image` fetches the picture server-side too and `localhost:9000`
  means the object store to a laptop and the container to the server. It is a
  route handler, not `rewrites()`, which Next resolves at build time. Point
  `CDN_BASE_URL` at a real CDN and this stops being on the path.
- Responses are single-language. Pick with `pickLocale()`, which falls back to
  `th`, so the EN site lists the same posts as the TH one.
- The site is Thai by default with an EN switch, and the language lives in a
  `locale` cookie, not the URL: `apps/web/src/proxy.ts` rewrites every page to
  `app/[locale]/…` (each page prerendered once per language), and `/en/<path>`
  sets the cookie and redirects to `<path>` — the switch and the shareable
  link. Pages take the locale from `params`, never `cookies()` (that would make
  every page dynamic); client components use `useLocale()`/`useT()`, server
  components `<T k="…" />` or `dictionary(locale)` (`src/i18n`). The design copy
  is English in both languages on purpose; the dictionary holds only what is
  Thai on the Thai site. Use `usePagePath()`, not `usePathname()`, which
  returns `/th/…` while prerendering and breaks hydration. The switch is a
  plain `<a>`: a prefetch of `/en/…` would flip the language on hover.
- The BFF validates every response against `@odyssey/contract` before sending.
  If an adapter drifts, it fails there — not in the browser.
- The BFF's one write is `POST /api/posts/:slug/view` → `ViewCounter`
  (`packages/content-source/src/views.ts`), kept out of `ContentReader` so the
  reader stays read-only. It bumps `post_stat` for a *visible* post only. The
  browser posts to the site's `/api/views/:slug` (`ViewBeacon`, once per tab
  session); that route drops bots, including headless browsers — so a
  Playwright test counts nothing unless it sets a normal user agent.
- Reading time is computed, never stored: `readingMinutes()` in
  `@odyssey/contract`. It is shown in the back office only — the site does not
  print it.
- A 301 gets a shorter `Cache-Control` than a 200: a retired slug can be
  reclaimed by a new post.
- Everyone logs in with their own password. `admin_user` stays identity +
  role; the scrypt hash lives in `admin_credential` (so SSO later replaces
  that table, not `admin_user`). An admin adds people and resets passwords in
  Settings › Users; the generated password is shown once and never stored in
  the clear. `ADMIN_EMAIL_DOMAIN` limits who may have an account (exact
  domain after the "@"); on Vercel an unset value refuses every login rather
  than allowing any domain. 5 wrong passwords lock an account 15 minutes; a
  reset lifts it. The logic is `server/credentials.ts` and `server/users.ts`.
- Roles: admin (everything) › publisher (publish, take down, curate slots,
  edit live rows) › editor (drafts only — never a row that is published,
  since saving one keeps it live) › viewer. The rule is
  `apps/admin/src/server/permissions.ts`, called by every server action;
  `RoleProvider` only hides the buttons.
- Hiding a nav link is not a permission check. Admin-only pages call
  `requireRole("admin")` themselves.
- Never `INSERT` into `slug_redirect`: the `post_slug_history` trigger owns it,
  and writing by hand creates redirect chains.
- `post.body` never holds HTML. The editor types into a contentEditable box,
  but every keystroke is serialised back into inline nodes with marks
  (`apps/admin/src/components/RichText.tsx`). HTML there is a rendering of the
  value, not the value.
- Publish rules are CHECK constraints *and* `apps/admin/src/server/validate.ts`.
  The constraints are the guarantee; the TypeScript copy exists so an editor
  sees "ต้องเลือกรูปปก" instead of `post_published_has_cover`.
- Every save writes `content_revision` in the same transaction. Nothing enforces
  it, so leaving it out fails silently.
- Publish times are read and written in `SITE_TIMEZONE` (default Asia/Bangkok)
  via `apps/admin/src/server/time.ts` — never `new Date(naiveString)`, which
  uses the server's zone and silently differs between a laptop and the UTC
  container.
- Uploads go to `uploads/<year>/<month>/<uuid>-<name>.<ext>`, separate from the
  seeded `sample/` files. The same bytes are never stored twice (looked up by
  `checksum_sha256` before writing), an object whose row fails to insert is
  removed again, and deleting a picture removes the object as well — but only
  when `mediaUsage()` finds nothing pointing at it.
- `seed-media.ts` never overwrites a file that is already in the bucket. It runs
  again every time a service that depends on it restarts, and real photographs
  must survive that.
- A key under `uploads/` carries a uuid, so its bytes never change and it is
  cached for a year. Every other key can be replaced in place, so it is served
  `no-cache` and revalidated against its ETag. A cache-busting `?v=` does not
  work here: `next/image` rejects a local path with a query string.
- Curated slots are `featured_slot` (fixed, seeded) plus `featured_item` (what
  an editor picks). An empty slot is not a hole — the read path falls back to
  the newest posts of its section, which is why `/slots` shows that fallback
  instead of an error.
- A webtoon episode is read on someone else's site: the card links straight to
  `read_url`, and the series' `category_id` is a label on that card only —
  episodes never appear in that section's listing.
- The webtoon "New!" badge is computed by `v_webtoon_episode_public.is_latest`,
  not stored. Do not add a checkbox for it.
- `/taxonomy` is admin-only and enforces it itself with `requireRole("admin")`.
- An innovation project is an ordinary post in the `innovation-project` section;
  only its presentation differs. `/innovation` lists the whole section, while
  the `home.innovation` slot is a curated three — do not confuse the two.
- The dev MinIO bucket is created with `mc anonymous set public`, which also
  permits anonymous writes, so `storage.ts` sends unsigned PUT/DELETE. Anything
  public-facing needs download-only anonymous access plus signed (or presigned)
  writes.
- `apps/web/src/styles/ds/` is generated by `pnpm tokens:build`; never edit it.
  Colours and their states come from the design system: `@theme` and
  `tokens.css` point at `--ds-*`, and interactive components use the DS
  component tokens (`--ds-primary-button-color-on-hover-bg-color`, …) for
  hover/press/focus/disabled instead of inventing them. A `--ds-*` that lives
  in `ds/components/<name>.css` only exists if `globals.css` imports that file.
- The back office uses the same design system: `apps/admin/src/styles/ds/` is
  the same generated output (never edit it), and `apps/admin/src/app/globals.css`
  styles the existing class names with DS tokens. Its action colour is Odyssey
  Nebula, not theme_global's Ocean Depths: `<html data-primary="odyssey">`
  turns on `ds/primary-odyssey.css`, which the build derives by swapping the
  scale, so every component token follows. `proxy.ts` must let `/brand/*`
  through, or the login page has no logo.
- Odyssey's own look lives in `packages/odyssey-ui` (`@odyssey/ui`), not in
  the app's DS files: `--odyssey-*` tokens, the `glass`/`text-outline`
  utilities, all motion CSS and components, `NewTag`, `SectionHeading`,
  `cutCornerPolygon`. Two brand modes, one line: `BRAND_MODE` in
  `apps/web/src/config/brand.ts`. The page (Nebula hero and bands, Aurora
  highlights) is Odyssey in **both**; the mode switches only the DS
  components — buttons, icon/link buttons, carousel indicator, chips,
  breadcrumb, focus ring (Figma `*_TLI` / `*_Odyssey` sheets). `"default"`
  = the DS as is (Ocean Depths, white on dark); `"odyssey"` sets
  `data-brand` + `data-primary="odyssey"`: Nebula on light surfaces
  (`ds/primary-odyssey.css`), Aurora on dark (the `-invert` component tokens,
  overridden in `@odyssey/ui` tokens.css). Components therefore must use the
  `--ds-*` component tokens, `-invert` on dark surfaces, or they will not
  switch. Use `bg-brand`, `text-highlight` or `var(--odyssey-*)` for page
  colour — never `--ds-color-odyssey-based-*` or a hex in a component.
  `globals.css` must `@source` the package, or Tailwind silently drops the
  classes its components use.
- The token export holds one mode per collection and picked the wrong ones;
  `design-tokens/modes.json` (theme_global light, text_control scale_m, read
  from the Figma library) overrides them. Odyssey = theme_global light.
  `design-tokens/README.md` lists what still is not from the DS, and why.
- On Vercel, all three projects (web, bff, admin) run their functions in
  `sin1`, next to the Neon database in Singapore. Vercel's default is `iad1`
  (US East); with the functions there every query crossed the Pacific and a
  page took 1–3 s instead of 0.2–0.8 s. Keep them in the database's region.
- The site caches every BFF response (`apps/web/src/lib/content/bff.ts`, tag
  `content`, 5-minute safety net). Every content write in the back office goes
  through `changed()` in `server/actions.ts`, which calls the site's
  `/api/revalidate` (`server/site.ts`, guarded by `REVALIDATE_SECRET`) — a new
  write path that skips it leaves the site stale for up to five minutes. A
  scheduled post appears within those five minutes of its time, since nothing
  is saved when it comes. Listings load nine at a time and append on scroll
  (`components/page/useInfinitePages.tsx` via the site's `/api/sections`).
- `app/loading.tsx` (web) and `app/(admin)/loading.tsx` show a loading bar /
  skeleton the moment a link is clicked; every page reads data per request,
  so without them a click looks like it did nothing until the server answers.
- Workspace packages import each other without file extensions
  (`from "./blocks"`, not `"./blocks.js"`): Turbopack cannot map `.js` back to
  `.ts`, and `moduleResolution: bundler` does not want the extension.

## Adding a content source

1. `packages/content-source/src/adapters/<name>.ts` — implement `ContentReader`
   (7 methods, one per screen). `strapi.ts` is a worked skeleton with the field
   mapping already written down.
2. Register it in `src/factory.ts`.
3. Add it to the `adapters` array in `test/contract.test.ts`. The suite then
   runs every existing assertion against it *and* asserts it returns exactly
   what the other adapters return.

Nothing else changes — no route, no component.

## Adding a body block type

1. `data-model/body-blocks.schema.json`
2. the type list in `is_localized_blocks()` (schema.sql — needs approval)
3. `packages/contract/src/blocks.ts`
4. `packages/contract/src/blocks-storage.ts` (the stored shape: `media_id`, both locales)
5. `toLeaf()` in `packages/content-source/src/adapters/body.ts` (resolve any media)
6. `apps/admin/src/components/BlockList.tsx` — `blankBlock()`, `KIND_LABEL`,
   `summarize()` and a case in `BlockBody`
7. `apps/web/src/lab/BlockRenderer.tsx`, then the designed renderer

## Known gaps

- Pages that are pure design — Our DNA, Let's Talk, the framework block on
  Portfolios, and the copy around each Discover section — still read the files
  in `src/lib/content/`. They have no table behind them, so there is nothing to
  read them from. The Portfolios grid itself is the `portfolio` section, read
  through the BFF like `/innovation`.
- Figma art-direction fields (`focus`, `crop`, `avatarShape`, `avatarTone`,
  `avatarBox`) have no column in the schema. They are presentation, so they
  stay in the frontend unless someone decides editors must control them —
  which would need a schema change, i.e. a conversation.
- `fixtures/` bakes in the CDN base URL it was generated with
  (`CDN_BASE_URL=... pnpm fixtures:generate` to change it).
- Deleting a picture soft-deletes the row (so revision snapshots still resolve)
  while the object is really gone. Those tombstones are never shown anywhere.
- `StrapiSource` throws `NotImplementedError` by design.
