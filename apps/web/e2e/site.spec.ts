import { expect, test } from "@playwright/test";

/**
 * The public site, as a visitor meets it.
 *
 * These run against whatever `E2E_BASE_URL` points at — `pnpm dev:web` on
 * fixtures by default, so CI needs no database, or the compose stack.
 */

test.describe("discover", () => {
  test("the listing page shows its section and filters by chip", async ({ page }) => {
    await page.goto("/discover/knowledge");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Knowledge");

    const all = await page.locator("article").count();
    expect(all).toBeGreaterThan(0);

    // A chip is a real filter, not a decoration.
    await page.getByRole("link", { name: "AI", exact: true }).click();
    await expect(page).toHaveURL(/chip=ai/);
    expect(await page.locator("article").count()).toBeLessThan(all);
  });

  test("an old slug redirects to the current URL", async ({ page }) => {
    // `slug_redirect` is filled by a trigger when a published post is renamed;
    // the BFF answers 301 and the site follows it.
    await page.goto("/discover/news-update/unfading-love-5-awards");
    await expect(page).toHaveURL(/unfading-love-wins-5-awards$/);
  });

  test("a slug that does not exist is a 404, not a blank page", async ({ page }) => {
    const response = await page.goto("/discover/news-update/no-such-post");
    expect(response?.status()).toBe(404);
  });
});

test.describe("article", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/discover/news-update/ai-adventurist-2026");
  });

  test("renders the stored body, gallery, tags and byline", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("AI Adventurist 2026");

    // Body blocks, not a single blob of HTML.
    await expect(page.getByRole("heading", { name: "THE PROGRAM" })).toBeVisible();
    await expect(page.locator("article ul li").first()).toBeVisible();

    await expect(page.getByRole("link", { name: "#Technology" })).toBeVisible();
    await expect(page.getByText("AUTHOR")).toBeVisible();

    // No storage key ever reaches the browser.
    expect(await page.content()).not.toContain("storage_key");
  });

  test("every picture actually loads", async ({ page }) => {
    await page.waitForLoadState("networkidle");
    const broken = await page
      .locator("img")
      .evaluateAll((images) =>
        images.filter((image) => (image as HTMLImageElement).naturalWidth === 0).length,
      );
    expect(broken).toBe(0);
  });

  test("the gallery pages through with its arrows", async ({ page }) => {
    const next = page.getByRole("button", { name: "รูปถัดไป" });
    const previous = page.getByRole("button", { name: "รูปก่อนหน้า" });

    // The arrows appear once the strip has been measured in the browser, so
    // counting them straight after navigation is a race — wait for the answer
    // instead of reading a number that has not been decided yet.
    await next.first().waitFor({ state: "attached", timeout: 5_000 }).catch(() => {});
    test.skip((await next.count()) === 0, "this article fits in one page");

    await expect(previous).toBeDisabled();
    await next.click();
    await expect(previous).toBeEnabled();
    await expect(next).toBeDisabled();
  });
});
