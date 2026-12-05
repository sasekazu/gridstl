import type { Store } from '../state/store';
import { fmt } from './editor2d';
import { t } from './i18n';

type Tab = '2d' | '3d';

/** Collapsible vertex / triangle index tables for the 2D section and the 3D model, linked to the selection. */
export class DataPanel {
  private tab: Tab = '2d';
  private open = false;
  private dirty = true;
  private raf = 0;
  private fromTable = false;

  constructor(
    private store: Store,
    private root: HTMLElement,
    private vertsEl: HTMLElement,
    private trisEl: HTMLElement,
  ) {
    root.querySelector<HTMLElement>('#data-toggle')!.addEventListener('click', () => this.setOpen(!this.open));
    root.querySelector<HTMLElement>('.data-head')!.addEventListener('dblclick', (e) => {
      if (e.target === e.currentTarget) this.setOpen(!this.open);
    });
    root.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) =>
      b.addEventListener('click', () => {
        this.tab = b.dataset.tab as Tab;
        root.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === b));
        this.markDirty();
      }),
    );
    for (const el of [vertsEl, trisEl]) {
      el.addEventListener('click', (ev) => {
        const row = (ev.target as HTMLElement).closest<HTMLElement>('tr[data-i]');
        if (!row) return;
        const kind = row.dataset.k as 'vertex' | 'triangle';
        this.fromTable = true;
        this.store.select({ space: this.tab, kind, index: Number(row.dataset.i) });
        this.fromTable = false;
      });
    }
    store.on('model', () => this.markDirty());
    store.on('selection', () => this.updateSelection());
  }

  setOpen(open: boolean): void {
    this.open = open;
    this.root.classList.toggle('collapsed', !open);
    if (open) this.markDirty();
  }

  /** Called after a language change. */
  refresh(): void {
    this.markDirty();
  }

  private markDirty(): void {
    this.dirty = true;
    if (!this.open || this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      if (this.dirty) this.render();
    });
  }

  private render(): void {
    this.dirty = false;
    const d = this.store.derived;
    const idx = t('data.index');
    if (this.tab === '2d') {
      const vs = d.verts.vertices;
      this.vertsEl.innerHTML = vs.length
        ? `<table class="data"><thead><tr><th>${idx}</th><th>x [mm]</th><th>y [mm]</th></tr></thead><tbody>` +
          vs.map((v, i) => `<tr data-k="vertex" data-i="${i}"><td>${i + 1}</td><td>${fmt(v.x)}</td><td>${fmt(v.y)}</td></tr>`).join('') +
          '</tbody></table>'
        : `<div class="empty">${t('data.empty')}</div>`;
      const ts = d.section?.triangles ?? [];
      this.trisEl.innerHTML = ts.length
        ? `<table class="data"><thead><tr><th>${idx}</th><th>v1</th><th>v2</th><th>v3</th></tr></thead><tbody>` +
          ts.map((tr, i) => `<tr data-k="triangle" data-i="${i}"><td>${i + 1}</td><td>${tr[0] + 1}</td><td>${tr[1] + 1}</td><td>${tr[2] + 1}</td></tr>`).join('') +
          '</tbody></table>'
        : `<div class="empty">${t('data.empty')}</div>`;
    } else {
      const m = d.mesh;
      this.vertsEl.innerHTML = m
        ? `<table class="data"><thead><tr><th>${idx}</th><th>x [mm]</th><th>y [mm]</th><th>z [mm]</th></tr></thead><tbody>` +
          m.vertices.map((v, i) => `<tr data-k="vertex" data-i="${i}"><td>${i + 1}</td><td>${fmt(v.x)}</td><td>${fmt(v.y)}</td><td>${fmt(v.z)}</td></tr>`).join('') +
          '</tbody></table>'
        : `<div class="empty">${t('data.empty')}</div>`;
      this.trisEl.innerHTML = m
        ? `<table class="data"><thead><tr><th>${idx}</th><th>v1</th><th>v2</th><th>v3</th><th></th></tr></thead><tbody>` +
          m.triangles
            .map(
              (tr, i) =>
                `<tr data-k="triangle" data-i="${i}"><td>${i + 1}</td><td>${tr[0] + 1}</td><td>${tr[1] + 1}</td><td>${tr[2] + 1}</td><td class="kind">${t(('data.kind.' + m.faces[i].kind) as 'data.kind.top')}</td></tr>`,
            )
            .join('') +
          '</tbody></table>'
        : `<div class="empty">${t('data.empty')}</div>`;
    }
    this.updateSelection();
  }

  private updateSelection(): void {
    if (!this.open || this.dirty) return;
    const hl = this.store.highlight();
    const v = this.tab === '2d' ? hl.v2 : hl.v3;
    const tr = this.tab === '2d' ? hl.t2 : hl.t3;
    const apply = (el: HTMLElement, ids: number[]): void => {
      const want = new Set(ids);
      let first: HTMLElement | null = null;
      el.querySelectorAll<HTMLElement>('tr[data-i]').forEach((row) => {
        const on = want.has(Number(row.dataset.i));
        row.classList.toggle('sel', on);
        if (on && !first) first = row;
      });
      if (first && !this.fromTable) (first as HTMLElement).scrollIntoView({ block: 'nearest' });
    };
    apply(this.vertsEl, v);
    apply(this.trisEl, tr);
  }
}
