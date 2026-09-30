import { expect, test } from "@playwright/test";

/**
 * The loop the whole back office exists for: an editor changes something and a
 * visitor sees it.
 *
 * Needs the full stack — a database, the admin and the BFF reading Postgres —
 * so it is skipped unless `E2E_ADMIN_URL` is set:
 *
 *   docker compose up -d
 *   E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_URL=http://localhost:3002 \
 *     pnpm --filter @odyssey/web test:e2e
 */
const ADMIN = process.env["E2E_ADMIN_URL"];
// The seed admin's password (data-model/seed.sql).
const PASSWORD = process.env["E2E_ADMIN_PASSWORD"] ?? "odyssey-dev";
const SLUG = "ai-adventurist-2026";

test.describe("admin to site", () => {
  test.skip(!ADMIN, "set E2E_ADMIN_URL and run the compose stack");
  // One post, edited and put back — running these at the same time would have
  // them overwrite each other.
  test.describe.configure({ mode: "serial" });

  async function signIn(page: import("@playwright/test").Page) {
    await page.goto(`${ADMIN}/login`);
    await page.fill('input[name="email"]', "editor@odyssey.local");
    await page.fill('input[name="password"]', PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  }

  async function openArticle(page: import("@playwright/test").Page) {
    await page.goto(`${ADMIN}/posts?q=adventurist`);
    await page.locator("tbody tr td a").first().click();
    await page.waitForSelector(".blocklist");
  }

  test("a title saved in the back office appears on the site", async ({ page }) => {
    await signIn(page);
    await openArticle(page);

    const title = page.locator(".form-main .panel input").first();
    const original = await title.inputValue();
    const changed = `${original} · e2e`;

    try {
      await title.fill(changed);
      // The post is live, so the button that keeps it live is "บันทึก".
      await page.getByRole("button", { name: "บันทึก", exact: true }).click();
      await expect(page.getByText("บันทึกแล้ว")).toBeVisible();

      await page.goto(`/discover/news-update/${SLUG}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(changed);
    } finally {
      await openArticle(page);
      await page.locator(".form-main .panel input").first().fill(original);
      await page.getByRole("button", { name: "บันทึก", exact: true }).click();
      await expect(page.getByText("บันทึกแล้ว")).toBeVisible();
    }
  });

  test("unpublishing takes the page down, publishing puts it back", async ({ page }) => {
    await signIn(page);
    await openArticle(page);

    try {
      await page.getByRole("button", { name: "เอาลง" }).click();
      await expect(page.getByText("บันทึกแล้ว")).toBeVisible();

      const gone = await page.goto(`/discover/news-update/${SLUG}`);
      expect(gone?.status()).toBe(404);
    } finally {
      await openArticle(page);
      await page.getByRole("button", { name: /เผยแพร่/ }).click();
      await expect(page.getByText("บันทึกแล้ว")).toBeVisible();
    }

    const back = await page.goto(`/discover/news-update/${SLUG}`);
    expect(back?.status()).toBe(200);
  });
});
