/**
 * Figma: TLI Component Library › loading (4744:13563) — 44px, seven frames:
 * one dot splits into two, three, four that turn, and folds back into one.
 * The frames are the design system's own SVGs (public/images/loading), their
 * dots in the --ds-loading-color-dot-1…4 blues; CSS shows one frame at a time.
 * With reduced motion it holds the four-dot frame.
 */
const FRAMES = 7;

export function Loading({ label = "กำลังโหลด", className = "" }: { label?: string; className?: string }) {
  return (
    <span role="status" className={`ds-loading relative inline-block size-11 ${className}`}>
      {Array.from({ length: FRAMES }, (_, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={`/images/loading/step-${i + 1}.svg`}
          alt=""
          width={44}
          height={44}
          className="ds-loading-frame absolute inset-0"
          style={{ animationDelay: `calc(${i} * var(--ds-loading-frame))` }}
        />
      ))}
      <span className="sr-only">{label}</span>
    </span>
  );
}
