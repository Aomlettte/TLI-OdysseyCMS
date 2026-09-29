import { recordView } from "@/lib/content/bff";

/**
 * POST /api/views/:slug — the article page's view beacon (ViewBeacon), passed
 * on to the BFF. The browser never talks to the BFF itself.
 *
 * Crawlers and link previews are not readers, so a user agent that says it is
 * a bot is not counted. Always 204: the page has nothing to do with the answer.
 */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse/i;

export async function POST(request: Request, { params }: RouteContext<"/api/views/[slug]">) {
  const { slug } = await params;
  if (!BOT.test(request.headers.get("user-agent") ?? "")) await recordView(slug);
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
