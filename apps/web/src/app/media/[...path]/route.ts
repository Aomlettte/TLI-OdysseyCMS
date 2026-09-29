/**
 * Pictures, served from this site's own origin.
 *
 * `MediaRef.url` is `/media/<storage key>` so that one URL works everywhere:
 * the browser can fetch it, and so can the Next server when it optimises the
 * image. An absolute MinIO URL cannot do both — `localhost:9000` is the object
 * store to a laptop and this container to the server rendering the page.
 *
 * This is a route handler rather than a `rewrites()` entry because Next resolves
 * rewrites at build time, which would bake one environment's object store into
 * the image. Here the destination is read per request.
 *
 * In production `MEDIA_ORIGIN` is the CDN; better still, point `CDN_BASE_URL` at
 * the CDN directly and this stops being on the path at all.
 */
const ORIGIN = () => (process.env["MEDIA_ORIGIN"] ?? "http://localhost:9000/odyssey").replace(/\/+$/, "");

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;

  // The key comes from the database, but this must not become a way to reach
  // anything else in the bucket — or outside it.
  if (path.some((segment) => segment === ".." || segment.includes("\\"))) {
    return new Response("bad path", { status: 400 });
  }

  const upstream = await fetch(`${ORIGIN()}/${path.map(encodeURIComponent).join("/")}`, {
    headers: request.headers.has("range") ? { range: request.headers.get("range")! } : {},
    cache: "no-store",
  });

  if (!upstream.ok && upstream.status !== 206) {
    return new Response(null, { status: upstream.status });
  }

  const headers = new Headers();
  for (const header of ["content-type", "content-length", "content-range", "accept-ranges", "etag"]) {
    const value = upstream.headers.get(header);
    if (value) headers.set(header, value);
  }
  // An uploaded key carries a uuid, so those bytes never change and may be
  // cached hard. Anything else — the seeded `sample/` keys, or a file replaced
  // in the bucket by hand — can be overwritten, and caching it as immutable
  // would leave the old picture on the page.
  // An uploaded key carries a uuid, so those bytes never change and may be
  // cached for good. Any other key — the seeded `sample/` ones, or a file
  // replaced in the bucket — can be overwritten, so the client has to ask
  // before reusing it. The ETag above makes that a 304 almost every time.
  const immutable = path[0] === "uploads";
  headers.set(
    "cache-control",
    immutable ? "public, max-age=31536000, immutable" : "public, no-cache",
  );

  return new Response(upstream.body, { status: upstream.status, headers });
}
