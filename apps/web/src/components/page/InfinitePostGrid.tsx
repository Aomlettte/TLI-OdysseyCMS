"use client";

import type { Post } from "@/lib/content/types";
import { PostGrid } from "./PostGrid";
import { LoadMore, useInfinitePages } from "./useInfinitePages";

/** The section grid, nine at a time, the next nine as you scroll (useInfinitePages). */
const pickPosts = (page: { posts: unknown[] }) => page.posts as Post[];
const postKey = (post: Post) => post.slug;

export function InfinitePostGrid({
  section,
  chip,
  page,
  totalPages,
  posts,
}: {
  section: string;
  chip: string | null;
  page: number;
  totalPages: number;
  posts: Post[];
}) {
  const list = useInfinitePages({ section, chip, page, totalPages, initial: posts, pick: pickPosts, keyOf: postKey });
  return (
    <>
      <PostGrid posts={list.items} />
      <LoadMore loadMore={list.loadMore} state={list.state} done={list.done} />
    </>
  );
}
