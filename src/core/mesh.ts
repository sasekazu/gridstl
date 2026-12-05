import type { Section } from './triangulate';
import type { Tri, Vec3 } from './types';

export type FaceKind = 'bottom' | 'top' | 'side';

export interface FaceInfo {
  kind: FaceKind;
  /** Index of the 2D triangle this cap triangle comes from. */
  tri2d?: number;
  /** 2D vertex indices (a, b) of the outline edge this wall triangle belongs to. */
  edge2d?: [number, number];
}

/**
 * Closed triangle mesh. Vertices 0..n-1 are the section vertices at z = 0 (bottom),
 * vertices n..2n-1 are the same points at z = height (top). Triangles are counter-clockwise seen from outside.
 */
export interface Mesh3D {
  /** Number of section vertices (n). */
  n: number;
  vertices: Vec3[];
  triangles: Tri[];
  faces: FaceInfo[];
}

/** Extrudes a section along +Z. */
export function extrude(section: Section, height: number): Mesh3D {
  const n = section.vertices.length;
  const vertices: Vec3[] = [
    ...section.vertices.map((p) => ({ x: p.x, y: p.y, z: 0 })),
    ...section.vertices.map((p) => ({ x: p.x, y: p.y, z: height })),
  ];
  const triangles: Tri[] = [];
  const faces: FaceInfo[] = [];

  // Top cap (+Z): same winding as the CCW section triangles.
  section.triangles.forEach(([a, b, c], i) => {
    triangles.push([a + n, b + n, c + n]);
    faces.push({ kind: 'top', tri2d: i });
  });
  // Bottom cap (-Z): reversed winding.
  section.triangles.forEach(([a, b, c], i) => {
    triangles.push([a, c, b]);
    faces.push({ kind: 'bottom', tri2d: i });
  });
  // Side walls. Outer ring is CCW and holes are CW, so the outside of the solid is always to the right of an edge.
  for (const ring of section.rings) {
    for (let i = 0; i < ring.count; i++) {
      const a = ring.start + i;
      const b = ring.start + ((i + 1) % ring.count);
      triangles.push([a, b, b + n]);
      faces.push({ kind: 'side', edge2d: [a, b] });
      triangles.push([a, b + n, a + n]);
      faces.push({ kind: 'side', edge2d: [a, b] });
    }
  }
  return { n, vertices, triangles, faces };
}

export function triangleNormal(mesh: Mesh3D, i: number): Vec3 {
  const [a, b, c] = mesh.triangles[i].map((k) => mesh.vertices[k]);
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
  const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
  const x = uy * vz - uz * vy;
  const y = uz * vx - ux * vz;
  const z = ux * vy - uy * vx;
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

/** Signed volume by summing tetrahedra against the origin (positive for outward-facing normals). */
export function meshVolume(mesh: Mesh3D): number {
  let v = 0;
  for (const [i, j, k] of mesh.triangles) {
    const a = mesh.vertices[i], b = mesh.vertices[j], c = mesh.vertices[k];
    v += (a.x * (b.y * c.z - b.z * c.y) - a.y * (b.x * c.z - b.z * c.x) + a.z * (b.x * c.y - b.y * c.x)) / 6;
  }
  return v;
}

export interface WatertightReport {
  watertight: boolean;
  /** Edges used by only one triangle. */
  boundaryEdges: number;
  /** Edges used by more than two triangles. */
  nonManifoldEdges: number;
  /** Edges whose two triangles traverse them in the same direction (inconsistent normals). */
  inconsistentEdges: number;
}

/** Every undirected edge must be used exactly twice, once in each direction. */
export function checkWatertight(mesh: Mesh3D): WatertightReport {
  const dirs = new Map<string, number[]>();
  for (const t of mesh.triangles) {
    for (let e = 0; e < 3; e++) {
      const a = t[e];
      const b = t[(e + 1) % 3];
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      const list = dirs.get(key) ?? [];
      list.push(a < b ? 1 : -1);
      dirs.set(key, list);
    }
  }
  let boundaryEdges = 0, nonManifoldEdges = 0, inconsistentEdges = 0;
  for (const list of dirs.values()) {
    if (list.length === 1) boundaryEdges++;
    else if (list.length > 2) nonManifoldEdges++;
    else if (list[0] === list[1]) inconsistentEdges++;
  }
  return { watertight: !boundaryEdges && !nonManifoldEdges && !inconsistentEdges, boundaryEdges, nonManifoldEdges, inconsistentEdges };
}

/** Axis-aligned bounding box of the mesh. */
export function meshBounds(mesh: Mesh3D): { min: Vec3; max: Vec3 } {
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const v of mesh.vertices) {
    min.x = Math.min(min.x, v.x); min.y = Math.min(min.y, v.y); min.z = Math.min(min.z, v.z);
    max.x = Math.max(max.x, v.x); max.y = Math.max(max.y, v.y); max.z = Math.max(max.z, v.z);
  }
  return { min, max };
}
