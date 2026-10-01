import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/content/categories";
import type { PostFull } from "@/lib/content/types";
import { cutCornerPolygon } from "@/lib/cut-corner";
import { PostBody } from "@/components/content/PostBody";
import { PostCard } from "@/components/content/PostCard";
import { PostGallery } from "@/components/content/PostGallery";
import { ShareRail } from "@/components/content/ShareRail";
import { VideoPlayer } from "@/components/content/VideoPlayer";
import { SubPageHeader } from "@/components/layout/SubPageHeader";

/**
 * Figma 170:9276 "Details" — everything below the site header for one post.
 *
 * The detail page renders it, and so does /preview, which is how the back
 * office shows a draft exactly as it will look: one component, so the preview
 * cannot drift from the page. Keep it free of server-only code for that reason.
 */
/**
 * Sections with a page of their own in the site menu lead back there, not to
 * their Discover listing — the reader came from Portfolios, not from Discover.
 */
const OWN_PAGE: Record<string, { label: string; href: string }[]> = {
  portfolio: [{ label: "Portfolios", href: "/portfolios" }],
  "innovation-project": [{ label: "Innovation Projects", href: "/innovation" }],
};
const discoverTrail = (section: PostFull["section"]) => [
  { label: "Discover", href: "/discover" },
  { label: section.name, href: `/discover/${section.slug}` },
];

export function PostArticle({ post }: { post: PostFull }) {
  return (
    <>
      <SubPageHeader
        trail={[...(OWN_PAGE[post.section.slug] ?? discoverTrail(post.section)), { label: post.title }]}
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
            <ul data-reveal-group className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-3">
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
