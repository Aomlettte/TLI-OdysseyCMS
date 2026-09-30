/**
 * Shown the moment a link is followed, while the next page loads: the header
 * and footer stay (they are the layout) and the page area shows the loading
 * indicator from the design tokens (ds/components/loading.css) — four dots in
 * the Odyssey blue shades, pulsing in turn. Every page reads the BFF per
 * request, so without this a click left the old page on screen until the
 * server answered.
 */
const DOTS = [
  "var(--ds-loading-color-dot-1)",
  "var(--ds-loading-color-dot-2)",
  "var(--ds-loading-color-dot-3)",
  "var(--ds-loading-color-dot-4)",
];

export default function Loading() {
  return (
    <div role="status" aria-label="กำลังโหลด" className="grid min-h-[60vh] place-items-center">
      <span className="flex items-center gap-(--space-8)">
        {DOTS.map((color, i) => (
          <span
            key={color}
            className="size-3 animate-[ds-loading-dot_1.2s_ease-in-out_infinite] rounded-circle motion-reduce:animate-none"
            style={{ backgroundColor: color, animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </span>
    </div>
  );
}
