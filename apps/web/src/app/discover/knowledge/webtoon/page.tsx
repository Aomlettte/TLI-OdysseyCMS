import type { Metadata } from "next";
import { getBooBuddiesPage } from "@/lib/content";
import { SubPageHeader } from "@/components/layout/SubPageHeader";
import { BooBuddies } from "@/components/webtoon/BooBuddies";

export const metadata: Metadata = {
  title: "Webtoon The Boo Buddies",
  description: "The Boo Buddies — Webtoon, AI Companion และตัวละครทั้งหก",
};

// Episodes are published from the back office; nothing here is prerendered.
export const dynamic = "force-dynamic";

/** Figma 834:28665 — the Webtoon "See More" lands here. */
export default async function BooBuddiesPage() {
  const page = await getBooBuddiesPage();
  return (
    <>
      <SubPageHeader trail={[{ label: "Discover", href: "/discover" }, { label: `Webtoon ${page.title}` }]} />
      <BooBuddies page={page} />
    </>
  );
}
