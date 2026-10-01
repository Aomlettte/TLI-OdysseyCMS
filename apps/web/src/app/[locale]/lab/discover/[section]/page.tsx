import Link from "next/link";
import { api } from "@/lab/api";
import { CardList } from "@/lab/CardList";

export const dynamic = "force-dynamic";

/** Section listing: chips filter, 9 per page (queries.sql Q2 + Q3). */
export default async function LabSection({ params, searchParams }: PageProps<"/[locale]/lab/discover/[section]">) {
  const { section } = await params;
  const { chip, page: pageParam, locale } = await searchParams;

  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const page = await api.section(section, {
    chip: one(chip),
    page: one(pageParam),
    locale: one(locale),
  });

  const href = (next: { chip?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (next.chip) query.set("chip", next.chip);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    const suffix = query.toString();
    return `/lab/discover/${section}${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <main>
      <h1>{page.section.name}</h1>
      {page.section.description && <p>{page.section.description}</p>}

      {page.chips.length > 0 && (
        <p>
          <Link href={href({})}>{page.activeChip ? "All" : <strong>All</strong>}</Link>
          {page.chips.map((c) => (
            <span key={c.slug}>
              {" · "}
              <Link href={href({ chip: c.slug })}>
                {page.activeChip === c.slug ? <strong>{c.name}</strong> : c.name}
              </Link>
            </span>
          ))}
        </p>
      )}

      <p>
        <small>
          {page.total} posts · page {page.page} of {Math.max(page.totalPages, 1)}
        </small>
      </p>
      <CardList cards={page.cards} />

      <p>
        {page.page > 1 && (
          <Link href={href({ chip: page.activeChip ?? undefined, page: page.page - 1 })}>← previous</Link>
        )}{" "}
        {page.page < page.totalPages && (
          <Link href={href({ chip: page.activeChip ?? undefined, page: page.page + 1 })}>next →</Link>
        )}
      </p>
    </main>
  );
}
