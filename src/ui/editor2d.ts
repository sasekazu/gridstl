import { closestOnSegment, samePoint } from '../core/geometry';
import { roundCoord, type Ring, type Vec2 } from '../core/types';
import type { Store } from '../state/store';
import { t } from './i18n';

const C = {
  bg: '#ffffff',
  gridMinor: '#eef0f4',
  gridMajor: '#d9dee6',
  axisX: '#ef4444',
  axisY: '#22c55e',
  text: '#64748b',
  outer: '#1d4ed8',
  hole: '#9333ea',
  fill: 'rgba(37, 99, 235, 0.10)',
  tri: 'rgba(100, 116, 139, 0.35)',
  sel: '#f59e0b',
  danger: '#dc2626',
};

const VERTEX_HIT = 9;
const EDGE_HIT = 6;
const CLOSE_HIT = 11;
const FREE_DIV = 100; // placement resolution when grid snapping is off: 1/100 mm
const roundFree = (v: number): number => Math.round(v * FREE_DIV) / FREE_DIV + 0; // divide (not multiply) so 15.81 stays 15.81
const DEL_R = 10; // radius of the on-canvas delete (x) button

type Drag =
  | { kind: 'pan'; button: number; lastX: number; lastY: number; startX: number; startY: number; moved: boolean }
  | { kind: 'vertex'; ring: number; index: number }
  | null;

export class Editor2D {
  private ctx: CanvasRenderingContext2D;
  private scale = 5; // px per mm
  private ox = 0; // screen position of the world origin
  private oy = 0;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private cursor: Vec2 | null = null; // snapped world position of the mouse
  private rawCursor: Vec2 | null = null;
  private ghost: { ring: number; edge: number; pos: Vec2 } | null = null;
  private drag: Drag = null;
  private raf = 0;
  private initialFit = true;

  constructor(
    private canvas: HTMLCanvasElement,
    private store: Store,
    private onCursorText: (text: string) => void,
  ) {
    this.ctx = canvas.getContext('2d')!;
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    for (const topic of ['model', 'selection', 'display', 'mode', 'drawing', 'grid'] as const) {
      store.on(topic, () => {
        if (topic === 'mode') this.updateCursorStyle();
        this.requestDraw();
      });
    }
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointercancel', (e) => this.onUp(e));
    canvas.addEventListener('pointerleave', () => {
      if (!this.drag) {
        this.cursor = this.rawCursor = null;
        this.ghost = null;
        this.onCursorText('');
        this.requestDraw();
      }
    });
    canvas.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
    canvas.addEventListener('dblclick', (e) => this.onDblClick(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.updateCursorStyle();
  }

  // ------------------------------------------------------------ view transform
  private toScreen(p: Vec2): { x: number; y: number } {
    return { x: this.ox + p.x * this.scale, y: this.oy - p.y * this.scale };
  }

  private toWorld(sx: number, sy: number): Vec2 {
    return { x: (sx - this.ox) / this.scale, y: (this.oy - sy) / this.scale };
  }

  /** Grid spacing actually used for drawing and snapping: the user's spacing, coarsened when zoomed far out. */
  effectiveSpacing(): number {
    const s = this.store.project.grid.spacing;
    const seq = [1, 2, 5];
    let decade = 1;
    for (let guard = 0; guard < 60; guard++) {
      for (const m of seq) if (s * m * decade * this.scale >= 9) return s * m * decade;
      decade *= 10;
    }
    return s;
  }

  private snap(p: Vec2, spacing = this.effectiveSpacing()): Vec2 {
    if (!this.store.project.grid.snap) return { x: roundFree(p.x), y: roundFree(p.y) };
    return { x: roundCoord(Math.round(p.x / spacing) * spacing), y: roundCoord(Math.round(p.y / spacing) * spacing) };
  }

  fit(): void {
    const rings = this.allRings();
    // default work area: 5 cm x 5 cm (with a small margin)
    let minX = -5, minY = -5, maxX = 55, maxY = 55;
    if (rings.length) {
      minX = minY = Infinity;
      maxX = maxY = -Infinity;
      for (const r of rings) for (const p of r.ring) {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      }
      const pad = Math.max(maxX - minX, maxY - minY, 1) * 0.12;
      minX -= pad; maxX += pad; minY -= pad; maxY += pad;
    }
    const bw = Math.max(maxX - minX, 1e-6);
    const bh = Math.max(maxY - minY, 1e-6);
    this.scale = Math.max(0.01, Math.min(this.w / bw, this.h / bh));
    this.ox = this.w / 2 - ((minX + maxX) / 2) * this.scale;
    this.oy = this.h / 2 + ((minY + maxY) / 2) * this.scale;
    this.requestDraw();
  }

  private resize(): void {
    const parent = this.canvas.parentElement!;
    this.w = Math.max(parent.clientWidth, 1);
    this.h = Math.max(parent.clientHeight, 1);
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    if (this.initialFit) {
      this.initialFit = false;
      this.fit();
    }
    this.requestDraw();
  }

  requestDraw(): void {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.draw();
    });
  }

  /** On-canvas delete button next to the selected vertex (edit mode only, hidden while dragging). */
  private deleteButton(): { x: number; y: number; r: number; enabled: boolean } | null {
    const store = this.store;
    if (store.mode !== 'edit' || this.drag?.kind === 'vertex') return null;
    const sv = store.selectedVertex();
    if (!sv) return null;
    const ring = this.allRings().find((r) => r.id === sv.ring);
    const p = ring?.ring[sv.index];
    if (!ring || !p) return null;
    const s = this.toScreen(p);
    const m = DEL_R + 2;
    const x = Math.min(Math.max(s.x - 18, m), this.w - m);
    const y = Math.min(Math.max(s.y - 18, m), this.h - m);
    return { x, y, r: DEL_R, enabled: ring.ring.length > 3 };
  }

  private hitDeleteButton(px: number, py: number): boolean {
    const b = this.deleteButton();
    return !!b && Math.hypot(px - b.x, py - b.y) <= b.r + 2;
  }

  private updateCursorStyle(): void {
    this.canvas.style.cursor = this.store.mode === 'edit' ? 'default' : 'crosshair';
  }

  // ------------------------------------------------------------ model helpers
  private allRings(): { id: number; ring: Ring }[] {
    const s = this.store.project.shape;
    const out: { id: number; ring: Ring }[] = [];
    if (s.outer) out.push({ id: 0, ring: s.outer });
    s.holes.forEach((h, i) => out.push({ id: i + 1, ring: h }));
    return out;
  }

  private hitVertex(sx: number, sy: number): { ring: number; index: number } | null {
    let best: { ring: number; index: number } | null = null;
    let bestD = VERTEX_HIT;
    for (const { id, ring } of this.allRings()) {
      ring.forEach((p, i) => {
        const s = this.toScreen(p);
        const d = Math.hypot(s.x - sx, s.y - sy);
        if (d <= bestD) {
          bestD = d;
          best = { ring: id, index: i };
        }
      });
    }
    return best;
  }

  private hitEdge(sx: number, sy: number): { ring: number; edge: number; point: Vec2 } | null {
    const w = this.toWorld(sx, sy);
    let best: { ring: number; edge: number; point: Vec2 } | null = null;
    let bestD = EDGE_HIT / this.scale;
    for (const { id, ring } of this.allRings()) {
      for (let i = 0; i < ring.length; i++) {
        const c = closestOnSegment(w, ring[i], ring[(i + 1) % ring.length]);
        if (c.dist <= bestD) {
          bestD = c.dist;
          best = { ring: id, edge: i, point: c.point };
        }
      }
    }
    return best;
  }

  private hitTriangle(w: Vec2): number {
    const sec = this.store.derived.section;
    if (!sec) return -1;
    for (let i = 0; i < sec.triangles.length; i++) {
      const [a, b, c] = sec.triangles[i].map((k) => sec.vertices[k]);
      const d1 = (w.x - b.x) * (a.y - b.y) - (a.x - b.x) * (w.y - b.y);
      const d2 = (w.x - c.x) * (b.y - c.y) - (b.x - c.x) * (w.y - c.y);
      const d3 = (w.x - a.x) * (c.y - a.y) - (c.x - a.x) * (w.y - a.y);
      const neg = d1 < 0 || d2 < 0 || d3 < 0;
      const pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) return i;
    }
    return -1;
  }

  /** Position for a vertex inserted on an edge: grid snapped if that does not collide with the edge ends. */
  private insertionPoint(edge: { ring: number; edge: number; point: Vec2 }): Vec2 {
    const ring = this.store.ringOf(edge.ring)!;
    const a = ring[edge.edge];
    const b = ring[(edge.edge + 1) % ring.length];
    if (!this.store.project.grid.snap) {
      const q = this.snap(edge.point);
      if (!samePoint(q, a) && !samePoint(q, b)) return q;
    }
    const eff = this.effectiveSpacing();
    for (let k = 1; k >= 1 / 64; k /= 2) {
      const p = this.snap(edge.point, eff * k);
      if (!samePoint(p, a) && !samePoint(p, b)) return p;
    }
    return { x: roundCoord(edge.point.x), y: roundCoord(edge.point.y) };
  }

  // ------------------------------------------------------------ input
  private pos(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private onDown(e: PointerEvent): void {
    const p = this.pos(e);
    this.canvas.setPointerCapture(e.pointerId);
    const store = this.store;
    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
      this.drag = { kind: 'pan', button: e.button, lastX: p.x, lastY: p.y, startX: p.x, startY: p.y, moved: false };
      this.canvas.style.cursor = 'grabbing';
      return;
    }
    if (e.button !== 0) return;
    if (store.mode !== 'edit') {
      const first = store.drawing[0];
      let close = false;
      if (first) {
        const s = this.toScreen(first);
        close = Math.hypot(s.x - p.x, s.y - p.y) <= CLOSE_HIT;
      }
      store.addDrawPoint(this.snap(this.toWorld(p.x, p.y)), close);
      return;
    }
    if (this.hitDeleteButton(p.x, p.y)) {
      const sv = store.selectedVertex();
      if (sv) store.deleteVertex(sv.ring, sv.index);
      this.canvas.title = '';
      return;
    }
    const v = this.hitVertex(p.x, p.y);
    if (v) {
      store.select({ space: '2d', kind: 'vertex', index: store.meshIndex(v.ring, v.index) });
      store.beginDrag();
      this.drag = { kind: 'vertex', ring: v.ring, index: v.index };
      this.canvas.style.cursor = 'grabbing';
      return;
    }
    this.drag = { kind: 'pan', button: 0, lastX: p.x, lastY: p.y, startX: p.x, startY: p.y, moved: false };
  }

  private onMove(e: PointerEvent): void {
    const p = this.pos(e);
    const store = this.store;
    const raw = this.toWorld(p.x, p.y);
    this.rawCursor = raw;
    this.cursor = this.snap(raw);
    this.onCursorText(`X ${fmt(this.cursor.x)}  Y ${fmt(this.cursor.y)} mm`);

    const d = this.drag;
    if (d?.kind === 'pan') {
      if (Math.hypot(p.x - d.startX, p.y - d.startY) > 3) d.moved = true;
      if (d.moved) {
        this.ox += p.x - d.lastX;
        this.oy += p.y - d.lastY;
      }
      d.lastX = p.x;
      d.lastY = p.y;
    } else if (d?.kind === 'vertex') {
      store.dragVertex(d.ring, d.index, this.cursor);
    } else if (store.mode === 'edit') {
      if (this.hitDeleteButton(p.x, p.y)) {
        this.ghost = null;
        this.canvas.style.cursor = 'pointer';
        this.canvas.title = t('tip.deleteVertex');
      } else {
        this.canvas.title = '';
        const v = this.hitVertex(p.x, p.y);
        const edge = v ? null : this.hitEdge(p.x, p.y);
        this.ghost = edge ? { ring: edge.ring, edge: edge.edge, pos: this.insertionPoint(edge) } : null;
        this.canvas.style.cursor = v ? 'pointer' : edge ? 'copy' : 'default';
      }
    }
    this.requestDraw();
  }

  private onUp(e: PointerEvent): void {
    const d = this.drag;
    const p = this.pos(e);
    this.drag = null;
    if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
    this.updateCursorStyle();
    if (!d) return;
    if (d.kind === 'vertex') {
      this.store.endDrag();
      return;
    }
    if (d.moved) return;
    if (d.button === 0 && this.store.mode === 'edit') {
      const tri = this.hitTriangle(this.toWorld(p.x, p.y));
      this.store.select(tri >= 0 ? { space: '2d', kind: 'triangle', index: tri } : null);
    } else if (d.button === 2 && this.store.mode === 'edit') {
      const v = this.hitVertex(p.x, p.y);
      if (v) this.store.deleteVertex(v.ring, v.index);
    }
  }

  private onDblClick(e: MouseEvent): void {
    if (this.store.mode !== 'edit') return;
    const p = this.pos(e);
    if (this.hitVertex(p.x, p.y)) return;
    const edge = this.hitEdge(p.x, p.y);
    if (!edge) return;
    this.store.insertVertex(edge.ring, edge.edge, this.insertionPoint(edge));
    this.ghost = null;
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    const p = this.pos(e);
    const before = this.toWorld(p.x, p.y);
    const factor = Math.exp(-e.deltaY * 0.0015);
    this.scale = Math.min(500, Math.max(0.05, this.scale * factor));
    this.ox = p.x - before.x * this.scale;
    this.oy = p.y + before.y * this.scale;
    this.requestDraw();
  }

  // ------------------------------------------------------------ drawing
  private halo(text: string, x: number, y: number, color: string): void {
    const c = this.ctx;
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(255,255,255,0.92)';
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  private draw(): void {
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = C.bg;
    c.fillRect(0, 0, this.w, this.h);
    this.drawGrid();
    this.drawSection();
    this.drawIssues();
    this.drawRings();
    this.drawLabels();
    this.drawInProgress();
    this.drawDeleteButton();
  }

  private drawDeleteButton(): void {
    const b = this.deleteButton();
    if (!b) return;
    const c = this.ctx;
    c.save();
    c.beginPath();
    c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    c.fillStyle = b.enabled ? C.danger : '#94a3b8';
    c.shadowColor = 'rgba(0,0,0,0.3)';
    c.shadowBlur = 4;
    c.fill();
    c.shadowBlur = 0;
    c.lineWidth = 2;
    c.strokeStyle = '#ffffff';
    c.stroke();
    const k = b.r * 0.4;
    c.beginPath();
    c.moveTo(b.x - k, b.y - k); c.lineTo(b.x + k, b.y + k);
    c.moveTo(b.x + k, b.y - k); c.lineTo(b.x - k, b.y + k);
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.stroke();
    c.restore();
  }

  private drawGrid(): void {
    const c = this.ctx;
    const eff = this.effectiveSpacing();
    const step = eff * this.scale;
    const w0 = this.toWorld(0, this.h);
    const w1 = this.toWorld(this.w, 0);
    const i0 = Math.floor(w0.x / eff), i1 = Math.ceil(w1.x / eff);
    const j0 = Math.floor(w0.y / eff), j1 = Math.ceil(w1.y / eff);
    c.lineWidth = 1;
    for (const major of [false, true]) {
      c.strokeStyle = major ? C.gridMajor : C.gridMinor;
      c.beginPath();
      for (let i = i0; i <= i1; i++) {
        if ((i % 5 === 0) !== major) continue;
        const x = Math.round(this.ox + i * step) + 0.5;
        c.moveTo(x, 0);
        c.lineTo(x, this.h);
      }
      for (let j = j0; j <= j1; j++) {
        if ((j % 5 === 0) !== major) continue;
        const y = Math.round(this.oy - j * step) + 0.5;
        c.moveTo(0, y);
        c.lineTo(this.w, y);
      }
      c.stroke();
    }

    // axes
    const ax = Math.round(this.ox) + 0.5;
    const ay = Math.round(this.oy) + 0.5;
    c.lineWidth = 1.6;
    c.strokeStyle = C.axisX;
    c.beginPath(); c.moveTo(0, ay); c.lineTo(this.w, ay); c.stroke();
    c.strokeStyle = C.axisY;
    c.beginPath(); c.moveTo(ax, 0); c.lineTo(ax, this.h); c.stroke();

    // tick labels (every k grid steps so that labels are >= 56px apart)
    let k = 1;
    const seq = [1, 2, 5];
    let decade = 1;
    search: for (let g = 0; g < 40; g++) {
      for (const m of seq) {
        k = m * decade;
        if (k * step >= 56) break search;
      }
      decade *= 10;
    }
    c.font = '11px ' + getComputedStyle(document.body).fontFamily;
    c.fillStyle = C.text;
    c.textBaseline = 'top';
    c.textAlign = 'center';
    const labelY = Math.min(Math.max(this.oy + 4, 2), this.h - 14);
    for (let i = Math.ceil(i0 / k) * k; i <= i1; i += k) {
      if (i === 0) continue;
      this.halo(fmt(i * eff), this.ox + i * step, labelY, C.text);
    }
    const leftSide = this.ox < 44;
    c.textAlign = leftSide ? 'left' : 'right';
    c.textBaseline = 'middle';
    const labelX = leftSide ? Math.min(Math.max(this.ox + 5, 3), this.w - 40) : Math.min(this.ox - 5, this.w - 4);
    for (let j = Math.ceil(j0 / k) * k; j <= j1; j += k) {
      if (j === 0) continue;
      this.halo(fmt(j * eff), labelX, this.oy - j * step, C.text);
    }
    // origin and axis names
    c.textAlign = 'right';
    c.textBaseline = 'top';
    this.halo('O', Math.min(Math.max(this.ox - 5, 12), this.w - 4), Math.min(Math.max(this.oy + 4, 2), this.h - 14), '#111827');
    c.fillStyle = '#111827';
    c.beginPath();
    c.arc(this.ox, this.oy, 3, 0, Math.PI * 2);
    c.fill();
    c.font = 'bold 12px ' + getComputedStyle(document.body).fontFamily;
    c.textAlign = 'right';
    c.textBaseline = 'bottom';
    this.halo('X [mm]', this.w - 6, Math.min(Math.max(this.oy - 4, 16), this.h - 4), C.axisX);
    c.textAlign = 'left';
    c.textBaseline = 'top';
    this.halo('Y [mm]', Math.min(Math.max(this.ox + 6, 4), this.w - 50), 4, '#16a34a');
  }

  private pathRing(ring: readonly Vec2[]): void {
    const c = this.ctx;
    ring.forEach((p, i) => {
      const s = this.toScreen(p);
      if (i === 0) c.moveTo(s.x, s.y);
      else c.lineTo(s.x, s.y);
    });
    c.closePath();
  }

  private drawSection(): void {
    const c = this.ctx;
    const store = this.store;
    const d = store.derived;
    const hl = store.highlight();
    if (d.section) {
      c.beginPath();
      for (const r of this.allRings()) this.pathRing(r.ring);
      c.fillStyle = C.fill;
      c.fill('evenodd');
      if (store.project.display.tri2d) {
        c.strokeStyle = C.tri;
        c.lineWidth = 0.8;
        c.beginPath();
        for (const t of d.section.triangles) {
          const [a, b, cc] = t.map((i) => this.toScreen(d.section!.vertices[i]));
          c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(cc.x, cc.y); c.closePath();
        }
        c.stroke();
      }
      for (const ti of hl.t2) {
        const t = d.section.triangles[ti];
        if (!t) continue;
        c.beginPath();
        t.forEach((vi, n) => {
          const s = this.toScreen(d.section!.vertices[vi]);
          if (n === 0) c.moveTo(s.x, s.y);
          else c.lineTo(s.x, s.y);
        });
        c.closePath();
        c.fillStyle = 'rgba(245, 158, 11, 0.45)';
        c.fill();
        c.strokeStyle = C.sel;
        c.lineWidth = 2;
        c.stroke();
      }
    }
    for (const [a, b] of hl.e2) {
      const va = d.verts.vertices[a], vb = d.verts.vertices[b];
      if (!va || !vb) continue;
      const sa = this.toScreen(va), sb = this.toScreen(vb);
      c.strokeStyle = C.sel;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(sa.x, sa.y); c.lineTo(sb.x, sb.y); c.stroke();
      c.lineCap = 'butt';
    }
  }

  private drawIssues(): void {
    const c = this.ctx;
    for (const issue of this.store.derived.issues) {
      c.strokeStyle = 'rgba(220, 38, 38, 0.30)';
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.beginPath();
      for (const [a, b] of issue.segments) {
        const sa = this.toScreen(a), sb = this.toScreen(b);
        c.moveTo(sa.x, sa.y);
        c.lineTo(sb.x, sb.y);
      }
      c.stroke();
      c.lineCap = 'butt';
      for (const p of issue.points) {
        const s = this.toScreen(p);
        c.strokeStyle = C.danger;
        c.fillStyle = 'rgba(220, 38, 38, 0.25)';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(s.x, s.y, 9, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }
  }

  private drawRings(): void {
    const c = this.ctx;
    const store = this.store;
    const hl = store.highlight();
    const bad = new Set(store.derived.issues.flatMap((i) => i.rings));
    for (const { id, ring } of this.allRings()) {
      const color = id === 0 ? C.outer : C.hole;
      const hovered = store.hoverRing === id;
      c.beginPath();
      this.pathRing(ring);
      c.strokeStyle = bad.has(id) ? C.danger : color;
      c.lineWidth = hovered ? 4 : 2;
      c.lineJoin = 'round';
      c.stroke();
      ring.forEach((p, i) => {
        const s = this.toScreen(p);
        const mi = store.meshIndex(id, i);
        const selected = hl.v2.includes(mi);
        c.beginPath();
        c.arc(s.x, s.y, selected ? 6.5 : 4, 0, Math.PI * 2);
        c.fillStyle = selected ? C.sel : '#fff';
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = selected ? '#b45309' : bad.has(id) ? C.danger : color;
        c.stroke();
      });
    }
  }

  private drawLabels(): void {
    const c = this.ctx;
    const store = this.store;
    const disp = store.project.display;
    const family = getComputedStyle(document.body).fontFamily;
    if (disp.triangleNumbers2d && store.derived.section) {
      const sec = store.derived.section;
      c.font = 'italic 11px ' + family;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      sec.triangles.forEach((t, i) => {
        const pts = t.map((k) => sec.vertices[k]);
        const cx = (pts[0].x + pts[1].x + pts[2].x) / 3;
        const cy = (pts[0].y + pts[1].y + pts[2].y) / 3;
        const s = this.toScreen({ x: cx, y: cy });
        this.halo(String(i + 1), s.x, s.y, '#475569');
      });
    }
    if (!disp.vertexNumbers2d && !disp.coords2d) return;
    for (const { id, ring } of this.allRings()) {
      const color = id === 0 ? C.outer : C.hole;
      ring.forEach((p, i) => {
        const s = this.toScreen(p);
        if (disp.vertexNumbers2d) {
          c.font = 'bold 12px ' + family;
          c.textAlign = 'left';
          c.textBaseline = 'bottom';
          this.halo(String(store.meshIndex(id, i) + 1), s.x + 6, s.y - 5, color);
        }
        if (disp.coords2d) {
          c.font = '10.5px ui-monospace, Consolas, monospace';
          c.textAlign = 'left';
          c.textBaseline = 'top';
          this.halo(`(${fmt(p.x)}, ${fmt(p.y)})`, s.x + 6, s.y + 5, '#334155');
        }
      });
    }
  }

  private drawInProgress(): void {
    const c = this.ctx;
    const store = this.store;
    const drawing = store.drawing;
    const color = store.mode === 'drawHole' ? C.hole : C.outer;
    if (drawing.length) {
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.beginPath();
      drawing.forEach((p, i) => {
        const s = this.toScreen(p);
        if (i === 0) c.moveTo(s.x, s.y);
        else c.lineTo(s.x, s.y);
      });
      c.stroke();
      if (this.cursor) {
        const last = this.toScreen(drawing[drawing.length - 1]);
        const cur = this.toScreen(this.cursor);
        c.setLineDash([6, 5]);
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(last.x, last.y);
        c.lineTo(cur.x, cur.y);
        c.stroke();
        // closing hint
        const first = this.toScreen(drawing[0]);
        if (drawing.length >= 2) {
          c.globalAlpha = 0.45;
          c.beginPath();
          c.moveTo(cur.x, cur.y);
          c.lineTo(first.x, first.y);
          c.stroke();
          c.globalAlpha = 1;
        }
        c.setLineDash([]);
      }
      drawing.forEach((p, i) => {
        const s = this.toScreen(p);
        const nearFirst =
          i === 0 && this.rawCursor && Math.hypot(s.x - this.toScreen(this.rawCursor).x, s.y - this.toScreen(this.rawCursor).y) <= CLOSE_HIT;
        c.beginPath();
        c.arc(s.x, s.y, i === 0 ? (nearFirst ? 9 : 6) : 4, 0, Math.PI * 2);
        c.fillStyle = i === 0 ? (nearFirst ? C.sel : '#fff') : color;
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = color;
        c.stroke();
      });
      c.font = 'bold 12px ' + getComputedStyle(document.body).fontFamily;
      c.textAlign = 'left';
      c.textBaseline = 'bottom';
      drawing.forEach((p, i) => {
        const s = this.toScreen(p);
        this.halo(String(i + 1), s.x + 6, s.y - 5, color);
      });
    }
    if (store.mode !== 'edit' && this.cursor) {
      const s = this.toScreen(this.cursor);
      c.strokeStyle = color;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(s.x, s.y, 6, 0, Math.PI * 2);
      c.moveTo(s.x - 10, s.y); c.lineTo(s.x + 10, s.y);
      c.moveTo(s.x, s.y - 10); c.lineTo(s.x, s.y + 10);
      c.stroke();
    }
    if (this.ghost && store.mode === 'edit' && !this.drag) {
      const s = this.toScreen(this.ghost.pos);
      c.beginPath();
      c.arc(s.x, s.y, 5, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.fill();
      c.strokeStyle = C.sel;
      c.lineWidth = 2;
      c.stroke();
      c.beginPath();
      c.moveTo(s.x - 3, s.y); c.lineTo(s.x + 3, s.y);
      c.moveTo(s.x, s.y - 3); c.lineTo(s.x, s.y + 3);
      c.stroke();
    }
  }

}

/** Compact number formatting without floating point noise. */
export function fmt(v: number): string {
  const r = Math.round(v * 1e6) / 1e6;
  return String(Object.is(r, -0) ? 0 : r);
}
