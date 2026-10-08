import type { Metadata } from "next";
import Link from "next/link";
import { getSectionPage } from "@/lib/content";
import { dictionary, toLocale } from "@/i18n";
import { SECTIONS } from "@/lib/content/categories";
import { VlogListing } from "@/components/discover/VlogListing";
import { SubPageHeader } from "@/components/layout/SubPageHeader";
import { PageIntro } from "@/components/page/PageIntro";
import { InfinitePostGrid } from "@/components/page/InfinitePostGrid";

/**
 * Every section listing, from the CMS.
 *
 * One route rather than a file per section: adding a section in the back office
 * gives it a page here, with its own chips, without a deploy. The BFF answers
 * 404 for a slug that does not exist, which `notFound()` turns into the site's
 * not-found page.
 */


export async function generateMetadata({
  params,
}: PageProps<"/[locale]/discover/[section]">): Promise<Metadata> {
  const { locale, section } = await params;
  const page = await getSectionPage(toLocale(locale), section);
  return {
    title: page.section.name,
    ...(page.section.description
      ? { description: page.section.description }
      : {}),
  };
}

export default async function SectionPage({
  params,
  searchParams,
}: PageProps<"/[locale]/discover/[section]">) {
  const { section, ...rest } = await params;
  const locale = toLocale(rest.locale);
  const query = await searchParams;
  const chip = typeof query.chip === "string" ? query.chip : undefined;
  const pageParam = typeof query.page === "string" ? query.page : undefined;

  const listing = await getSectionPage(locale, section, { chip, page: pageParam });
  const base = `/discover/${listing.section.slug}`;
  const withChip = (slug?: string) => (slug ? `${base}?chip=${slug}` : base);

  // Figma 645:12071: the vlog section has its own page — a blue band and a
  // grid of 9:16 clips that open on TikTok.
  if (listing.section.slug === SECTIONS.vlog) {
    return (
      <>
        <SubPageHeader
          trail={[
            { label: "Discover", href: "/discover" },
            { label: listing.section.name },
          ]}
        />
        <VlogListing listing={listing} />
      </>
    );
  }

  return (
    <>
      <SubPageHeader
        trail={[
          { label: "Discover", href: "/discover" },
          { label: listing.section.name },
        ]}
      />
      <PageIntro
        title={listing.section.name}
        description={listing.section.description ?? undefined}
      >
        {listing.chips.length > 0 && (
          <nav
            className="mt-(--space-24) flex flex-wrap gap-(--space-8)"
            aria-label={dictionary(locale).filterByTopic}
          >
            <ChipLink href={withChip()} active={!listing.activeChip}>
              All
            </ChipLink>
            {listing.chips.map((item) => (
              <ChipLink
                key={item.slug}
                href={withChip(item.slug)}
                active={listing.activeChip === item.slug}
              >
                {item.name}
              </ChipLink>
            ))}
          </nav>
        )}

        {/* Nine to start with; the next nine load as the end comes into view. */}
        <div className="mt-(--space-32)">
          <InfinitePostGrid
            key={listing.activeChip ?? ""}
            section={listing.section.slug}
            chip={listing.activeChip}
            page={listing.page}
            totalPages={listing.totalPages}
            posts={listing.posts}
          />
        </div>
      </PageIntro>
    </>
  );
}

function ChipLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-(--ds-chip-selectable-sizing-size-s-default-min-height) items-center rounded-circle border-(length:--ds-chip-selectable-sizing-size-s-default-border-width) px-(--ds-chip-selectable-sizing-size-s-default-padding-left) py-(--ds-chip-selectable-sizing-size-s-default-padding-top) font-display text-[18px] leading-[22px] font-medium transition-[background-color,border-color,color] [--focus-ring:var(--ds-chip-selectable-color-on-focus-border-color)] ${
        // Design system chip_selectable, size S (label_s_strong 18/22): default /
        // on_hover (the "-2" set: a tint, the label stays grey) / selected.
        active
          ? "border-transparent bg-(--ds-chip-selectable-color-selected-bg-color) text-(--ds-chip-selectable-color-selected-text-color) shadow-[0_var(--ds-chip-selectable-shadow-selected-lv2-position-y)_var(--ds-chip-selectable-shadow-selected-lv2-blur)_var(--ds-chip-selectable-shadow-selected-lv2-color),0_var(--ds-chip-selectable-shadow-selected-lv1-position-y)_var(--ds-chip-selectable-shadow-selected-lv1-blur)_var(--ds-chip-selectable-shadow-selected-lv1-color)]"
          : "border-(--ds-chip-selectable-color-default-border-color) bg-(--ds-chip-selectable-color-default-bg-color) text-(--ds-chip-selectable-color-default-text-color) hover:border-(--ds-chip-selectable-color-on-hover-border-color-2) hover:bg-(--ds-chip-selectable-color-on-hover-bg-color-2) hover:text-(--ds-chip-selectable-color-on-hover-text-color-2)"
      }`}
    >
      {children}
    </Link>
  );
}
