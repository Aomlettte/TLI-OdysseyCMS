/**
 * Microsoft Teams deep links, opened in the Teams app instead of a web page.
 *
 * Teams hands out "launcher" links (teams.microsoft.com/dl/launcher/…?url=…)
 * that open a page in a new tab, which then asks to open the app. The target
 * inside it, `/l/app/<app id>?…`, is a deep link that works two ways:
 *
 *   app  msteams:/l/…                     a desktop browser asks at once
 *                                         "Open Microsoft Teams?"
 *   web  https://teams.microsoft.com/l/…  a phone or tablet hands it to the
 *                                         Teams app (universal / app link);
 *                                         with no app it is the Teams web page
 *
 * Returns null for anything that is not a Teams link, so callers can leave
 * other links alone.
 */
export type TeamsLink = { app: string; web: string };

export function teamsLink(href: string | undefined): TeamsLink | null {
  if (!href) return null;
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.hostname !== "teams.microsoft.com") return null;

  // A launcher link carries the deep link in `url`, behind the web app's "/_#".
  const inner = url.pathname.startsWith("/dl/launcher/")
    ? url.searchParams.get("url")
    : url.pathname + url.search;
  const path = inner?.replace(/^\/_#/, "");
  if (!path?.startsWith("/l/")) return null;

  return { app: `msteams:${path}`, web: `https://teams.microsoft.com${path}` };
}

/**
 * Phones and tablets, where the https deep link opens the installed app.
 * iPadOS reports itself as a Mac, so a Mac with a touch screen counts too.
 */
export function isTouchDevice(): boolean {
  const ua = navigator.userAgent;
  return (
    /iPhone|iPad|iPod|Android/i.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  );
}
