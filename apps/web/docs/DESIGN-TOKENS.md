# Design tokens: Figma ↔ code

All visual values live in two files:

| File | Contains |
|---|---|
| `src/styles/tokens.css` | Primitives (brand colors), typography sizes (responsive), spacing, layout, component sizing |
| `src/app/globals.css` → `@theme` | Semantic colors and radii that Tailwind turns into utilities (`text-fg`, `bg-accent`, `rounded-m`) |
| `src/app/globals.css` → `@utility type-*` | One class per Figma text style (`type-heading-xl`, `type-body-m`, …) |

**Rule:** components use only tokens and utilities. No raw hex values and no hand-picked font sizes.

## Colors

| Figma variable | Token | Tailwind utility |
|---|---|---|
| `Odyssey primary` #1e52ff | `--odyssey-primary` | `bg-accent` `text-accent` `border-accent` |
| `Odyssey secondary` #0bff8d | `--odyssey-secondary` | `text-highlight` `bg-highlight` |
| `color/neutral/text/primary` #393c3e | `--neutral-700` | `text-fg` |
| `color/neutral/text/secondary` #72797c | `--neutral-500` | `text-fg-muted` |
| `color/neutral/text/tertiary` #98a1a6 | `--neutral-400` | `text-fg-subtle` |
| `color/neutral/text/invert` #fff | `--brand-secondary-crystal-white` | `text-fg-invert` |
| `brand/primary/ocean_depths_s950` #00060a | `--brand-primary-ocean-depths-s950` | `bg-surface-inverse` |
| `brand/secondary/innovation_mist_t900` #f9fafa | `--brand-secondary-innovation-mist-t900` | `bg-surface-subtle` |
| `brand/secondary/*_t600` (portrait backgrounds) | `--brand-secondary-…` | `bg-tone-blossom` `bg-tone-green` … |

## Text styles

| Figma style | Desktop (≥1024) | Utility |
|---|---|---|
| heading_2xl | DB Ozone X Bold 60/72 | `type-heading-2xl` |
| heading_xl | 48/58 | `type-heading-xl` |
| heading_l | 36/44 | `type-heading-l` |
| heading_m | 30/36 | `type-heading-m` |
| description_strong | DB Ozone X Medium 24/26 | `type-description-strong` |
| label_xl | DB Ozone X Regular 40/48 | `type-label-xl` |
| label_m_strong (buttons) | DB Ozone X Medium 22/26 | `type-label-m-strong` |
| body_l / body_m / body_s / body_xs | Sarabun 20/36 · 18/32 · 16/28 · 14/24 | `type-body-l` … |

Mobile and tablet sizes are the overrides under the `@media` blocks in `tokens.css`. Change a size once there and every page updates.

## Updating after the designer changes Figma

1. Open the Figma file in Dev Mode, or ask Claude to run `get_variable_defs` on the frame.
2. Update the value in `tokens.css`, using the same variable name, kebab-cased.
3. A new variable goes in `tokens.css` first, then into `@theme` if components need a utility for it.

## Fonts

- **Sarabun** loads from Google Fonts via `next/font` (in `layout.tsx`).
- **DB Ozone X**: licensed font files in `src/app/fonts/` (Regular 400 / Medium 500 / Bold 700, woff2), loaded with `next/font/local` in `layout.tsx`. To add a weight, convert the `.ttf` to `.woff2` and add an entry to `src`.
