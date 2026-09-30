"use client";

import type { Card } from "@odyssey/contract";
import { cardToProject } from "@/lib/content/from-bff";
import type { Project } from "@/lib/content/types";
import { LoadMore, useInfinitePages } from "@/components/page/useInfinitePages";
import { ProjectShowcase } from "./ProjectShowcase";

/** The Innovation Projects list, nine at a time; the zigzag carries on across pages. */
const pickProjects = (page: { cards: unknown[] }) =>
  (page.cards as Card[]).map(cardToProject).filter((project): project is Project => project !== null);
const projectKey = (project: Project) => project.slug;

export function InfiniteProjectShowcase({
  section,
  page,
  totalPages,
  projects,
}: {
  section: string;
  page: number;
  totalPages: number;
  projects: Project[];
}) {
  const list = useInfinitePages({
    section,
    chip: null,
    page,
    totalPages,
    initial: projects,
    pick: pickProjects,
    keyOf: projectKey,
  });
  return (
    <>
      <ProjectShowcase projects={list.items} />
      <LoadMore loadMore={list.loadMore} state={list.state} done={list.done} />
    </>
  );
}
