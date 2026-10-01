"use server";

import { revalidatePath } from "next/cache";
import { refreshSite } from "./site";
import { requireRole, requireUser, type AdminRole } from "./auth";
import { NO_WRITE, canWrite, denyChange } from "./permissions";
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
import { buildPreview, type PreviewResult } from "./preview";
import type { Locale } from "@odyssey/contract";
import { tikTokClip, type TikTokClipResult } from "./tiktok";
import { youTubeCover, type YouTubeCoverResult } from "./youtube";

/**
 * Server actions the post form calls.
 *
 * Each one re-checks the session: a server action is a public endpoint, and the
 * page having rendered is not proof that the request that follows is allowed.
 * What each role may change is `permissions.ts`.
 */

/** A content write landed: refresh this back-office page and the public site's cache. */
async function changed(path: string): Promise<void> {
  revalidatePath(path);
  await refreshSite();
}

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
  const denied = await denyChange(user, { publishes: action !== "draft", table: "post", id: input.id });
  if (denied) return { ok: false, errors: { _: denied } };

  const result = await savePost(input, action, user.id);
  if (result.ok) await changed("/posts");
  return result;
}

/** The form as the site would show it, for the preview modal — saved or not. */
export async function previewPostAction(input: PostInput, locale: Locale): Promise<PreviewResult> {
  await requireUser();
  return buildPreview(input, locale);
}

/** The video's thumbnail from YouTube, stored in the library as a cover. */
export async function youTubeCoverAction(videoUrl: string): Promise<YouTubeCoverResult> {
  const user = await requireUser();
  if (!canWrite(user.role)) return { ok: false, error: NO_WRITE };
  const result = await youTubeCover(videoUrl, user.id);
  if (result.ok && !result.reused) await changed("/media");
  return result;
}

/** A TikTok clip's cover (stored in the library) and caption, via oEmbed. */
export async function tikTokClipAction(url: string): Promise<TikTokClipResult> {
  const user = await requireUser();
  if (!canWrite(user.role)) return { ok: false, error: NO_WRITE };
  const result = await tikTokClip(url, user.id);
  if (result.ok && !result.reused) await changed("/media");
  return result;
}

export async function deletePostAction(id: string): Promise<void> {
  const user = await requireUser();
  const denied = await denyChange(user, { publishes: false, table: "post", id });
  if (denied) throw new Error(denied);
  await deletePost(id, user.id);
  await changed("/posts");
}

export async function updateMediaAltAction(id: string, altTh: string, altEn: string): Promise<void> {
  const user = await requireUser();
  if (!canWrite(user.role)) throw new Error(NO_WRITE);
  await updateMediaAlt(id, altTh, altEn);
  await changed("/media");
}

export async function deleteMediaAction(id: string): Promise<DeleteResult> {
  const user = await requireUser();
  if (!canWrite(user.role)) return { ok: false, usage: [] };
  const result = await deleteMedia(id);
  if (result.ok) await changed("/media");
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
  // A slot has no draft: every change is on the home page at once.
  const denied = await denyChange(user, { publishes: true });
  if (denied) return { ok: false, error: denied };

  const result = await setSlotItems(slotKey, picks, user.id);
  if (result.ok) await changed("/slots");
  return result;
}

export async function saveCategoryAction(input: CategoryInput): Promise<TaxonomyResult> {
  const user = await requireRole("admin");
  const result = await saveCategory(input, user.id);
  if (result.ok) await changed("/taxonomy");
  return result;
}

export async function reorderCategoriesAction(ids: string[]): Promise<void> {
  const user = await requireRole("admin");
  await reorderCategories(ids, user.id);
  await changed("/taxonomy");
}

export async function saveAuthorAction(input: AuthorInput): Promise<TaxonomyResult> {
  const user = await requireRole("admin");
  const result = await saveAuthor(input, user.id);
  if (result.ok) await changed("/taxonomy");
  return result;
}

export async function saveEpisodeAction(input: EpisodeInput): Promise<WebtoonResult> {
  const user = await requireUser();
  const denied = await denyChange(user, { publishes: input.publish, table: "webtoon_episode", id: input.id });
  if (denied) return { ok: false, error: denied };
  const result = await saveEpisode(input, user.id);
  if (result.ok) await changed("/webtoon");
  return result;
}

export async function deleteEpisodeAction(id: string): Promise<void> {
  const user = await requireUser();
  const denied = await denyChange(user, { publishes: false, table: "webtoon_episode", id });
  if (denied) throw new Error(denied);
  await deleteEpisode(id, user.id);
  await changed("/webtoon");
}

export async function saveSeriesAction(input: SeriesInput): Promise<WebtoonResult> {
  const user = await requireUser();
  const denied = await denyChange(user, { publishes: input.publish, table: "webtoon_series", id: input.id });
  if (denied) return { ok: false, error: denied };
  const result = await saveSeries(input, user.id);
  if (result.ok) await changed("/webtoon");
  return result;
}

export async function saveTestimonialAction(input: TestimonialInput): Promise<TestimonialResult> {
  const user = await requireUser();
  const denied = await denyChange(user, { publishes: input.publish, table: "testimonial", id: input.id });
  if (denied) return { ok: false, error: denied };
  const result = await saveTestimonial(input, user.id);
  if (result.ok) await changed("/testimonials");
  return result;
}

export async function reorderTestimonialsAction(ids: string[]): Promise<void> {
  const user = await requireUser();
  // The order is the carousel on the site; there is no draft of it.
  const denied = await denyChange(user, { publishes: true });
  if (denied) throw new Error(denied);
  await reorderTestimonials(ids, user.id);
  await changed("/testimonials");
}

export async function deleteTestimonialAction(id: string): Promise<void> {
  const user = await requireUser();
  const denied = await denyChange(user, { publishes: false, table: "testimonial", id });
  if (denied) throw new Error(denied);
  await deleteTestimonial(id, user.id);
  await changed("/testimonials");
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
