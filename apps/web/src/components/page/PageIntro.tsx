import type { ReactNode } from "react";

/** Simple page header for inner pages (until each page gets its Figma design). */
export function PageIntro({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <section className="bg-surface text-fg">
      <div className="container-page section-y flex flex-col gap-(--space-16)">
        <h1 className="type-heading-2xl">{title}</h1>
        {description && <p className="type-body-l max-w-[60ch] text-fg-muted">{description}</p>}
        {children}
      </div>
    </section>
  );
}
