import { CardGridSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { LoadingStatus } from "@/components/ui/LoadingStatus";

/**
 * Shown the moment a link is followed, while the next page loads: the header
 * and footer stay (they are the layout) and the page area shows a skeleton
 * from the design tokens in the shape most pages share — a banner, a section
 * heading and a grid of cards. Listings and articles have their own
 * (discover/[section]/loading.tsx, …/[slug]/loading.tsx).
 */
export default function Loading() {
  return (
    <LoadingStatus>
      <Skeleton className="h-[280px] w-full sm:h-[420px]" />
      <div className="container-page flex flex-col items-center gap-(--space-32) py-(--space-48) lg:py-(--space-72)">
        <div className="flex w-full flex-col items-center gap-(--space-8)">
          <Skeleton className="h-9 w-2/3 max-w-[360px] rounded-s" />
          <Skeleton className="h-5 w-5/6 max-w-[560px] rounded-s" />
        </div>
        <div className="w-full">
          <CardGridSkeleton count={3} />
        </div>
      </div>
    </LoadingStatus>
  );
}
