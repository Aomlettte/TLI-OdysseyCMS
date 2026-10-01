import { DiscoverSection } from "@/components/home/DiscoverSection";
import { HeroBanner } from "@/components/home/HeroBanner";
import { InnovationSection } from "@/components/home/InnovationSection";
import { PillarsSection } from "@/components/home/PillarsSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { getHomePage } from "@/lib/content";
import { toLocale } from "@/i18n";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const page = await getHomePage(toLocale((await params).locale));

  return (
    <>
      <HeroBanner hero={page.hero} />
      <PillarsSection pillars={page.pillars} />
      <DiscoverSection discover={page.discover} />
      <InnovationSection innovation={page.innovation} />
      <TestimonialsSection testimonials={page.testimonials} journey={page.journey} />
    </>
  );
}
