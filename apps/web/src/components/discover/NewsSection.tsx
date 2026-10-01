import type { DiscoverPage } from "@/lib/content";
import { PostCard } from "@/components/content/PostCard";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Figma 218:13346 — "News & Update": one featured post + two stacked cards. */
export function NewsSection({ news }: { news: DiscoverPage["news"] }) {
  const [featured, ...rest] = news.posts;
  if (!featured) return null;

  return (
    <section className="bg-surface text-fg">
      <div className="container-page section-y flex flex-col gap-(--space-32)">
        <SectionHeading
          align="start"
          title={news.title}
          action={
            <ButtonLink href={news.href} variant="outline" arrow compact>
              See More
            </ButtonLink>
          }
        />
        <div data-reveal-group className="grid gap-(--space-32) lg:grid-cols-[949fr_295fr]">
          <PostCard
            post={featured}
            size="featured"
            meta="date"
            priority
            sizes="(min-width: 1024px) 949px, 100vw"
          />
          <div className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-1 lg:content-start">
            {rest.slice(0, 2).map((post) => (
              <PostCard
                key={post.slug}
                post={post}
                meta="date"
                sizes="(min-width: 1024px) 295px, (min-width: 640px) 50vw, 100vw"
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
