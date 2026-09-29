import { PostForm } from "@/components/PostForm";
import { requireUser } from "@/server/auth";
import { emptyPost, loadFormData } from "../form-data";

export const dynamic = "force-dynamic";

/**
 * `?section=<slug>` (the list page's "+ สร้างโพสต์" inside a section) starts
 * the post in that section's first category, with a format it allows.
 */
export default async function NewPostPage({ searchParams }: PageProps<"/posts/new">) {
  await requireUser();
  const { section } = await searchParams;
  const data = await loadFormData();
  const category =
    (typeof section === "string" &&
      data.categories.find((option) => data.sectionSlugByCategory[option.id] === section)) ||
    data.categories[0];
  const initial = emptyPost(category?.id ?? "");
  if (category && !category.allowedFormats.includes(initial.format)) {
    initial.format = category.allowedFormats[0] ?? initial.format;
  }
  return <PostForm initial={initial} {...data} />;
}
