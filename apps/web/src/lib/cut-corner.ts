/**
 * Figma cover shape: a rectangle with a diagonal cut at the bottom-right,
 * every corner rounded (24px) — including the two where the diagonal meets
 * the edges.
 *
 * CSS can't round a polygon vertex, so we build a clip-path polygon and
 * trace each rounded corner as a circular arc sampled into points.
 * Coordinates stay relative (% + px + cut), so one shape works at any card size.
 */

/** A coordinate = pct% + px + cut × (the cut size). */
type Coord = { pct: number; px: number; cut: number };

const at = (pct: number, px = 0, cut = 0): Coord => ({ pct, px, cut });

const lerp3 = (a: Coord, b: Coord, c: Coord, wa: number, wb: number, wc: number): Coord => ({
  pct: a.pct * wa + b.pct * wb + c.pct * wc,
  px: a.px * wa + b.px * wb + c.px * wc,
  cut: a.cut * wa + b.cut * wb + c.cut * wc,
});

/**
 * Sample a circular arc from p0 to p1 whose tangents meet at `ctrl`, turning
 * by `turn` radians. A plain quadratic Bézier is not a circle, and a few
 * samples read as facets on a large photo, so this is the rational form
 * (middle weight cos(turn/2)), which is exact, sampled about every 7.5°.
 */
function arc(p0: Coord[], ctrl: Coord[], p1: Coord[], turn = Math.PI / 2): Coord[][] {
  const w = Math.cos(turn / 2);
  const steps = Math.max(2, Math.round(turn / (Math.PI / 24)));
  const points: Coord[][] = [p0];
  for (let i = 1; i < steps; i++) {
    const s = i / steps;
    const b0 = (1 - s) ** 2;
    const b1 = 2 * w * (1 - s) * s;
    const b2 = s ** 2;
    const sum = b0 + b1 + b2;
    const [w0, w1, w2] = [b0 / sum, b1 / sum, b2 / sum];
    points.push([lerp3(p0[0], ctrl[0], p1[0], w0, w1, w2), lerp3(p0[1], ctrl[1], p1[1], w0, w1, w2)]);
  }
  points.push(p1);
  return points;
}

function format(c: Coord, cutVar: string): string {
  const terms = [`${c.pct}%`];
  if (Math.abs(c.px) > 0.01) terms.push(`${c.px > 0 ? "+" : "-"} ${Math.abs(c.px).toFixed(2)}px`);
  if (Math.abs(c.cut) > 0.001) terms.push(`${c.cut > 0 ? "+" : "-"} ${Math.abs(c.cut).toFixed(3)} * ${cutVar}`);
  return `calc(${terms.join(" ")})`;
}

/** Reflect a coordinate across the vertical centre line: x -> 100% - x. */
const mirrorX = (c: Coord): Coord => ({ pct: 100 - c.pct, px: -c.px, cut: -c.cut });

/**
 * @param cutVar CSS length of the diagonal cut, e.g. "var(--card-cut-l)"
 * @param corner which corner the diagonal cuts (Figma uses both)
 * @param r      corner radius in px (Figma: 24)
 */
export function cutCornerPolygon(
  cutVar: string,
  corner: "bottom-right" | "bottom-left" = "bottom-right",
  r = 24,
): string {
  // Tangent length where the diagonal meets an edge (135° corner): r·tan(22.5°)
  const t = r * Math.tan(Math.PI / 8); // ≈ 0.4142 r
  const d = t / Math.SQRT2; // the same distance projected on the diagonal

  const points: Coord[][] = [
    // top edge, left → right
    [at(0, r), at(0)],
    [at(100, -r), at(0)],
    ...arc([at(100, -r), at(0)], [at(100), at(0)], [at(100), at(0, r)]).slice(1),
    // right edge down to the diagonal
    [at(100), at(100, -t, -1)],
    ...arc(
      [at(100), at(100, -t, -1)],
      [at(100), at(100, 0, -1)],
      [at(100, -d), at(100, d, -1)],
      Math.PI / 4,
    ).slice(1),
    // the diagonal
    [at(100, d, -1), at(100, -d)],
    ...arc(
      [at(100, d, -1), at(100, -d)],
      [at(100, 0, -1), at(100)],
      [at(100, -t, -1), at(100)],
      Math.PI / 4,
    ).slice(1),
    // bottom edge, right → left
    [at(0, r), at(100)],
    ...arc([at(0, r), at(100)], [at(0), at(100)], [at(0), at(100, -r)]).slice(1),
    // left edge up
    [at(0), at(0, r)],
    ...arc([at(0), at(0, r)], [at(0), at(0)], [at(0, r), at(0)]).slice(1),
  ];

  // The shape is built with the cut at the bottom right; the other one is the
  // same polygon reflected, which keeps a single description of the geometry.
  const placed = corner === "bottom-left" ? points.map(([x, y]) => [mirrorX(x!), y!]) : points;

  const list = placed.map(([x, y]) => `${format(x!, cutVar)} ${format(y!, cutVar)}`).join(", ");
  return `polygon(${list})`;
}
