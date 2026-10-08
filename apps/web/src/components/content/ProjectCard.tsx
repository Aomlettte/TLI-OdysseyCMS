import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/content";

/**
 * Figma 197:11710 — innovation project card: 404x606, radius 24, the photo
 * placed by Figma's CROP fill (see Project.crop), a blue-to-black scrim, then
 * title + summary.
 */
export function ProjectCard({ project }: { project: Project }) {
  const { crop } = project;
  return (
    <article id={project.slug} className="group relative isolate scroll-mt-[calc(var(--layout-nav-height)+16px)] flex aspect-[2/3] flex-col justify-end overflow-hidden rounded-m bg-surface-inverse p-(--space-24) text-fg-invert">
      <Image
        src={project.cover.src}
        alt={project.cover.alt}
        {...(crop ? { width: project.cover.width, height: project.cover.height } : { fill: true })}
        sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 85vw"
        quality={90}
        className={`-z-10 transition-transform duration-700 ease-out group-hover:scale-105 ${
          crop ? "absolute max-w-none" : "object-cover"
        }`}
        style={
          crop
            ? { width: `${crop.width}%`, height: `${crop.height}%`, left: `${crop.left}%`, top: `${crop.top}%` }
            : { objectPosition: project.cover.focus }
        }
      />
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: "var(--odyssey-gradient-card-scrim)" }} />
      <h3 className="type-heading-2xl">
        <Link href={project.href ?? `/innovation#${project.slug}`} className="after:absolute after:inset-0">
          {project.name}
        </Link>
      </h3>
      <p className="type-body-m line-clamp-2">{project.summary}</p>
    </article>
  );
}
