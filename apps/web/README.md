# @odyssey/web
Part of the Odyssey monorepo — see the root [CLAUDE.md](../../CLAUDE.md) for the
architecture and commands. This file covers the frontend only.

Routes under `/lab/*` read from the BFF and are deliberately unstyled; they
exist to prove the data chain works. The designed pages at `/` still read mock
data from `src/lib/content/`.

# Odyssey web

Next.js 16 (App Router) + React 19 + Tailwind CSS v4.
The home page is implemented from the Figma file "Odyssey Website", node `227:16472`.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

## Structure

```
src/
  styles/tokens.css        design tokens (colors, type, spacing), the single source of truth
  app/fonts/               DB Ozone X woff2 (licensed), loaded in app/layout.tsx
  app/globals.css          Tailwind @theme (semantic colors) + type-* text styles
  config/site.ts           navigation, social links, footer
  lib/content/             content layer: types, mock data, source functions
  components/ui/           Button, Icon, CarouselDots, SectionHeading
  components/content/      PostCard, ProjectCard, TestimonialCard (render CMS data)
  components/home/         Home sections: Hero, Pillars, Discover, Innovation, Testimonials
  components/layout/       Header, Footer, Logo
  app/…                    routes that follow the sitemap
```

## Sitemap → routes

| Sitemap | Route | Status |
|---|---|---|
| Home | `/` | ✅ implemented from Figma |
| Discover | `/discover` | ✅ implemented from Figma (news, vlog, story, knowledge, webtoon) |
| News & Update | `/discover/news` | list page |
| Executive interview | `/discover/interview` | list page |
| Knowledge / Webtoon | `/discover/knowledge`, `/discover/knowledge/webtoon` (The Boo Buddies) | list page |
| Odyssey activity (Vlog) | `/discover/vlog` | list page |
| Post detail | `/discover/[category]/[slug]` | basic |
| Innovation project | `/innovation` | project cards |
| Our DNA | `/our-dna` | placeholder |
| Let’s Talk | `/lets-talk` | placeholder |

## Design tokens

See [docs/DESIGN-TOKENS.md](docs/DESIGN-TOKENS.md). The rule: components use only tokens and utilities, never raw hex or px values.

## Content and CMS (multiple authors)

Pages call only functions in `src/lib/content/index.ts` (`getHomePage`, `listPosts`, `getPost`, `listProjects`). Those functions currently return data from `mock-data.ts`.

To connect a CMS, rewrite the functions in that file to fetch from the CMS and map the response to the types in `types.ts`. **No component changes are needed.**

Options:
- **Sanity**: hosted Studio for many editors, roles and permissions, real-time co-editing, an image CDN with a focal-point hotspot (maps to `Media.focus`), and preview/draft mode.
- **Payload CMS**: open source and installs inside this Next.js app, so data stays on your own infrastructure. Good fit if the organization needs to self-host.

Each post's `category` field matches a Discover section. Video posts use `videoUrl` (YouTube/Vimeo). Webtoon episodes use `series: "The Boo Buddies"`.

## TODO

- Mission / Our DNA copy for the carousel in the Pillars section (currently placeholder text).
- Figma designs for the inner pages.
- Language switcher (EN/TH) and the Employee link.
