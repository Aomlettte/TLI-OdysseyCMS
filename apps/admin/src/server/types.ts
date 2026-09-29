import type { StoredBody } from "@odyssey/contract";
import type { PostFormat } from "./taxonomy";

/**
 * What the post form sends.
 *
 * Translatable fields arrive as two plain strings (the TH and EN tabs) and are
 * folded into `{"th","en"}` on the way into the database, so no UI code has to
 * know the storage shape.
 */
export type PostInput = {
  id?: string;
  slug: string;
  format: PostFormat;
  categoryId: string;
  titleTh?: string;
  titleEn?: string;
  previewTh?: string;
  previewEn?: string;
  body: StoredBody;
  coverMediaId: string | null;
  authorId: string | null;
  publishAt: string | null;

  // format = video_interview
  coverVideoMediaId: string | null;
  videoUrl: string | null;
  intervieweeNameTh?: string;
  intervieweeNameEn?: string;
  intervieweeTitleTh?: string;
  intervieweeTitleEn?: string;

  // format = vlog
  externalUrl: string | null;
  likeCount: number | null;

  seoTitleTh?: string;
  seoTitleEn?: string;
  seoDescriptionTh?: string;
  seoDescriptionEn?: string;

  gallery: GalleryItem[];
  tagIds: string[];
};

export type GalleryItem = { mediaId: string; captionTh?: string; captionEn?: string };

/** What the editor asked for, which decides `status` and `publish_at`. */
export type SaveAction = "draft" | "publish" | "unpublish" | "archive";

/** Field name -> message. `_` carries anything that is not about one field. */
export type FieldErrors = Record<string, string>;

export type SaveResult = { ok: true; id: string } | { ok: false; errors: FieldErrors };
