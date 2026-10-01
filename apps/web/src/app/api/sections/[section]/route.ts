import { NextResponse } from "next/server";
import { getSectionPage } from "@/lib/content";
import { toLocale } from "@/i18n";

/**
 * The next page of a section listing, for the infinite list on the section
 * page (components/page/useInfinitePages). The first page is rendered by the
 * page itself; this only ever serves page 2 onwards, so the BFF address stays
 * on the server.
 */


export async function GET(request: Request, { params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const url = new URL(request.url);
  const chip = url.searchParams.get("chip") ?? undefined;
  const page = url.searchParams.get("page") ?? "2";
  // Sent by the list itself, not read from the cookie: a language switched in
  // another tab must not append page 2 in the other language.
  const locale = toLocale(url.searchParams.get("locale"));
  try {
    const listing = await getSectionPage(locale, section, { chip, page });
    return NextResponse.json(
      { posts: listing.posts, clips: listing.clips, cards: listing.cards, page: listing.page, totalPages: listing.totalPages },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}
