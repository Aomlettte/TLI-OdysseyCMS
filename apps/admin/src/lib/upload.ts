import type { MediaItem } from "@/server/media";

/**
 * POST one file to /api/media.
 *
 * Hosted on Vercel, a request body over 4.5 MB never reaches the route: the
 * platform answers 413 with a page of its own, not our JSON. Say that in the
 * editor's words instead of failing on `response.json()`.
 */
export async function uploadFile(
  file: File,
): Promise<{ ok: true; item: MediaItem; duplicate: boolean } | { ok: false; error: string }> {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch("/api/media", { method: "POST", body });
  if (response.status === 413) {
    return { ok: false, error: "ไฟล์ใหญ่เกิน 4.5 MB — ย่อรูปก่อนแล้วลองใหม่" };
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    return { ok: false, error: payload?.error ?? `อัปโหลดไม่สำเร็จ (${response.status})` };
  }
  return { ok: true, item: payload.item as MediaItem, duplicate: Boolean(payload.duplicate) };
}
