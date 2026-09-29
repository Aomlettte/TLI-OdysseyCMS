import { createServer, type Server } from "node:http";
import { deflateSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { deleteMedia, listMedia, mediaUsage, uploadMedia } from "@/server/media";
import { savePost } from "@/server/posts";
import { listCategoryOptions } from "@/server/taxonomy";
import type { PostInput } from "@/server/types";

/**
 * Upload, dedupe and delete.
 *
 * The bucket is a stub HTTP server rather than MinIO, so this suite still only
 * needs the one database container — but it records every PUT and DELETE, which
 * is exactly what "does the bucket stay tidy" comes down to.
 */

const EDITOR = "00000000-0000-4000-8000-000000000002";

type Call = { method: string; key: string };
let calls: Call[] = [];
let server: Server;

beforeAll(async () => {
  server = createServer((req, res) => {
    // The request line is percent-encoded; the key stored in S3 is the decoded
    // path, so decode to compare against what went into the database.
    calls.push({
      method: req.method ?? "",
      key: decodeURIComponent((req.url ?? "").replace(/^\/[^/]+\//, "")),
    });
    req.resume();
    req.on("end", () => res.writeHead(200).end());
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  process.env["S3_ENDPOINT"] = `http://127.0.0.1:${port}`;
  process.env["S3_BUCKET"] = "test-bucket";
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

/** A real PNG, so `image-size` has a header to read. */
function png(width: number, height: number, tint: number): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc32 = (buffer: Buffer) => {
    let c = 0xffffffff;
    for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const typed = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(typed));
    return Buffer.concat([length, typed, crc]);
  };

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;

  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height, tint);
  for (let y = 0; y < height; y++) raw[y * stride] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const fileOf = (name: string, bytes: Buffer) =>
  new File([new Uint8Array(bytes)], name, { type: "image/png" });

describe("uploading", () => {
  it("stores the file, reads its size, and files it under a dated prefix", async () => {
    calls = [];
    const result = await uploadMedia(fileOf("ภาพ ทดสอบ (1).PNG", png(120, 80, 40)), EDITOR);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.duplicate).toBe(false);
    expect(result.item.width).toBe(120);
    expect(result.item.height).toBe(80);

    const row = await db()<{ storage_key: string; uploaded_by: string }[]>`
      SELECT storage_key, uploaded_by FROM media WHERE id = ${result.item.id}`;
    const key = row[0]!.storage_key;

    // uploads/<year>/<month>/<uuid>-<name>.png — dated, prefixed, unique.
    expect(key).toMatch(/^uploads\/\d{4}\/\d{2}\/[0-9a-f-]{36}-[^/]+\.png$/);
    expect(key).not.toContain(" ");
    expect(key).not.toContain("(");
    expect(row[0]!.uploaded_by).toBe(EDITOR);

    // The URL the editor sees is built from the key; the key itself stays here.
    expect(result.item.url.endsWith(key)).toBe(true);
    expect(calls).toEqual([{ method: "PUT", key }]);
  });

  it("stores the same picture again as its own entry", async () => {
    const bytes = png(64, 64, 90);
    const first = await uploadMedia(fileOf("ก่อน.png", bytes), EDITOR);
    calls = [];
    const second = await uploadMedia(fileOf("ชื่ออื่น.png", bytes), EDITOR);

    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;

    // A separate row and a separate object — the same photo is often wanted
    // twice with different alt text.
    expect(second.item.id).not.toBe(first.item.id);
    expect(second.duplicate).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.method).toBe("PUT");

    const rows = await db()<{ id: string; checksum_sha256: string | null }[]>`
      SELECT id, checksum_sha256 FROM media
      WHERE id IN (${first.item.id}, ${second.item.id}) ORDER BY created_at`;
    // media_checksum_uq allows one live row per checksum, so the copy has none.
    expect(rows.find((row) => row.id === first.item.id)!.checksum_sha256).not.toBeNull();
    expect(rows.find((row) => row.id === second.item.id)!.checksum_sha256).toBeNull();

    // Both are in the library, so either can be picked.
    const library = await listMedia();
    expect(library.some((item) => item.id === first.item.id)).toBe(true);
    expect(library.some((item) => item.id === second.item.id)).toBe(true);
  });

  it("re-uses the checksum slot once the first copy is deleted", async () => {
    const bytes = png(70, 70, 120);
    const first = await uploadMedia(fileOf("รอบแรก.png", bytes), EDITOR);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect((await deleteMedia(first.item.id)).ok).toBe(true);

    // The unique index ignores deleted rows, so this is canonical again.
    const again = await uploadMedia(fileOf("รอบสอง.png", bytes), EDITOR);
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.duplicate).toBe(false);
  });

  it("refuses a file type that has nowhere to go", async () => {
    const file = new File([new Uint8Array(Buffer.from("x"))], "notes.txt", { type: "text/plain" });
    const result = await uploadMedia(file, EDITOR);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("ไม่รองรับ");
  });

  it("refuses bytes that are not the image they claim to be", async () => {
    const file = new File([new Uint8Array(Buffer.from("not a png"))], "broken.png", { type: "image/png" });
    const result = await uploadMedia(file, EDITOR);
    expect(result.ok).toBe(false);
  });
});

describe("deleting", () => {
  it("refuses while the picture is still used, and says where", async () => {
    const uploaded = await uploadMedia(fileOf("cover.png", png(200, 100, 10)), EDITOR);
    expect(uploaded.ok).toBe(true);
    if (!uploaded.ok) return;

    const categories = await listCategoryOptions();
    const draft: PostInput = {
      slug: `uses-media-${Math.random().toString(36).slice(2, 8)}`,
      format: "article",
      categoryId: categories.find((c) => c.label.includes("News & Update"))!.id,
      titleTh: "ใช้รูปนี้อยู่",
      body: {},
      coverMediaId: uploaded.item.id,
      authorId: null,
      publishAt: null,
      coverVideoMediaId: null,
      videoUrl: null,
      externalUrl: null,
      likeCount: null,
      gallery: [],
      tagIds: [],
    };
    expect((await savePost(draft, "draft", EDITOR)).ok).toBe(true);

    const usage = await mediaUsage(uploaded.item.id);
    expect(usage.map((u) => u.usedBy)).toContain("รูปปกของโพสต์");
    expect(usage[0]!.where).toBe(draft.slug);

    calls = [];
    const result = await deleteMedia(uploaded.item.id);
    expect(result.ok).toBe(false);
    // Still referenced, so nothing left the bucket.
    expect(calls).toEqual([]);
  });

  it("removes the row and the object when nothing points at it", async () => {
    const uploaded = await uploadMedia(fileOf("unused.png", png(50, 50, 200)), EDITOR);
    expect(uploaded.ok).toBe(true);
    if (!uploaded.ok) return;

    calls = [];
    expect((await deleteMedia(uploaded.item.id)).ok).toBe(true);

    expect(calls).toEqual([{ method: "DELETE", key: expect.stringContaining("unused") }]);
    const rows = await db()<{ deleted_at: Date | null }[]>`
      SELECT deleted_at FROM media WHERE id = ${uploaded.item.id}`;
    // Soft delete: revision snapshots still resolve, but it is out of the library.
    expect(rows[0]!.deleted_at).not.toBeNull();
    expect((await listMedia()).some((item) => item.id === uploaded.item.id)).toBe(false);
  });
});
