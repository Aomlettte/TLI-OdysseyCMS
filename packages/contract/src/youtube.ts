/**
 * YouTube links, as editors paste them.
 *
 * `video_url` stores whatever the editor copied — the desktop page, the mobile
 * page (`m.youtube.com`), a share link (`youtu.be`), a Shorts or an embed URL.
 * The site and the back office both need the same eleven-character video id
 * out of it: the site to embed the player, the back office to fetch the
 * thumbnail as a cover. One parser, so they never disagree.
 */

const ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id, or null when the URL is not a YouTube video. */
export function youTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = parsed.pathname.split("/")[1] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parsed.pathname === "/watch") id = parsed.searchParams.get("v");
    else {
      const [, kind, value] = parsed.pathname.split("/");
      if (kind === "embed" || kind === "shorts" || kind === "live" || kind === "v") id = value ?? null;
    }
  }
  return id && ID.test(id) ? id : null;
}

/** Start offset in seconds from `t=` / `start=` (`90`, `90s`, `1m30s`), if any. */
export function youTubeStart(url: string | null | undefined): number | null {
  if (!url) return null;
  let raw: string | null = null;
  try {
    const parsed = new URL(url.trim());
    raw = parsed.searchParams.get("t") ?? parsed.searchParams.get("start");
  } catch {
    return null;
  }
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return Number(raw);
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(raw);
  if (!match || !match[0]) return null;
  const [, h = "0", m = "0", s = "0"] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}
