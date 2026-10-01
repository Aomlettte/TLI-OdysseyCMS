import type { HomePage } from "@/lib/content";
import { PostCard } from "@/components/content/PostCard";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  ScrollReveal,
  Stagger,
  StaggerItem,
} from "@/components/motion/ScrollReveal";

/** Figma: Content discover section — 1 featured post + 2 compact posts. */
export function DiscoverSection({
  discover,
}: {
  discover: HomePage["discover"];
}) {
  const [featured, ...rest] = discover.posts;
  if (!featured) return null;

  return (
    <section className="bg-surface text-fg">
      <div className="container-page section-y flex flex-col gap-(--space-32)">
        <ScrollReveal>
          <SectionHeading
            reveal={false}
            title={discover.title}
            description={discover.description}
          />
        </ScrollReveal>

        <Stagger className="grid gap-(--space-32) lg:grid-cols-[949fr_295fr]">
          <StaggerItem>
            <PostCard
              post={featured}
              size="featured"
              sizes="(min-width: 1024px) 949px, 100vw"
            />
          </StaggerItem>
          <div className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-1 lg:content-start">
            {rest.slice(0, 2).map((post) => (
              <StaggerItem key={post.slug}>
                <PostCard
                  post={post}
                  sizes="(min-width: 1024px) 295px, (min-width: 640px) 50vw, 100vw"
                />
              </StaggerItem>
            ))}
          </div>
        </Stagger>

        <ScrollReveal className="self-end">
          <ButtonLink href="/discover" variant="outline" arrow>
            See More
          </ButtonLink>
        </ScrollReveal>
      </div>
    </section>
  );
}
