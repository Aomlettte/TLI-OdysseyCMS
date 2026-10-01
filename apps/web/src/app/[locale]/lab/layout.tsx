import type { ReactNode } from "react";
import Link from "next/link";
import { page } from "@/lab/layout.css";

export const metadata = { title: "Lab — data wiring" };

/**
 * /lab exists to prove the chain web → BFF → ContentReader → source works with
 * real content. It is intentionally unstyled; the designed pages live at /.
 */
export default function LabLayout({ children }: { children: ReactNode }) {
  return (
    <div style={page}>
      <nav style={{ display: "flex", gap: "1rem", borderBottom: "1px solid #ddd", paddingBottom: "0.5rem" }}>
        <Link href="/lab/home">Home</Link>
        <Link href="/lab/discover">Discover</Link>
        <Link href="/lab/discover/news-update">News</Link>
        <Link href="/lab/discover/knowledge">Knowledge</Link>
        <span style={{ marginLeft: "auto", color: "#888" }}>lab</span>
      </nav>
      {children}
    </div>
  );
}
