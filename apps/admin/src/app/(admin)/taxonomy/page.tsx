import { AuthorEditor } from "@/components/AuthorEditor";
import { CategoryEditor } from "@/components/CategoryEditor";
import { requireRole } from "@/server/auth";
import { getMediaByIds, listMedia } from "@/server/media";
import { listAuthorsFull, listCategoryTree } from "@/server/taxonomy";

export const dynamic = "force-dynamic";

// Section, chip and author are admin-only (DATA_MODEL §8.4). Hiding the nav
// link is not a guard — the page itself has to refuse.
export default async function TaxonomyPage() {
  await requireRole("admin");

  const [tree, authors] = await Promise.all([listCategoryTree(), listAuthorsFull()]);

  // The pictures already in use, plus a first page for the picker to open on.
  const used = authors.map((author) => author.avatarMediaId).filter((id): id is string => id !== null);
  const [inUse, recent] = await Promise.all([getMediaByIds(used), listMedia()]);
  const media = [...inUse, ...recent.filter((item) => !used.includes(item.id))].slice(0, 60);

  return (
    <>
      <header>
        <h2>Taxonomy</h2>
        <span className="muted">หมวด หมวดย่อย และผู้เขียน</span>
      </header>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <CategoryEditor tree={tree} />
        <AuthorEditor authors={authors} media={media} />
      </div>
    </>
  );
}
