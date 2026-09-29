/**
 * Put the real Figma photographs into the object store.
 *
 * The seed carries storage keys but no files, so `seed-media.ts` fills the
 * bucket with striped placeholders — enough to check a layout, useless for
 * looking at the site. The actual photographs are already in the repository,
 * under `apps/web/public/mock/`, because the pages used to read them directly.
 *
 * This uploads them to the keys the seed refers to and corrects the `media` row
 * to match the bytes (type, size, dimensions, checksum). Keys with no
 * photograph keep their placeholder; the run says which.
 *
 *   DATABASE_URL=... S3_ENDPOINT=http://localhost:9000 pnpm tsx scripts/import-mock-media.ts
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { imageSize } from "image-size";
import postgres from "postgres";

const DATABASE_URL = process.env["DATABASE_URL"] ?? "postgres://postgres:dev@127.0.0.1:55433/odyssey";
const ENDPOINT = (process.env["S3_ENDPOINT"] ?? "http://localhost:9000").replace(/\/+$/, "");
const BUCKET = process.env["S3_BUCKET"] ?? "odyssey";
const MOCK_DIR = resolve(import.meta.dirname, "../apps/web/public/mock");

/**
 * storage key -> the file under apps/web/public/mock.
 *
 * Written out rather than guessed from the names: `lifeverse-cover` and
 * `lifewiz`, or `story-chor-ee-tan` and `shaping-the-future-with-ai`, are the
 * same picture under two names, and nothing in the strings says so.
 */
const MAPPING: Record<string, string> = {
  "sample/ai-adventurist-cover.jpg": "posts/ai-adventurist-2026.webp",
  "sample/ugt1-cover.jpg": "posts/utility-green-tariff.webp",
  "sample/lifeverse-cover.jpg": "posts/lifewiz.webp",
  "sample/bdms-cover.jpg": "posts/news-3.webp",
  "sample/boo-buddies-ep17.jpg": "posts/boo-buddies-ep17.webp",
  "sample/story-boo-buddies.jpg": "webtoon/behind-the-stories.webp",
  "sample/story-chor-ee-tan.jpg": "posts/shaping-the-future-with-ai.webp",
  "sample/innov-ai-platform.jpg": "projects/ai-platform.webp",
  "sample/innov-athena.jpg": "projects/athena.webp",
  "sample/innov-cleara.jpg": "projects/cleara.webp",
  "sample/portfolio-1.jpg": "portfolios/p1.webp",
  "sample/portfolio-2.jpg": "portfolios/p2.webp",
  "sample/portfolio-3.jpg": "portfolios/p3.webp",
  "sample/portfolio-4.jpg": "portfolios/p4.webp",
  "sample/portfolio-5.jpg": "portfolios/p5.webp",
  "sample/knowledge-1.jpg": "knowledge/curiosity.webp",
  "sample/knowledge-2.jpg": "knowledge/collaboration.webp",
  "sample/knowledge-3.jpg": "knowledge/start-before-ready.webp",
  "sample/vlog-1.jpg": "vlog/clip-1.webp",
  "sample/vlog-2.jpg": "vlog/clip-2.webp",
  "sample/vlog-3.jpg": "vlog/clip-3.webp",
  "sample/vlog-4.jpg": "vlog/clip-4.webp",
  "sample/vlog-5.jpg": "vlog/clip-5.webp",
  "sample/testi-fai.jpg": "people/fai-monsicha.png",
  "sample/testi-gunner.jpg": "people/gunner-suta.png",
  "sample/testi-ikk.jpg": "people/ikk-parada.png",
  "sample/testi-korakit.jpg": "people/korakit-saelee.png",
  "sample/author-odyssey-team.jpg": "people/top.png",
};

const MIME: Record<string, string> = {
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
};

async function main(): Promise<void> {
  const sql = postgres(DATABASE_URL, { onnotice: () => {} });
  try {
    const rows = await sql<{ id: string; storage_key: string }[]>`
      SELECT id, storage_key FROM media WHERE deleted_at IS NULL AND storage_key LIKE 'sample/%'`;

    let imported = 0;
    const untouched: string[] = [];

    for (const row of rows) {
      const file = MAPPING[row.storage_key];
      if (!file) {
        untouched.push(row.storage_key);
        continue;
      }

      const bytes = await readFile(resolve(MOCK_DIR, file));
      const { width, height } = imageSize(bytes);
      const extension = file.split(".").pop()!.toLowerCase();
      const contentType = MIME[extension] ?? "application/octet-stream";

      // The key still ends in .jpg while the bytes are WebP or PNG. The header
      // is what a browser honours, and the key is only an identifier — renaming
      // it would mean rewriting every body block that refers to this picture.
      const response = await fetch(`${ENDPOINT}/${BUCKET}/${row.storage_key}`, {
        method: "PUT",
        headers: { "content-type": contentType, "content-length": String(bytes.length) },
        body: new Uint8Array(bytes),
      });
      if (!response.ok) {
        throw new Error(`PUT ${row.storage_key} failed: ${response.status} ${await response.text()}`);
      }

      await sql`
        UPDATE media SET mime_type = ${contentType}, size_bytes = ${bytes.length},
                         width = ${width ?? null}, height = ${height ?? null},
                         checksum_sha256 = ${createHash("sha256").update(bytes).digest("hex")}
        WHERE id = ${row.id}`;

      console.log(`  ${row.storage_key}  <-  mock/${file}  (${width}x${height}, ${contentType})`);
      imported++;
    }

    console.log(`\nimported ${imported} photographs into ${ENDPOINT}/${BUCKET}`);
    if (untouched.length > 0) {
      console.log(`still placeholders (no photograph in the repo for these):`);
      for (const key of untouched) console.log(`  ${key}`);
    }
  } finally {
    await sql.end({ timeout: 5 });
  }
}

await main();
