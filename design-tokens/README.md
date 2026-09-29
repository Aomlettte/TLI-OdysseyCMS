# Design tokens

`foundation.tokens.json` and `component.tokens.json` are the Odyssey design
system as exported by the Figma plugin **Design Tokens** (Lukas Oppermann).
The component tokens are almost all aliases into the foundation
(`{theme_global.color.neutral.text.primary}`, `{sizing.16}`, …).

```bash
pnpm tokens:build   # → apps/web/src/styles/ds/  (generated, committed, never hand-edited)
```

| Output | What |
|---|---|
| `ds/foundation.css` | brand colours, sizing, spacing, layout, breakpoints, text styles, shadows |
| `ds/theme.css` | semantic colours: `:root` = theme_global light, `[data-theme="lifestyle"]` = the other theme |
| `ds/components/<name>.css` | one file per component (105), imported only where the site renders that component |
| `ds/components.css` | all of them, if ever needed |
| `conflicts.txt` | same variable name, different value, across or inside the two files |

Names are `--ds-` + the Figma variable name: `color/neutral/text/primary` →
`--ds-color-neutral-text-primary`, `primary_button/sizing/gap_horizontal` →
`--ds-primary-button-sizing-gap-horizontal`, `sizing/16` → `--ds-sizing-16`.
Aliases stay `var(...)`, so a component token follows the foundation.

`apps/web/src/styles/tokens.css` is what the site's components use. Its colours,
spacing, button, carousel and radius tokens now point at `--ds-*`. Where the
Odyssey page in Figma renders something the design system does not have, the
literal stays, listed below.

## Modes (why `modes.json` exists)

The plugin exports **one mode per collection**, and for Odyssey it picked the
wrong ones: `theme_global` **dark**, `color_system` **lifestyle**, and a 0.8×
`text_control` scale. The Odyssey Figma file pins `theme_global = light`,
`color_system = global` (which aliases theme_global name for name) and
`text_control = scale_m`. Those values were read from the TLI Foundation library
through the Figma Plugin API into `modes.json`; `pnpm tokens:build` applies them
over the export. Re-read them if the library changes (or ask the designer to
export those modes).

Checked against the Odyssey home frame (581:7684): primary button `#007ac2`,
secondary `#007ac2` on `#007ac20d` with a `#66afda` border, text secondary
`#72797c`, tertiary `#98a1a6` — all match.

**Colours and their states come from the design system:** text
`color/neutral/text/*`, surfaces `color/neutral/bg/*`, actions
`color/accent_action/*`, and the `primary_button`, `secondary_button` (incl.
`invert`), `link_button`, `chip_selectable`, `breadcrumb`, `carousel` (indicator and
navigation) and `focus_ring` component tokens for hover / press / focus / disabled. Odyssey
nebula stays as `--color-brand`, the background of the Testimonials and Vlog
sections, which are not actions.

**Still not from the design system:**

| Token | Value | Why |
|---|---|---|
| `--odyssey-primary-deep` / `-fade` | `#081ee8` / `#0a24eb` | hero gradient stops, not in the DS |
| `--radius-l` | `42px` | no 42 in `sizing` |
| `--layout-container-width` | `1276px` | `layout/container/fixed/width` is `77` (a %) |

**Skipped on purpose:** `[backup] component` (an old copy of the component
collection), `global` and `font` (Tokens Studio leftovers duplicating
`typography`), `grid` (layout grids have no CSS form).
