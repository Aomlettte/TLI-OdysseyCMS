import type { Metadata } from "next";
import { getBooBuddiesPage } from "@/lib/content";
import { dictionary, toLocale } from "@/i18n";
import { SubPageHeader } from "@/components/layout/SubPageHeader";
import { BooBuddies } from "@/components/webtoon/BooBuddies";

export async function generateMetadata({ params }: PageProps<"/[locale]/discover/knowledge/webtoon">): Promise<Metadata> {
  return {
    title: "Webtoon The Boo Buddies",
    description: dictionary(toLocale((await params).locale)).webtoonDescription,
  };
}


/** Figma 834:28665 — the Webtoon "See More" lands here. */
export default async function BooBuddiesPage({ params }: PageProps<"/[locale]/discover/knowledge/webtoon">) {
  const page = await getBooBuddiesPage(toLocale((await params).locale));
  return (
    <>
      <SubPageHeader trail={[{ label: "Discover", href: "/discover" }, { label: `Webtoon ${page.title}` }]} />
      <BooBuddies page={page} />
    </>
  );
}
