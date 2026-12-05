import { onSegmentInterior, orient, pointInRing, ringEdges, samePoint, segmentsIntersect, signedArea } from './geometry';
import type { Ring, Shape, Vec2 } from './types';

export type IssueKind =
  | 'selfIntersection'
  | 'duplicateVertex'
  | 'zeroArea'
  | 'holeOutside'
  | 'holeTouchesOuter'
  | 'holeOverlap'
  | 'holeContained';

/** Ring ids: 0 = outer outline, k >= 1 = hole k (1-based, in `Shape.holes` order). */
export interface Issue {
  kind: IssueKind;
  rings: number[];
  /** Points to mark (duplicate vertices, representative points). */
  points: Vec2[];
  /** Segments to mark (the offending edges). */
  segments: [Vec2, Vec2][];
}

export const AREA_EPS = 1e-9;

export function ringById(shape: Shape, id: number): Ring | null {
  return id === 0 ? shape.outer : (shape.holes[id - 1] ?? null);
}

function checkRing(ring: Ring, id: number, out: Issue[]): void {
  const n = ring.length;
  // duplicate vertices
  const dupIdx = new Set<number>();
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (samePoint(ring[i], ring[j])) {
        dupIdx.add(i);
        dupIdx.add(j);
      }
    }
  }
  if (dupIdx.size) {
    out.push({ kind: 'duplicateVertex', rings: [id], points: [...dupIdx].map((i) => ring[i]), segments: [] });
  }

  if (isCollinear(ring)) {
    out.push({ kind: 'zeroArea', rings: [id], points: [], segments: ringEdges(ring) });
    return;
  }

  // self intersection (zero-length edges are skipped: they are already reported as duplicates)
  const edges = ringEdges(ring);
  const badSet = new Set<number>();
  for (let i = 0; i < n; i++) {
    const [a, b] = edges[i];
    if (samePoint(a, b)) continue;
    for (let j = i + 1; j < n; j++) {
      const [c, d] = edges[j];
      if (samePoint(c, d)) continue;
      const adjacent = j === i + 1 || (i === 0 && j === n - 1);
      let hit: boolean;
      if (adjacent) {
        // Neighbouring edges share one vertex; they only collide if they fold back onto each other (a spike).
        const shared = j === i + 1 ? b : a;
        const p = j === i + 1 ? a : b; // far end of edge i
        const q = j === i + 1 ? d : c; // far end of edge j
        hit = onSegmentInterior(q, shared, p) || onSegmentInterior(p, shared, q);
      } else {
        hit = segmentsIntersect(a, b, c, d);
      }
      if (hit) {
        badSet.add(i);
        badSet.add(j);
      }
    }
  }
  if (badSet.size) {
    out.push({ kind: 'selfIntersection', rings: [id], points: [], segments: [...badSet].map((i) => edges[i]) });
  } else if (Math.abs(signedArea(ring)) < AREA_EPS) {
    out.push({ kind: 'zeroArea', rings: [id], points: [], segments: edges });
  }
}

/** All vertices on one straight line (including the case of fewer than 3 distinct points). */
function isCollinear(ring: Ring): boolean {
  const a = ring[0];
  const b = ring.find((p) => !samePoint(p, a));
  if (!b) return true;
  return ring.every((p) => orient(a, b, p) === 0);
}

/** Segments of A and B that touch or cross each other. */
function interactingSegments(A: Ring, B: Ring): [Vec2, Vec2][] {
  const ea = ringEdges(A);
  const eb = ringEdges(B);
  const sa = new Set<number>();
  const sb = new Set<number>();
  ea.forEach(([a, b], i) =>
    eb.forEach(([c, d], j) => {
      if (segmentsIntersect(a, b, c, d)) {
        sa.add(i);
        sb.add(j);
      }
    }),
  );
  return [...[...sa].map((i) => ea[i]), ...[...sb].map((j) => eb[j])];
}

/** Detects every invalid configuration listed in the spec. An empty list means the section is valid. */
export function validateShape(shape: Shape): Issue[] {
  const issues: Issue[] = [];
  if (!shape.outer) return issues;
  const rings: { id: number; ring: Ring }[] = [{ id: 0, ring: shape.outer }];
  shape.holes.forEach((h, i) => rings.push({ id: i + 1, ring: h }));

  const degenerate = new Set<number>();
  for (const { id, ring } of rings) {
    checkRing(ring, id, issues);
    if (issues.some((i) => i.kind === 'zeroArea' && i.rings[0] === id)) degenerate.add(id);
  }

  for (let i = 0; i < rings.length; i++) {
    for (let j = i + 1; j < rings.length; j++) {
      const A = rings[i];
      const B = rings[j];
      if (degenerate.has(A.id) || degenerate.has(B.id)) continue;
      const segs = interactingSegments(A.ring, B.ring);
      if (segs.length) {
        issues.push({ kind: A.id === 0 ? 'holeTouchesOuter' : 'holeOverlap', rings: [A.id, B.id], points: [], segments: segs });
        continue;
      }
      if (A.id === 0) {
        if (pointInRing(B.ring[0], A.ring) !== 1) {
          issues.push({ kind: 'holeOutside', rings: [B.id], points: [], segments: ringEdges(B.ring) });
        }
      } else if (pointInRing(B.ring[0], A.ring) === 1) {
        issues.push({ kind: 'holeContained', rings: [A.id, B.id], points: [], segments: ringEdges(B.ring) });
      } else if (pointInRing(A.ring[0], B.ring) === 1) {
        issues.push({ kind: 'holeContained', rings: [B.id, A.id], points: [], segments: ringEdges(A.ring) });
      }
    }
  }
  return issues;
}
