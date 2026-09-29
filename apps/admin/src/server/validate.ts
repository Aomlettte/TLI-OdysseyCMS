import "server-only";
import { StoredBody } from "@odyssey/contract";
import type { FieldErrors, PostInput } from "./types";
import type { CategoryOption } from "./taxonomy";
import { fromLocalInput } from "./time";

/**
 * The publish rules, checked before the database sees them.
 *
 * Every rule here already exists as a CHECK constraint or a trigger in
 * schema.sql — that is the real guarantee and it stays. But a raw
 * `post_published_has_cover` violation in a form is unusable, so the same rules
 * are restated as messages tied to the field that is wrong. If one of these
 * ever disagrees with the schema, the schema is right.
 */

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const HTTPS = /^https:\/\//;

/** Rules that apply whatever the editor pressed — a draft may be incomplete. */
export function validateInput(input: PostInput, categories: CategoryOption[]): FieldErrors {
  const errors: FieldErrors = {};

  if (!SLUG.test(input.slug)) {
    errors["slug"] = "slug ใช้ได้เฉพาะ a-z 0-9 และ - เช่น ai-adventurist-2026";
  } else if (input.slug.length > 120) {
    errors["slug"] = "slug ยาวเกิน 120 ตัวอักษร";
  }

  const category = categories.find((option) => option.id === input.categoryId);
  if (!category) {
    // The picker only offers leaves (B1), so this means a stale form.
    errors["categoryId"] = "ต้องเลือกหมวด (เลือกได้เฉพาะหมวดย่อยที่รับโพสต์ได้)";
  } else if (!category.allowedFormats.includes(input.format)) {
    errors["format"] = `หมวด "${category.label}" ไม่รับ format ${input.format}`;
  }

  // Shape of the body, so the database's is_localized_blocks() never rejects it.
  const body = StoredBody.safeParse(input.body);
  if (!body.success) {
    const issue = body.error.issues[0];
    errors["body"] = `เนื้อหาไม่ถูกต้อง: ${issue ? issue.path.join(".") || issue.message : "ไม่ทราบสาเหตุ"}`;
  }

  if (input.publishAt && !fromLocalInput(input.publishAt)) {
    errors["publishAt"] = "รูปแบบวันที่ไม่ถูกต้อง";
  }

  if (input.videoUrl && !HTTPS.test(input.videoUrl)) errors["videoUrl"] = "ต้องขึ้นต้นด้วย https://";
  if (input.externalUrl && !HTTPS.test(input.externalUrl)) {
    errors["externalUrl"] = "ต้องขึ้นต้นด้วย https://";
  }
  if (input.likeCount !== null && input.likeCount < 0) errors["likeCount"] = "ต้องไม่ติดลบ";

  // Fields that belong to another format. The CHECK constraints refuse these
  // even for a draft, so catch them here rather than at save time.
  if (input.format === "article" && (input.videoUrl || input.externalUrl || input.likeCount !== null)) {
    errors["format"] = "article ต้องไม่มี video URL / TikTok URL / like count";
  }
  if (input.format === "video_interview" && (input.externalUrl || input.likeCount !== null)) {
    errors["format"] = "video_interview ต้องไม่มี TikTok URL หรือ like count";
  }
  if (input.format === "vlog") {
    const hasBody = (input.body.th?.length ?? 0) > 0 || (input.body.en?.length ?? 0) > 0;
    if (hasBody || input.videoUrl || input.intervieweeNameTh || input.intervieweeNameEn) {
      errors["format"] = "vlog ต้องไม่มีเนื้อหา body, video URL หรือชื่อผู้ให้สัมภาษณ์";
    }
  }

  return errors;
}

/** The extra rules that only bite when a post goes live. */
export function validateForPublish(input: PostInput): FieldErrors {
  const errors: FieldErrors = {};

  if (!input.publishAt) errors["publishAt"] = "ต้องระบุวันเผยแพร่";
  if (!input.coverMediaId) errors["coverMediaId"] = "ต้องเลือกรูปปก";

  // vlog cards show the picture, not a headline, so a title is optional there.
  if (input.format !== "vlog" && !input.titleTh?.trim()) {
    errors["titleTh"] = "ต้องมีหัวข้อภาษาไทย";
  }

  if (input.format === "video_interview") {
    if (!input.videoUrl) errors["videoUrl"] = "video_interview ต้องมีลิงก์วิดีโอ";
    if (!input.intervieweeNameTh?.trim()) {
      errors["intervieweeNameTh"] = "ต้องมีชื่อผู้ให้สัมภาษณ์ (ภาษาไทย)";
    }
  }

  if (input.format === "vlog" && !input.externalUrl) {
    errors["externalUrl"] = "vlog ต้องมีลิงก์ TikTok";
  }

  return errors;
}
