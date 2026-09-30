import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/content";
import { PostArticle } from "@/components/content/PostArticle";
import { ViewBeacon } from "@/components/content/ViewBeacon";

/**
 * Figma 170:9276 "Details" — an article.
 *
 * Centred title and meta, the cover in the Figma cover shape, the stored body,
 * the gallery carousel, the hashtags and the byline; the share rail sits in the
 * right margin on desktop. Everything on the page is content: change it in the
 * back office and this changes.
 */

// The site shows what is published *now*; nothing here is prerendered.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/discover/[section]/[slug]">): Promise<Metadata> {
  const { section, slug } = await params;
  const post = await getPost(section, slug);
  if (!post) return {};
  // The canonical URL uses the post's own section, whatever section the link
  // that brought the reader here named.
  const url = `/discover/${post.section.slug}/${post.slug}`;
  const description = post.seo.description ?? undefined;
  const images = [{ url: post.cover.src, alt: post.cover.alt }];
  return {
    title: post.seo.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.seo.title,
      description,
      publishedTime: post.publishedAt,
      images,
    },
    twitter: { card: "summary_large_image", title: post.seo.title, description, images },
  };
}

export default async function PostPage({
  params,
}: PageProps<"/discover/[section]/[slug]">) {
  const { section, slug } = await params;
  const post = await getPost(section, slug);
  if (!post) notFound();

  return (
    <>
      <ViewBeacon slug={post.slug} />
      <PostArticle post={post} />
    </>
  );
}
