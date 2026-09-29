/**
 * Design system JSON → CSS custom properties.
 *
 *   pnpm tokens:build
 *
 * Input: the two exports of the Figma plugin "Design Tokens" (Lukas Oppermann)
 * in design-tokens/ — the Foundation (brand colours, spacing, type, themes)
 * and the Component library, whose values are almost all aliases into the
 * Foundation. Output: apps/web/src/styles/ds/ and the same files in
 * apps/admin/src/styles/ds/ (the back office uses the same design system),
 * committed, never hand-edited.
 *
 * Naming: `--ds-` + the Figma variable name, i.e. the path without its
 * collection, slashes and underscores as dashes. Figma `color/neutral/bg/lv1`
 * (collection theme_lifestyle) → `--ds-color-neutral-bg-lv1`. The prefix keeps
 * these clear of Tailwind's own `--color-*`, `--font-*`, `--spacing-*`.
 *
 * Aliases stay aliases: `{theme_global.color.neutral.text.primary}` becomes
 * `var(--ds-color-neutral-text-primary)`, so a component token follows the
 * foundation (and the active theme) instead of freezing a copy of its value.
 *
 * Modes: the export holds ONE mode per collection, and for Odyssey it picked
 * the wrong ones (theme_global dark, color_system lifestyle, text_control
 * scale_s). The Odyssey file pins theme_global=light, color_system=global and
 * text_control=scale_m; those values were read from the Figma library into
 * design-tokens/modes.json and replace the exported ones here.
 *
 * Themes: theme_global and theme_lifestyle are collections with the same
 * variable names; color_system (global mode) aliases theme_global name for
 * name, so it adds nothing and is skipped. :root = theme_global light;
 * lifestyle is available under [data-theme="lifestyle"].
 *
 * Primary: theme_global's action colour is Ocean Depths and its plain accent is
 * Skyline Blue. The back office runs on Odyssey Nebula instead, and the DS has
 * a Nebula scale with the same steps (000, s100…s950, t100…t950), so
 * `primary-odyssey.css` re-points every theme_global line that uses Ocean
 * Depths (and its #007ac2 alpha tints), and every accent line that uses
 * Skyline Blue, at Nebula, under `[data-primary="odyssey"]`. Every component
 * token follows.
 *
 * Skipped, and said so at the end of a run: `[backup] component` (an old copy
 * of the component collection), `global` and `font` (legacy Tokens Studio
 * duplicates of `typography`), `grid` (layout grids have no CSS equivalent).
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const OUTS = [resolve(ROOT, "apps/web/src/styles/ds"), resolve(ROOT, "apps/admin/src/styles/ds")];

type Leaf = { type: string; value: unknown; extensions?: Record<string, { variableId?: string }> };
type Tree = { [key: string]: Tree | Leaf };
type Source = "foundation" | "component";

const SKIP_TOP = new Set(["[backup] component", "global", "font", "grid", "color_system"]);
const THEMES = { theme_global: ":root", theme_lifestyle: ':root[data-theme="lifestyle"]' } as const;

const isLeaf = (n: unknown): n is Leaf =>
  typeof n === "object" && n !== null && "type" in n && "value" in n && typeof (n as Leaf).type === "string";

function* leaves(node: Tree | Leaf, path: string[]): Generator<[string[], Leaf]> {
  if (isLeaf(node)) {
    yield [path, node];
    return;
  }
  for (const [key, child] of Object.entries(node)) {
    if (key === "extensions" || key === "description" || child === null || typeof child !== "object") continue;
    yield* leaves(child, [...path, key]);
  }
}

/** Figma path segments → a CSS custom property name. */
const cssName = (segments: string[]) =>
  "--ds-" +
  segments
    .join("-")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Path inside the file → the Figma variable name. The exporter nests every
 * variable under its collection, and several collections repeat their own
 * name one level down (`spacing/spacing/…`, `layout/layout/…`).
 */
function variableName(path: string[]): string[] {
  const [collection, ...rest] = path;
  if (collection === "effect") return rest.slice(1); // effect/<style group>/<shadow>
  if (collection === "new component") return rest;
  if (collection === "component") return rest;
  if (rest[0] === collection) return rest.slice(1);
  if (collection === "custom_color") return rest; // custom/color/…
  if (collection === "typography") return path; // text styles: keep the prefix
  if (collection in THEMES) return rest;
  // `sizing` names its variables `16`, `24`, `none`, `circle`: bare, they
  // would read as `--ds-16`, so the collection stays in the name.
  if (collection === "sizing") return path;
  return rest.length ? rest : path;
}

// ------------------------------------------------------------------ load ----

type Entry = {
  source: Source;
  top: string;
  path: string[];
  name: string;
  leaf: Leaf;
};

const files: Record<Source, Tree> = {
  foundation: JSON.parse(await readFile(resolve(ROOT, "design-tokens/foundation.tokens.json"), "utf8")),
  component: JSON.parse(await readFile(resolve(ROOT, "design-tokens/component.tokens.json"), "utf8")),
};

/**
 * Alias references name collections loosely: `{theme_global .color…}`,
 * `{theme_global 🟡 (to review) .color…}`, `{accessibility   .focus_ring…}`.
 * Strip the review marker and whitespace so they match the real paths.
 */
const normRef = (ref: string) =>
  ref
    .split(".")
    .map((s) => s.replace(/🟡\s*\(to review\)/gu, "").trim())
    .join(".");

// ----------------------------------------------------------- modes -------

/** "@brand_color:brand/primary/x" → "{brand_color.brand.primary.x}"; literals as-is. */
const modeValue = (v: unknown) =>
  typeof v === "string" && v.startsWith("@")
    ? `{${v.slice(1).replace(":", ".").replace(/\//g, ".")}}`
    : v;

const modes: Record<string, Record<string, unknown>> = JSON.parse(
  await readFile(resolve(ROOT, "design-tokens/modes.json"), "utf8"),
);
/** Collection → the mode's values, by Figma variable name. */
const MODE_OVERRIDES: Record<string, Record<string, unknown>> = {
  theme_global: modes["theme_global.light"]!,
  text_control: modes["text_control.scale_m"]!,
};
let overridden = 0;
for (const source of ["foundation", "component"] as const) {
  for (const [path, leaf] of leaves(files[source], [])) {
    const table = MODE_OVERRIDES[path[0]!];
    const name = path.slice(1).join("/");
    if (table && name in table) {
      leaf.value = modeValue(table[name]);
      overridden++;
    }
  }
}

/**
 * An alias as the Odyssey file resolves it: color_system in its `global` mode
 * is theme_global under the same name.
 */
const aliasRef = (raw: string) => {
  const ref = normRef(raw);
  return ref.startsWith("color_system.") ? "theme_global." + ref.slice("color_system.".length) : ref;
};

/** Every leaf by its dotted path, for alias lookups (`{a.b.c}`). */
const byPath = new Map<string, Leaf>();
const entries: Entry[] = [];
const skipped = new Map<string, number>();

for (const source of ["foundation", "component"] as const) {
  for (const [path, leaf] of leaves(files[source], [])) {
    const dotted = normRef(path.join("."));
    if (!byPath.has(dotted)) byPath.set(dotted, leaf);
    const top = path[0]!;
    if (SKIP_TOP.has(top)) {
      skipped.set(top, (skipped.get(top) ?? 0) + 1);
      continue;
    }
    if (leaf.type === "custom-grid") continue;
    entries.push({ source, top, path, name: cssName(variableName(path)), leaf });
  }
}

// ---------------------------------------------------------------- values ----

const WEIGHTS: Record<string, number> = {
  thin: 100, ultralight: 200, ultrali: 200, light: 300, regular: 400, medium: 500,
  semibold: 600, bold: 700, extrabold: 800, black: 900,
};

const PX_PROPS = new Set(["font-size", "line-height", "letter-spacing", "paragraph-spacing", "paragraph-indent"]);

function hex(value: string): string {
  const v = value.toLowerCase();
  return /^#[0-9a-f]{8}$/.test(v) && v.endsWith("ff") ? v.slice(0, 7) : v;
}

/** The emitted name an alias points at, if that token is emitted at all. */
const emittedByPath = new Map<string, string>();

function aliasTarget(ref: string): string | null {
  return emittedByPath.get(ref) ?? null;
}

function literal(ref: string, seen = new Set<string>()): unknown {
  const leaf = byPath.get(ref);
  if (!leaf || seen.has(ref)) return null;
  seen.add(ref);
  const v = leaf.value;
  if (typeof v === "string" && /^\{.+\}$/.test(v)) return literal(aliasRef(v.slice(1, -1)), seen);
  return v;
}

let unresolved = 0;

function format(entry: Entry, value: unknown = entry.leaf.value): string {
  const { leaf, name } = entry;
  if (typeof value === "string" && /^\{.+\}$/.test(value)) {
    const ref = aliasRef(value.slice(1, -1));
    // A component token that names theme_lifestyle outright (9 of them) means
    // lifestyle's value even while :root is theme_global, so take that value
    // rather than the shared theme name.
    if (ref.startsWith("theme_lifestyle.") && !(entry.top in THEMES) && byPath.has(ref)) {
      return format(entry, byPath.get(ref)!.value);
    }
    const target = aliasTarget(ref);
    // A theme token aliasing the other theme's token of the same name would
    // point at itself; inline the value instead.
    if (target && target !== name) return `var(${target})`;
    // color_system points each name at the same name in a theme: take that
    // theme token's own value (usually a brand colour var) instead.
    if (target === name && byPath.has(ref)) return format(entry, byPath.get(ref)!.value);
    const lit = literal(ref);
    if (lit === null) {
      unresolved++;
      return "initial";
    }
    return format(entry, lit);
  }

  const prop = name.split("-").slice(-2).join("-");
  const last = name.split("-").at(-1)!;

  switch (leaf.type) {
    case "color":
      return hex(String(value));
    case "dimension": {
      const n = Number(value);
      // Grid descriptions, not lengths: column counts and the % container width.
      if (/-column(-|$)/.test(name) || /layout-width-\d+$/.test(name) || /container-(fixed|fluid)-width$/.test(name))
        return String(n);
      return n === 0 ? "0" : `${n}px`;
    }
    case "number":
      return PX_PROPS.has(prop) || PX_PROPS.has(last) ? `${Number(value)}px` : String(value);
    case "string": {
      const s = String(value);
      if (/font-weight$/.test(name) || (entry.top === "brand_typography" && /-font-weight-/.test(name))) {
        return String(WEIGHTS[s.toLowerCase().replace(/[\s_-]/g, "")] ?? s);
      }
      if (/font-family/.test(name) || /\s/.test(s)) return JSON.stringify(s);
      return s;
    }
    case "custom-shadow":
      return shadow([value]);
    default:
      return JSON.stringify(value);
  }
}

type ShadowLayer = { shadowType: string; radius: number; color: string; offsetX: number; offsetY: number; spread: number };

function shadow(layers: unknown[]): string {
  return (layers as ShadowLayer[])
    .map((l) =>
      [l.shadowType === "innerShadow" ? "inset" : "", `${l.offsetX}px`, `${l.offsetY}px`, `${l.radius}px`, `${l.spread}px`, hex(l.color)]
        .filter(Boolean)
        .join(" "),
    )
    .join(", ");
}

// ------------------------------------------------------------- dedupe -------

/**
 * Which file a token is written to. Components get one file each so the site
 * imports what it renders, not all 7,000 component tokens.
 */
function bucket(entry: Entry): string {
  if (entry.top in THEMES) return `theme:${entry.top}`;
  if (entry.top === "component" || entry.top === "new component") return `component:${entry.path[1]}`;
  if (entry.top === "effect") return "foundation";
  return "foundation";
}

type Emitted = { name: string; entry: Entry; bucket: string };
const emitted = new Map<string, Emitted>(); // key: bucket + name
const conflicts: string[] = [];

// Precedence: foundation over component (themes appear in both), and the
// older `component` collection over `new component` where they overlap.
const rank = (e: Entry) => (e.source === "foundation" ? 0 : e.top === "component" ? 1 : 2);
entries.sort((a, b) => rank(a) - rank(b));

// Shadows arrive as one leaf per layer (…/shadow_lv1/0, …/1): fold them.
const shadowGroups = new Map<string, Entry[]>();
for (const entry of entries) {
  if (entry.leaf.type === "custom-shadow" && /^\d+$/.test(entry.path.at(-1)!)) {
    const key = entry.path.slice(0, -1).join(".");
    const group = shadowGroups.get(key) ?? [];
    group.push(entry);
    shadowGroups.set(key, group);
  }
}

for (const entry of entries) {
  let e = entry;
  if (entry.leaf.type === "custom-shadow" && /^\d+$/.test(entry.path.at(-1)!)) {
    if (entry.path.at(-1) !== "0") continue;
    const layers = shadowGroups.get(entry.path.slice(0, -1).join("."))!;
    e = {
      ...entry,
      path: entry.path.slice(0, -1),
      name: cssName(variableName(entry.path.slice(0, -1))),
      leaf: { ...entry.leaf, value: layers.map((l) => l.leaf.value) },
    };
  }
  const b = bucket(e);
  const key = `${b}|${e.name}`;
  const existing = emitted.get(key);
  if (existing) {
    const a = JSON.stringify(existing.entry.leaf.value);
    const c = JSON.stringify(e.leaf.value);
    // color_system aliasing the very token it replaces is the point, not a clash.
    const redirect = typeof existing.entry.leaf.value === "string" && normRef(existing.entry.leaf.value) === `{${normRef(e.path.join("."))}}`;
    if (a !== c && !redirect) conflicts.push(`${e.name}: kept ${existing.entry.path.join("/")} = ${a}; dropped ${e.path.join("/")} = ${c}`);
    continue;
  }
  emitted.set(key, { name: e.name, entry: e, bucket: b });
  emittedByPath.set(normRef(e.path.join(".")), e.name);
  // Aliases into a theme resolve to the theme-neutral name either way.
  for (const theme of Object.keys(THEMES)) {
    if (e.top === theme) emittedByPath.set(normRef([theme, ...e.path.slice(1)].join(".")), e.name);
  }
}

// Component files alias the theme collections by their Foundation path; make
// sure both themes' paths point at the one shared name.
for (const [path] of byPath) {
  const [top, ...rest] = path.split(".");
  if (top && top in THEMES && !emittedByPath.has(path)) {
    const name = cssName(rest);
    if ([...emitted.values()].some((x) => x.name === name)) emittedByPath.set(path, name);
  }
}

// --------------------------------------------------------------- write ------

const HEADER = (what: string) =>
  `/*\n * GENERATED by scripts/build-design-tokens.ts from design-tokens/*.tokens.json\n * — ${what}.\n * Do not edit: change the design system in Figma, re-export, run \`pnpm tokens:build\`.\n */\n`;

function block(selector: string, items: Emitted[]): string {
  const lines = items
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
    .map((x) => `  ${x.name}: ${x.entry.leaf.type === "custom-shadow" && Array.isArray(x.entry.leaf.value) ? shadow(x.entry.leaf.value) : format(x.entry)};`);
  return `${selector} {\n${lines.join("\n")}\n}\n`;
}

const groups = new Map<string, Emitted[]>();
for (const x of emitted.values()) {
  const list = groups.get(x.bucket) ?? [];
  list.push(x);
  groups.set(x.bucket, list);
}

const outputs = new Map<string, string>();
const written: string[] = [];
const foundation = groups.get("foundation") ?? [];
outputs.set(
  "foundation.css",
  HEADER("foundation: brand colours, spacing, sizing, radii, breakpoints, type, shadows") + "\n" + block(":root", foundation),
);
written.push(`foundation.css (${foundation.length})`);

const global = groups.get("theme:theme_global") ?? [];
const lifestyle = groups.get("theme:theme_lifestyle") ?? [];
const globalBlock = block(THEMES.theme_global, global);
outputs.set(
  "theme.css",
  HEADER("semantic colours. Odyssey = theme_global (light) on :root; theme_lifestyle opt-in") +
    "\n" +
    globalBlock +
    "\n" +
    block(THEMES.theme_lifestyle, lifestyle),
);
written.push(`theme.css (${global.length} global light + ${lifestyle.length} lifestyle)`);

// theme_global with Odyssey Nebula as the action colour (see the header).
// Action colours use Ocean Depths; the plain accent ones (tab underline, table
// header tint, accent text) use Skyline Blue. Both become Nebula.
const nebula = globalBlock
  .split("\n")
  .filter((line) => /ocean-depths|#007ac2/i.test(line) || (/^\s*--ds-color-accent-/.test(line) && /skyline-blue/.test(line)))
  .map((line) =>
    line.replace(/ocean-depths|skyline-blue/g, "odyssey-nebula").replace(/#007ac2/gi, "#1e52ff"),
  );
outputs.set(
  "primary-odyssey.css",
  HEADER("theme_global with Odyssey Nebula as primary, opt-in with data-primary=\"odyssey\"") +
    "\n" +
    `:root[data-primary="odyssey"] {\n${nebula.join("\n")}\n}\n`,
);
written.push(`primary-odyssey.css (${nebula.length})`);

const componentNames: string[] = [];
for (const [b, items] of [...groups].sort()) {
  if (!b.startsWith("component:")) continue;
  const name = b.slice("component:".length).replace(/_/g, "-").replace(/\s+/g, "-");
  componentNames.push(name);
  outputs.set(`components/${name}.css`, HEADER(`component "${b.slice(10)}"`) + "\n" + block(":root", items));
}
written.push(`components/*.css (${componentNames.length} files, ${[...groups].filter(([b]) => b.startsWith("component:")).reduce((n, [, i]) => n + i.length, 0)} tokens)`);

outputs.set(
  "components.css",
  HEADER("every component, for pages that want all of them") +
    "\n" +
    componentNames.map((n) => `@import "./components/${n}.css";`).join("\n") +
    "\n",
);

for (const out of OUTS) {
  await rm(out, { recursive: true, force: true });
  await mkdir(resolve(out, "components"), { recursive: true });
  for (const [name, css] of outputs) await writeFile(resolve(out, name), css);
}

await writeFile(
  resolve(ROOT, "design-tokens/conflicts.txt"),
  `Same variable name, different value — the first one is what the CSS uses.\nGenerated by pnpm tokens:build.\n\n${conflicts.join("\n")}\n`,
);

console.log("wrote", OUTS.join(" + "));
for (const w of written) console.log("  " + w);
console.log(`skipped: ${[...skipped].map(([k, n]) => `${k} (${n})`).join(", ")}, grids`);
console.log(`aliases with no target: ${unresolved}`);
console.log(`values replaced from design-tokens/modes.json: ${overridden}`);
console.log(`same name, different value: ${conflicts.length} (design-tokens/conflicts.txt)`);
