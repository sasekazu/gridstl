/** 2D point in mm. */
export interface Vec2 {
  x: number;
  y: number;
}

/** 3D point in mm. */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** A ring is a closed polyline; the closing edge (last -> first) is implicit. */
export type Ring = Vec2[];

/**
 * 2D cross-section as drawn by the user.
 * `outer` is null until the outline has been closed. Holes are only meaningful when `outer` exists.
 */
export interface Shape {
  outer: Ring | null;
  holes: Ring[];
}

export type Tri = [number, number, number];

export const EPS = 1e-9;

/** Coordinates are rounded to this resolution so that grid snapping is stable (mm). */
export const COORD_RESOLUTION = 1e-6;

export function roundCoord(v: number): number {
  return Math.round(v / COORD_RESOLUTION) * COORD_RESOLUTION + 0; // +0 turns -0 into 0
}

export function cloneRing(r: Ring): Ring {
  return r.map((p) => ({ x: p.x, y: p.y }));
}

export function cloneShape(s: Shape): Shape {
  return { outer: s.outer ? cloneRing(s.outer) : null, holes: s.holes.map(cloneRing) };
}
