import type { HomePage } from "@/lib/content";
import { ProjectCard } from "@/components/content/ProjectCard";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  ScrollReveal,
  Stagger,
  StaggerItem,
} from "@/components/motion/ScrollReveal";

/** Figma: Content Inno projects section — 3 cards; swipeable row on mobile. */
export function InnovationSection({
  innovation,
}: {
  innovation: HomePage["innovation"];
}) {
  return (
    <section className="bg-surface-subtle text-fg">
      <div className="container-page section-y flex flex-col gap-(--space-42)">
        <ScrollReveal>
          <SectionHeading
            align="start"
            title={innovation.title}
            action={
              <ButtonLink href="/innovation" variant="outline" arrow>
                See More
              </ButtonLink>
            }
          />
        </ScrollReveal>
        <Stagger
          as="ul"
          className="scrollbar-none -mx-(--layout-page-padding) flex snap-x snap-mandatory gap-(--space-32) overflow-x-auto px-(--layout-page-padding) scroll-px-(--layout-page-padding) sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3"
        >
          {innovation.projects.map((project) => (
            <StaggerItem
              as="li"
              key={project.slug}
              className="w-[80%] shrink-0 snap-start sm:w-auto"
            >
              <ProjectCard project={project} />
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
