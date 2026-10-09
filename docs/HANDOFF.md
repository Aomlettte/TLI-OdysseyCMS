# Odyssey — developer handoff

This is the guide for the developers taking over the Odyssey site. It explains
what the system is, how to run and ship it, where things live, and the rules
that are easy to break. The short form of the rules is [CLAUDE.md](../CLAUDE.md);
this document is the long form.

Contents

1. [What it is](#1-what-it-is)
2. [Architecture](#2-architecture)
3. [Running it locally](#3-running-it-locally)
4. [Environments and deployment](#4-environments-and-deployment)
5. [Configuration](#5-configuration)
6. [The data model](#6-the-data-model)
7. [The site (apps/web)](#7-the-site-appsweb)
8. [The API (apps/bff)](#8-the-api-appsbff)
9. [The back office (apps/admin)](#9-the-back-office-appsadmin)
10. [Design system, brand modes and Figma](#10-design-system-brand-modes-and-figma)
11. [Testing](#11-testing)
12. [Common jobs](#12-common-jobs)
13. [Rules that bite](#13-rules-that-bite)
14. [Known gaps and open items](#14-known-gaps-and-open-items)

---

## 1. What it is

Odyssey is the innovation programme's public content site. Editors publish
posts in sections — News & Update, Knowledge, Story, Vlog, Innovation projects,
Portfolios — plus the Boo Buddies webtoon, curated slots on the home page, and
testimonials. Pages that are pure design (Our DNA, Let's Talk) are built from
static content in the code.

Three apps:

| App | Who uses it | Production |
|---|---|---|
| **Site** (`apps/web`) | The public | https://tli-odyssey.vercel.app |
| **Back office** (`apps/admin`) | Editors and admins | https://odyssey-admin-eta.vercel.app |
| **BFF** (`apps/bff`) | The site only | https://odyssey-bff.vercel.app |

The site is Thai by default with an English switch. The design comes from the
Figma file **"Odyssey Website"** (`WY2kF5ZqJRF60TDTlNykLz`) built on the TLI
design system.

## 2. Architecture

```
apps/web ──HTTP──► apps/bff ──► ContentReader ──► FixtureSource  (JSON, no DB)
  (read)                                          PostgresSource (production)
                                                  StrapiSource   (stub)

apps/admin ──SQL──────────────────────────────►  PostgreSQL
  (write)
```

**Read path.** The site never opens a database connection. It calls the BFF
over HTTP. The BFF asks a `ContentReader` — an interface with one method per
screen — and validates every response against the Zod schemas in
`packages/contract` before sending it. If an adapter drifts, it fails in the
BFF, not in the browser. `CONTENT_SOURCE=fixture|postgres|strapi` picks the
adapter.

**Write path.** The back office writes SQL straight to PostgreSQL, on purpose.
The BFF only ever returns *published* rows in *one* language, the opposite of
what an editor needs. There is no `ContentWriter`: a real CMS would replace
`apps/admin` wholesale rather than plug into it.

**Why this shape.** Moving to another CMS (Strapi is sketched) means writing
one adapter in `packages/content-source` and nothing else — no route and no
component changes.

**Caching.** The site caches every BFF response (tag `content`, 5-minute safety
net). Every save in the back office calls the site's `/api/revalidate`, so
edits show at once. A *scheduled* post appears within five minutes of its time,
because nothing is saved when that time arrives.

**Pictures.** The database stores a `storage_key`, never a URL. The URL is built
at read time: `CDN_BASE_URL + "/" + storage_key`. `CDN_BASE_URL` is `/media`, a
path on the site; web and admin proxy `/media/*` to `MEDIA_ORIGIN` with a route
handler (`apps/*/src/app/media/[...path]`). Locally the origin is MinIO; on
Vercel uploads go to Vercel Blob.

## 3. Running it locally

Prerequisites: **Node 22+**, **pnpm** (version pinned in `package.json`),
**Docker** for the database and object storage.

```bash
pnpm i
```

### A. The site alone, no database

```bash
pnpm dev:web          # BFF on :3001 (fixture adapter) + site on :3000
```

The BFF reads the committed JSON in `fixtures/`. If it exits with
`FIXTURES_DIR is required`, start it with the variables set:

```bash
CONTENT_SOURCE=fixture FIXTURES_DIR="$PWD/fixtures" pnpm dev:bff
pnpm --filter @odyssey/web dev
```

Pictures do not load in this mode unless MinIO is running (they are proxied to
`MEDIA_ORIGIN`).

### B. The whole stack

```bash
cp .env.example .env
docker compose up -d       # postgres, minio, seed pictures, bff, web, admin
```

| | URL |
|---|---|
| Site | http://localhost:3000 |
| Back office | http://localhost:3002 — `admin@odyssey.local` / `odyssey-dev` (also `editor@odyssey.local`) |
| API | http://localhost:3001/api/home |
| MinIO console | http://localhost:9001 — `minio` / `minio123` |
| Postgres | `localhost:55433`, user `postgres`, password `dev`, db `odyssey` |

`docker compose down -v` wipes the volumes; the next `up` re-seeds from
`data-model/seed.sql`.

### C. Back office against the compose database

```bash
docker compose up -d postgres minio
pnpm dev:admin             # :3002
```

## 4. Environments and deployment

### Production

Three Vercel projects in the `donteatpineappleonpizzas-projects` team:

| Vercel project | Root directory | Domain |
|---|---|---|
| `odyssey-web` | `apps/web` | tli-odyssey.vercel.app |
| `odyssey-admin` | `apps/admin` | odyssey-admin-eta.vercel.app |
| `odyssey-bff` | `.` (repo root) | odyssey-bff.vercel.app |

- **Database**: Neon PostgreSQL in Singapore.
- **Pictures**: Vercel Blob. `apps/admin/src/server/storage.ts` uses Blob when
  `BLOB_READ_WRITE_TOKEN` is set and MinIO otherwise. Vercel limits a function
  body to 4.5 MB, so uploads larger than that are refused with a clear message.
- **Region**: every project runs its functions in **`sin1`**, next to Neon.
  Vercel's default (`iad1`, US East) made every query cross the Pacific and a
  page take 1–3 s instead of 0.2–0.8 s. Keep new projects in `sin1`.

### Deploying

The projects are **not** connected to git: a push does not deploy. Deploy with
the Vercel CLI.

```bash
# The repo root is linked to odyssey-web (.vercel/project.json)
git push origin main
vercel deploy --prod --yes
vercel ls                   # check the new deployment is "Ready"
```

To deploy the back office or the BFF, link a checkout to that project first
(`vercel link --project odyssey-admin`, or `odyssey-bff`) and deploy from it.
The BFF project's build settings live in the Vercel dashboard, not in the repo
— look there before redeploying it.

Only the site uses `@odyssey/ui`, so a change limited to the site's look needs
only an `odyssey-web` deploy. A change to `packages/contract` or
`packages/content-source` needs the BFF redeployed too; a change to the schema
or `apps/admin` needs the back office.

Database changes on Neon are applied by hand (there is no migration runner).
Agree any schema change first — see [§13](#13-rules-that-bite).

### Docker

`Dockerfile` builds one image for every Node service; `docker-compose.yml`
wires them up with Postgres and MinIO. It is the local stand-in for production,
not how production runs.

## 5. Configuration

All variables are documented in [`.env.example`](../.env.example). The ones per
app:

| Variable | Used by | Meaning |
|---|---|---|
| `CONTENT_SOURCE` | bff | `fixture`, `postgres` or `strapi` |
| `DATABASE_URL` | bff, admin | PostgreSQL connection string |
| `FIXTURES_DIR` | bff | Folder of fixture JSON (fixture adapter) |
| `CDN_BASE_URL` | bff, admin | Prefix for picture URLs; `/media` |
| `MEDIA_ORIGIN` | web, admin | Where `/media/*` is proxied to |
| `BFF_URL` | web | Where the site calls the API |
| `SITE_URL` | web | The site's own absolute URL (metadata, links) |
| `ADMIN_ORIGIN` | web | Back-office origin(s) allowed to post previews (comma-separated) |
| `REVALIDATE_SECRET` | web, admin | Shared secret for `/api/revalidate` |
| `WEB_BASE_URL`, `WEB_INTERNAL_URL` | admin | The site's address, for preview and revalidation |
| `ADMIN_SESSION_SECRET` | admin | Signs the session cookie; rotating it logs everyone out |
| `ADMIN_EMAIL_DOMAIN` | admin | Email domain allowed to log in. **Required on Vercel** — unset refuses every login |
| `SITE_TIMEZONE` | admin | Clock editors work in; default `Asia/Bangkok` |
| `BLOB_READ_WRITE_TOKEN` | admin | Turns on Vercel Blob for uploads (Vercel sets it) |
| `S3_ENDPOINT`, `S3_BUCKET` | admin, scripts | MinIO locally |

Secrets live in each Vercel project's settings (`vercel env ls`). Never commit a
`.env`.

## 6. The data model

`data-model/` is the foundation. Read
[DATA_MODEL.md](../data-model/DATA_MODEL.md) and
[AGENTS.md](../data-model/AGENTS.md) before touching anything data-related.

| File | |
|---|---|
| `schema.sql` | **Source of truth.** Tables, views, CHECK constraints, triggers. Do not edit without agreement. |
| `seed.sql` | Seed content and accounts |
| `queries.sql` | One reference query per screen; the Postgres adapter ports these |
| `tests.sql` | Rule tests, run by `pnpm test:db` |
| `body-blocks.schema.json` | The shape of a post body |

Key ideas:

- **Visibility lives in views.** Public reads go through `v_post_public`,
  `v_post_tag`, `v_webtoon_episode_public` and `v_card` only. They decide what
  is published and visible; nothing else should repeat that logic.
- **Two languages per row**, Thai and English. Responses are single-language:
  `pickLocale()` falls back to Thai, so the English site lists the same posts.
- **A post body is structured blocks, never HTML.**
- **Slugs keep their history.** Renaming a slug writes a redirect through the
  `post_slug_history` trigger; the site answers the old slug with a 301.
- **Curated slots.** `featured_slot` (fixed, seeded) plus `featured_item` (what
  an editor picks). An empty slot falls back to the newest posts of its section.
- **Innovation projects** are ordinary posts in the `innovation-project`
  section. `/innovation` lists the whole section; the home page's
  `home.innovation` slot is a curated three.
- **Webtoon episodes** are read on another site: the card links to `read_url`.
  The "New!" badge is computed (`is_latest` in the view), not stored.
- **Reading time** is computed by `readingMinutes()`, never stored, and shown in
  the back office only.

## 7. The site (apps/web)

Next.js 16 (App Router), React 19, Tailwind CSS 4. More detail in
[apps/web/README.md](../apps/web/README.md).

### Pages

| Route | Page | Content from |
|---|---|---|
| `/` | Home | BFF (`/api/home`) |
| `/our-dna` | Our DNA | static, `src/lib/content/` |
| `/discover` | Discover | BFF |
| `/discover/[section]` | Section listing, topic chips, infinite scroll | BFF |
| `/discover/[section]/[slug]` | Post | BFF |
| `/discover/knowledge/webtoon` | Boo Buddies | BFF |
| `/innovation` | Innovation projects | BFF (the whole section) |
| `/portfolios` | Portfolios | BFF grid + static framework block |
| `/lets-talk` | Let's Talk | static |
| `/employee` | Employee | placeholder — not designed yet |
| `/preview` | Back-office draft preview | posted by the back office; not indexed |
| `/lab/*` | The same data in plain HTML | wiring probe, kept on purpose |

Site API routes: `/api/revalidate` (cache refresh), `/api/sections/[section]`
(next page of a listing), `/api/views/[slug]` (view beacon), `/media/[...path]`
(picture proxy).

### Language

The language is a `locale` cookie, not part of the URL. `src/proxy.ts`
rewrites every page to `app/[locale]/…`, and each page is prerendered once per
language. `/en/<path>` sets the cookie and redirects to `<path>`; that is both
the switch and the shareable link.

- Pages read the locale from `params`, never `cookies()` (that makes every page
  dynamic).
- Client components: `useLocale()`, `useT()`. Server components: `<T k="…" />`
  or `dictionary(locale)` (`src/i18n`).
- Design copy is English in both languages on purpose. The dictionary holds only
  what is Thai on the Thai site.
- Use `usePagePath()`, not `usePathname()` (which returns `/th/…` while
  prerendering and breaks hydration).
- The language switch is a plain `<a>`: a prefetch of `/en/…` would flip the
  language on hover.

### Code layout

```
src/app/[locale]/        routes
src/components/
  ui/                    Button, Icon, CarouselDots, Loading, Skeleton
  layout/                SiteHeader, SiteFooter, Breadcrumb, PageHeader, SubPageHeader, LanguageSwitch
  home/ discover/ innovation/ portfolio/ dna/ webtoon/ content/ page/
src/lib/content/         maps the API contract onto the components; bff.ts is the client
src/i18n/                locale provider, dictionary
src/config/brand.ts      BRAND_MODE — the one line that picks the brand mode
src/styles/tokens.css    app tokens (type scale, spacing, layout)
src/styles/ds/           GENERATED design-system CSS — never edit
src/app/globals.css      Tailwind @theme, type-* utilities, DS imports
```

### Behaviour worth knowing

- `app/loading.tsx` shows a loading bar the moment a link is clicked; every page
  reads data per request, so without it a click looks like it did nothing.
- Listings load nine at a time and append on scroll
  (`components/page/useInfinitePages.tsx`).
- Views: `ViewBeacon` posts once per tab session to `/api/views/:slug`, which
  drops bots — including headless browsers. A Playwright test counts nothing
  unless it sets a normal user agent.
- A retired slug answers 301 with a shorter `Cache-Control` than a 200, because
  a new post can reclaim the slug.

## 8. The API (apps/bff)

Hono on Node. Read only, plus one write.

| Endpoint | |
|---|---|
| `GET /healthz` | Health check |
| `GET /api/home` | Home page |
| `GET /api/discover` | Discover page |
| `GET /api/sections/:section` | A section listing (`chip`, `page` query) |
| `GET /api/posts/:slug` | A post (301 for a retired slug) |
| `GET /api/posts/:slug/related` | Related posts |
| `GET /api/tags/:slug` | Posts with a tag |
| `GET /api/webtoon/:series` | A webtoon series |
| `POST /api/posts/:slug/view` | Count a view (`ViewCounter`) |

All take `?locale=th|en`. The one write lives in `ViewCounter`
(`packages/content-source/src/views.ts`), kept out of `ContentReader` so the
reader stays read-only; it bumps `post_stat` for a visible post only.

## 9. The back office (apps/admin)

Next.js. Every SQL statement is in `src/server/`; the UI calls server actions
in `src/server/actions.ts`.

Pages: Posts (list, new, edit), Media, Slots (curated home-page picks), Webtoon,
Testimonials, Taxonomy (admin only), Settings (users).

**Accounts and roles.** Everyone logs in with their own password. `admin_user`
holds identity and role; the scrypt hash lives in `admin_credential` (so SSO can
later replace that table alone). An admin adds people and resets passwords in
Settings › Users; a generated password is shown once and never stored in clear.
Five wrong passwords lock an account for 15 minutes; a reset lifts it.

| Role | Can |
|---|---|
| admin | everything |
| publisher | publish, take down, curate slots, edit live posts |
| editor | drafts only — never a published row, since saving it keeps it live |
| viewer | read |

The rule is `src/server/permissions.ts`, called by every server action.
`RoleProvider` only hides buttons, and hiding a nav link is not a permission
check: admin-only pages call `requireRole("admin")` themselves.

**Saving.** Every save writes a `content_revision` row in the same transaction
(nothing enforces this — leaving it out fails silently) and goes through
`changed()`, which tells the site to revalidate. Publish rules exist twice: as
CHECK constraints (the guarantee) and in `src/server/validate.ts` (so an editor
sees a Thai message rather than a constraint name).

**Times.** Publish times are entered and shown in `SITE_TIMEZONE` through
`src/server/time.ts`. Never `new Date(naiveString)` — it uses the server's zone,
which differs between a laptop and the UTC container.

**Rich text.** The editor types into a contentEditable box, but every keystroke
is serialised back into inline nodes with marks (`src/components/RichText.tsx`).
The stored value is never HTML.

**Uploads.** Stored at `uploads/<year>/<month>/<uuid>-<name>.<ext>`. The same
bytes are never stored twice (looked up by `checksum_sha256`); an object whose
row fails to insert is removed again; deleting a picture removes the object only
when `mediaUsage()` finds nothing using it (the row is soft-deleted so old
revisions still resolve).

## 10. Design system, brand modes and Figma

### Layers

1. **TLI design system** — exported from Figma into `design-tokens/*.json`,
   built by `pnpm tokens:build` into `apps/{web,admin}/src/styles/ds/`. The
   output is generated: **never edit it.** Every colour and every interactive
   state (hover, press, focus, disabled) comes from these `--ds-*` tokens.
2. **`@odyssey/ui`** (`packages/odyssey-ui`) — what is Odyssey's own: the
   `--odyssey-*` tokens (Nebula, Aurora, gradients, glass, card cut), the
   `glass` / `text-outline` utilities, all motion (page transitions, scroll
   reveal, parallax), `NewTag`, `SectionHeading`, `cutCornerPolygon`.
3. **App tokens** — `apps/web/src/styles/tokens.css` and the `@theme` block in
   `globals.css`: type scale, spacing, semantic colour names for Tailwind.

The export holds one mode per collection and picked the wrong ones;
`design-tokens/modes.json` pins the right ones (theme_global light,
text_control scale_m). `design-tokens/README.md` lists what still is not from
the design system, and why.

### Brand modes

One line picks the mode: `BRAND_MODE` in `apps/web/src/config/brand.ts`.
Production runs **`"odyssey"`**.

The page itself — Nebula hero and bands, Aurora highlights, gradients — is
Odyssey in **both** modes. The mode switches only the design-system components,
following the Figma `*_TLI` / `*_Odyssey` component sheets:

| | `default` (TLI) | `odyssey` |
|---|---|---|
| Buttons, links, chips, carousel — light surface | Ocean Depths | Nebula |
| Same, on a dark surface (`-invert`) | white | Aurora (hover s100, press s200) |
| Focus ring | DS light blue | Nebula t200 / Aurora t700 |
| Nav active-item star | grey | Nebula |
| Breadcrumb | Ocean Depths | Ocean Depths (does not switch) |

How: `"odyssey"` sets `<html data-brand="odyssey" data-primary="odyssey">`.
`data-primary` turns on the generated `ds/primary-odyssey.css` (Ocean Depths →
Nebula); `@odyssey/ui`'s `tokens.css` overrides the `-invert` component tokens
with Aurora. Details: [packages/odyssey-ui/README.md](../packages/odyssey-ui/README.md).

**What this means when you build a component:** use the `--ds-*` *component*
tokens (and their `-invert` side on dark surfaces), and it follows the mode for
free. A hard-coded colour will not switch. For page colour use `bg-brand`,
`text-highlight` or `var(--odyssey-*)` — never `--ds-color-odyssey-based-*` or a
hex in a component. Keep brand colours out of band background SVGs, or that
part stops following the mode.

### Working from Figma

- File: "Odyssey Website", `https://www.figma.com/design/WY2kF5ZqJRF60TDTlNykLz/Odyssey-Website`.
- Components reference their Figma node in a comment (e.g. `Figma 170:9566`).
  Search the code for a node id to find its implementation.
- Figma art-direction fields (`focus`, `crop`, avatar shape/tone) have no column
  in the schema; they stay in the frontend.

## 11. Testing

| Command | What it proves |
|---|---|
| `pnpm typecheck` | Every package type-checks |
| `pnpm test:db` | Schema → seed → `tests.sql` on a throwaway Postgres (needs Docker) |
| `pnpm test:contract` | Every `ContentReader` adapter passes the same assertions and returns the same data |
| `pnpm test:admin` | The back-office write path against the real schema (needs Docker) |
| `pnpm --filter @odyssey/web test:e2e` | Playwright, site + admin-to-site |

End to end, against running apps (the admin half is skipped without the
compose stack):

```bash
E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_URL=http://localhost:3002 \
  pnpm --filter @odyssey/web test:e2e
```

There is no CI; run the relevant suites before you deploy.

## 12. Common jobs

### Change a colour, size or type style from Figma

Re-export the tokens into `design-tokens/`, run `pnpm tokens:build`, and check
the diff in `src/styles/ds/`. Never edit the generated files by hand.

### Add a page

Create `apps/web/src/app/[locale]/<route>/page.tsx` and read the locale from
`params`. A top-level page opens with `PageHeader` (its title, copy and artwork
are an entry in `src/config/page-headers.ts`); a sub-page opens with
`SubPageHeader` and a breadcrumb trail. Add the nav entry in
`src/config/site.ts`.

### Add a content source (e.g. Strapi)

1. `packages/content-source/src/adapters/<name>.ts` — implement `ContentReader`
   (seven methods, one per screen). `strapi.ts` is a worked skeleton with the
   field mapping written down.
2. Register it in `src/factory.ts`.
3. Add it to the `adapters` array in `test/contract.test.ts`. The suite then runs
   every assertion against it *and* checks it agrees with the other adapters.

Nothing else changes.

### Add a post body block type

1. `data-model/body-blocks.schema.json`
2. The type list in `is_localized_blocks()` (schema.sql — needs agreement)
3. `packages/contract/src/blocks.ts`
4. `packages/contract/src/blocks-storage.ts` (the stored shape)
5. `toLeaf()` in `packages/content-source/src/adapters/body.ts`
6. `apps/admin/src/components/BlockList.tsx` — `blankBlock()`, `KIND_LABEL`,
   `summarize()`, a case in `BlockBody`
7. `apps/web/src/lab/BlockRenderer.tsx`, then the designed renderer

### Add a back-office write

Put the SQL in `apps/admin/src/server/`, expose it as a server action in
`actions.ts`, check permission with `permissions.ts`, write `content_revision`
in the same transaction, and finish with `changed()` so the site revalidates.

### Regenerate fixtures

After a seed or schema change: `pnpm fixtures:generate`. Fixtures bake in the
`CDN_BASE_URL` they were generated with (`CDN_BASE_URL=… pnpm fixtures:generate`
to change it).

## 13. Rules that bite

- **Never edit `data-model/schema.sql` without agreement.** It is the source of
  truth; the adapters, tests and back office depend on it.
- Read public content through the views only.
- A storage key must never reach the browser; build picture URLs at read time.
- Never `INSERT` into `slug_redirect` — the trigger owns it; by hand you create
  redirect chains.
- `post.body` never holds HTML.
- Every save writes `content_revision`; every content write goes through
  `changed()`.
- Never `new Date(naiveString)` for publish times.
- Never edit `src/styles/ds/` (web or admin); run `pnpm tokens:build`.
- `globals.css` must `@source` `packages/odyssey-ui`, or Tailwind silently drops
  the classes its components use. A `--ds-*` token from
  `ds/components/<name>.css` only exists if `globals.css` imports that file.
- Workspace packages import each other **without** file extensions
  (`from "./blocks"`): Turbopack cannot map `.js` back to `.ts`.
- `seed-media.ts` never overwrites a file already in the bucket — real pictures
  must survive restarts.
- An `uploads/` key carries a uuid, so it is cached for a year. Other keys can
  change in place and are served `no-cache`. A `?v=` cache-buster does not work:
  `next/image` rejects a local path with a query string.
- The webtoon "New!" badge is computed. Do not add a checkbox for it.
- `proxy.ts` (admin) must let `/brand/*` through, or the login page has no logo.
- Keep Vercel functions in `sin1`.

## 14. Known gaps and open items

- **Employee page** is a placeholder ("Coming soon"); it is not designed yet.
- Pure-design pages (Our DNA, Let's Talk, the Portfolios framework block, the
  copy around each Discover section) read files in `apps/web/src/lib/content/`;
  there is no table behind them.
- `StrapiSource` throws `NotImplementedError` by design.
- Deleting a picture leaves a soft-deleted row (so revisions still resolve) while
  the object is gone. The tombstones are not shown anywhere.
- **Object storage security**: the dev MinIO bucket is public for read *and*
  write, so `storage.ts` sends unsigned PUT/DELETE. Anything public-facing that
  uses S3-compatible storage needs download-only anonymous access plus signed
  writes. (Production uses Vercel Blob, which is authenticated.)
- No migration runner; schema changes on Neon are applied by hand.
- The Vercel projects are not connected to git, so a push does not deploy.
  Consider `vercel git connect` with production on `main`.
- There is no CI.
- `Dockerfile`: the `@odyssey/ui` package manifest was missing from the install
  stage after the package was split out, and has been added. The compose build
  has not been re-run since; run `docker compose build` once to confirm.
