import "server-only";
import { del, put } from "@vercel/blob";

/**
 * Object storage: MinIO in dev, Vercel Blob when hosted on Vercel.
 *
 * Only two operations are needed: put the bytes somewhere, and take them away
 * again if they turn out to be unreferenced. Reading is the CDN's job — the
 * browser fetches `CDN_BASE_URL + "/" + storage_key` directly.
 *
 * NOTE (dev): the compose bucket is created with `mc anonymous set public`,
 * which allows anonymous writes, so these requests are unsigned — the same way
 * `scripts/seed-media.ts` fills the bucket. For anything public-facing, give
 * the bucket download-only anonymous access and sign these two requests (or
 * hand the browser a presigned PUT) instead.
 *
 * With `BLOB_READ_WRITE_TOKEN` set (Vercel adds it when a Blob store is
 * connected) the same two operations go to Vercel Blob instead, signed by that
 * token. The pathname is the storage key itself, no random suffix, so
 * `MEDIA_ORIGIN` pointed at the store's public host serves `/media/<key>`
 * exactly as MinIO does.
 */
const blob = () => Boolean(process.env["BLOB_READ_WRITE_TOKEN"]);

// Read per call, not at import: the tests point these at a stub server, and a
// value captured at module load would be the one from before they did.
const endpoint = () => (process.env["S3_ENDPOINT"] ?? "http://minio:9000").replace(/\/+$/, "");
const bucket = () => process.env["S3_BUCKET"] ?? "odyssey";

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  if (blob()) {
    await put(key, body, { access: "public", contentType, addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  const response = await fetch(`${endpoint()}/${bucket()}/${key}`, {
    method: "PUT",
    headers: { "content-type": contentType, "content-length": String(body.length) },
    body: new Uint8Array(body),
  });
  if (!response.ok) {
    throw new Error(`upload failed: ${response.status} ${await response.text()}`);
  }
}

export async function deleteObject(key: string): Promise<void> {
  if (blob()) {
    // The key is the blob's pathname, which `del` accepts as well as a URL.
    await del(key);
    return;
  }
  const response = await fetch(`${endpoint()}/${bucket()}/${key}`, { method: "DELETE" });
  // 404 is fine: the point is that the object is gone.
  if (!response.ok && response.status !== 404) {
    throw new Error(`delete failed: ${response.status}`);
  }
}

/**
 * Where a new file goes: `uploads/<year>/<month>/<uuid>-<name>.<ext>`.
 *
 * Dated folders keep the bucket browsable as it grows, the `uploads/` prefix
 * keeps editor files apart from the seeded `sample/` ones, and the uuid makes
 * two files of the same name collide with nothing.
 */
export function storageKeyFor(filename: string, id: string): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  const dot = filename.lastIndexOf(".");
  const stem = dot > 0 ? filename.slice(0, dot) : filename;
  const ext = (dot > 0 ? filename.slice(dot + 1) : "bin").toLowerCase().replace(/[^a-z0-9]/g, "");

  const name =
    stem
      .toLowerCase()
      .normalize("NFKD")
      // Thai filenames are common here; keep the letters rather than stripping
      // the name down to nothing.
      .replace(/[^a-z0-9฀-๿]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "file";

  return `uploads/${year}/${month}/${id}-${name}.${ext || "bin"}`;
}
