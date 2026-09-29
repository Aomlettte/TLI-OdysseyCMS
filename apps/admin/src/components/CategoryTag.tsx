/**
 * The category tag: a section's colour and icon, the same everywhere in the
 * back office, so a post's section reads before its title does.
 *
 * Colours are DS infographic pairs (strong + soft), keyed by section slug in
 * globals.css (`[data-section="…"]`); a section added later gets the neutral
 * one until it is given its own. Icons live in public/brand/cat/<slug>.svg.
 */
const KNOWN = new Set(["news-update", "odyssey-vlog", "story", "knowledge", "innovation-project", "portfolio"]);

export function sectionKey(slug: string): string {
  return KNOWN.has(slug) ? slug : "other";
}

export function CategoryIcon({ section, className = "" }: { section: string; className?: string }) {
  // "all" is the rail's "every section" card; unknown sections share its grid icon.
  const key = section === "all" ? "all" : sectionKey(section);
  const icon = key === "other" ? "all" : key;
  return (
    <span
      aria-hidden
      className={`cat-icon ${className}`}
      data-section={key}
      style={{ maskImage: `url(/brand/cat/${icon}.svg)`, WebkitMaskImage: `url(/brand/cat/${icon}.svg)` }}
    />
  );
}

/** Section, and the subcategory under it when the post has one. */
export function CategoryTag({ section, label, sub }: { section: string; label: string; sub?: string | null }) {
  return (
    <span className={sub ? "cat-tag has-sub" : "cat-tag"} data-section={sectionKey(section)}>
      <CategoryIcon section={section} />
      <span className="cat-tag-label">{label}</span>
      {sub && <span className="cat-tag-sub">{sub}</span>}
    </span>
  );
}
