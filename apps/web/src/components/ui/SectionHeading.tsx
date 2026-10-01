import type { ReactNode } from "react";

/** Figma: section header — heading_xl title + description_strong subtitle. */
export function SectionHeading({
  title,
  description,
  align = "center",
  action,
  className = "",
  reveal = true,
}: {
  title: string;
  description?: string;
  align?: "center" | "start";
  action?: ReactNode;
  className?: string;
  /** Rise into place on scroll (RevealObserver); off where a motion wrapper already does it. */
  reveal?: boolean;
}) {
  if (align === "start") {
    return (
      <div data-reveal={reveal || undefined} className={`flex flex-wrap items-center justify-between gap-4 ${className}`}>
        <h2 className="type-heading-xl">{title}</h2>
        {action}
      </div>
    );
  }
  return (
    <div data-reveal={reveal || undefined} className={`flex flex-col items-center gap-(--space-2) text-center ${className}`}>
      <h2 className="type-heading-xl">{title}</h2>
      {description && <p className="type-description-strong text-balance">{description}</p>}
    </div>
  );
}
