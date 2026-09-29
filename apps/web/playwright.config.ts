import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end scaffold. No cases yet — this exists so adding the first one is
 * `pnpm --filter @odyssey/web test:e2e`, not a day of setup.
 *
 * It starts the site against a BFF on fixtures, so CI needs no database.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: process.env["CI"] ? "github" : "list",
  use: {
    baseURL: process.env["E2E_BASE_URL"] ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env["E2E_BASE_URL"]
    ? undefined
    : {
        command: "pnpm --dir ../.. dev:web",
        url: "http://localhost:3000/lab/home",
        reuseExistingServer: !process.env["CI"],
        timeout: 120_000,
      },
});
