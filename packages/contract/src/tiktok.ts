/**
 * TikTok links, as editors paste them.
 *
 * `external_url` on a vlog holds the clip's page, e.g.
 * `https://www.tiktok.com/@thailifeinsurance/video/7688275536145042708`.
 * The site needs the numeric id to embed TikTok's player
 * (`https://www.tiktok.com/player/v1/<id>`); the back office needs the URL for
 * oEmbed. A short share link (`vm.tiktok.com/…`) carries no id and cannot be
 * read offline — the back office asks for the full URL instead.
 */

const ID = /^\d{15,25}$/;

/** The clip id, or null when the URL is not a TikTok video page. */
export function tikTokId(url: string | null | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(www|m)\./, "");
  if (host !== "tiktok.com") return null;
  const parts = parsed.pathname.split("/").filter(Boolean);
  // /@user/video/<id>, /embed/v2/<id>, /player/v1/<id>
  const at = parts.findIndex((part) => part === "video" || part === "v2" || part === "v1");
  const id = at >= 0 ? parts[at + 1] : undefined;
  return id && ID.test(id) ? id : null;
}
