import "server-only";
import { tikTokId } from "@odyssey/contract";
import { storeFetchedImage, type MediaItem } from "./media";

/**
 * A TikTok clip's cover and caption, from TikTok's public oEmbed endpoint.
 *
 * The `thumbnail_url` oEmbed returns is a signed CDN link that expires within
 * days, so the picture is downloaded now and stored like an upload; the site
 * then serves it itself. oEmbed has no like count — `like_count` stays an
 * editor field, as the schema says.
 *
 * The caption is the clip's whole description, hashtags and all. It becomes a
 * title only when the editor has none, trimmed at the first hashtag, bullet
 * or bar.
 */

export type TikTokClipResult =
  | { ok: true; item: MediaItem; reused: boolean; title: string | null }
  | { ok: false; error: string };

const MAX_TITLE = 120;

export function captionToTitle(caption: string | undefined): string | null {
  if (!caption) return null;
  // Captions run on into hashtags, "• conditions apply" lines and "| campaign"
  // tags; the title is the sentence before any of them.
  const beforeTags = caption.split(/\s[#•|]/)[0] ?? caption;
  const clean = beforeTags.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim();
  if (!clean) return null;
  return clean.length > MAX_TITLE ? `${clean.slice(0, MAX_TITLE - 1).trimEnd()}…` : clean;
}

export async function tikTokClip(url: string, actorId: string): Promise<TikTokClipResult> {
  const id = tikTokId(url);
  if (!id) {
    return {
      ok: false,
      error: "ใช้ลิงก์เต็มของคลิป เช่น https://www.tiktok.com/@บัญชี/video/1234… (ลิงก์ย่อ vm.tiktok.com ใช้ไม่ได้)",
    };
  }

  const response = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url.trim())}`, {
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, error: "ดึงข้อมูลคลิปจาก TikTok ไม่ได้ (คลิปอาจเป็นส่วนตัวหรือถูกลบ)" };
  const data = (await response.json()) as { title?: string; thumbnail_url?: string };
  if (!data.thumbnail_url) return { ok: false, error: "TikTok ไม่ได้ส่งภาพปกของคลิปนี้มา" };

  const picture = await fetch(data.thumbnail_url, { cache: "no-store" });
  if (!picture.ok) return { ok: false, error: "ดาวน์โหลดภาพปกจาก TikTok ไม่ได้" };
  const mime = picture.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
  const bytes = Buffer.from(await picture.arrayBuffer());

  const stored = await storeFetchedImage(bytes, `tiktok-${id}.${mime === "image/webp" ? "webp" : "jpg"}`, mime, actorId);
  return stored.ok ? { ...stored, title: captionToTitle(data.title) } : stored;
}
