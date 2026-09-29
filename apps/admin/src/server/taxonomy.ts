import "server-only";
import { db, localized } from "./db";
import { writeRevision } from "./revision";

/**
 * Taxonomy reads used by the post form.
 *
 * These are ports of the B-queries in `data-model/queries.sql`. Using them means
 * the pickers can only offer valid choices, so the triggers `post_category_guard`
 * and `post_tag_guard` stay a backstop instead of a source of errors an editor
 * would have to decipher.
 */

export type PostFormat = "article" | "video_interview" | "vlog";

/** B1 — leaves only, labelled "Section › Chip", with the formats each allows. */
export type CategoryOption = { id: string; label: string; allowedFormats: PostFormat[] };

export async function listCategoryOptions(): Promise<CategoryOption[]> {
  const rows = await db()<{ id: string; label: string; allowed_formats: PostFormat[] | null }[]>`
    SELECT c.id,
           CASE WHEN sec.id IS NULL THEN c.name ->> 'th'
                ELSE (sec.name ->> 'th') || ' › ' || (c.name ->> 'th') END AS label,
           coalesce(c.allowed_formats, sec.allowed_formats) AS allowed_formats
    FROM category c
    LEFT JOIN category sec ON sec.id = c.parent_id
    WHERE c.is_active
      AND NOT EXISTS (SELECT 1 FROM category ch WHERE ch.parent_id = c.id)
    ORDER BY coalesce(sec.sort_order, c.sort_order), c.sort_order`;

  // NULL allowed_formats means "inherit"; at the root that means "any format".
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    allowedFormats: row.allowed_formats ?? ["article", "video_interview", "vlog"],
  }));
}

/** B0 — the hashtag vocabulary: the chips of the section flagged `is_tag_source`. */
export type TagOption = { id: string; slug: string; label: string };

export async function listTagOptions(): Promise<TagOption[]> {
  return db()<TagOption[]>`
    SELECT c.id, c.slug, '#' || (c.name ->> 'th') AS label
    FROM category c JOIN category sec ON sec.id = c.parent_id AND sec.is_tag_source
    WHERE c.is_active
    ORDER BY c.sort_order`;
}

/** Sections (roots) — the filter dropdown on the content list. */
export type SectionOption = { id: string; slug: string; label: string };

export async function listSections(): Promise<SectionOption[]> {
  return db()<SectionOption[]>`
    SELECT id, slug, name ->> 'th' AS label
    FROM category WHERE parent_id IS NULL AND is_active
    ORDER BY sort_order`;
}

/** Bylines. Not login accounts — that is `admin_user`. */
export type AuthorOption = { id: string; label: string };

export async function listAuthors(): Promise<AuthorOption[]> {
  return db()<AuthorOption[]>`
    SELECT id, name ->> 'th' AS label FROM author ORDER BY name ->> 'th'`;
}

/**
 * Leaf category id -> the slug of the section it lives under.
 * The public URL of a post is /discover/<section>/<slug>, so the form needs
 * this to offer a "view the live page" link.
 */
export async function sectionSlugByCategory(): Promise<Record<string, string>> {
  const rows = await db()<{ id: string; section: string }[]>`
    SELECT c.id, coalesce(sec.slug, c.slug) AS section
    FROM category c LEFT JOIN category sec ON sec.id = c.parent_id`;
  return Object.fromEntries(rows.map((row) => [row.id, row.section]));
}

// ------------------------------------------------------------- editing ----

/**
 * The taxonomy screen (DATA_MODEL §8.4). Admin only.
 *
 * Two levels, never three: a section holds chips, a chip holds posts. The
 * `category_guard` trigger refuses anything deeper, and refuses giving children
 * to a category that already holds posts — the messages below say so in words
 * an editor can act on.
 */

export type CategoryNode = {
  id: string;
  slug: string;
  nameTh: string;
  nameEn: string | null;
  descriptionTh: string | null;
  isActive: boolean;
  isTagSource: boolean;
  sortOrder: number;
  postCount: number;
  children: CategoryNode[];
};

type CategoryRow = {
  id: string;
  parent_id: string | null;
  slug: string;
  name_th: string;
  name_en: string | null;
  description_th: string | null;
  is_active: boolean;
  is_tag_source: boolean;
  sort_order: number;
  post_count: number;
};

export async function listCategoryTree(): Promise<CategoryNode[]> {
  const rows = await db()<CategoryRow[]>`
    SELECT c.id, c.parent_id, c.slug,
           c.name ->> 'th' AS name_th, c.name ->> 'en' AS name_en,
           c.description ->> 'th' AS description_th,
           c.is_active, c.is_tag_source, c.sort_order,
           (SELECT count(*) FROM post p WHERE p.category_id = c.id AND p.deleted_at IS NULL)::int
             AS post_count
    FROM category c
    ORDER BY c.sort_order, c.slug`;

  const toNode = (row: CategoryRow): CategoryNode => ({
    id: row.id,
    slug: row.slug,
    nameTh: row.name_th,
    nameEn: row.name_en,
    descriptionTh: row.description_th,
    isActive: row.is_active,
    isTagSource: row.is_tag_source,
    sortOrder: row.sort_order,
    postCount: row.post_count,
    children: [],
  });

  const byId = new Map(rows.map((row) => [row.id, toNode(row)]));
  const roots: CategoryNode[] = [];
  for (const row of rows) {
    const node = byId.get(row.id)!;
    if (row.parent_id) byId.get(row.parent_id)?.children.push(node);
    else roots.push(node);
  }
  return roots;
}

export type CategoryInput = {
  id?: string;
  parentId: string | null;
  slug: string;
  nameTh: string;
  nameEn?: string;
  descriptionTh?: string;
  isActive: boolean;
  sortOrder: number;
};

export type TaxonomyResult = { ok: true; id: string } | { ok: false; error: string };

function describeCategoryError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("limited to 2 levels")) return "หมวดซ้อนได้แค่ 2 ชั้น (หมวด → หมวดย่อย)";
  if (message.includes("already holds posts")) {
    return "หมวดนี้มีโพสต์อยู่แล้ว ย้ายโพสต์ไปหมวดย่อยก่อนจึงจะเพิ่มหมวดย่อยได้";
  }
  if (message.includes("category_root_slug_uq") || message.includes("category_child_slug_uq")) {
    return "slug นี้ถูกใช้แล้วในระดับเดียวกัน";
  }
  if (message.includes("slug_text")) return "slug ใช้ได้เฉพาะ a-z 0-9 และ -";
  console.error("category save failed", error);
  return "บันทึกไม่สำเร็จ";
}

export async function saveCategory(input: CategoryInput, actorId: string): Promise<TaxonomyResult> {
  const sql = db();
  const columns = {
    parent_id: input.parentId,
    slug: input.slug.trim(),
    name: localized(input.nameTh, input.nameEn),
    description: localized(input.descriptionTh, undefined),
    is_active: input.isActive,
    sort_order: input.sortOrder,
  };

  if (!columns.name) return { ok: false, error: "ต้องมีชื่อภาษาไทย" };

  try {
    return await sql.begin(async (tx) => {
      const rows = input.id
        ? await tx<{ id: string }[]>`UPDATE category SET ${tx(columns)} WHERE id = ${input.id} RETURNING id`
        : await tx<{ id: string }[]>`INSERT INTO category ${tx(columns)} RETURNING id`;
      const id = rows[0]?.id;
      if (!id) return { ok: false, error: "ไม่พบหมวดนี้แล้ว" } as TaxonomyResult;
      await writeRevision(tx, "category", id, input.id ? "update" : "create", actorId);
      return { ok: true, id } as TaxonomyResult;
    });
  } catch (error) {
    return { ok: false, error: describeCategoryError(error) };
  }
}

/** Reorder siblings. `sort_order` is what every listing and chip row sorts by. */
export async function reorderCategories(ids: string[], actorId: string): Promise<void> {
  const sql = db();
  await sql.begin(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx`UPDATE category SET sort_order = ${(index + 1) * 10} WHERE id = ${id}`;
      await writeRevision(tx, "category", id, "update", actorId);
    }
  });
}

// -------------------------------------------------------------- authors ---

export type Author = {
  id: string;
  slug: string;
  nameTh: string;
  nameEn: string | null;
  bioTh: string | null;
  avatarMediaId: string | null;
  postCount: number;
};

export async function listAuthorsFull(): Promise<Author[]> {
  const rows = await db()<
    {
      id: string;
      slug: string;
      name_th: string;
      name_en: string | null;
      bio_th: string | null;
      avatar_media_id: string | null;
      post_count: number;
    }[]
  >`
    SELECT a.id, a.slug, a.name ->> 'th' AS name_th, a.name ->> 'en' AS name_en,
           a.bio ->> 'th' AS bio_th, a.avatar_media_id,
           (SELECT count(*) FROM post p WHERE p.author_id = a.id AND p.deleted_at IS NULL)::int
             AS post_count
    FROM author a ORDER BY a.name ->> 'th'`;

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    nameTh: row.name_th,
    nameEn: row.name_en,
    bioTh: row.bio_th,
    avatarMediaId: row.avatar_media_id,
    postCount: row.post_count,
  }));
}

export type AuthorInput = {
  id?: string;
  slug: string;
  nameTh: string;
  nameEn?: string;
  bioTh?: string;
  avatarMediaId: string | null;
};

export async function saveAuthor(input: AuthorInput, actorId: string): Promise<TaxonomyResult> {
  const sql = db();
  const name = localized(input.nameTh, input.nameEn);
  if (!name) return { ok: false, error: "ต้องมีชื่อภาษาไทย" };

  const columns = {
    slug: input.slug.trim(),
    name,
    bio: localized(input.bioTh, undefined),
    avatar_media_id: input.avatarMediaId,
  };

  try {
    return await sql.begin(async (tx) => {
      const rows = input.id
        ? await tx<{ id: string }[]>`UPDATE author SET ${tx(columns)} WHERE id = ${input.id} RETURNING id`
        : await tx<{ id: string }[]>`INSERT INTO author ${tx(columns)} RETURNING id`;
      const id = rows[0]?.id;
      if (!id) return { ok: false, error: "ไม่พบผู้เขียนคนนี้แล้ว" } as TaxonomyResult;
      await writeRevision(tx, "author", id, input.id ? "update" : "create", actorId);
      return { ok: true, id } as TaxonomyResult;
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("author_slug_key")) return { ok: false, error: "slug นี้ถูกใช้แล้ว" };
    if (message.includes("slug_text")) return { ok: false, error: "slug ใช้ได้เฉพาะ a-z 0-9 และ -" };
    console.error("author save failed", error);
    return { ok: false, error: "บันทึกไม่สำเร็จ" };
  }
}
