/**
 * Fill the object store with stand-in pictures for every `media` row.
 *
 * The seed data carries storage keys but no files, so without this every page
 * renders with broken images and it is hard to tell a layout bug from missing
 * content. Each placeholder is a real PNG at the row's exact width/height, in a
 * colour derived from its key, so different pictures look different, and at the
 * row's aspect ratio so the page reserves the right shape.
 *
 * Runs inside docker compose after postgres and minio are healthy:
 *   docker compose run --rm media-seed
 */
import { deflateSync } from "node:zlib";
import postgres from "postgres";

const DATABASE_URL = process.env["DATABASE_URL"];
const ENDPOINT = (process.env["S3_ENDPOINT"] ?? "http://minio:9000").replace(/\/+$/, "");
const BUCKET = process.env["S3_BUCKET"] ?? "odyssey";
const MAX_SIDE = 1200;

if (!DATABASE_URL) throw new Error("DATABASE_URL is required");

// ----------------------------------------------------------------- PNG ----
// Hand-rolled so this script needs no image library: a PNG is a signature plus
// length-prefixed, CRC-checked chunks around zlib-compressed scanlines.

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typed = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed));
  return Buffer.concat([length, typed, crc]);
}

type Rgb = [number, number, number];

/** Solid background with a lighter diagonal band, so it reads as a placeholder. */
function png(width: number, height: number, base: Rgb): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: truecolour
  // 10–12: compression, filter, interlace — all default 0.

  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  const light: Rgb = [
    Math.min(255, base[0] + 40),
    Math.min(255, base[1] + 40),
    Math.min(255, base[2] + 40),
  ];

  for (let y = 0; y < height; y++) {
    const row = y * stride;
    raw[row] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const band = ((x + y) % 160) < 80;
      const [r, g, b] = band ? base : light;
      const at = row + 1 + x * 3;
      raw[at] = r;
      raw[at + 1] = g;
      raw[at + 2] = b;
    }
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 6 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Stable colour per storage key, so the same picture is always the same shade. */
function colorFor(key: string): Rgb {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return [120 + (hash % 90), 120 + ((hash >> 8) % 90), 130 + ((hash >> 16) % 90)];
}

// ---------------------------------------------------------------- upload ---

async function main(): Promise<void> {
  const sql = postgres(DATABASE_URL!, { onnotice: () => {} });
  try {
    const rows = await sql<{ storage_key: string; width: number | null; height: number | null }[]>`
      SELECT storage_key, width, height FROM media WHERE deleted_at IS NULL ORDER BY storage_key`;

    let uploaded = 0;
    let kept = 0;
    for (const row of rows) {
      // Never overwrite a file that is already there. This runs again whenever
      // a service that depends on it is restarted, and real photographs — put
      // in by `media:import` or uploaded by an editor — must survive that.
      const existing = await fetch(`${ENDPOINT}/${BUCKET}/${row.storage_key}`, { method: "HEAD" });
      if (existing.ok) {
        kept++;
        continue;
      }

      // Cap the longest side: the point is layout, not megapixels — but keep
      // the aspect ratio, because that is what the page actually reserves.
      const fullWidth = row.width ?? 800;
      const fullHeight = row.height ?? 600;
      const scale = Math.min(1, MAX_SIDE / Math.max(fullWidth, fullHeight));
      const width = Math.max(1, Math.round(fullWidth * scale));
      const height = Math.max(1, Math.round(fullHeight * scale));
      const body = png(width, height, colorFor(row.storage_key));

      const response = await fetch(`${ENDPOINT}/${BUCKET}/${row.storage_key}`, {
        method: "PUT",
        // The key ends in .jpg but the bytes are PNG — the header is what the
        // browser honours, and the extension is only part of the stored key.
        headers: { "content-type": "image/png", "content-length": String(body.length) },
        body,
      });
      if (!response.ok) {
        throw new Error(`PUT ${row.storage_key} failed: ${response.status} ${await response.text()}`);
      }
      uploaded++;
    }

    console.log(
      `uploaded ${uploaded} placeholder images to ${ENDPOINT}/${BUCKET}` +
        (kept > 0 ? `, kept ${kept} that were already there` : ""),
    );
  } finally {
    await sql.end({ timeout: 5 });
  }
}

await main();
