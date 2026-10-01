import type Link from "next/link";
import { IntentLink } from "./IntentLink";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "./Icon";

/**
 * Figma: primary_button / secondary_button — every colour and state from the
 * design system's button tokens (default, hover, press, focus, disabled).
 *   variant  solid (primary_button) | outline (secondary_button)
 *   tone     accent — on light surfaces;
 *            invert — the buttons' `invert=true` variant, for dark surfaces;
 *            highlight — Odyssey aurora green. The design system has no green
 *            button, so only its focus ring comes from it.
 *   size     s (32px, DB Ozone Medium 18) | m (40px) | l (44px, the navigation bar)
 *   compact  below `sm` only the arrow shows, in a round button — for a button
 *            sharing a row with a heading on a phone. The label stays for
 *            screen readers.
 */
type Variant = "solid" | "outline";
type Tone = "accent" | "invert" | "highlight";
type Size = "s" | "m" | "l";

const base =
  "inline-flex min-w-(--button-height-m) shrink-0 items-center justify-center gap-(--button-gap) rounded-circle px-(--button-padding-x) whitespace-nowrap transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97] aria-disabled:pointer-events-none disabled:pointer-events-none";

// The type style travels with the size: size S is Medium 18/22, not label_m.
const sizes: Record<Size, string> = {
  s: "h-(--button-height-s) font-display text-[18px] leading-[22px] font-medium",
  m: "h-(--button-height-m) type-label-m-strong",
  l: "h-(--button-height-l) type-label-m-strong",
};

// Focus ring: the global :focus-visible rule (DS focus_ring width/offset);
// each tone only sets --focus-ring to the colour the design system gives it.
// Class names are written out in full: Tailwind finds them by reading the
// source, so a class assembled from a variable would never be generated.
const styles: Record<Variant, Record<Tone, string>> = {
  solid: {
    accent: [
      "bg-(--ds-primary-button-color-default-bg-color) text-(--ds-primary-button-color-default-text-color)",
      "hover:bg-(--ds-primary-button-color-on-hover-bg-color) hover:text-(--ds-primary-button-color-on-hover-text-color)",
      "active:bg-(--ds-primary-button-color-on-press-bg-color) active:text-(--ds-primary-button-color-on-press-text-color)",
      "[--focus-ring:var(--ds-primary-button-color-on-focus-focus-ring-color)]",
      "disabled:bg-(--ds-primary-button-color-disable-bg-color) disabled:text-(--ds-primary-button-color-disable-text-color)",
      "aria-disabled:bg-(--ds-primary-button-color-disable-bg-color) aria-disabled:text-(--ds-primary-button-color-disable-text-color)",
    ].join(" "),
    invert: [
      "bg-(--ds-primary-button-color-default-bg-color-invert) text-(--ds-primary-button-color-default-text-color-invert)",
      "hover:bg-(--ds-primary-button-color-on-hover-bg-color-invert) hover:text-(--ds-primary-button-color-on-hover-text-color-invert)",
      "active:bg-(--ds-primary-button-color-on-press-bg-color-invert) active:text-(--ds-primary-button-color-on-press-text-color-invert)",
      "[--focus-ring:var(--ds-focus-ring-color-invert)]",
      "disabled:bg-(--ds-primary-button-color-disable-bg-color-invert) disabled:text-(--ds-primary-button-color-disable-text-color-invert)",
      "aria-disabled:bg-(--ds-primary-button-color-disable-bg-color-invert) aria-disabled:text-(--ds-primary-button-color-disable-text-color-invert)",
    ].join(" "),
    highlight:
      "bg-highlight text-surface-inverse hover:bg-[color-mix(in_oklab,var(--color-highlight),black_10%)] [--focus-ring:var(--ds-focus-ring-color-invert)]",
  },
  outline: {
    accent: [
      "border-(length:--button-border-width)",
      "border-(--ds-secondary-button-color-default-border-color) bg-(--ds-secondary-button-color-default-bg-color) text-(--ds-secondary-button-color-default-text-color)",
      "hover:border-(--ds-secondary-button-color-on-hover-border-color) hover:bg-(--ds-secondary-button-color-on-hover-bg-color) hover:text-(--ds-secondary-button-color-on-hover-text-color)",
      "active:border-(--ds-secondary-button-color-on-press-border-color) active:bg-(--ds-secondary-button-color-on-press-bg-color) active:text-(--ds-secondary-button-color-on-press-text-color)",
      "disabled:border-(--ds-secondary-button-color-disable-border-color) disabled:bg-(--ds-secondary-button-color-disable-bg-color) disabled:text-(--ds-secondary-button-color-disable-text-color)",
      "aria-disabled:border-(--ds-secondary-button-color-disable-border-color) aria-disabled:bg-(--ds-secondary-button-color-disable-bg-color) aria-disabled:text-(--ds-secondary-button-color-disable-text-color)",
    ].join(" "),
    invert: [
      "border-(length:--button-border-width)",
      "border-(--ds-secondary-button-color-default-border-color-invert) bg-(--ds-secondary-button-color-default-bg-color-invert) text-(--ds-secondary-button-color-default-text-color-invert)",
      "hover:border-(--ds-secondary-button-color-on-hover-border-color-invert) hover:bg-(--ds-secondary-button-color-on-hover-bg-color-invert) hover:text-(--ds-secondary-button-color-on-hover-text-color-invert)",
      "active:border-(--ds-secondary-button-color-on-press-border-color-invert) active:bg-(--ds-secondary-button-color-on-press-bg-color-invert) active:text-(--ds-secondary-button-color-on-press-text-color-invert)",
      "[--focus-ring:var(--ds-focus-ring-color-invert)]",
      "disabled:border-(--ds-secondary-button-color-disable-border-color-invert) disabled:bg-(--ds-secondary-button-color-disable-bg-color-invert) disabled:text-(--ds-secondary-button-color-disable-text-color-invert)",
      "aria-disabled:border-(--ds-secondary-button-color-disable-border-color-invert) aria-disabled:bg-(--ds-secondary-button-color-disable-bg-color-invert) aria-disabled:text-(--ds-secondary-button-color-disable-text-color-invert)",
    ].join(" "),
    highlight:
      "border-(length:--button-border-width) border-highlight text-highlight hover:bg-highlight hover:text-surface-inverse [--focus-ring:var(--ds-focus-ring-color-invert)]",
  },
};

/** The button look alone, for an element that cannot be one of the components below. */
export const buttonClass = ({ variant = "solid", tone = "accent", size = "m" }: { variant?: Variant; tone?: Tone; size?: Size } = {}) =>
  `${base} ${sizes[size]} ${styles[variant][tone]}`;

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className" | "children"> & {
  variant?: Variant;
  tone?: Tone;
  size?: Size;
  arrow?: boolean;
  compact?: boolean;
  className?: string;
  children: ReactNode;
};

export function ButtonLink({
  variant = "solid",
  tone = "accent",
  size = "m",
  arrow = false,
  compact = false,
  className = "",
  children,
  ...props
}: ButtonLinkProps) {
  const square = compact && arrow ? "max-sm:aspect-square max-sm:px-0" : "";
  return (
    <IntentLink className={`${base} ${sizes[size]} ${styles[variant][tone]} ${square} ${className}`} {...props}>
      {compact && arrow ? <span className="max-sm:sr-only">{children}</span> : children}
      {arrow && <Icon name="arrow-right" size={size === "s" ? 20 : "var(--button-icon-size)"} />}
    </IntentLink>
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant; tone?: Tone; size?: Size };

export function Button({ variant = "solid", tone = "accent", size = "m", className = "", ...props }: ButtonProps) {
  return <button type="button" className={`${base} ${sizes[size]} ${styles[variant][tone]} ${className}`} {...props} />;
}
