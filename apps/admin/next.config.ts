import path from "node:path";
import type { NextConfig } from "next";

// pnpm workspace root (where the lockfile lives) — Turbopack resolves from here.
const workspaceRoot = path.join(__dirname, "..", "..");

const nextConfig: NextConfig = {
  turbopack: { root: workspaceRoot },
  // The contract ships TypeScript source, so Next compiles it itself.
  transpilePackages: ["@odyssey/contract"],

};

export default nextConfig;
