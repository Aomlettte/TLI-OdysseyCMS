/**
 * Figma Tag_New — "New!" in the brand primary on the highlight colour
 * (Odyssey: Nebula on Aurora). Two sizes: `s` sits in an episode row
 * (heading_s), `l` beside a 26px episode title on the Boo Buddies page.
 * `wiggle` gives it a small wiggle every few seconds (motion.css).
 */
export function NewTag({
  size = "s",
  wiggle = false,
  className = "",
}: {
  size?: "s" | "l";
  wiggle?: boolean;
  className?: string;
}) {
  const sized =
    size === "l"
      ? "px-(--space-12) py-(--space-2) font-display text-[26px] leading-[32px] font-bold"
      : "type-heading-s px-3 py-0.5";
  return (
    <span
      className={`${wiggle ? "motion-wiggle " : ""}shrink-0 rounded-m bg-(--odyssey-highlight) text-(--odyssey-primary) ${sized} ${className}`}
    >
      New!
    </span>
  );
}
