import type { Metadata } from "next";
import Image from "next/image";
import { getInnovationPage, listProjects } from "@/lib/content";
import { toLocale } from "@/i18n";
import { InfiniteProjectShowcase } from "@/components/innovation/InfiniteProjectShowcase";
import { SECTIONS } from "@/lib/content/categories";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = { title: "Innovation Projects" };

export default async function InnovationPage({ params }: PageProps<"/[locale]/innovation">) {
  const locale = toLocale((await params).locale);
  const [list, page] = await Promise.all([listProjects(locale), getInnovationPage()]);
  const { showcase } = page;

  return (
    <>
      <PageHeader page="innovation" />

      {/*
        Figma 243:17324 — 295px statement band. The star field is stretched to
        the band (Figma uses a fill, not a cover crop) at 90% opacity.
      */}
      <section className="relative isolate flex min-h-[220px] items-center justify-center overflow-hidden bg-surface text-fg-invert lg:h-[295px]">
        <Image
          src={showcase.image.src}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-fill opacity-90"
        />
        <div className="container-page py-(--space-48)">
          {/* No text-balance: Figma fills each 740px line before wrapping. */}
          <p className="type-heading-xl mx-auto max-w-[740px] text-center">{showcase.statement}</p>
        </div>
      </section>

      <section className="bg-surface text-fg">
        <div className="container-page section-y">
          <InfiniteProjectShowcase
            section={SECTIONS.innovation}
            page={list.page}
            totalPages={list.totalPages}
            projects={list.projects}
          />
        </div>
      </section>
    </>
  );
}
