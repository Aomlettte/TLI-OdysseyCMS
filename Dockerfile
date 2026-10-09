# One image for every Node service in the workspace (bff, web, seed scripts).
# The workspace is small, so a single build is simpler — and faster in layer
# cache terms — than three nearly identical Dockerfiles.
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

# Manifests first: dependencies only reinstall when a package.json changes.
FROM base AS deps
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json .npmrc ./
COPY packages/contract/package.json packages/contract/
COPY packages/content-source/package.json packages/content-source/
COPY packages/odyssey-ui/package.json packages/odyssey-ui/
COPY apps/bff/package.json apps/bff/
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
RUN pnpm install --frozen-lockfile

FROM deps AS source
COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps ./apps
COPY scripts ./scripts
COPY fixtures ./fixtures
COPY data-model ./data-model

# ---- bff: runs the TypeScript directly with tsx ---------------------------
FROM source AS bff
ENV NODE_ENV=production
EXPOSE 3001
CMD ["pnpm", "--filter", "@odyssey/bff", "start"]

# ---- one-shot: upload placeholder pictures to MinIO ------------------------
FROM source AS media-seed
CMD ["pnpm", "exec", "tsx", "scripts/seed-media.ts"]

# ---- web: a real Next.js production build ---------------------------------
FROM source AS web-build
RUN pnpm --filter @odyssey/web build

FROM web-build AS web
ENV NODE_ENV=production
EXPOSE 3000
CMD ["pnpm", "--filter", "@odyssey/web", "start"]

# ---- admin: the back office, also a real Next.js build --------------------
FROM source AS admin-build
RUN pnpm --filter @odyssey/admin build

FROM admin-build AS admin
ENV NODE_ENV=production
EXPOSE 3002
CMD ["pnpm", "--filter", "@odyssey/admin", "start"]
