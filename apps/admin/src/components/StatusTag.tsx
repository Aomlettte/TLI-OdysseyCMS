/**
 * DS tag_status (TLI Component Library 4419:43348): a 4px-radius tag with a
 * 16px icon, so a post's state reads from the shape as well as the colour.
 *   published  success  · check circle
 *   scheduled  caution  · clock (published, going live later)
 *   draft      default  · pencil
 *   archived   critical · archive box
 */
const LABEL: Record<string, string> = {
  published: "Published",
  scheduled: "ตั้งเวลาแล้ว",
  draft: "Draft",
  archived: "Archived",
};

export function StatusTag({ status, scheduled = false }: { status: string; scheduled?: boolean }) {
  const key = scheduled && status === "published" ? "scheduled" : status;
  return (
    <span className="status-tag" data-status={key}>
      <span className="status-tag-icon" aria-hidden>
        <span />
      </span>
      {LABEL[key] ?? key}
    </span>
  );
}
