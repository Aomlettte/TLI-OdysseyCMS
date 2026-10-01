import type { DiscoverPage } from "@/lib/content";
import { PostCard } from "@/components/content/PostCard";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Figma 135:10202 "Knowledge" — three cards in a row. */
export function KnowledgeSection({ knowledge }: { knowledge: DiscoverPage["knowledge"] }) {
  return (
    <section className="bg-surface text-fg">
      <div className="container-page section-y flex flex-col gap-(--space-32)">
        <SectionHeading
          align="start"
          title={knowledge.title}
          action={
            <ButtonLink href={knowledge.href} variant="outline" arrow compact>
              See More
            </ButtonLink>
          }
        />
        <ul data-reveal-group className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-3">
          {knowledge.posts.map((post) => (
            <li key={post.slug}>
              <PostCard
                post={post}
                meta="date"
                shape="rounded"
                sizes="(min-width: 1024px) 404px, (min-width: 640px) 50vw, 100vw"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
