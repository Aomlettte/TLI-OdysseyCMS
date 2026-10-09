# Odyssey

The Odyssey website (news, knowledge, stories, vlogs, the Boo Buddies webtoon,
innovation projects, portfolios) and the back office its editors use.

- **Site** — https://tli-odyssey.vercel.app (Next.js, Thai by default, EN switch)
- **Back office** — https://odyssey-admin-eta.vercel.app (Next.js, staff log-in)
- **API (BFF)** — https://odyssey-bff.vercel.app (Hono, read-only JSON)

**New to the project? Read [docs/HANDOFF.md](docs/HANDOFF.md).** It covers the
architecture, how to run and deploy everything, and how to do the common jobs.

## Quick start

Needs Node 22+, pnpm, and Docker for the full stack.

```bash
pnpm i

# A. The site only, no database — reads the JSON in fixtures/
pnpm dev:web                         # site :3000 + BFF :3001

# B. Everything, as in production — Postgres, object storage, site, API, back office
cp .env.example .env
docker compose up -d
```

| | Local URL | |
|---|---|---|
| Site | http://localhost:3000 | |
| Back office | http://localhost:3002 | seed log-in `admin@odyssey.local` / `odyssey-dev` |
| API | http://localhost:3001/api/home | |
| MinIO console | http://localhost:9001 | stands in for the picture CDN |

`docker compose down -v` wipes the volumes; the next `up` re-seeds.

## How it fits together

```
apps/web  ──HTTP──►  apps/bff  ──►  ContentReader  ──►  Fixture | Postgres | Strapi (stub)
 (site)               (API)          (one port, many adapters)

apps/admin ──SQL──────────────────────────────────────►  PostgreSQL
 (back office, writes directly)
```

The site never touches the database. It asks the BFF, and the BFF asks a
`ContentReader`; swapping the CMS means writing one adapter.

## Repository

| Path | What |
|---|---|
| `apps/web` | The public site — Next.js 16, React 19, Tailwind 4 |
| `apps/bff` | Read-only API the site calls (plus one write: the view counter) |
| `apps/admin` | Back office — posts, media, curated slots, webtoon, users |
| `packages/contract` | Zod schemas and types of every API response |
| `packages/content-source` | `ContentReader` interface, its adapters and their contract tests |
| `packages/odyssey-ui` | `@odyssey/ui` — Odyssey's brand layer on the design system |
| `data-model` | `schema.sql` (source of truth), seed, reference queries, rule tests |
| `design-tokens` | Figma design-system export, built into CSS by `pnpm tokens:build` |
| `fixtures` | Generated JSON so the site runs without a database |
| `scripts` | DB tests, fixture generation, token build, media seeding |

## Commands

```bash
pnpm typecheck           # every package
pnpm test:db             # schema + seed + rule tests on a throwaway Postgres
pnpm test:contract       # every content adapter, same assertions
pnpm test:admin          # back office write path against the real schema
pnpm fixtures:generate   # rebuild fixtures/ from the seed database
pnpm tokens:build        # design-tokens/*.json → apps/{web,admin}/src/styles/ds/
pnpm dev:admin           # back office :3002 (needs a database)
pnpm dev:all             # bff + web + admin
```

## Further reading

- [docs/HANDOFF.md](docs/HANDOFF.md) — the developer guide (start here)
- [CLAUDE.md](CLAUDE.md) — the rules that bite, in short form (also read by AI assistants)
- [data-model/DATA_MODEL.md](data-model/DATA_MODEL.md) — the data model and the decisions behind it
- [data-model/AGENTS.md](data-model/AGENTS.md) — data rules you may not break
- [apps/web/README.md](apps/web/README.md) — the frontend
- [packages/odyssey-ui/README.md](packages/odyssey-ui/README.md) — brand modes and the Odyssey layer
- [design-tokens/README.md](design-tokens/README.md) — the Figma token export
