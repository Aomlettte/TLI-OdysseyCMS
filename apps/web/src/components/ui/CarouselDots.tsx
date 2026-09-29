"use client";

/**
 * Design system carousel/indicator — active pill 16×8, inactive 8×8 ring.
 * Every carousel on the site sits on a dark section, so it uses the
 * indicator's `-invert` colours (white active pill).
 */
export function CarouselDots({
  count,
  active,
  onSelect,
  label,
}: {
  count: number;
  active: number;
  onSelect: (index: number) => void;
  label: string;
}) {
  if (count < 2) return null;
  return (
    <div className="flex items-center justify-center gap-(--carousel-gap)" role="group" aria-label={label}>
      {Array.from({ length: count }, (_, i) => {
        const isActive = i === active;
        return (
          <button
            key={i}
            type="button"
            aria-label={`${label} ${i + 1}`}
            aria-current={isActive ? "true" : undefined}
            onClick={() => onSelect(i)}
            className="group grid h-6 place-items-center px-0.5 [--focus-ring:var(--ds-focus-ring-color-invert)]"
          >
            <span
              className={`block h-(--carousel-dot-size) rounded-circle transition-all duration-300 ${
                isActive
                  ? "w-(--carousel-dot-active-width) bg-(--ds-carousel-indicator-color-active-bg-color-invert) group-hover:bg-(--ds-carousel-indicator-color-active-bg-color-invert-on-hover)"
                  : "w-(--carousel-dot-size) border-(length:--ds-carousel-indicator-sizing-default-border-width) border-(--ds-carousel-indicator-color-default-border-color-invert) bg-(--ds-carousel-indicator-color-default-bg-color-invert) group-hover:bg-(--ds-carousel-indicator-color-default-bg-color-on-hover)"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
