/**
 * What editors read instead of the stored enum values.
 * `post_format` is article | video_interview | vlog in the schema; the words
 * below are presentation only and never written back.
 */
export const FORMAT_LABEL: Record<string, string> = {
  article: "บทความ",
  video_interview: "วิดีโอสัมภาษณ์",
  vlog: "Vlog",
};

export const formatLabel = (format: string) => FORMAT_LABEL[format] ?? format.replace(/_/g, " ");
