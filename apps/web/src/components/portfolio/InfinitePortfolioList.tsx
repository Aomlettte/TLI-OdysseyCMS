"use client";

import type { Card } from "@odyssey/contract";
import { SECTIONS } from "@/lib/content/categories";
import { cardToPortfolioItem } from "@/lib/content/from-bff";
import { portfolioCoverCrops } from "@/lib/content/portfolio-data";
import type { PortfolioItem } from "@/lib/content/types";
import { LoadMore, useInfinitePages } from "@/components/page/useInfinitePages";
import { PortfolioCard } from "./PortfolioCard";

/** The Portfolios grid, nine at a time instead of every page before the first paint. */
const pickItems = (page: { cards: unknown[] }) =>
  (page.cards as Card[])
    .map((card) => cardToPortfolioItem(card, portfolioCoverCrops))
    .filter((item): item is PortfolioItem => item !== null);
const itemKey = (item: PortfolioItem) => item.slug;

export function InfinitePortfolioList({
  items,
  page,
  totalPages,
}: {
  items: PortfolioItem[];
  page: number;
  totalPages: number;
}) {
  const list = useInfinitePages({
    section: SECTIONS.portfolio,
    chip: null,
    page,
    totalPages,
    initial: items,
    pick: pickItems,
    keyOf: itemKey,
  });
  return (
    <>
      <ul data-reveal-group className="grid gap-x-(--space-32) gap-y-(--space-48) lg:grid-cols-2">
        {list.items.map((item) => (
          <li key={item.slug}>
            <PortfolioCard item={item} />
          </li>
        ))}
      </ul>
      <LoadMore loadMore={list.loadMore} state={list.state} done={list.done} />
    </>
  );
}
