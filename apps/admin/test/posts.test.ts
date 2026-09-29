import { beforeAll, describe, expect, inject, it } from "vitest";
import { PostDetail, StoredBody } from "@odyssey/contract";
import { PostgresSource } from "@odyssey/content-source";
import { db } from "@/server/db";
import { getPostForEdit, savePost } from "@/server/posts";
import { listCategoryOptions, listTagOptions } from "@/server/taxonomy";
import type { PostInput } from "@/server/types";

/**
 * The write path, against the real schema.
 *
 * These assert the two things the form promises: that a rule the database
 * would refuse is reported as a field the editor can fix, and that what gets
 * stored can be read back out through the public read path unchanged.
 */

const EDITOR = "00000000-0000-4000-8000-000000000002";

let categories: Awaited<ReturnType<typeof listCategoryOptions>>;
let newsCategory: string;
let knowledgeChip: string;
let coverId: string;

beforeAll(async () => {
  categories = await listCategoryOptions();
  newsCategory = categories.find((c) => c.label.includes("News & Update"))!.id;

  const tags = await listTagOptions();
  knowledgeChip = tags[0]!.id;

  const media = await db()<{ id: string }[]>`SELECT id FROM media LIMIT 1`;
  coverId = media[0]!.id;
});

function draft(overrides: Partial<PostInput> = {}): PostInput {
  return {
    slug: `test-${Math.random().toString(36).slice(2, 10)}`,
    format: "article",
    categoryId: newsCategory,
    body: {},
    coverMediaId: null,
    authorId: null,
    publishAt: null,
    coverVideoMediaId: null,
    videoUrl: null,
    externalUrl: null,
    likeCount: null,
    gallery: [],
    tagIds: [],
    ...overrides,
  };
}

describe("saving", () => {
  it("accepts an incomplete draft — drafts may be unfinished", async () => {
    const result = await savePost(draft({ titleTh: "ร่าง" }), "draft", EDITOR);
    expect(result).toMatchObject({ ok: true });
  });

  it("refuses to publish without a cover, as a field error not a CHECK violation", async () => {
    const result = await savePost(
      draft({ titleTh: "ไม่มีปก", publishAt: "2026-01-01T09:00" }),
      "publish",
      EDITOR,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors["coverMediaId"]).toBeTruthy();
    // The message names the field, so the form can point at it.
    expect(result.errors["_"]).toBeUndefined();
  });

  it("refuses to publish without a Thai title", async () => {
    const result = await savePost(
      draft({ coverMediaId: coverId, publishAt: "2026-01-01T09:00" }),
      "publish",
      EDITOR,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors["titleTh"]).toBeTruthy();
  });

  it("publishes a complete post and records the revision", async () => {
    const result = await savePost(
      draft({ titleTh: "ครบแล้ว", coverMediaId: coverId, publishAt: "2026-01-01T09:00" }),
      "publish",
      EDITOR,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const rows = await db()<{ status: string; action: string; created_by: string }[]>`
      SELECT p.status, r.action, r.created_by
      FROM post p JOIN content_revision r ON r.entity_id = p.id AND r.entity_type = 'post'
      WHERE p.id = ${result.id} ORDER BY r.id DESC LIMIT 1`;
    expect(rows[0]).toMatchObject({ status: "published", action: "publish", created_by: EDITOR });
  });

  it("lets the trigger — not this app — record an old slug", async () => {
    const created = await savePost(
      draft({ titleTh: "เปลี่ยน slug", coverMediaId: coverId, publishAt: "2026-01-01T09:00" }),
      "publish",
      EDITOR,
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const before = await getPostForEdit(created.id);
    const oldSlug = before!.slug;
    const moved = await savePost({ ...before!, slug: `${oldSlug}-v2` }, "draft", EDITOR);
    expect(moved.ok).toBe(true);

    const redirects = await db()<{ post_id: string }[]>`
      SELECT post_id FROM slug_redirect WHERE old_slug = ${oldSlug}`;
    expect(redirects[0]?.post_id).toBe(created.id);
  });

  it("rejects a hashtag that is not a Knowledge chip", async () => {
    // News & Update is a section, never a hashtag: post_tag_guard refuses it.
    const result = await savePost(
      draft({ titleTh: "แท็กผิด", tagIds: [newsCategory] }),
      "draft",
      EDITOR,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors["tagIds"]).toBeTruthy();
  });

  it("rejects a format the category does not allow", async () => {
    const result = await savePost(draft({ titleTh: "ผิด format", format: "vlog" }), "draft", EDITOR);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors["format"]).toBeTruthy();
  });

  it("refuses a slug that is already taken", async () => {
    const result = await savePost(draft({ slug: "ai-adventurist-2026" }), "draft", EDITOR);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors["slug"]).toContain("ถูกใช้แล้ว");
  });
});

describe("what is stored can be read back", () => {
  it("survives the round trip through the public read path", async () => {
    const body: StoredBody = {
      th: [
        { type: "heading", level: 2, children: [{ text: "หัวข้อทดสอบ" }] },
        {
          type: "paragraph",
          children: [
            { text: "ข้อความธรรมดา " },
            { text: "ตัวหนา", bold: true },
            { type: "link", href: "https://example.com", children: [{ text: "ลิงก์" }] },
          ],
        },
        { type: "list", style: "bullet", items: [[{ text: "ข้อหนึ่ง" }], [{ text: "ข้อสอง" }]] },
        { type: "image", media_id: coverId, caption: "คำบรรยาย" },
        {
          type: "section",
          title: "กลุ่มบล็อก",
          blocks: [{ type: "quote", children: [{ text: "คำพูด" }], cite: "ใครสักคน" }],
        },
      ],
    };

    const saved = await savePost(
      draft({
        slug: "round-trip-test",
        titleTh: "ทดสอบวงจร",
        coverMediaId: coverId,
        publishAt: "2026-01-01T09:00",
        gallery: [{ mediaId: coverId, captionTh: "รูปในแกลเลอรี" }],
        tagIds: [knowledgeChip],
        body,
      }),
      "publish",
      EDITOR,
    );
    expect(saved.ok).toBe(true);

    // `inject` is how globalSetup hands the container URL to the workers.
    const reader = new PostgresSource({
      databaseUrl: inject("databaseUrl"),
      cdnBaseUrl: "https://cdn.example.com",
    });
    try {
      const resolved = await reader.resolvePost({ slug: "round-trip-test", locale: "th" });
      expect(resolved.type).toBe("ok");
      if (resolved.type !== "ok") return;

      // The BFF would refuse to send anything that fails this.
      expect(() => PostDetail.parse(resolved.post)).not.toThrow();

      const post = resolved.post;
      expect(post.title).toBe("ทดสอบวงจร");
      expect(post.body).toHaveLength(5);
      expect(post.body[1]).toMatchObject({ type: "paragraph" });
      expect(post.gallery).toHaveLength(1);
      expect(post.tags).toHaveLength(1);

      // The stored media_id came back as a usable URL, never a storage key.
      const image = post.body.find((block) => block.type === "image");
      expect(image && "media" in image && image.media.url.startsWith("https://cdn.example.com/")).toBe(true);
      expect(JSON.stringify(post)).not.toContain("storage_key");
    } finally {
      await reader.close?.();
    }
  });

  it("parses every body in the seed, so the editor can open them all", async () => {
    const rows = await db()<{ slug: string; body: unknown }[]>`
      SELECT slug, body FROM post WHERE body IS NOT NULL`;
    expect(rows.length).toBeGreaterThan(0);

    const bad = rows.filter((row) => !StoredBody.safeParse(row.body).success).map((row) => row.slug);
    expect(bad).toEqual([]);
  });
});
