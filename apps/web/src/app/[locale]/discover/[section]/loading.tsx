import {
  CardGridSkeleton,
  Skeleton,
  SubHeaderSkeleton,
} from "@/components/ui/Skeleton";
import { LoadingStatus } from "@/components/ui/LoadingStatus";

/**
 * A section listing on its way (News & Update, Knowledge, Story, …), drawn
 * with the design-token skeleton in that page's shape: the breadcrumb strip,
 * the section's title and description, its chips, then the card grid.
 */
export default function Loading() {
  return (
    <LoadingStatus>
      <SubHeaderSkeleton />
      <div className="container-page flex flex-col gap-(--space-32) py-(--space-48) lg:py-(--space-72)">
        <div className="flex flex-col gap-(--space-8)">
          <Skeleton className="h-10 w-1/2 max-w-[320px] rounded-s" />
          <Skeleton className="h-5 w-5/6 max-w-[640px] rounded-s" />
        </div>
        <div className="flex flex-wrap gap-(--space-8)">
          {[88, 120, 104, 136].map((width) => (
            <Skeleton
              key={width}
              className="h-10 rounded-circle"
              style={{ width }}
            />
          ))}
        </div>
        <CardGridSkeleton count={6} />
      </div>
    </LoadingStatus>
  );
}
