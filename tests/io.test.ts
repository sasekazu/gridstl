import { describe, expect, it } from 'vitest';
import { extrude } from '../src/core/mesh';
import { readBinaryStl, toAsciiStl, toBinaryStl } from '../src/core/stl';
import { exportExcel, readXlsx } from '../src/core/excel';
import { triangulate } from '../src/core/triangulate';
import { defaultProject, parseProject, ProjectFileError, serializeProject } from '../src/core/project';
import { History } from '../src/core/history';
import { rect, validShapes } from './helpers';

const sec = triangulate(validShapes.oneHole)!;
const mesh = extrude(sec, 4);

describe('STL', () => {
  it('binary: size, count, units and plain geometry only', () => {
    const buf = toBinaryStl(mesh);
    expect(buf.byteLength).toBe(84 + 50 * mesh.triangles.length);
    const stl = readBinaryStl(buf);
    expect(stl.triangles.length).toBe(mesh.triangles.length);
    const zs = stl.triangles.flat().map((v) => v[2]);
    expect(Math.min(...zs)).toBe(0);
    expect(Math.max(...zs)).toBe(4);
    // facet normals are unit length
    for (const n of stl.normals) expect(Math.hypot(...n)).toBeCloseTo(1, 5);
  });
  it('ascii: one facet per triangle', () => {
    const txt = toAsciiStl(mesh);
    expect(txt.match(/facet normal/g)!.length).toBe(mesh.triangles.length);
    expect(txt.startsWith('solid')).toBe(true);
  });
});

describe('Excel (ExcelSTL compatible)', () => {
  it('2D mode: Sheet1 = x,y ; Sheet2 = 1-based triangles ; no header', () => {
    const x = readXlsx(exportExcel(sec, mesh, '2d'));
    expect(x.sheetNames).toEqual(['Sheet1', 'Sheet2']);
    expect(x.sheet1.length).toBe(sec.vertices.length);
    expect(x.sheet1.every((r) => r.length === 2)).toBe(true);
    expect(x.sheet1[0]).toEqual([sec.vertices[0].x, sec.vertices[0].y]);
    expect(x.sheet2.length).toBe(sec.triangles.length);
    expect(x.sheet2.every((r) => r.length === 3)).toBe(true);
    const all = x.sheet2.flat();
    expect(Math.min(...all)).toBe(1);
    expect(Math.max(...all)).toBe(sec.vertices.length);
    expect(x.sheet2[0]).toEqual(sec.triangles[0].map((i) => i + 1));
  });
  it('3D mode: Sheet1 = x,y,z ; Sheet2 = 1-based triangles', () => {
    const x = readXlsx(exportExcel(sec, mesh, '3d'));
    expect(x.sheet1.length).toBe(mesh.vertices.length);
    expect(x.sheet1.every((r) => r.length === 3)).toBe(true);
    expect(x.sheet2.length).toBe(mesh.triangles.length);
    expect(Math.max(...x.sheet2.flat())).toBe(mesh.vertices.length);
  });
  it('matches the structure of the ExcelSTL sample (square-1cm: 4 vertices, 2 triangles)', () => {
    const s = triangulate({ outer: rect(0, 0, 1, 1), holes: [] })!;
    const x = readXlsx(exportExcel(s, extrude(s, 1), '2d'));
    expect(x.sheet1).toEqual([[0, 0], [1, 0], [1, 1], [0, 1]]);
    expect(x.sheet2.length).toBe(2);
  });
});

describe('project file', () => {
  it('round-trips and carries a version', () => {
    const p = defaultProject();
    p.shape = validShapes.twoHoles;
    p.extrudeHeight = 12.5;
    p.grid = { spacing: 2.5 };
    p.display.vertexNumbers2d = false;
    const text = serializeProject(p);
    expect(JSON.parse(text).version).toBe(1);
    expect(parseProject(text)).toEqual(p);
  });
  it('rejects bad files with a clear error', () => {
    expect(() => parseProject('nope')).toThrow(ProjectFileError);
    expect(() => parseProject('{"format":"other","version":1}')).toThrow(/GridSTL/);
    expect(() => parseProject('{"format":"gridstl-project","version":99}')).toThrow(/newer/);
    expect(() => parseProject('{"format":"gridstl-project","version":1,"outer":[[0,0],[1,1]]}')).toThrow(/3 vertices/);
    expect(() => parseProject('{"format":"gridstl-project","version":1,"outer":[[0,0],[1,"a"],[2,2]]}')).toThrow(/pair of numbers/);
    expect(() => parseProject('{"format":"gridstl-project","version":1,"outer":null,"holes":[[[0,0],[1,0],[0,1]]]}')).toThrow(/without/);
  });
  it('fills defaults for missing optional fields', () => {
    const p = parseProject('{"format":"gridstl-project","version":1}');
    expect(p).toEqual(defaultProject());
  });
});

describe('History', () => {
  it('undo / redo', () => {
    const h = new History<number>();
    h.push(1);
    h.push(2);
    expect(h.undo(3)).toBe(2);
    expect(h.undo(2)).toBe(1);
    expect(h.undo(1)).toBeUndefined();
    expect(h.redo(1)).toBe(2);
    expect(h.canRedo).toBe(true);
    h.push(9); // a new edit clears redo
    expect(h.canRedo).toBe(false);
  });
});
