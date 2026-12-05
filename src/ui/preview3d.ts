import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { meshBounds, triangleNormal, type Mesh3D } from '../core/mesh';
import type { Store } from '../state/store';
import { t } from './i18n';

export type ViewName = 'iso' | 'front' | 'top';

const COLORS = {
  background: 0xf3f5f8,
  solid: 0x9db8e0,
  edge: 0x334155,
  vertex: 0x0f172a,
  sel: 0xf59e0b,
};

function niceStep(raw: number): number {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

export class Preview3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(40, 1, 0.1, 10000);
  private controls: OrbitControls;
  private labels: CanvasRenderingContext2D;
  private raycaster = new THREE.Raycaster();

  private solid: THREE.Mesh | null = null;
  private edges: THREE.LineSegments | null = null;
  private points: THREE.Points | null = null;
  private hlTris: THREE.Mesh | null = null;
  private hlPoints: THREE.Points | null = null;
  private helpers = new THREE.Group();

  private mesh: Mesh3D | null = null;
  private center = new THREE.Vector3(25, 25, 5);
  private size = 50; // default work area: 5 cm
  private needsFit = true;
  private raf = 0;
  private w = 1;
  private h = 1;
  private down: { x: number; y: number } | null = null;

  constructor(
    private host: HTMLElement,
    private labelCanvas: HTMLCanvasElement,
    private store: Store,
    private msgEl: HTMLElement,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(this.renderer.domElement);
    this.labels = labelCanvas.getContext('2d')!;

    this.scene.background = new THREE.Color(COLORS.background);
    this.camera.up.set(0, 0, 1); // Z is up (3D printing convention)
    this.scene.add(this.camera);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.2));
    const headlight = new THREE.DirectionalLight(0xffffff, 2.2);
    headlight.position.set(0.4, 0.2, 1);
    this.camera.add(headlight);
    this.scene.add(this.helpers);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.addEventListener('change', () => this.requestRender());
    this.buildHelpers();

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      if (e.button === 0) this.down = { x: e.clientX, y: e.clientY };
    });
    dom.addEventListener('pointerup', (e) => {
      const d = this.down;
      this.down = null;
      if (d && e.button === 0 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) this.pick(e);
    });

    new ResizeObserver(() => this.resize()).observe(host);
    store.on('model', () => this.rebuild());
    store.on('display', () => {
      this.applyDisplay();
      this.requestRender();
    });
    store.on('selection', () => {
      this.updateHighlight();
      this.requestRender();
    });
    this.rebuild();
  }

  // ------------------------------------------------------------ setup
  private resize(): void {
    this.w = Math.max(this.host.clientWidth, 1);
    this.h = Math.max(this.host.clientHeight, 1);
    this.renderer.setSize(this.w, this.h);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    const dpr = window.devicePixelRatio || 1;
    this.labelCanvas.width = Math.round(this.w * dpr);
    this.labelCanvas.height = Math.round(this.h * dpr);
    this.requestRender();
  }

  private buildHelpers(): void {
    this.helpers.clear();
    const step = niceStep(this.size / 10);
    const gridSize = Math.max(step * 10, Math.ceil((this.size * 2.2) / step) * step);
    const grid = new THREE.GridHelper(gridSize, Math.round(gridSize / step), 0x94a3b8, 0xd5dae2);
    grid.rotation.x = Math.PI / 2; // XZ plane -> XY plane
    grid.position.set(Math.round(this.center.x / step) * step, Math.round(this.center.y / step) * step, -this.size * 0.002);
    this.helpers.add(grid);
    const axes = new THREE.AxesHelper(Math.max(step * 2, this.size * 0.6)); // X red, Y green, Z blue
    this.helpers.add(axes);
  }

  // ------------------------------------------------------------ model
  private disposeModel(): void {
    for (const o of [this.solid, this.edges, this.points]) {
      if (!o) continue;
      this.scene.remove(o);
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
    this.solid = this.edges = this.points = null;
  }

  private rebuild(): void {
    const d = this.store.derived;
    const mesh = d.mesh;
    this.mesh = mesh;
    this.disposeModel();

    // overlay message
    const shape = this.store.project.shape;
    let msg = '';
    let err = false;
    if (!shape.outer) msg = t('msg.noOutline');
    else if (d.issues.length) { msg = t('msg.invalidShape'); err = true; }
    else if (d.triFailed) { msg = t('msg.triFailed'); err = true; }
    this.msgEl.hidden = !msg;
    this.msgEl.textContent = msg;
    this.msgEl.classList.toggle('error', err);

    if (mesh) {
      const pos = new Float32Array(mesh.triangles.length * 9);
      const nrm = new Float32Array(mesh.triangles.length * 9);
      mesh.triangles.forEach((tri, i) => {
        const n = triangleNormal(mesh, i);
        tri.forEach((vi, k) => {
          const v = mesh.vertices[vi];
          pos.set([v.x, v.y, v.z], i * 9 + k * 3);
          nrm.set([n.x, n.y, n.z], i * 9 + k * 3);
        });
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      this.solid = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: COLORS.solid,
          roughness: 0.85,
          metalness: 0,
          side: THREE.FrontSide, // inverted faces would show up as holes
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        }),
      );
      this.scene.add(this.solid);

      // unique triangle edges
      const seen = new Set<string>();
      const lines: number[] = [];
      for (const tri of mesh.triangles) {
        for (let e = 0; e < 3; e++) {
          const a = tri[e], b = tri[(e + 1) % 3];
          const key = a < b ? `${a},${b}` : `${b},${a}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const va = mesh.vertices[a], vb = mesh.vertices[b];
          lines.push(va.x, va.y, va.z, vb.x, vb.y, vb.z);
        }
      }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lines), 3));
      this.edges = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: COLORS.edge, transparent: true, opacity: 0.4 }));
      this.scene.add(this.edges);

      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(mesh.vertices.flatMap((v) => [v.x, v.y, v.z])), 3));
      this.points = new THREE.Points(pg, new THREE.PointsMaterial({ color: COLORS.vertex, size: 6, sizeAttenuation: false }));
      this.scene.add(this.points);

      const b = meshBounds(mesh);
      this.center.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2);
      this.size = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z, 1);
      this.camera.near = this.size * 0.01;
      this.camera.far = this.size * 200;
      this.camera.updateProjectionMatrix();
      this.buildHelpers();
      if (this.needsFit) {
        this.needsFit = false;
        this.setView('iso'); // first model only: afterwards the camera is never touched by edits
      }
    }
    this.applyDisplay();
    this.updateHighlight();
    this.requestRender();
  }

  private applyDisplay(): void {
    const disp = this.store.project.display;
    if (this.edges) this.edges.visible = disp.edges3d;
    if (this.points) this.points.visible = disp.vertices3d;
    if (this.solid) this.solid.visible = true;
  }

  private updateHighlight(): void {
    for (const o of [this.hlTris, this.hlPoints]) {
      if (!o) continue;
      this.scene.remove(o);
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
    this.hlTris = this.hlPoints = null;
    const mesh = this.mesh;
    if (!mesh) return;
    const hl = this.store.highlight();
    if (hl.t3.length) {
      const pos: number[] = [];
      for (const ti of hl.t3) {
        const tri = mesh.triangles[ti];
        if (!tri) continue;
        for (const vi of tri) {
          const v = mesh.vertices[vi];
          pos.push(v.x, v.y, v.z);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      this.hlTris = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({
          color: COLORS.sel,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      this.scene.add(this.hlTris);
    }
    if (hl.v3.length) {
      const pos: number[] = [];
      for (const vi of hl.v3) {
        const v = mesh.vertices[vi];
        if (v) pos.push(v.x, v.y, v.z);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      const m = new THREE.PointsMaterial({ color: COLORS.sel, size: 13, sizeAttenuation: false, depthTest: false });
      this.hlPoints = new THREE.Points(g, m);
      this.hlPoints.renderOrder = 10;
      this.scene.add(this.hlPoints);
    }
  }

  // ------------------------------------------------------------ camera
  setView(name: ViewName): void {
    const dir =
      name === 'front' ? new THREE.Vector3(0, -1, 0.0005) : name === 'top' ? new THREE.Vector3(0, -0.0008, 1) : new THREE.Vector3(0.75, -1, 0.7);
    dir.normalize();
    const fov = (this.camera.fov * Math.PI) / 180;
    const aspect = Math.max(this.camera.aspect, 0.2);
    const radius = (this.size * Math.sqrt(3)) / 2;
    const dist = (radius / Math.sin(Math.min(fov / 2, Math.atan(Math.tan(fov / 2) * aspect)))) * 0.95;
    this.controls.target.copy(this.center);
    this.camera.position.copy(this.center).addScaledVector(dir, dist);
    this.camera.lookAt(this.center);
    this.controls.update();
    this.requestRender();
  }

  // ------------------------------------------------------------ picking
  private pick(e: PointerEvent): void {
    const mesh = this.mesh;
    if (!mesh || !this.solid) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const disp = this.store.project.display;

    if (disp.vertices3d || disp.vertexNumbers3d) {
      let best = -1;
      let bestD = 10;
      const v = new THREE.Vector3();
      mesh.vertices.forEach((p, i) => {
        v.set(p.x, p.y, p.z).project(this.camera);
        if (v.z > 1) return;
        const d = Math.hypot((v.x * 0.5 + 0.5) * this.w - sx, (-v.y * 0.5 + 0.5) * this.h - sy);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best >= 0) {
        this.store.select({ space: '3d', kind: 'vertex', index: best });
        return;
      }
    }
    this.raycaster.setFromCamera(new THREE.Vector2((sx / this.w) * 2 - 1, -(sy / this.h) * 2 + 1), this.camera);
    const hit = this.raycaster.intersectObject(this.solid, false)[0];
    if (hit && hit.faceIndex != null) this.store.select({ space: '3d', kind: 'triangle', index: hit.faceIndex });
    else this.store.select(null);
  }

  // ------------------------------------------------------------ render
  requestRender(): void {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.render();
    });
  }

  private render(): void {
    this.renderer.render(this.scene, this.camera);
    this.drawLabels();
  }

  private drawLabels(): void {
    const c = this.labels;
    const dpr = window.devicePixelRatio || 1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    const mesh = this.mesh;
    const disp = this.store.project.display;
    if (!mesh) return;
    const family = getComputedStyle(document.body).fontFamily;
    const v = new THREE.Vector3();
    const halo = (text: string, x: number, y: number, color: string): void => {
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(255,255,255,0.92)';
      c.strokeText(text, x, y);
      c.fillStyle = color;
      c.fillText(text, x, y);
    };
    if (disp.triangleNumbers3d) {
      c.font = 'italic 11px ' + family;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const cam = this.camera.position;
      mesh.triangles.forEach((tri, i) => {
        const a = mesh.vertices[tri[0]], b = mesh.vertices[tri[1]], d = mesh.vertices[tri[2]];
        const cx = (a.x + b.x + d.x) / 3, cy = (a.y + b.y + d.y) / 3, cz = (a.z + b.z + d.z) / 3;
        const n = triangleNormal(mesh, i);
        if (n.x * (cam.x - cx) + n.y * (cam.y - cy) + n.z * (cam.z - cz) <= 0) return; // back-facing
        v.set(cx, cy, cz).project(this.camera);
        if (v.z > 1) return;
        halo(String(i + 1), (v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h, '#475569');
      });
    }
    if (disp.vertexNumbers3d) {
      c.font = 'bold 12px ' + family;
      c.textAlign = 'left';
      c.textBaseline = 'bottom';
      mesh.vertices.forEach((p, i) => {
        v.set(p.x, p.y, p.z).project(this.camera);
        if (v.z > 1) return;
        halo(String(i + 1), (v.x * 0.5 + 0.5) * this.w + 5, (-v.y * 0.5 + 0.5) * this.h - 4, i < mesh.n ? '#1d4ed8' : '#b45309');
      });
    }
  }
}
