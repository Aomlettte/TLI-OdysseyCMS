import "server-only";

/**
 * The site caches every BFF response; this tells it a save happened, so the
 * next visitor (and the editor reloading the page) sees the change at once.
 *
 * Never throws and waits at most a few seconds: the save already succeeded,
 * and if the site cannot be reached its cache still expires on its own within
 * five minutes (apps/web/src/lib/content/bff.ts). Without REVALIDATE_SECRET
 * (a laptop, where `next dev` caches nothing) it does nothing.
 */
// WEB_INTERNAL_URL: how this server reaches the site when that differs from
// the public address (docker compose: http://web:3000, not localhost).
const WEB_BASE_URL = (process.env["WEB_INTERNAL_URL"] ?? process.env["WEB_BASE_URL"] ?? "http://localhost:3000").replace(
  /\/+$/,
  "",
);

export async function refreshSite(): Promise<void> {
  const secret = process.env["REVALIDATE_SECRET"];
  if (!secret) return;
  try {
    const response = await fetch(`${WEB_BASE_URL}/api/revalidate`, {
      method: "POST",
      headers: { "x-revalidate-secret": secret },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!response.ok) console.error("site refresh refused: %s", response.status);
  } catch (error) {
    console.error("site refresh failed", error);
  }
}
