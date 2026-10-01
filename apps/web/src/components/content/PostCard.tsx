import Image from "next/image";
import Link from "next/link";
import { categoryLabel, formatDate, postHref } from "@/lib/content/categories";
import type { Post } from "@/lib/content/types";
import { cutCornerPolygon } from "@/lib/cut-corner";
import { T } from "@/i18n/LocaleProvider";

/**
 * Figma: Blog Post (image + Blog Post Text Container).
 * The cut bottom-right corner is a CSS clip-path, so any image uploaded to
 * the CMS gets the same shape — editors never have to pre-crop.
 */
export function PostCard({
  post,
  size = "compact",
  sizes,
  priority = false,
  meta = "full",
  shape = "cut",
}: {
  post: Post;
  size?: "featured" | "compact";
  sizes: string;
  priority?: boolean;
  /** "date" drops the category label (Figma: Discover page cards). */
  meta?: "full" | "date";
  /**
   * "cut": the diagonal bottom-right corner (listing pages, Home, Related).
   * "rounded": 24px on all four corners (Figma 601:13387, the Discover page).
   */
  shape?: "cut" | "rounded";
}) {
  const featured = size === "featured";
  // Figma cover shape: diagonal cut at the bottom-right, all corners rounded 24px.
  const clipPath = cutCornerPolygon(featured ? "var(--card-cut-l)" : "var(--card-cut-s)");

  const href = postHref(post);
  const external = /^https?:\/\//.test(href);
  return (
    <article className="group relative flex flex-col gap-(--space-16)">
      <div
        className={`relative aspect-[3/2] w-full bg-surface-subtle ${shape === "rounded" ? "overflow-hidden rounded-m" : ""}`}
        style={shape === "cut" ? { clipPath } : undefined}
      >
        <Image
          src={post.cover.src}
          alt={post.cover.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          style={{ objectPosition: post.cover.focus }}
        />
        {post.isClip && (
          /* Figma 581:10137 — the play disc, centred, ~12.4% of the card width
             (37px on the 295px card). Decorative: the title says it is a clip. */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src="/images/discover/play-button.svg"
            alt=""
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 w-[12.4%] min-w-8 -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 group-hover:scale-110"
          />
        )}
      </div>

      <div className={`flex flex-col gap-(--space-8) ${featured ? "max-w-[840px]" : ""}`}>
        <PostMeta post={post} variant={meta} />
        <div className="flex flex-col gap-(--space-4)">
          <h3 className="type-heading-m line-clamp-2 text-fg">
            {/* A webtoon episode (or a vlog's TikTok) lives on another site: new tab. */}
            <Link
              href={href}
              className="after:absolute after:inset-0 hover:text-accent"
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {post.isClip && <span className="sr-only"><T k="video" /></span>}
              {post.title}
              {external && <span className="sr-only"><T k="newTab" /></span>}
            </Link>
          </h3>
          <p className="type-body-m line-clamp-2 text-fg-muted">{post.excerpt}</p>
        </div>
      </div>
    </article>
  );
}

export function PostMeta({ post, variant = "full" }: { post: Post; variant?: "full" | "date" }) {
  return (
    <p className="type-body-s flex items-center gap-(--space-12) text-fg-subtle">
      {variant === "full" && (
        <>
          <span>{post.label ?? categoryLabel(post.category)}</span>
          <span aria-hidden className="h-5 w-px bg-fg-subtle" />
        </>
      )}
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
    </p>
  );
}
