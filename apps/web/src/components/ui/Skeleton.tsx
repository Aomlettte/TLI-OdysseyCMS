import type { CSSProperties } from "react";

/**
 * The design-token skeleton (ds/components/skeleton.css): a block in the
 * skeleton fill with the token gradient sweeping across it. Size and shape
 * come from `className`; the loading.tsx files compose these into the shape
 * of the page that is on its way, so the layout does not jump when it lands.
 */
export function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden
      className={`ds-skeleton block ${className}`}
      style={style}
    />
  );
}

/** One PostCard: a 3:2 picture, two lines of title and a short meta line. */
export function CardSkeleton() {
  return (
    <div className="flex flex-col gap-(--space-16)">
      <Skeleton className="aspect-[3/2] w-full rounded-m" />
      <div className="flex flex-col gap-(--space-8)">
        <Skeleton className="h-6 w-11/12 rounded-s" />
        <Skeleton className="h-6 w-2/3 rounded-s" />
        <Skeleton className="mt-(--space-4) h-4 w-1/3 rounded-s" />
      </div>
    </div>
  );
}

/** A row of cards, as PostGrid lays them out. */
export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-(--space-32) sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

/** The grey strip at the top of a sub page (SubPageHeader): its breadcrumb. */
export function SubHeaderSkeleton() {
  return (
    <div className="bg-[#e4e9ec]">
      <div className="container-page py-(--space-24)">
        <Skeleton className="h-5 w-64 rounded-s" />
      </div>
    </div>
  );
}
