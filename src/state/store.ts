import { History } from '../core/history';
import { checkWatertight, extrude, meshVolume, type Mesh3D, type WatertightReport } from '../core/mesh';
import {
  defaultProject,
  type DisplaySettings,
  type ProjectData,
} from '../core/project';
import { samePoint } from '../core/geometry';
import {
  buildSectionVertices,
  shapeArea,
  triangulate,
  type Section,
  type SectionRing,
} from '../core/triangulate';
import { cloneRing, cloneShape, roundCoord, type Ring, type Shape, type Vec2 } from '../core/types';
import { validateShape, type Issue } from '../core/validate';
import type { MsgKey } from '../ui/i18n';

export type Mode = 'edit' | 'drawOuter' | 'drawHole';
export type SelSpace = '2d' | '3d';

export interface Selection {
  space: SelSpace;
  kind: 'vertex' | 'triangle';
  /** Index into the 2D section (space 2d) or into the 3D mesh (space 3d), 0-based. */
  index: number;
}

/** What to highlight in each view for the current selection. */
export interface Highlight {
  v2: number[];
  t2: number[];
  e2: [number, number][];
  v3: number[];
  t3: number[];
}

export interface Derived {
  issues: Issue[];
  /** Vertex numbering (outer CCW, holes CW). Always available when an outline exists, even if invalid. */
  verts: { vertices: Vec2[]; rings: SectionRing[] };
  section: Section | null;
  mesh: Mesh3D | null;
  triFailed: boolean;
  area: number;
  volume: number;
  watertight: WatertightReport | null;
}

export type Topic = 'model' | 'selection' | 'display' | 'mode' | 'history' | 'grid' | 'drawing' | 'message';

export interface Message {
  key: MsgKey;
  params?: Record<string, string | number>;
  kind: 'info' | 'error';
}

interface Snapshot {
  shape: Shape;
  height: number;
}

export type AddPointResult = 'added' | 'closed' | 'duplicate' | 'needThree' | 'ignored';

export class Store {
  project: ProjectData = defaultProject();
  mode: Mode = 'drawOuter';
  /** In-progress ring while drawing. */
  drawing: Vec2[] = [];
  selection: Selection | null = null;
  hoverRing: number | null = null;
  message: Message | null = null;
  derived!: Derived;

  private history = new History<Snapshot>();
  private listeners = new Map<Topic, Set<() => void>>();
  private dragBefore: Snapshot | null = null;
  private dragMoved = false;
  private heightBefore: Snapshot | null = null;
  private messageTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.recompute();
  }

  // ---------------------------------------------------------------- events
  on(topic: Topic, fn: () => void): void {
    if (!this.listeners.has(topic)) this.listeners.set(topic, new Set());
    this.listeners.get(topic)!.add(fn);
  }

  private emit(...topics: Topic[]): void {
    for (const t of topics) this.listeners.get(t)?.forEach((fn) => fn());
  }

  // ---------------------------------------------------------------- derived data
  private recompute(): void {
    const shape = this.project.shape;
    const issues = validateShape(shape);
    const verts = buildSectionVertices(shape);
    let section: Section | null = null;
    let mesh: Mesh3D | null = null;
    let triFailed = false;
    if (shape.outer && issues.length === 0) {
      section = triangulate(shape);
      if (section) mesh = extrude(section, this.project.extrudeHeight);
      else triFailed = true;
    }
    this.derived = {
      issues,
      verts,
      section,
      mesh,
      triFailed,
      area: shape.outer ? shapeArea(shape) : 0,
      volume: mesh ? meshVolume(mesh) : 0,
      watertight: mesh ? checkWatertight(mesh) : null,
    };
    // drop a selection that no longer exists
    const sel = this.selection;
    if (sel) {
      const n = verts.vertices.length;
      const ok =
        sel.space === '2d'
          ? sel.kind === 'vertex'
            ? sel.index < n
            : !!section && sel.index < section.triangles.length
          : !!mesh && sel.index < (sel.kind === 'vertex' ? mesh.vertices.length : mesh.triangles.length);
      if (!ok) this.selection = null;
    }
  }

  get canExport(): boolean {
    return !!this.derived.mesh && this.derived.issues.length === 0;
  }

  // ---------------------------------------------------------------- history helpers
  private snapshot(): Snapshot {
    return { shape: cloneShape(this.project.shape), height: this.project.extrudeHeight };
  }

  private restore(s: Snapshot): void {
    this.project.shape = cloneShape(s.shape);
    this.project.extrudeHeight = s.height;
    this.afterModelChange();
    if (!this.project.shape.outer) this.setModeInternal('drawOuter');
    else if (this.mode === 'drawOuter') this.setModeInternal('edit');
    this.cancelDrawing();
  }

  private afterModelChange(): void {
    this.recompute();
    this.emit('model', 'selection', 'history');
  }

  /** Runs an edit as one undo step. */
  edit(fn: (shape: Shape) => void): void {
    this.history.push(this.snapshot());
    fn(this.project.shape);
    this.afterModelChange();
  }

  get canUndo(): boolean {
    return this.history.canUndo;
  }
  get canRedo(): boolean {
    return this.history.canRedo;
  }

  undo(): void {
    const prev = this.history.undo(this.snapshot());
    if (prev) this.restore(prev);
  }

  redo(): void {
    const next = this.history.redo(this.snapshot());
    if (next) this.restore(next);
  }

  // ---------------------------------------------------------------- mode / drawing
  private setModeInternal(m: Mode): void {
    this.mode = m;
    this.drawing = [];
    this.emit('mode', 'drawing');
  }

  setMode(m: Mode): void {
    if (m === 'drawOuter' && this.project.shape.outer) return;
    if (m === 'drawHole' && !this.project.shape.outer) {
      this.flash('msg.addHoleNeedsOuter', 'error');
      return;
    }
    this.setModeInternal(m);
  }

  cancelDrawing(): void {
    if (this.drawing.length) {
      this.drawing = [];
      this.emit('drawing');
    }
  }

  undoDrawPoint(): void {
    if (this.drawing.length) {
      this.drawing.pop();
      this.emit('drawing');
    }
  }

  /** Adds a grid point to the ring being drawn. `closeToFirst` is true when the user clicked the start vertex. */
  addDrawPoint(p: Vec2, closeToFirst: boolean): AddPointResult {
    if (this.mode === 'edit') return 'ignored';
    const d = this.drawing;
    if (closeToFirst && d.length >= 1) {
      if (d.length < 3) {
        this.flash('msg.needThree', 'error');
        return 'needThree';
      }
      this.commitRing(d);
      return 'closed';
    }
    if (d.some((q) => samePoint(q, p))) {
      this.flash('msg.dupPoint', 'error');
      return 'duplicate';
    }
    d.push({ x: p.x, y: p.y });
    this.emit('drawing');
    return 'added';
  }

  private commitRing(ring: Ring): void {
    const r = cloneRing(ring);
    this.drawing = [];
    if (this.mode === 'drawOuter') {
      this.edit((s) => {
        s.outer = r;
      });
      this.setModeInternal('edit');
    } else {
      this.edit((s) => {
        s.holes.push(r);
      });
      this.emit('drawing');
    }
  }

  // ---------------------------------------------------------------- vertex editing
  ringOf(id: number): Ring | null {
    return id === 0 ? this.project.shape.outer : (this.project.shape.holes[id - 1] ?? null);
  }

  /** mesh/section index of drawn vertex `idx` of ring `ringId`. */
  meshIndex(ringId: number, idx: number): number {
    const r = this.derived.verts.rings.find((x) => x.id === ringId);
    if (!r) return -1;
    return r.start + (r.reversed ? r.count - 1 - idx : idx);
  }

  /** Inverse of meshIndex. */
  ringVertex(meshIdx: number): { ring: number; index: number } | null {
    const r = this.derived.verts.rings.find((x) => meshIdx >= x.start && meshIdx < x.start + x.count);
    if (!r) return null;
    const local = meshIdx - r.start;
    return { ring: r.id, index: r.reversed ? r.count - 1 - local : local };
  }

  beginDrag(): void {
    this.dragBefore = this.snapshot();
    this.dragMoved = false;
  }

  dragVertex(ringId: number, idx: number, pos: Vec2): void {
    const ring = this.ringOf(ringId);
    if (!ring || !ring[idx]) return;
    const x = roundCoord(pos.x);
    const y = roundCoord(pos.y);
    if (ring[idx].x === x && ring[idx].y === y) return;
    ring[idx] = { x, y };
    this.dragMoved = true;
    this.recompute();
    this.emit('model', 'selection');
  }

  endDrag(): void {
    if (this.dragBefore && this.dragMoved) {
      this.history.push(this.dragBefore);
      this.emit('history');
    }
    this.dragBefore = null;
  }

  insertVertex(ringId: number, afterIdx: number, pos: Vec2): void {
    this.edit((s) => {
      const ring = ringId === 0 ? s.outer : s.holes[ringId - 1];
      ring?.splice(afterIdx + 1, 0, { x: roundCoord(pos.x), y: roundCoord(pos.y) });
    });
  }

  deleteVertex(ringId: number, idx: number): boolean {
    const ring = this.ringOf(ringId);
    if (!ring) return false;
    if (ring.length <= 3) {
      this.flash(ringId === 0 ? 'msg.minVerticesOuter' : 'msg.minVertices', 'error');
      return false;
    }
    this.selection = null;
    this.edit((s) => {
      (ringId === 0 ? s.outer : s.holes[ringId - 1])?.splice(idx, 1);
    });
    return true;
  }

  deleteHole(ringId: number): void {
    if (ringId < 1 || !this.project.shape.holes[ringId - 1]) return;
    this.selection = null;
    this.hoverRing = null;
    this.edit((s) => {
      s.holes.splice(ringId - 1, 1);
    });
  }

  clearAll(): void {
    this.selection = null;
    this.edit((s) => {
      s.outer = null;
      s.holes = [];
    });
    this.setModeInternal('drawOuter');
  }

  loadProject(p: ProjectData): void {
    this.history.push(this.snapshot());
    this.project = p;
    this.selection = null;
    this.afterModelChange();
    this.setModeInternal(p.shape.outer ? 'edit' : 'drawOuter');
    this.emit('display', 'grid');
  }

  // ---------------------------------------------------------------- settings
  /** Live (per keystroke) height change; recorded as ONE undo step by commitHeight(). */
  setHeightLive(h: number): boolean {
    if (!(h > 0) || !Number.isFinite(h)) return false;
    if (!this.heightBefore) this.heightBefore = this.snapshot();
    if (h === this.project.extrudeHeight) return true;
    this.project.extrudeHeight = h;
    this.recompute();
    this.emit('model', 'selection');
    return true;
  }

  commitHeight(): void {
    const before = this.heightBefore;
    this.heightBefore = null;
    if (before && before.height !== this.project.extrudeHeight) {
      this.history.push(before);
      this.emit('history');
    }
  }

  setGridSpacing(v: number): boolean {
    if (!(v > 0) || !Number.isFinite(v)) {
      this.flash('msg.invalidSpacing', 'error');
      return false;
    }
    this.project.grid.spacing = v;
    this.emit('grid');
    return true;
  }

  setGridSnap(on: boolean): void {
    if (this.project.grid.snap === on) return;
    this.project.grid.snap = on;
    this.emit('grid');
  }

  setDisplay<K extends keyof DisplaySettings>(key: K, value: DisplaySettings[K]): void {
    this.project.display[key] = value;
    this.emit('display');
  }

  // ---------------------------------------------------------------- selection
  select(sel: Selection | null): void {
    this.selection = sel;
    this.emit('selection');
  }

  setHoverRing(id: number | null): void {
    if (this.hoverRing === id) return;
    this.hoverRing = id;
    this.emit('selection');
  }

  /** Ring id of the selected vertex (or the ring that owns the selected 2D vertex). */
  /** The selected vertex as (ring id, index in the drawn ring), or null. */
  selectedVertex(): { ring: number; index: number } | null {
    const sel = this.selection;
    if (!sel || sel.kind !== 'vertex') return null;
    const n = this.derived.verts.vertices.length;
    return this.ringVertex(sel.space === '2d' ? sel.index : sel.index % Math.max(n, 1));
  }

  selectedRing(): number | null {
    return this.selectedVertex()?.ring ?? null;
  }

  highlight(): Highlight {
    const h: Highlight = { v2: [], t2: [], e2: [], v3: [], t3: [] };
    const sel = this.selection;
    if (!sel) return h;
    const n = this.derived.verts.vertices.length;
    const mesh = this.derived.mesh;
    if (sel.space === '2d') {
      if (sel.kind === 'vertex') {
        h.v2.push(sel.index);
        if (mesh) h.v3.push(sel.index, sel.index + n);
      } else {
        h.t2.push(sel.index);
        mesh?.faces.forEach((f, i) => {
          if (f.tri2d === sel.index) h.t3.push(i);
        });
      }
    } else if (mesh) {
      if (sel.kind === 'vertex') {
        h.v3.push(sel.index);
        h.v2.push(sel.index % n);
      } else {
        h.t3.push(sel.index);
        const f = mesh.faces[sel.index];
        if (f.tri2d !== undefined) h.t2.push(f.tri2d);
        else if (f.edge2d) {
          h.e2.push(f.edge2d);
          h.v2.push(...f.edge2d);
        }
      }
    }
    return h;
  }

  // ---------------------------------------------------------------- messages
  flash(key: MsgKey, kind: Message['kind'] = 'info', params?: Record<string, string | number>): void {
    this.message = { key, params, kind };
    this.emit('message');
    clearTimeout(this.messageTimer);
    this.messageTimer = setTimeout(() => {
      this.message = null;
      this.emit('message');
    }, 4000);
  }
}
