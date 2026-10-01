import type { Metadata } from "next";
import { SubPageHeader } from "@/components/layout/SubPageHeader";
import { PageIntro } from "@/components/page/PageIntro";

export const metadata: Metadata = { title: "Employee" };

// TODO(design): page layout not designed in Figma yet.
export default function Page() {
  return (
    <>
      <SubPageHeader trail={[{ label: "Home", href: "/" }, { label: "Employee" }]} />
      <PageIntro title="Employee" description="Coming soon" />
    </>
  );
}
