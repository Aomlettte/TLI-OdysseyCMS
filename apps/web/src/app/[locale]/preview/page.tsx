import type { Metadata } from "next";
import { PostPreview } from "@/components/content/PostPreview";

/**
 * The back office's "ดูตัวอย่าง": a draft rendered by the real detail page
 * components, inside the site's own header and footer.
 *
 * Nothing is read here. The back office frames this page and posts the draft
 * to it (PostPreview), so an unsaved edit previews too and the BFF keeps
 * serving published rows only. Not indexed, not linked from anywhere.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

export default function PreviewPage() {
  // Who may post a draft here: the back office, on each address it is served from.
  const adminOrigins = (process.env["ADMIN_ORIGIN"] ?? "http://localhost:3002")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return <PostPreview adminOrigins={adminOrigins} />;
}
