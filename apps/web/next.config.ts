import path from "node:path";
import type { NextConfig } from "next";

// pnpm workspace root (where the lockfile lives) — Turbopack resolves from here.
const workspaceRoot = path.join(__dirname, "..", "..");

const nextConfig: NextConfig = {
  turbopack: { root: workspaceRoot },
  // Workspace packages ship TypeScript source, so Next compiles them itself.
  transpilePackages: ["@odyssey/contract", "@odyssey/content-source", "@odyssey/ui"],
  // 90 for photography-heavy cards (Next 16 only allows listed values).
  images: { qualities: [75, 90] },


  // The listing pages used to be named after the design; they are named after
  // the CMS sections now. Keep the old paths working.
  async redirects() {
    return [
      { source: "/discover/news", destination: "/discover/news-update", permanent: true },
      { source: "/discover/vlog", destination: "/discover/odyssey-vlog", permanent: true },
      {
        source: "/discover/interview",
        destination: "/discover/story?chip=executive-interview",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
