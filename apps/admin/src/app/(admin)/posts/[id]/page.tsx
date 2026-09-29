import { notFound } from "next/navigation";
import { PostForm } from "@/components/PostForm";
import { requireUser } from "@/server/auth";
import { getPostForEdit } from "@/server/posts";
import { loadFormData } from "../form-data";

export const dynamic = "force-dynamic";

export default async function EditPostPage({ params }: PageProps<"/posts/[id]">) {
  await requireUser();
  const { id } = await params;
  // Anything that is not a post id is a URL that does not exist — not a database error.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();

  const post = await getPostForEdit(id);
  if (!post) notFound();

  const data = await loadFormData(post);
  return <PostForm initial={post} {...data} />;
}
