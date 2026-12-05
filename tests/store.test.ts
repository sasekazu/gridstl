import { describe, expect, it } from 'vitest';
import { Store } from '../src/state/store';

function drawOuter(store: Store, pts: [number, number][]): void {
  pts.forEach(([x, y]) => store.addDrawPoint({ x, y }, false));
  store.addDrawPoint(store.drawing[0], true);
}

const SQUARE: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
const CW_SQUARE: [number, number][] = [[0, 0], [0, 10], [10, 10], [10, 0]];

describe('Store: drawing', () => {
  it('starts in outline mode and closes the outline when the start vertex is clicked', () => {
    const s = new Store();
    expect(s.mode).toBe('drawOuter');
    drawOuter(s, SQUARE);
    expect(s.project.shape.outer).toHaveLength(4);
    expect(s.mode).toBe('edit');
    expect(s.derived.section).not.toBeNull();
    expect(s.canExport).toBe(true);
  });

  it('refuses duplicate points and closing with fewer than 3 points', () => {
    const s = new Store();
    s.addDrawPoint({ x: 0, y: 0 }, false);
    expect(s.addDrawPoint({ x: 0, y: 0 }, false)).toBe('duplicate');
    s.addDrawPoint({ x: 5, y: 0 }, false);
    expect(s.addDrawPoint({ x: 0, y: 0 }, true)).toBe('needThree');
    expect(s.project.shape.outer).toBeNull();
  });

  it('cancelling discards the in-progress ring', () => {
    const s = new Store();
    s.addDrawPoint({ x: 0, y: 0 }, false);
    s.addDrawPoint({ x: 5, y: 0 }, false);
    s.cancelDrawing();
    expect(s.drawing).toHaveLength(0);
    expect(s.canUndo).toBe(false);
  });

  it('holes can only be drawn once an outline exists; several can be added', () => {
    const s = new Store();
    s.setMode('drawHole');
    expect(s.mode).toBe('drawOuter');
    drawOuter(s, [[0, 0], [40, 0], [40, 40], [0, 40]]);
    s.setMode('drawHole');
    drawOuter(s, [[5, 5], [10, 5], [10, 10], [5, 10]]);
    drawOuter(s, [[20, 20], [30, 20], [30, 30], [20, 30]]);
    expect(s.project.shape.holes).toHaveLength(2);
    expect(s.mode).toBe('drawHole');
    expect(s.derived.issues).toEqual([]);
    expect(s.derived.area).toBeCloseTo(1600 - 25 - 100);
  });
});

describe('Store: editing, undo / redo', () => {
  const make = (): Store => {
    const s = new Store();
    drawOuter(s, SQUARE);
    return s;
  };

  it('undo / redo of drawing the outline', () => {
    const s = make();
    s.undo();
    expect(s.project.shape.outer).toBeNull();
    expect(s.mode).toBe('drawOuter');
    s.redo();
    expect(s.project.shape.outer).toHaveLength(4);
    expect(s.mode).toBe('edit');
  });

  it('a vertex drag is one undo step and updates the model live', () => {
    const s = make();
    s.beginDrag();
    s.dragVertex(0, 2, { x: 12, y: 10 });
    s.dragVertex(0, 2, { x: 14, y: 10 });
    expect(s.derived.area).toBeCloseTo(120);
    s.endDrag();
    s.undo();
    expect(s.project.shape.outer![2]).toEqual({ x: 10, y: 10 });
    expect(s.derived.area).toBeCloseTo(100);
  });

  it('dragging into an invalid shape disables export and marks the problem', () => {
    const s = make();
    s.beginDrag();
    s.dragVertex(0, 2, { x: 5, y: -5 }); // edge now crosses the bottom edge
    expect(s.canExport).toBe(false);
    expect(s.derived.issues.map((i) => i.kind)).toContain('selfIntersection');
    expect(s.derived.mesh).toBeNull();
    s.endDrag();
  });

  it('inserts and deletes vertices; refuses to go below 3', () => {
    const s = make();
    s.insertVertex(0, 0, { x: 5, y: 0 });
    expect(s.project.shape.outer).toHaveLength(5);
    expect(s.derived.section!.vertices).toHaveLength(5);
    expect(s.deleteVertex(0, 1)).toBe(true);
    expect(s.deleteVertex(0, 0)).toBe(true);
    expect(s.project.shape.outer).toHaveLength(3);
    expect(s.deleteVertex(0, 0)).toBe(false);
    expect(s.message?.key).toBe('msg.minVerticesOuter');
  });

  it('deletes a hole as one step and undo brings it back', () => {
    const s = new Store();
    drawOuter(s, [[0, 0], [40, 0], [40, 40], [0, 40]]);
    s.setMode('drawHole');
    drawOuter(s, [[5, 5], [10, 5], [10, 10], [5, 10]]);
    s.deleteHole(1);
    expect(s.project.shape.holes).toHaveLength(0);
    s.undo();
    expect(s.project.shape.holes).toHaveLength(1);
  });

  it('clearAll resets to outline mode and is undoable', () => {
    const s = make();
    s.clearAll();
    expect(s.project.shape.outer).toBeNull();
    expect(s.mode).toBe('drawOuter');
    s.undo();
    expect(s.project.shape.outer).toHaveLength(4);
  });

  it('height edits are live but form a single undo step', () => {
    const s = make();
    for (const h of [1, 12, 125]) s.setHeightLive(h);
    s.commitHeight();
    expect(s.derived.volume).toBeCloseTo(100 * 125);
    s.undo();
    expect(s.project.extrudeHeight).toBe(5);
    expect(s.setHeightLive(-1)).toBe(false);
    expect(s.setHeightLive(0)).toBe(false);
  });
});

describe('Store: numbering and selection sync', () => {
  it('numbers vertices by the normalised order even when the outline was drawn clockwise', () => {
    const s = new Store();
    drawOuter(s, CW_SQUARE);
    const { vertices, rings } = s.derived.verts;
    expect(rings[0].reversed).toBe(true);
    // section vertex 0 is the first drawn vertex, the rest follow counter-clockwise
    expect(vertices.map((v) => [v.x, v.y])).toEqual([[10, 0], [10, 10], [0, 10], [0, 0]]);
    for (let i = 0; i < 4; i++) {
      const m = s.meshIndex(0, i);
      expect(s.ringVertex(m)).toEqual({ ring: 0, index: i });
      expect(vertices[m]).toEqual(s.project.shape.outer![i]);
    }
  });

  it('2D vertex selection highlights both copies in 3D, and 3D vertex selection maps back', () => {
    const s = new Store();
    drawOuter(s, SQUARE);
    s.select({ space: '2d', kind: 'vertex', index: 2 });
    expect(s.highlight()).toMatchObject({ v2: [2], v3: [2, 6] });
    s.select({ space: '3d', kind: 'vertex', index: 6 });
    expect(s.highlight()).toMatchObject({ v2: [2], v3: [6] });
    expect(s.selectedRing()).toBe(0);
  });

  it('selectedVertex maps a selection back to the drawn ring index (also for a 3D top-vertex selection)', () => {
    const s = new Store();
    drawOuter(s, CW_SQUARE);
    expect(s.selectedVertex()).toBeNull();
    s.select({ space: '2d', kind: 'vertex', index: s.meshIndex(0, 2) });
    expect(s.selectedVertex()).toEqual({ ring: 0, index: 2 });
    s.select({ space: '3d', kind: 'vertex', index: s.meshIndex(0, 1) + 4 });
    expect(s.selectedVertex()).toEqual({ ring: 0, index: 1 });
    s.select({ space: '2d', kind: 'triangle', index: 0 });
    expect(s.selectedVertex()).toBeNull();
  });

  it('2D triangle selection highlights its top and bottom triangle', () => {
    const s = new Store();
    drawOuter(s, SQUARE);
    s.select({ space: '2d', kind: 'triangle', index: 1 });
    const h = s.highlight();
    expect(h.t2).toEqual([1]);
    expect(h.t3).toHaveLength(2);
    for (const i of h.t3) expect(s.derived.mesh!.faces[i].tri2d).toBe(1);
  });

  it('3D triangle selection maps to a 2D triangle (caps) or to an edge (walls)', () => {
    const s = new Store();
    drawOuter(s, SQUARE);
    const mesh = s.derived.mesh!;
    const cap = mesh.faces.findIndex((f) => f.kind === 'top');
    s.select({ space: '3d', kind: 'triangle', index: cap });
    expect(s.highlight().t2).toEqual([mesh.faces[cap].tri2d]);
    const wall = mesh.faces.findIndex((f) => f.kind === 'side');
    s.select({ space: '3d', kind: 'triangle', index: wall });
    const h = s.highlight();
    expect(h.e2).toEqual([mesh.faces[wall].edge2d]);
    expect(h.v2).toHaveLength(2);
  });

  it('a selection that disappears is dropped', () => {
    const s = new Store();
    drawOuter(s, SQUARE);
    s.select({ space: '2d', kind: 'vertex', index: 3 });
    s.undo();
    expect(s.selection).toBeNull();
  });
});

describe('Store: grid snap setting', () => {
  it('defaults to on, toggles, and emits a grid event only on change', () => {
    const s = new Store();
    let n = 0;
    s.on('grid', () => n++);
    expect(s.project.grid.snap).toBe(true);
    s.setGridSnap(true);
    expect(n).toBe(0);
    s.setGridSnap(false);
    expect(s.project.grid.snap).toBe(false);
    expect(n).toBe(1);
  });
});

describe('Store: events', () => {
  it('notifies model / history / selection listeners', () => {
    const s = new Store();
    const seen: string[] = [];
    for (const t of ['model', 'history', 'selection', 'mode', 'drawing'] as const) s.on(t, () => seen.push(t));
    drawOuter(s, SQUARE);
    expect(seen).toContain('model');
    expect(seen).toContain('mode');
    expect(seen).toContain('drawing');
  });
});
