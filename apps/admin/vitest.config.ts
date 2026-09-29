import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: { "@": path.join(import.meta.dirname, "src") },
    // The server modules are marked `server-only`, whose default export throws
    // to stop it reaching a client bundle. Resolving with the `react-server`
    // condition gives the same no-op build Next uses on the server.
    conditions: ["react-server", "node", "import"],
  },
  test: {
    globalSetup: ["./test/global-setup.ts"],
    testTimeout: 60_000,
    hookTimeout: 180_000,
    pool: "forks",
  },
});
