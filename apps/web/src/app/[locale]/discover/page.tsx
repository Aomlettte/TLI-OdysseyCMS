import type { Metadata } from "next";
import { getDiscoverPage } from "@/lib/content";
import { toLocale } from "@/i18n";
import { PageHeader } from "@/components/layout/PageHeader";
import { KnowledgeSection } from "@/components/discover/KnowledgeSection";
import { NewsSection } from "@/components/discover/NewsSection";
import { StorySection } from "@/components/discover/StorySection";
import { VlogSection } from "@/components/discover/VlogSection";
import { WebtoonSection } from "@/components/discover/WebtoonSection";

export const metadata: Metadata = {
  title: "Discover",
  description: "Advancing innovation — powered by every step we take together.",
};

export default async function DiscoverPage({ params }: PageProps<"/[locale]/discover">) {
  const page = await getDiscoverPage(toLocale((await params).locale));

  return (
    <>
      <PageHeader page="discover" />
      <NewsSection news={page.news} />
      <VlogSection vlog={page.vlog} />
      <StorySection story={page.story} />
      <KnowledgeSection knowledge={page.knowledge} />
      <WebtoonSection webtoon={page.webtoon} />
    </>
  );
}
