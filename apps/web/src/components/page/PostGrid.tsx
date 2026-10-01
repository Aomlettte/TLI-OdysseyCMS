import type { Post } from "@/lib/content";
import { PostCard } from "@/components/content/PostCard";

export function PostGrid({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return <p className="type-body-m text-fg-muted">ยังไม่มีเนื้อหาในหมวดนี้</p>;
  }
  return (
    <ul data-reveal-group className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.slug}>
          <PostCard post={post} sizes="(min-width: 1024px) 404px, (min-width: 640px) 50vw, 100vw" />
        </li>
      ))}
    </ul>
  );
}
