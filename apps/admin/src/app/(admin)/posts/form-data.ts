import { getMediaByIds, listMedia, type MediaItem } from "@/server/media";
import { listAuthors, listCategoryOptions, listTagOptions, sectionSlugByCategory } from "@/server/taxonomy";
import { SITE_TIMEZONE, toLocalInput } from "@/server/time";
import type { PostInput } from "@/server/types";

/** Everything both the "new" and the "edit" screen need, fetched once. */
export async function loadFormData(post?: PostInput) {
  const [categories, tags, authors, sections] = await Promise.all([
    listCategoryOptions(),
    listTagOptions(),
    listAuthors(),
    sectionSlugByCategory(),
  ]);

  // Resolve exactly the pictures this post already refers to, so previews show
  // without loading the whole library; the picker fetches the rest on demand.
  const media: MediaItem[] = post
    ? await getMediaByIds(mediaIdsOf(post))
    : (await listMedia()).slice(0, 24);

  return {
    categories,
    tags,
    authors,
    media,
    sectionSlugByCategory: sections,
    webBaseUrl: (process.env["WEB_BASE_URL"] ?? "http://localhost:3000").replace(/\/+$/, ""),
    // "Is this scheduled?" is decided against the site's clock, so the answer
    // does not change with the editor's laptop.
    nowLocal: toLocalInput(new Date()),
    timeZone: SITE_TIMEZONE,
  };
}

function mediaIdsOf(post: PostInput): string[] {
  const ids: string[] = [];
  if (post.coverMediaId) ids.push(post.coverMediaId);
  if (post.coverVideoMediaId) ids.push(post.coverVideoMediaId);
  for (const item of post.gallery) if (item.mediaId) ids.push(item.mediaId);

  for (const blocks of [post.body.th ?? [], post.body.en ?? []]) {
    for (const block of blocks) {
      collect(block, ids);
      if (block.type === "section") for (const inner of block.blocks) collect(inner, ids);
    }
  }
  return ids;
}

function collect(block: { type: string; media_id?: string; media_ids?: string[] }, ids: string[]): void {
  if (block.type === "image" && block.media_id) ids.push(block.media_id);
  if (block.type === "image_row") for (const id of block.media_ids ?? []) if (id) ids.push(id);
}

/** A blank post, with the first category preselected so the form is usable at once. */
export function emptyPost(categoryId: string): PostInput {
  return {
    slug: "",
    format: "article",
    categoryId,
    body: {},
    coverMediaId: null,
    authorId: null,
    publishAt: null,
    coverVideoMediaId: null,
    videoUrl: null,
    externalUrl: null,
    likeCount: null,
    gallery: [],
    tagIds: [],
  };
}
