// Tree geometry (in the SVG's 452×604 viewBox) and ornament placement.

export const TREE_WIDTH = 452;
export const TREE_HEIGHT = 604;

/** Outline of the green part of the tree, clockwise from the tip. */
export const TREE_OUTLINE: ReadonlyArray<readonly [number, number]> = [
  [226, 0], [306, 147], [265, 147], [355, 293], [305, 293], [403, 439], [355, 439],
  [452, 549], [0, 549], [97, 439], [49, 439], [147, 293], [97, 293], [187, 147], [146, 147],
];

export const TREE_POINTS = TREE_OUTLINE.map(([x, y]) => `${x},${y}`).join(" ");

export interface Point {
  x: number;
  y: number;
}

function insideOutline({ x, y }: Point): boolean {
  let inside = false;
  for (let i = 0, j = TREE_OUTLINE.length - 1; i < TREE_OUTLINE.length; j = i++) {
    const [xi, yi] = TREE_OUTLINE[i];
    const [xj, yj] = TREE_OUTLINE[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToOutline({ x, y }: Point): number {
  let min = Infinity;
  for (let i = 0, j = TREE_OUTLINE.length - 1; i < TREE_OUTLINE.length; j = i++) {
    const [x1, y1] = TREE_OUTLINE[j];
    const [x2, y2] = TREE_OUTLINE[i];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
    min = Math.min(min, Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)));
  }
  return min;
}

/** Small seeded PRNG so the layout is the same on every page load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Minimum distance between ornament centres; tightens as the tree fills up. */
const SPACINGS = [52, 44, 38, 32, 27, 23, 19, 16, 13];

export interface OrnamentLayout {
  points: Point[];
  /** Ornament height in viewBox units (smaller when the tree is crowded). */
  size: number;
}

/**
 * Spreads `count` ornaments over the tree. The sequence is seeded, so at the
 * same spacing the first N positions never change when more ornaments are added.
 * Spacing (and ornament size) only shrinks once the tree is too full.
 * May return fewer than `count` points if the tree is completely full.
 */
export function placeOrnaments(count: number): OrnamentLayout {
  const cached = layoutCache.get(count);
  if (cached) return cached;
  const layout = computeLayout(count);
  layoutCache.set(count, layout);
  return layout;
}

// The layout depends only on the count, so each count is computed once per server process.
const layoutCache = new Map<number, OrnamentLayout>();

function computeLayout(count: number): OrnamentLayout {
  let best: OrnamentLayout = { points: [], size: 36 };
  for (const spacing of SPACINGS) {
    // Ornaments are taller than wide, so size them to the spacing to avoid overlaps.
    const size = Math.min(36, spacing * 0.75);
    const random = mulberry32(1225);
    const points: Point[] = [];
    for (let attempts = 0; points.length < count && attempts < 4000 + count * 300; attempts++) {
      const candidate = { x: random() * TREE_WIDTH, y: 24 + random() * 520 };
      if (!insideOutline(candidate)) continue;
      if (distanceToOutline(candidate) < size / 2 + 3) continue;
      if (points.some((p) => Math.hypot(p.x - candidate.x, p.y - candidate.y) < spacing)) continue;
      points.push(candidate);
    }
    if (points.length === count) return { points, size };
    if (points.length > best.points.length) best = { points, size };
  }
  return best;
}
