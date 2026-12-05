import { triangleNormal, type Mesh3D } from './mesh';

/** Binary STL (80 byte header, uint32 count, 50 bytes per facet). Units are mm. */
export function toBinaryStl(mesh: Mesh3D, name = 'GridSTL'): ArrayBuffer {
  const count = mesh.triangles.length;
  const buf = new ArrayBuffer(84 + count * 50);
  const dv = new DataView(buf);
  const header = new TextEncoder().encode(`${name} (units: mm)`.slice(0, 79));
  new Uint8Array(buf).set(header, 0);
  dv.setUint32(80, count, true);
  let o = 84;
  mesh.triangles.forEach((t, i) => {
    const nrm = triangleNormal(mesh, i);
    for (const v of [nrm.x, nrm.y, nrm.z]) { dv.setFloat32(o, v, true); o += 4; }
    for (const k of t) {
      const p = mesh.vertices[k];
      for (const v of [p.x, p.y, p.z]) { dv.setFloat32(o, v, true); o += 4; }
    }
    dv.setUint16(o, 0, true);
    o += 2;
  });
  return buf;
}

/** ASCII STL (human readable, handy for learning the format). */
export function toAsciiStl(mesh: Mesh3D, name = 'gridstl'): string {
  const lines: string[] = [`solid ${name}`];
  mesh.triangles.forEach((t, i) => {
    const n = triangleNormal(mesh, i);
    lines.push(`facet normal ${n.x} ${n.y} ${n.z}`, 'outer loop');
    for (const k of t) {
      const p = mesh.vertices[k];
      lines.push(`vertex ${p.x} ${p.y} ${p.z}`);
    }
    lines.push('endloop', 'endfacet');
  });
  lines.push(`endsolid ${name}`);
  return lines.join('\n') + '\n';
}

/** Minimal binary STL reader used by the tests (and handy for debugging). */
export function readBinaryStl(buf: ArrayBuffer): { normals: number[][]; triangles: number[][][] } {
  const dv = new DataView(buf);
  const count = dv.getUint32(80, true);
  const normals: number[][] = [];
  const triangles: number[][][] = [];
  let o = 84;
  for (let i = 0; i < count; i++) {
    const f = (): number => { const v = dv.getFloat32(o, true); o += 4; return v; };
    normals.push([f(), f(), f()]);
    triangles.push([[f(), f(), f()], [f(), f(), f()], [f(), f(), f()]]);
    o += 2;
  }
  return { normals, triangles };
}
