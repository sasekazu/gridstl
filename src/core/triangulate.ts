import earcut from 'earcut';
import { onSegmentInterior, signedArea, triArea } from './geometry';
import type { Ring, Shape, Tri, Vec2 } from './types';

export interface SectionRing {
  /** Index of the first vertex of this ring in `Section.vertices`. */
  start: number;
  count: number;
  hole: boolean;
  /** True when the drawn vertex order was reversed to normalise orientation (drawn index i -> start + count-1-i). */
  reversed: boolean;
  /** Ring id as used by the validator (0 = outer, k = hole k). */
  id: number;
}

/**
 * The 2D cross-section as vertex / triangle arrays (the data that is shown in the tables and exported to Excel).
 * Vertex order: outer ring first (counter-clockwise), then each hole (clockwise).
 */
export interface Section {
  vertices: Vec2[];
  rings: SectionRing[];
  /** Counter-clockwise triangles (indices into `vertices`, 0-based). */
  triangles: Tri[];
}

/**
 * Normalises ring orientation (outer = CCW, holes = CW) and flattens all rings into one vertex list.
 * Works for any shape, valid or not, so vertex numbers are always defined.
 */
export function buildSectionVertices(shape: Shape): Pick<Section, 'vertices' | 'rings'> {
  const vertices: Vec2[] = [];
  const rings: SectionRing[] = [];
  const add = (ring: Ring, hole: boolean, id: number): void => {
    const area = signedArea(ring);
    const wantCcw = !hole;
    const reverse = area !== 0 && area > 0 !== wantCcw;
    const ordered = reverse ? [...ring].reverse() : ring;
    rings.push({ start: vertices.length, count: ordered.length, hole, reversed: reverse, id });
    for (const p of ordered) vertices.push({ x: p.x, y: p.y });
  };
  if (shape.outer) {
    add(shape.outer, false, 0);
    shape.holes.forEach((h, i) => add(h, true, i + 1));
  }
  return { vertices, rings };
}

/**
 * Earcut ignores collinear vertices: a boundary vertex in the middle of a straight edge may be skipped, and a
 * triangle edge may pass straight through other (e.g. hole) vertices. Either would leave T-junctions, so the caps
 * and the side walls would not share edges and the mesh would not be watertight.
 * Split every triangle at any vertex that lies strictly inside one of its edges (area and coverage are unchanged).
 */
export function resolveTJunctions(vertices: readonly Vec2[], triangles: Tri[]): void {
  const stack: number[] = triangles.map((_, i) => i);
  while (stack.length) {
    const k = stack.pop()!;
    const t = triangles[k];
    let split = false;
    for (let e = 0; e < 3 && !split; e++) {
      const a = t[e];
      const b = t[(e + 1) % 3];
      const c = t[(e + 2) % 3];
      for (let v = 0; v < vertices.length; v++) {
        if (v === a || v === b || v === c) continue;
        if (onSegmentInterior(vertices[v], vertices[a], vertices[b])) {
          triangles[k] = [a, v, c];
          triangles.push([v, b, c]);
          stack.push(k, triangles.length - 1);
          split = true;
          break;
        }
      }
    }
  }
}

/** Sum of triangle areas of a section. */
export function sectionArea(vertices: readonly Vec2[], triangles: readonly Tri[]): number {
  let s = 0;
  for (const [a, b, c] of triangles) s += triArea(vertices[a], vertices[b], vertices[c]);
  return s;
}

/** Area of the region described by the rings (outer minus holes), independent of the triangulation. */
export function shapeArea(shape: Shape): number {
  if (!shape.outer) return 0;
  return Math.abs(signedArea(shape.outer)) - shape.holes.reduce((s, h) => s + Math.abs(signedArea(h)), 0);
}

/**
 * Triangulates a VALID shape (see validateShape). Only the user's vertices are used.
 * Returns null if the result does not cover the region exactly (should not happen for valid input).
 */
export function triangulate(shape: Shape): Section | null {
  const { vertices, rings } = buildSectionVertices(shape);
  if (!rings.length) return null;
  const flat: number[] = [];
  for (const p of vertices) flat.push(p.x, p.y);
  const holeStarts = rings.filter((r) => r.hole).map((r) => r.start);
  const raw = earcut(flat, holeStarts.length ? holeStarts : undefined, 2);
  const triangles: Tri[] = [];
  for (let i = 0; i + 2 < raw.length; i += 3) {
    let tri: Tri = [raw[i], raw[i + 1], raw[i + 2]];
    // Make every triangle counter-clockwise (earcut already does, but never rely on it for watertightness).
    if (triArea(vertices[tri[0]], vertices[tri[1]], vertices[tri[2]]) < 0) tri = [tri[0], tri[2], tri[1]];
    triangles.push(tri);
  }
  resolveTJunctions(vertices, triangles);
  const expected = shapeArea(shape);
  const got = sectionArea(vertices, triangles);
  const tol = 1e-9 * Math.max(1, expected) + 1e-9;
  if (!triangles.length || Math.abs(got - expected) > tol * 100 || triangles.some((t) => triArea(vertices[t[0]], vertices[t[1]], vertices[t[2]]) <= 0)) {
    return null;
  }
  return { vertices, rings, triangles };
}
