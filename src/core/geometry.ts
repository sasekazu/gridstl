import { EPS, type Ring, type Vec2 } from './types';

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function samePoint(a: Vec2, b: Vec2): boolean {
  return Math.abs(a.x - b.x) <= EPS && Math.abs(a.y - b.y) <= EPS;
}

/** Signed area of a ring (positive = counter-clockwise in a y-up system). */
export function signedArea(ring: readonly Vec2[]): number {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

/** Sign of the cross product (b-a)x(c-a) with a scale-aware tolerance: 1 = left turn (CCW), -1 = right, 0 = collinear. */
export function orient(a: Vec2, b: Vec2, c: Vec2): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const acx = c.x - a.x;
  const acy = c.y - a.y;
  const v = abx * acy - aby * acx;
  const tol = EPS * Math.max(1, Math.hypot(abx, aby) * Math.hypot(acx, acy));
  return v > tol ? 1 : v < -tol ? -1 : 0;
}

/** True when p lies on the closed segment ab. */
export function onSegment(p: Vec2, a: Vec2, b: Vec2): boolean {
  if (orient(a, b, p) !== 0) return false;
  return (
    p.x >= Math.min(a.x, b.x) - EPS &&
    p.x <= Math.max(a.x, b.x) + EPS &&
    p.y >= Math.min(a.y, b.y) - EPS &&
    p.y <= Math.max(a.y, b.y) + EPS
  );
}

/** True when p lies strictly inside segment ab (not at the endpoints). */
export function onSegmentInterior(p: Vec2, a: Vec2, b: Vec2): boolean {
  return onSegment(p, a, b) && !samePoint(p, a) && !samePoint(p, b);
}

/** Closed-segment intersection test: crossing, touching and collinear overlap all count. */
export function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(c, a, b)) return true;
  if (o2 === 0 && onSegment(d, a, b)) return true;
  if (o3 === 0 && onSegment(a, c, d)) return true;
  if (o4 === 0 && onSegment(b, c, d)) return true;
  return false;
}

/** 1 = strictly inside, 0 = on the boundary, -1 = outside. */
export function pointInRing(p: Vec2, ring: readonly Vec2[]): 1 | 0 | -1 {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j];
    const b = ring[i];
    if (onSegment(p, a, b)) return 0;
    if (a.y > p.y !== b.y > p.y) {
      const x = ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x;
      if (p.x < x) inside = !inside;
    }
  }
  return inside ? 1 : -1;
}

/** Closest point on segment ab to p, with its parameter t in [0,1] and the distance. */
export function closestOnSegment(p: Vec2, a: Vec2, b: Vec2): { point: Vec2; t: number; dist: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const point = { x: a.x + t * dx, y: a.y + t * dy };
  return { point, t, dist: dist(p, point) };
}

export function ringEdges(ring: Ring): [Vec2, Vec2][] {
  return ring.map((p, i) => [p, ring[(i + 1) % ring.length]] as [Vec2, Vec2]);
}

export function triArea(a: Vec2, b: Vec2, c: Vec2): number {
  return cross(sub(b, a), sub(c, a)) / 2;
}
