# Odyssey Web

Design-led content site for Odyssey, with a back office and a backend that can
move to another CMS without touching the frontend.

```bash
cp .env.example .env
docker compose up -d
```

| | URL | what it is |
|---|---|---|
| Site | http://localhost:3000 | the public site (Next.js) |
| Back office | http://localhost:3002 | edit content — `admin@odyssey.local` / `ADMIN_PASSWORD` from `.env` |
| API | http://localhost:3001/api/home | the BFF the site reads from |
| MinIO | http://localhost:9001 | stands in for the picture CDN |

No Docker? `pnpm i && pnpm dev:web` runs the site against committed fixtures.
The back office needs a database: `docker compose up -d postgres` then `pnpm dev:admin`.

See [CLAUDE.md](CLAUDE.md) for the architecture, commands and rules, and
[data-model/](data-model/) for the schema that everything is built on.
