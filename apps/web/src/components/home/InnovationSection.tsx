import type { HomePage } from "@/lib/content";
import { ProjectCard } from "@/components/content/ProjectCard";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  ScrollReveal,
  Stagger,
  StaggerItem,
} from "@/components/motion/ScrollReveal";

/** Figma: Content Inno projects section — 3 cards; stacked top to bottom on a phone. */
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
              <ButtonLink href="/innovation" variant="outline" arrow compact>
                See More
              </ButtonLink>
            }
          />
        </ScrollReveal>
        <Stagger
          as="ul"
          className="grid gap-(--space-24) sm:grid-cols-2 sm:gap-(--space-32) lg:grid-cols-3"
        >
          {innovation.projects.map((project) => (
            <StaggerItem
              as="li"
              key={project.slug}
            >
              <ProjectCard project={project} />
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
