import type { ReactNode } from "react";

/** Figma: section header — heading_xl title + description_strong subtitle. */
export function SectionHeading({
  title,
  description,
  align = "center",
  action,
  className = "",
}: {
  title: string;
  description?: string;
  align?: "center" | "start";
  action?: ReactNode;
  className?: string;
}) {
  if (align === "start") {
    return (
      <div className={`flex flex-wrap items-center justify-between gap-4 ${className}`}>
        <h2 className="type-heading-xl">{title}</h2>
        {action}
      </div>
    );
  }
  return (
    <div className={`flex flex-col items-center gap-(--space-2) text-center ${className}`}>
      <h2 className="type-heading-xl">{title}</h2>
      {description && <p className="type-description-strong text-balance">{description}</p>}
    </div>
  );
}
