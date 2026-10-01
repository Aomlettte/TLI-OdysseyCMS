import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { CONTENT_TAG } from "@/lib/content/bff";

/**
 * Called by the back office after every save (apps/admin/src/server/site.ts):
 * expires every cached BFF response, so the next visitor gets fresh content.
 *
 * `expire: 0`, not the "max" profile: an editor who just pressed Publish
 * reloads the page and must see it, not a stale copy while it refreshes.
 * Guarded by REVALIDATE_SECRET; unset means the endpoint refuses everything.
 */
export async function POST(request: Request) {
  const secret = process.env["REVALIDATE_SECRET"];
  const given = request.headers.get("x-revalidate-secret") ?? "";
  if (!secret || !same(given, secret)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  revalidateTag(CONTENT_TAG, { expire: 0 });
  return Response.json({ revalidated: CONTENT_TAG }, { headers: { "Cache-Control": "no-store" } });
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
