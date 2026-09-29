import "server-only";
import { youTubeId } from "@odyssey/contract";
import { storeFetchedImage, type MediaItem } from "./media";

/**
 * Use a YouTube video's own thumbnail as the post cover.
 *
 * The picture is downloaded and stored like any upload (`uploads/…/<uuid>-…`,
 * a `media` row, width and height read from the file), so the site keeps
 * serving it from our CDN and never hotlinks YouTube. Fetching the same
 * thumbnail again hands back the picture already in the library instead of a
 * second copy.
 *
 * YouTube publishes several sizes; `maxresdefault` (1280×720) only exists for
 * HD uploads, and a missing one comes back as a 120×90 grey placeholder with a
 * 404, so the sizes are tried largest first.
 */

const SIZES = ["maxresdefault", "sddefault", "hqdefault"] as const;

export type YouTubeCoverResult =
  | { ok: true; item: MediaItem; reused: boolean }
  | { ok: false; error: string };

export async function youTubeCover(videoUrl: string, actorId: string): Promise<YouTubeCoverResult> {
  const id = youTubeId(videoUrl);
  if (!id) return { ok: false, error: "ลิงก์นี้ไม่ใช่วิดีโอ YouTube" };

  let bytes: Buffer | null = null;
  let size: (typeof SIZES)[number] = SIZES[0];
  for (const candidate of SIZES) {
    const response = await fetch(`https://i.ytimg.com/vi/${id}/${candidate}.jpg`, { cache: "no-store" });
    if (response.ok) {
      bytes = Buffer.from(await response.arrayBuffer());
      size = candidate;
      break;
    }
  }
  if (!bytes) return { ok: false, error: "ดึงภาพปกจาก YouTube ไม่ได้ (วิดีโออาจเป็นส่วนตัวหรือถูกลบ)" };

  return storeFetchedImage(bytes, `youtube-${id}-${size}.jpg`, "image/jpeg", actorId);
}
