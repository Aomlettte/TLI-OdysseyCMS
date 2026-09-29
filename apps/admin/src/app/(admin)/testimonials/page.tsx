import { TestimonialEditor } from "@/components/TestimonialEditor";
import { requireUser } from "@/server/auth";
import { getMediaByIds, listMedia } from "@/server/media";
import { listTestimonials } from "@/server/testimonials";

export const dynamic = "force-dynamic";

export default async function TestimonialsPage() {
  await requireUser();
  const items = await listTestimonials();

  const used = items.map((item) => item.photoMediaId).filter((id): id is string => id !== null);
  const [inUse, recent] = await Promise.all([getMediaByIds(used), listMedia()]);
  const media = [...inUse, ...recent.filter((item) => !used.includes(item.id))].slice(0, 60);

  return <TestimonialEditor items={items} media={media} />;
}
