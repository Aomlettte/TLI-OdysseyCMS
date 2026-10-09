import Image from "next/image";
import { formatDate, postHref } from "@/lib/content/categories";
import type { Project } from "@/lib/content/types";
import { cutCornerPolygon } from "@odyssey/ui";
import { ButtonLink } from "@/components/ui/Button";
import { T } from "@/i18n/LocaleProvider";

/**
 * Figma 170:9566 — the Innovation Projects list.
 *
 * Each project is one wide row: a photograph on one side, a dark card with the
 * write-up on the other, and the two sides swap every row. Which side a project
 * lands on is decided here by its position, not stored — an editor adds a
 * project in the back office and the zigzag continues on its own.
 */
export function ProjectShowcase({ projects }: { projects: Project[] }) {
  if (projects.length === 0) {
    return <p className="type-body-m text-fg-muted"><T k="noProjects" /></p>;
  }

  return (
    <ul data-reveal-group className="flex flex-col [container-type:inline-size] gap-(--space-48) lg:gap-(--space-96)">
      {projects.map((project, index) => (
        <li key={project.slug}>
          <ProjectRow project={project} flipped={index % 2 === 1} priority={index === 0} />
        </li>
      ))}
    </ul>
  );
}

function ProjectRow({
  project,
  flipped,
  priority,
}: {
  project: Project;
  flipped: boolean;
  priority: boolean;
}) {
  return (
    <article
      id={project.slug}
      // Figma: 840 photo + 8 gap + 428 card = the 1276 container, 559 tall.
      // The photo keeps the wide column whichever side it is on, so the ratio
      // has to travel with it — `order` alone would hand the wide column to the
      // card on every other row. Below `lg` the two stack and neither applies.
      // On `lg` the row, not the photo, holds the 1276:559 shape: its height is
      // at least 559/1276 of the list's width (cqw, the <ul> is the container)
      // and grows when the write-up needs more; the photo fills its column at
      // the row's height. A photo with its own aspect-ratio would take its
      // width from the stretched height and push past its column into the card.
      // minmax(0, …) keeps a long word in the card from widening its track.
      className={`group grid scroll-mt-[calc(var(--layout-nav-height)+16px)] gap-(--space-8) lg:grid-rows-[minmax(calc(100cqw*559/1276),auto)] lg:items-stretch ${
        flipped ? "lg:grid-cols-[minmax(0,428fr)_minmax(0,840fr)]" : "lg:grid-cols-[minmax(0,840fr)_minmax(0,428fr)]"
      }`}
    >
      <div
        className={`relative aspect-[840/559] overflow-hidden rounded-m bg-surface-inverse lg:aspect-auto ${
          flipped ? "lg:order-2" : "lg:order-1"
        }`}
      >
        <Image
          src={project.cover.src}
          alt={project.cover.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 840px, 100vw"
          quality={90}
          className="object-cover"
          style={{ objectPosition: project.cover.focus }}
        />
      </div>

      <div
        // The cut points away from the photo (Figma 188:10902); the button
        // takes the other bottom corner so it never runs into the diagonal.
        className={`relative isolate flex min-h-[320px] flex-col p-(--space-32) text-fg-invert [--inno-cut:var(--card-cut-s)] lg:p-(--space-48) lg:[--inno-cut:96px] ${
          flipped ? "lg:order-1" : "lg:order-2"
        }`}
        style={{ clipPath: cutCornerPolygon("var(--inno-cut)", flipped ? "bottom-left" : "bottom-right") }}
      >
        {/* Same wave artwork as the Vision section on the home page. */}
        <Image
          src="/images/sections/vision-bg.webp"
          alt=""
          aria-hidden
          fill
          sizes="(min-width: 1024px) 428px, 100vw"
          className="-z-10 object-cover"
        />

        <div className="flex flex-col gap-(--space-8)">
          <p className="type-body-s">
            <time dateTime={project.publishedAt}>{formatDate(project.publishedAt)}</time>
          </p>

          <h2 className="type-heading-2xl lg:text-[64px]">{project.name}</h2>

          <p className="type-label-l">{project.summary}</p>
        </div>

        {/* The one link on the card: a DS secondary button, invert (white) on
            the dark artwork. It sits on the edge away from the cut. */}
        <ButtonLink
          href={postHref({ ...project, category: "innovation-project" })}
          variant="outline"
          tone="invert"
          arrow
          aria-label={`See More: ${project.name}`}
          className={`mt-auto ${flipped ? "self-end" : "self-start"}`}
        >
          See More
        </ButtonLink>
      </div>
    </article>
  );
}
