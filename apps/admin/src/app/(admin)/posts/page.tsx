import Link from "next/link";
import { listPosts, sectionCounts } from "@/server/posts";
import { listSections } from "@/server/taxonomy";
import { formatForDisplay } from "@/server/time";
import { CategoryIcon } from "@/components/CategoryTag";
import { ContentList, type ContentRow } from "@/components/ContentList";
import { Alert } from "@/components/Alert";

// Editors expect the list to reflect what they just saved, so never cache it.
export const dynamic = "force-dynamic";

/**
 * The content list, led by category: DS "Tab scrollable / Text" across the
 * site's sections — รวม first, then each section with its icon and a count —
 * picks the rows (a real URL, so a tab can be bookmarked); ContentList then
 * gives one toolbar — search, filter dropdowns, "+ สร้างเนื้อหา" — and the table.
 */
export default async function PostsPage({ searchParams }: PageProps<"/posts">) {
  const params = await searchParams;
  const section = typeof params.section === "string" ? params.section : "";
  const denied = params.denied === "1";

  const [posts, sections, counts] = await Promise.all([listPosts({ section }), listSections(), sectionCounts()]);

  const countOf = new Map(counts.map((c) => [c.section, c.total]));
  const total = counts.reduce((sum, c) => sum + c.total, 0);
  const current = sections.find((option) => option.slug === section);

  const rows: ContentRow[] = posts.map((post) => ({
    id: post.id,
    slug: post.slug,
    title: post.title,
    format: post.format,
    status: post.status as ContentRow["status"],
    scheduled: post.is_scheduled,
    section: post.section,
    sectionLabel: post.section_label,
    subLabel: post.subcategory_label,
    publish: formatForDisplay(post.publish_at),
    views: post.view_count,
    cover: post.cover_url,
  }));

  const tabs = [
    { slug: "", icon: "all", label: "รวม", count: total },
    ...sections.map((option) => ({
      slug: option.slug,
      icon: option.slug,
      label: option.label,
      count: countOf.get(option.slug) ?? 0,
    })),
  ];

  return (
    <>
      <header>
        <h2>Content</h2>
      </header>

      {denied && (
        <Alert type="error" title="เปิดหน้านั้นไม่ได้">
          หน้านั้นเปิดได้เฉพาะ role admin
        </Alert>
      )}

      <nav className="tab-scroll" aria-label="หมวด">
        {tabs.map((tab) => (
          <Link
            key={tab.slug || "all"}
            href={tab.slug ? `/posts?section=${tab.slug}` : "/posts"}
            className="tab-scroll-item"
            data-section={tab.slug ? undefined : "all"}
            aria-current={section === tab.slug ? "page" : undefined}
          >
            <CategoryIcon section={tab.icon} />
            <span>{tab.label}</span>
            <span className="tab-count">{tab.count}</span>
          </Link>
        ))}
      </nav>

      {/* Keyed by tab, so switching section starts the filters afresh. */}
      <ContentList
        key={section || "all"}
        rows={rows}
        inSection={Boolean(current)}
        current={current?.slug}
        targets={sections.map((option) => ({ slug: option.slug, label: option.label }))}
      />
    </>
  );
}
