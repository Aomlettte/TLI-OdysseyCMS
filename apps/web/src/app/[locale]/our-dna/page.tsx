import type { Metadata } from "next";
import { getDnaPage } from "@/lib/content";
import { DnaBrand, DnaHero, DnaMission, DnaTeam, DnaVision } from "@/components/dna/DnaSections";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Our DNA",
  description: "The mindset that shapes how we think, create, and grow.",
};

export default async function OurDnaPage() {
  const page = await getDnaPage();

  return (
    <>
      <PageHeader page="ourDna" />
      <DnaHero hero={page.hero} />
      <DnaVision vision={page.vision} />
      <DnaMission mission={page.mission} />
      <DnaBrand brand={page.brand} />
      <DnaTeam team={page.team} />
    </>
  );
}
