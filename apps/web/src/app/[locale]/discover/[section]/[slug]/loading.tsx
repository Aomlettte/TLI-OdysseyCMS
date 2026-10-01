import { Skeleton, SubHeaderSkeleton } from "@/components/ui/Skeleton";
import { LoadingStatus } from "@/components/ui/LoadingStatus";

/**
 * An article on its way, drawn with the design-token skeleton in the shape of
 * the post page: the breadcrumb strip, the centred title and date line, the
 * cover picture, then paragraphs of body text.
 */
export default function Loading() {
  return (
    <LoadingStatus>
      <SubHeaderSkeleton />
      <div className="container-page py-(--space-48) lg:py-(--space-72)">
        <div className="mx-auto flex max-w-[1058px] flex-col items-center gap-(--space-32)">
          <div className="flex w-full flex-col items-center gap-(--space-8)">
            <Skeleton className="h-10 w-4/5 max-w-[720px] rounded-s" />
            <Skeleton className="h-10 w-1/2 max-w-[440px] rounded-s" />
            <Skeleton className="mt-(--space-8) h-4 w-48 rounded-s" />
          </div>
          <Skeleton className="aspect-[1058/704] w-full" />
          <div className="flex w-full max-w-[840px] flex-col gap-(--space-12)">
            {[
              "w-full",
              "w-full",
              "w-11/12",
              "w-full",
              "w-3/4",
              "w-full",
              "w-5/6",
            ].map((width, i) => (
              <Skeleton key={i} className={`h-5 rounded-s ${width}`} />
            ))}
          </div>
        </div>
      </div>
    </LoadingStatus>
  );
}
