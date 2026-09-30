"use server";

import { revalidatePath } from "next/cache";
import { requireRole, requireUser, type AdminRole } from "./auth";
import { createUser, resetPassword, updateUser, type UserResult } from "./users";
import { deleteMedia, listMedia, listMediaPage, updateMediaAlt, type DeleteResult, type MediaItem } from "./media";
import { deletePost, savePost } from "./posts";
import { listPostHistory } from "./history";
import { formatForDisplay } from "./time";
import {
  reorderCategories,
  saveAuthor,
  saveCategory,
  type AuthorInput,
  type CategoryInput,
  type TaxonomyResult,
} from "./taxonomy";
import {
  deleteTestimonial,
  reorderTestimonials,
  saveTestimonial,
  type TestimonialInput,
  type TestimonialResult,
} from "./testimonials";
import {
  deleteEpisode,
  saveEpisode,
  saveSeries,
  type EpisodeInput,
  type SeriesInput,
  type WebtoonResult,
} from "./webtoon";
import {
  searchSlotCandidates,
  setSlotItems,
  type SlotPick,
  type SlotSaveResult,
} from "./slots";
import type { PostInput, SaveAction, SaveResult } from "./types";
import { tikTokClip, type TikTokClipResult } from "./tiktok";
import { youTubeCover, type YouTubeCoverResult } from "./youtube";

/**
 * Server actions the post form calls.
 *
 * Each one re-checks the session: a server action is a public endpoint, and the
 * page having rendered is not proof that the request that follows is allowed.
 */

/** The picker's grid: one page, and the total for the pager. */
export async function mediaPageAction(query: string, page: number, pageSize: number) {
  await requireUser();
  return listMediaPage(query, page, Math.min(Math.max(pageSize, 1), 100));
}

export async function searchMediaAction(query: string): Promise<MediaItem[]> {
  await requireUser();
  return listMedia(query);
}

export async function savePostAction(input: PostInput, action: SaveAction): Promise<SaveResult> {
  const user = await requireUser();
  if (user.role === "viewer") return { ok: false, errors: { _: "role viewer แก้ไขไม่ได้" } };

  const result = await savePost(input, action, user.id);
  if (result.ok) revalidatePath("/posts");
  return result;
}

/** The video's thumbnail from YouTube, stored in the library as a cover. */
export async function youTubeCoverAction(videoUrl: string): Promise<YouTubeCoverResult> {
  const user = await requireUser();
  if (user.role === "viewer") return { ok: false, error: "role viewer แก้ไขไม่ได้" };
  const result = await youTubeCover(videoUrl, user.id);
  if (result.ok && !result.reused) revalidatePath("/media");
  return result;
}

/** A TikTok clip's cover (stored in the library) and caption, via oEmbed. */
export async function tikTokClipAction(url: string): Promise<TikTokClipResult> {
  const user = await requireUser();
  if (user.role === "viewer") return { ok: false, error: "role viewer แก้ไขไม่ได้" };
  const result = await tikTokClip(url, user.id);
  if (result.ok && !result.reused) revalidatePath("/media");
  return result;
}

export async function deletePostAction(id: string): Promise<void> {
  const user = await requireUser();
  if (user.role === "viewer") throw new Error("role viewer ลบไม่ได้");
  await deletePost(id, user.id);
  revalidatePath("/posts");
}

export async function updateMediaAltAction(id: string, altTh: string, altEn: string): Promise<void> {
  await requireUser();
  await updateMediaAlt(id, altTh, altEn);
  revalidatePath("/media");
}

export async function deleteMediaAction(id: string): Promise<DeleteResult> {
  const user = await requireUser();
  if (user.role === "viewer") return { ok: false, usage: [] };
  const result = await deleteMedia(id);
  if (result.ok) revalidatePath("/media");
  return result;
}

export async function searchSlotCandidatesAction(slotKey: string, query: string): Promise<SlotPick[]> {
  await requireUser();
  return searchSlotCandidates(slotKey, query);
}

export async function setSlotItemsAction(
  slotKey: string,
  picks: { postId: string | null; episodeId: string | null }[],
): Promise<SlotSaveResult> {
  const user = await requireUser();
  if (user.role === "viewer") return { ok: false, error: "role viewer แก้ไขไม่ได้" };

  const result = await setSlotItems(slotKey, picks, user.id);
  if (result.ok) revalidatePath("/slots");
  return result;
}

export async function saveCategoryAction(input: CategoryInput): Promise<TaxonomyResult> {
  const user = await requireRole("admin");
  const result = await saveCategory(input, user.id);
  if (result.ok) revalidatePath("/taxonomy");
  return result;
}

export async function reorderCategoriesAction(ids: string[]): Promise<void> {
  const user = await requireRole("admin");
  await reorderCategories(ids, user.id);
  revalidatePath("/taxonomy");
}

export async function saveAuthorAction(input: AuthorInput): Promise<TaxonomyResult> {
  const user = await requireRole("admin");
  const result = await saveAuthor(input, user.id);
  if (result.ok) revalidatePath("/taxonomy");
  return result;
}

export async function saveEpisodeAction(input: EpisodeInput): Promise<WebtoonResult> {
  const user = await requireUser();
  if (user.role === "viewer") return { ok: false, error: "role viewer แก้ไขไม่ได้" };
  const result = await saveEpisode(input, user.id);
  if (result.ok) revalidatePath("/webtoon");
  return result;
}

export async function deleteEpisodeAction(id: string): Promise<void> {
  const user = await requireUser();
  if (user.role === "viewer") throw new Error("role viewer ลบไม่ได้");
  await deleteEpisode(id, user.id);
  revalidatePath("/webtoon");
}

export async function saveSeriesAction(input: SeriesInput): Promise<WebtoonResult> {
  const user = await requireUser();
  if (user.role === "viewer") return { ok: false, error: "role viewer แก้ไขไม่ได้" };
  const result = await saveSeries(input, user.id);
  if (result.ok) revalidatePath("/webtoon");
  return result;
}

export async function saveTestimonialAction(input: TestimonialInput): Promise<TestimonialResult> {
  const user = await requireUser();
  if (user.role === "viewer") return { ok: false, error: "role viewer แก้ไขไม่ได้" };
  const result = await saveTestimonial(input, user.id);
  if (result.ok) revalidatePath("/testimonials");
  return result;
}

export async function reorderTestimonialsAction(ids: string[]): Promise<void> {
  const user = await requireUser();
  if (user.role === "viewer") throw new Error("role viewer แก้ไขไม่ได้");
  await reorderTestimonials(ids, user.id);
  revalidatePath("/testimonials");
}

export async function deleteTestimonialAction(id: string): Promise<void> {
  const user = await requireUser();
  if (user.role === "viewer") throw new Error("role viewer ลบไม่ได้");
  await deleteTestimonial(id, user.id);
  revalidatePath("/testimonials");
}

/** Post history for the history modal on the content list — loaded when it opens. */
export async function postHistoryAction() {
  await requireUser();
  const rows = await listPostHistory();
  return rows.map((row) => ({
    id: row.id,
    ts: new Date(row.at).getTime(),
    when: formatForDisplay(row.at),
    kind: row.kind,
    actor: row.actor,
    postId: row.post_id,
    title: row.title,
    slug: row.slug,
    statusAfter: row.status_after,
    section: row.section,
    sectionLabel: row.section_label,
    gone: row.gone,
  }));
}


// ---- Settings › Users (admin only; each action checks for itself) ----------

export async function createUserAction(input: {
  email: string;
  displayName: string;
  role: AdminRole;
}): Promise<UserResult<{ id: string; password: string }>> {
  await requireRole("admin");
  const result = await createUser(input);
  if (result.ok) revalidatePath("/settings");
  return result;
}

export async function resetPasswordAction(id: string): Promise<UserResult<{ password: string }>> {
  await requireRole("admin");
  const result = await resetPassword(id);
  if (result.ok) revalidatePath("/settings");
  return result;
}

export async function updateUserAction(
  id: string,
  patch: { displayName?: string; role?: AdminRole; isActive?: boolean },
): Promise<UserResult> {
  const actor = await requireRole("admin");
  const result = await updateUser(actor.id, id, patch);
  if (result.ok) revalidatePath("/settings");
  return result;
}
