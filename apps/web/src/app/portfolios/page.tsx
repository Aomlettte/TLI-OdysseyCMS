import type { Metadata } from "next";
import { getPortfolioPage } from "@/lib/content";
import { PageHeader } from "@/components/layout/PageHeader";
import { FrameworkSection, PortfolioGrid } from "@/components/portfolio/PortfolioSections";

export const metadata: Metadata = {
  title: "Portfolios",
  description: "A collection of projects, ideas, and innovations that make a difference.",
};

/** Figma 591:10155. Grid: posts in the `portfolio` section; framework copy: src/lib/content/portfolio-data.ts */
export default async function PortfoliosPage() {
  const page = await getPortfolioPage();

  return (
    <>
      <PageHeader page="portfolios" />
      <FrameworkSection framework={page.framework} />
      <PortfolioGrid projects={page.projects} page={page.page} totalPages={page.totalPages} />
    </>
  );
}
