import { NextResponse } from "next/server";
import { getSectionPage } from "@/lib/content";

/**
 * The next page of a section listing, for the infinite list on the section
 * page (components/page/useInfinitePages). The first page is rendered by the
 * page itself; this only ever serves page 2 onwards, so the BFF address stays
 * on the server.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const url = new URL(request.url);
  const chip = url.searchParams.get("chip") ?? undefined;
  const page = url.searchParams.get("page") ?? "2";
  try {
    const listing = await getSectionPage(section, { chip, page });
    return NextResponse.json(
      { posts: listing.posts, clips: listing.clips, cards: listing.cards, page: listing.page, totalPages: listing.totalPages },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}
