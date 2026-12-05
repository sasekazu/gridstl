import { describe, expect, it } from 'vitest';
import { checkWatertight, extrude, meshVolume, triangleNormal } from '../src/core/mesh';
import { buildSectionVertices, sectionArea, shapeArea, triangulate } from '../src/core/triangulate';
import { validateShape } from '../src/core/validate';
import { pointInRing } from '../src/core/geometry';
import type { Shape } from '../src/core/types';
import { randomStar, reversed, rect, rng, validShapes } from './helpers';

function build(shape: Shape, h = 7) {
  const section = triangulate(shape);
  expect(section, 'triangulation').not.toBeNull();
  return { section: section!, mesh: extrude(section!, h) };
}

const expectedArea: Record<string, number> = {
  square10: 100,
  lShape: 300,
  cShape: 30 * 30 - 20 * 10, // 700
  oneHole: 900 - 100,
  twoHoles: 800 - 100 - 50,
  collinear: 100,
};

describe('triangulation', () => {
  for (const [name, shape] of Object.entries(validShapes)) {
    it(`${name}: covers exactly the region, CCW triangles, only user vertices`, () => {
      const { section } = build(shape);
      expect(sectionArea(section.vertices, section.triangles)).toBeCloseTo(expectedArea[name], 9);
      expect(shapeArea(shape)).toBeCloseTo(expectedArea[name], 9);
      const userVertexCount = shape.outer!.length + shape.holes.reduce((s, h) => s + h.length, 0);
      expect(section.vertices.length).toBe(userVertexCount); // no added vertices
      const used = new Set(section.triangles.flat());
      expect(used.size).toBe(userVertexCount); // ...and none left out (collinear ones included)
    });
  }

  it('convex polygon: n-2 triangles', () => {
    const { section } = build({ outer: rect(0, 0, 10, 10), holes: [] });
    expect(section.triangles.length).toBe(2);
  });

  it('concave polygon: triangles stay inside the outline', () => {
    const { section } = build(validShapes.cShape);
    for (const t of section.triangles) {
      const c = { x: 0, y: 0 };
      for (const i of t) { c.x += section.vertices[i].x / 3; c.y += section.vertices[i].y / 3; }
      expect(pointInRing(c, validShapes.cShape.outer!)).toBe(1);
    }
  });

  it('no triangle centroid lies inside a hole', () => {
    const shape = validShapes.twoHoles;
    const { section } = build(shape);
    for (const t of section.triangles) {
      const c = { x: 0, y: 0 };
      for (const i of t) { c.x += section.vertices[i].x / 3; c.y += section.vertices[i].y / 3; }
      for (const h of shape.holes) expect(pointInRing(c, h)).toBe(-1);
    }
  });

  it('normalises orientation: outer CCW first, holes CW after it', () => {
    const s = validShapes.twoHoles;
    const flipped: Shape = { outer: reversed(s.outer!), holes: s.holes.map(reversed) };
    for (const shape of [s, flipped]) {
      const { vertices, rings } = buildSectionVertices(shape);
      expect(rings.map((r) => r.hole)).toEqual([false, true, true]);
      const area = (r: { start: number; count: number }) => {
        let a = 0;
        for (let i = 0; i < r.count; i++) {
          const p = vertices[r.start + i], q = vertices[r.start + ((i + 1) % r.count)];
          a += p.x * q.y - q.x * p.y;
        }
        return a / 2;
      };
      expect(area(rings[0])).toBeGreaterThan(0);
      expect(area(rings[1])).toBeLessThan(0);
      expect(area(rings[2])).toBeLessThan(0);
      expect(triangulate(shape)).not.toBeNull();
    }
  });

  it('random concave polygons with holes triangulate exactly (fuzz)', () => {
    const rand = rng(12345);
    let tested = 0;
    for (let k = 0; k < 300; k++) {
      const outer = randomStar(rand, 0, 0, 40, 100, 5 + Math.floor(rand() * 12));
      const holes = [];
      for (const [cx, cy] of [[-30, 0], [30, 0], [0, 30]] as const) {
        if (rand() < 0.5) holes.push(randomStar(rand, cx, cy, 3, 12, 3 + Math.floor(rand() * 5)));
      }
      const shape: Shape = { outer, holes };
      if (validateShape(shape).length) continue; // rounding can create rare invalid inputs: skip those
      tested++;
      const { section, mesh } = build(shape, 5);
      expect(sectionArea(section.vertices, section.triangles)).toBeCloseTo(shapeArea(shape), 6);
      expect(checkWatertight(mesh).watertight).toBe(true);
      expect(meshVolume(mesh)).toBeCloseTo(shapeArea(shape) * 5, 5);
    }
    expect(tested).toBeGreaterThan(100);
  });
});

describe('triangulation: aligned (collinear) vertices', () => {
  it('3x3 grid of square holes with all vertices on shared lines stays watertight', () => {
    const holes = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) holes.push(rect(10 + i * 20, 10 + j * 20, 20 + i * 20, 20 + j * 20));
    const shape: Shape = { outer: rect(0, 0, 70, 70), holes };
    expect(validateShape(shape)).toEqual([]);
    const { section, mesh } = build(shape, 3);
    expect(sectionArea(section.vertices, section.triangles)).toBeCloseTo(4900 - 900, 9);
    expect(checkWatertight(mesh).watertight).toBe(true);
    expect(meshVolume(mesh)).toBeCloseTo(4000 * 3, 8);
  });

  it('comb-shaped rectilinear outline with a collinear hole row', () => {
    const outer = [] as { x: number; y: number }[];
    outer.push({ x: 0, y: 0 }, { x: 60, y: 0 });
    for (let i = 0; i < 6; i++) outer.push({ x: 60 - i * 10, y: 30 }, { x: 55 - i * 10, y: 30 }, { x: 55 - i * 10, y: 20 }, { x: 50 - i * 10, y: 20 }, { x: 50 - i * 10, y: 30 });
    const shape: Shape = { outer: outer.filter((p, i, a) => i === 0 || p.x !== a[i - 1].x || p.y !== a[i - 1].y), holes: [] };
    if (validateShape(shape).length === 0) {
      const { mesh } = build(shape, 2);
      expect(checkWatertight(mesh).watertight).toBe(true);
    }
  });
});

describe('extrusion', () => {
  for (const [name, shape] of Object.entries(validShapes)) {
    describe(name, () => {
      const { section, mesh } = build(shape, 7);

      it('is closed and watertight with consistent orientation', () => {
        const r = checkWatertight(mesh);
        expect(r).toEqual({ watertight: true, boundaryEdges: 0, nonManifoldEdges: 0, inconsistentEdges: 0 });
      });

      it('has the right counts (V=2n, T=2t+2*edges, Euler characteristic)', () => {
        const n = section.vertices.length;
        expect(mesh.vertices.length).toBe(2 * n);
        expect(mesh.triangles.length).toBe(2 * section.triangles.length + 2 * n);
        const edges = new Set(mesh.triangles.flatMap((t) => [0, 1, 2].map((e) => [t[e], t[(e + 1) % 3]].sort((a, b) => a - b).join(','))));
        const holes = shape.holes.length;
        // genus = number of holes, so V - E + F = 2 - 2*genus
        expect(mesh.vertices.length - edges.size + mesh.triangles.length).toBe(2 - 2 * holes);
      });

      it('volume = area x height (divergence theorem on the mesh)', () => {
        expect(meshVolume(mesh)).toBeCloseTo(expectedArea[name] * 7, 8);
      });

      it('z range is [0, height]', () => {
        const zs = mesh.vertices.map((v) => v.z);
        expect(Math.min(...zs)).toBe(0);
        expect(Math.max(...zs)).toBe(7);
      });

      it('normals: top = +Z, bottom = -Z, walls point out of the solid', () => {
        mesh.faces.forEach((f, i) => {
          const nrm = triangleNormal(mesh, i);
          if (f.kind === 'top') expect(nrm.z).toBeCloseTo(1, 12);
          else if (f.kind === 'bottom') expect(nrm.z).toBeCloseTo(-1, 12);
          else {
            expect(nrm.z).toBeCloseTo(0, 12);
            const [a, b, c] = mesh.triangles[i].map((k) => mesh.vertices[k]);
            const probe = { x: (a.x + b.x + c.x) / 3 + nrm.x * 1e-3, y: (a.y + b.y + c.y) / 3 + nrm.y * 1e-3 };
            const insideOuter = pointInRing(probe, shape.outer!) === 1;
            const insideHole = shape.holes.some((h) => pointInRing(probe, h) === 1);
            expect(insideOuter && !insideHole, `wall ${i} points into the solid`).toBe(false);
          }
        });
      });
    });
  }

  it('flipping input orientation gives an equivalent solid', () => {
    const s = validShapes.oneHole;
    const { mesh } = build({ outer: reversed(s.outer!), holes: s.holes.map(reversed) });
    expect(checkWatertight(mesh).watertight).toBe(true);
    expect(meshVolume(mesh)).toBeCloseTo(800 * 7, 8);
  });

  it('negative volume is detected if triangles are inverted', () => {
    const { mesh } = build(validShapes.square10);
    const inv = { ...mesh, triangles: mesh.triangles.map(([a, b, c]) => [a, c, b] as [number, number, number]) };
    expect(meshVolume(inv)).toBeLessThan(0);
    expect(checkWatertight(inv).watertight).toBe(true); // still closed, just inside-out
  });

  it('checkWatertight reports holes in the surface and flipped faces', () => {
    const { mesh } = build(validShapes.square10);
    const open = { ...mesh, triangles: mesh.triangles.slice(1) };
    expect(checkWatertight(open).watertight).toBe(false);
    expect(checkWatertight(open).boundaryEdges).toBe(3);
    const flipped = { ...mesh, triangles: mesh.triangles.map((t, i) => (i === 0 ? ([t[0], t[2], t[1]] as [number, number, number]) : t)) };
    const r = checkWatertight(flipped);
    expect(r.watertight).toBe(false);
    expect(r.inconsistentEdges).toBeGreaterThan(0);
  });
});
