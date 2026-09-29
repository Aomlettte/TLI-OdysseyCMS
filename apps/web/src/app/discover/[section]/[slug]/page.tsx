import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, getPost, type PostFull } from "@/lib/content";
import { cutCornerPolygon } from "@/lib/cut-corner";
import { PostBody } from "@/components/content/PostBody";
import { PostCard } from "@/components/content/PostCard";
import { PostGallery } from "@/components/content/PostGallery";
import { ShareRail } from "@/components/content/ShareRail";
import { VideoPlayer } from "@/components/content/VideoPlayer";
import { ViewBeacon } from "@/components/content/ViewBeacon";
import { SubPageHeader } from "@/components/layout/SubPageHeader";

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
      <SubPageHeader
        trail={[
          { label: "Discover", href: "/discover" },
          { label: post.section.name, href: `/discover/${post.section.slug}` },
          { label: post.title },
        ]}
      />

      {post.format === "video_interview" && post.videoUrl ? (
        <InterviewArticle post={post} videoUrl={post.videoUrl} />
      ) : (
        <article className="bg-surface text-fg">
          <div className="container-page py-(--space-72)">
            {/* The rail is a sibling of the column so it can sit in the margin
              without the text having to make room for it. */}
            <div className="relative mx-auto flex max-w-[1058px] flex-col items-center gap-(--space-32)">
              <header className="flex flex-col items-center gap-(--space-4) text-center">
                <h1 className="type-heading-xl text-fg">{post.title}</h1>
                <p className="type-body-s flex items-center gap-(--space-12) text-fg-subtle">
                  <span>{post.label}</span>
                  <span aria-hidden className="h-5 w-px bg-fg-subtle/40" />
                  <time dateTime={post.publishedAt}>
                    {formatDate(post.publishedAt)}
                  </time>
                </p>
              </header>

              <div
                className="relative aspect-[1058/704] w-full bg-surface-subtle"
                style={{
                  clipPath: cutCornerPolygon("var(--card-cut-l, 64px)"),
                }}
              >
                <Image
                  src={post.cover.src}
                  alt={post.cover.alt}
                  fill
                  priority
                  sizes="(min-width: 1140px) 1058px, 100vw"
                  className="object-cover"
                />
              </div>

              <div className="w-full">
                <PostBody blocks={post.body} />
              </div>

              {post.gallery.length > 0 && (
                <div className="w-full">
                  <PostGallery items={post.gallery} />
                </div>
              )}

              <div className="flex w-full flex-col gap-(--space-8)">
                {post.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-(--space-16) py-(--space-24)">
                    <h2 className="type-heading-m text-fg-muted">Tag :</h2>
                    {post.tags.map((tag) => (
                      <Link
                        key={tag.slug}
                        href={`/tags/${tag.slug}`}
                        className="text-[16px] leading-none text-link hover:text-link-hover hover:underline active:text-link-press"
                      >
                        #{tag.name}
                      </Link>
                    ))}
                  </div>
                )}

                {post.author && (
                  <div className="flex items-center gap-(--space-24) border-t border-[#d1d9dd] py-(--space-24)">
                    {post.author.avatar && (
                      <Image
                        src={post.author.avatar.src}
                        alt={post.author.avatar.alt}
                        width={96}
                        height={96}
                        className="size-[96px] shrink-0 rounded-full object-cover"
                      />
                    )}
                    <div className="flex flex-col gap-(--space-2)">
                      <p className="type-heading-s text-fg">AUTHOR</p>
                      <p className="type-body-l text-fg">{post.author.name}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="w-full lg:absolute lg:top-[110px] lg:left-full lg:ml-(--space-24) lg:w-auto">
                <div className="lg:sticky lg:top-(--space-96)">
                  <ShareRail title={post.title} viewCount={post.viewCount} />
                </div>
              </div>
            </div>
          </div>
        </article>
      )}

      {post.related.length > 0 && (
        <section className="bg-surface-subtle text-fg">
          <div className="container-page flex flex-col gap-(--space-32) py-(--space-72)">
            <h2 className="type-heading-xl text-fg">Related</h2>
            <ul className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-3">
              {post.related.slice(0, 3).map((item) => (
                <li key={`${item.category}/${item.slug}`}>
                  <PostCard
                    post={item}
                    meta="date"
                    sizes="(min-width: 1024px) 404px, (min-width: 640px) 50vw, 100vw"
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

/**
 * Figma 658:14779 "Executive interview" — the clip is the content: the chip as
 * the heading, the player across the container, then title and interviewee.
 */
function InterviewArticle({
  post,
  videoUrl,
}: {
  post: PostFull;
  videoUrl: string;
}) {
  return (
    <article className="bg-surface text-fg">
      <div className="container-page flex flex-col gap-(--space-32) py-(--space-48) lg:py-(--space-72)">
        <p className="type-heading-xl text-fg">{post.label}</p>

        <div className="flex flex-col gap-(--space-24)">
          <VideoPlayer
            videoUrl={videoUrl}
            title={post.title}
            cover={post.cover}
            priority
          />

          <header className="flex flex-col gap-(--space-8)">
            <h1 className="type-heading-l text-fg">{post.title}</h1>
            {post.interviewee && (
              <p className="type-label-m text-fg">
                {post.interviewee.name}
                {post.interviewee.title && (
                  <>
                    <br />({post.interviewee.title})
                  </>
                )}
              </p>
            )}
          </header>

          {post.body.length > 0 && (
            <div className="max-w-[1058px]">
              <PostBody blocks={post.body} />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
