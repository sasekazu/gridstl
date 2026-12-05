import './style.css';
import { exportExcel, type ExcelMode } from './core/excel';
import { meshBounds } from './core/mesh';
import { parseProject, serializeProject } from './core/project';
import { toAsciiStl, toBinaryStl } from './core/stl';
import type { Issue } from './core/validate';
import { Store, type Mode } from './state/store';
import { DataPanel } from './ui/dataPanel';
import { Editor2D, fmt } from './ui/editor2d';
import { applyStaticTranslations, getLang, setLang, t, type MsgKey } from './ui/i18n';
import { Preview3D } from './ui/preview3d';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const store = new Store();
const editor = new Editor2D($('canvas2d') as HTMLCanvasElement, store, (text) => {
  $('cursor2d').textContent = text;
});
const preview = new Preview3D($('three-host'), $('labels3d') as HTMLCanvasElement, store, $('msg3d'));
const data = new DataPanel(store, $('data'), $('tbl-verts'), $('tbl-tris'));

// ------------------------------------------------------------------ helpers
function download(name: string, data: BlobPart | Uint8Array, type: string): void {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let toastTimer = 0;
function toast(text: string): void {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), 2500);
}

function ringName(id: number): string {
  return id === 0 ? t('ring.outer') : t('ring.hole', { n: id });
}

function issueText(i: Issue): string {
  const key = `issue.${i.kind}` as MsgKey;
  switch (i.kind) {
    case 'holeOverlap':
      return t(key, { a: ringName(i.rings[0]), b: ringName(i.rings[1]) });
    case 'holeContained':
      return t(key, { a: ringName(i.rings[0]), b: ringName(i.rings[1]) });
    case 'holeTouchesOuter':
      return t(key, { ring: ringName(i.rings[1]) });
    default:
      return t(key, { ring: ringName(i.rings[0]) });
  }
}

// ------------------------------------------------------------------ view updates
function updateModeButtons(): void {
  const shape = store.project.shape;
  for (const m of ['edit', 'drawOuter', 'drawHole'] as Mode[]) {
    const b = $(`mode-${m}`) as HTMLButtonElement;
    b.classList.toggle('active', store.mode === m);
    b.setAttribute('aria-pressed', String(store.mode === m));
    if (m === 'drawOuter') b.disabled = !!shape.outer;
    if (m === 'drawHole') b.disabled = !shape.outer;
  }
  const badge = $('mode-badge');
  badge.textContent = `${t('mode.label')}: ${t(`mode.${store.mode}` as MsgKey)}`;
  badge.classList.toggle('edit', store.mode === 'edit');
}

function selectedDrawnVertex(): { ring: number; index: number } | null {
  const sel = store.selection;
  if (!sel || sel.kind !== 'vertex') return null;
  const n = store.derived.verts.vertices.length;
  return store.ringVertex(sel.space === '2d' ? sel.index : sel.index % Math.max(n, 1));
}

function updateButtons(): void {
  ($('btn-undo') as HTMLButtonElement).disabled = !store.canUndo;
  ($('btn-redo') as HTMLButtonElement).disabled = !store.canRedo;
  ($('btn-del-vertex') as HTMLButtonElement).disabled = !selectedDrawnVertex();
  const ring = store.selectedRing();
  ($('btn-del-hole') as HTMLButtonElement).disabled = !(ring !== null && ring > 0);
  ($('btn-clear') as HTMLButtonElement).disabled = !store.project.shape.outer && store.drawing.length === 0;
  const ok = store.canExport;
  ($('btn-stl') as HTMLButtonElement).disabled = !ok;
  ($('btn-excel') as HTMLButtonElement).disabled = !ok;
  if (!ok) {
    closeMenus();
  }
}

function updateRingChips(): void {
  const el = $('ring-list');
  el.textContent = '';
  const shape = store.project.shape;
  if (!shape.outer) return;
  const sel = store.selectedRing();
  const mk = (id: number): void => {
    const chip = document.createElement('span');
    chip.className = `ring-chip ${id === 0 ? 'outer' : 'hole'}${sel === id ? ' on' : ''}`;
    chip.textContent = ringName(id);
    chip.addEventListener('mouseenter', () => store.setHoverRing(id));
    chip.addEventListener('mouseleave', () => store.setHoverRing(null));
    chip.addEventListener('click', () => store.select({ space: '2d', kind: 'vertex', index: store.meshIndex(id, 0) }));
    if (id > 0) {
      const x = document.createElement('button');
      x.textContent = '×';
      const label = t('ring.deleteHole', { name: ringName(id) });
      x.title = label;
      x.setAttribute('aria-label', label);
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        store.deleteHole(id);
      });
      chip.appendChild(x);
    }
    el.appendChild(chip);
  };
  mk(0);
  shape.holes.forEach((_, i) => mk(i + 1));
}

function updateNotice(): void {
  const el = $('notice2d');
  const d = store.derived;
  const items: string[] = d.issues.map(issueText);
  if (d.triFailed) items.push(t('msg.triFailed'));
  const msg = store.message;
  el.textContent = '';
  if (!items.length && !msg) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.className = 'notice ' + (items.length || msg?.kind === 'error' ? 'error' : 'info');
  if (items.length) {
    const ul = document.createElement('ul');
    for (const s of items) {
      const li = document.createElement('li');
      li.textContent = s;
      ul.appendChild(li);
    }
    el.appendChild(ul);
    const tail = document.createElement('div');
    tail.className = 'tail';
    tail.textContent = t('msg.invalidShape');
    el.appendChild(tail);
  }
  if (msg) {
    const div = document.createElement('div');
    div.textContent = t(msg.key, msg.params);
    el.appendChild(div);
  }
}

function updateStats(): void {
  const d = store.derived;
  const s2 = $('stats2d');
  const valid = !!d.section;
  s2.innerHTML =
    `${t('stats.vertices')} <b>${d.verts.vertices.length}</b>　` +
    `${t('stats.triangles')} <b>${d.section ? d.section.triangles.length : '–'}</b>　` +
    `${t('stats.area')} <b>${d.verts.vertices.length && valid ? fmt(Math.round(d.area * 1e4) / 1e4) : '–'}</b> mm²`;
  const s3 = $('stats3d');
  const m = d.mesh;
  if (!m) {
    s3.innerHTML = `${t('stats.vertices')} <b>–</b>　${t('stats.triangles')} <b>–</b>　${t('stats.volume')} <b>–</b> mm³`;
    return;
  }
  const b = meshBounds(m);
  const size = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map((v) => fmt(Math.round(v * 1e4) / 1e4)).join(' × ');
  const wt = d.watertight?.watertight;
  s3.innerHTML =
    `${t('stats.vertices')} <b>${m.vertices.length}</b>　${t('stats.triangles')} <b>${m.triangles.length}</b>　` +
    `${t('stats.volume')} <b>${fmt(Math.round(d.volume * 1e3) / 1e3)}</b> mm³　${t('stats.size')} <b>${size}</b> mm　` +
    `${t('stats.watertight')} <span class="${wt ? 'ok' : 'bad'}">${wt ? '✓ ' + t('stats.watertightOk') : '✗ ' + t('stats.notWatertight')}</span>`;
}

function syncInputs(): void {
  const gs = $('grid-spacing') as HTMLInputElement;
  if (document.activeElement !== gs) gs.value = String(store.project.grid.spacing);
  const eh = $('extrude-height') as HTMLInputElement;
  if (document.activeElement !== eh) eh.value = String(store.project.extrudeHeight);
  const disp = store.project.display;
  const map: Record<string, keyof typeof disp> = {
    'd-tri2d': 'tri2d',
    'd-vnum2d': 'vertexNumbers2d',
    'd-tnum2d': 'triangleNumbers2d',
    'd-coord2d': 'coords2d',
    'd-edges3d': 'edges3d',
    'd-vtx3d': 'vertices3d',
    'd-vnum3d': 'vertexNumbers3d',
    'd-tnum3d': 'triangleNumbers3d',
  };
  for (const [id, key] of Object.entries(map)) ($(id) as HTMLInputElement).checked = disp[key];
  ($('grid-field') as HTMLElement).title = t('grid.effective', { v: fmt(editor.effectiveSpacing()) });
}

function refreshAll(): void {
  updateModeButtons();
  updateButtons();
  updateRingChips();
  updateNotice();
  updateStats();
  syncInputs();
}

for (const topic of ['model', 'selection', 'mode', 'history', 'drawing', 'message', 'display', 'grid'] as const) {
  store.on(topic, () => {
    if (topic === 'model' || topic === 'history' || topic === 'selection') {
      updateButtons();
      updateRingChips();
      updateStats();
    }
    if (topic === 'model' || topic === 'message') updateNotice();
    if (topic === 'mode' || topic === 'model' || topic === 'history') updateModeButtons();
    if (topic === 'drawing') updateButtons();
    if (topic === 'display' || topic === 'grid') syncInputs();
  });
}

// ------------------------------------------------------------------ toolbar wiring
document.querySelectorAll<HTMLButtonElement>('.seg-btn').forEach((b) => b.addEventListener('click', () => store.setMode(b.dataset.mode as Mode)));
$('btn-undo').addEventListener('click', () => store.undo());
$('btn-redo').addEventListener('click', () => store.redo());
$('btn-del-vertex').addEventListener('click', deleteSelectedVertex);
$('btn-del-hole').addEventListener('click', deleteSelectedHole);
$('btn-clear').addEventListener('click', () => {
  if (window.confirm(t('confirm.clear'))) store.clearAll();
});
$('btn-fit2d').addEventListener('click', () => editor.fit());
$('view-reset').addEventListener('click', () => preview.setView('iso'));
$('view-iso').addEventListener('click', () => preview.setView('iso'));
$('view-front').addEventListener('click', () => preview.setView('front'));
$('view-top').addEventListener('click', () => preview.setView('top'));

function deleteSelectedVertex(): void {
  const v = selectedDrawnVertex();
  if (v) store.deleteVertex(v.ring, v.index);
}

function deleteSelectedHole(): void {
  const r = store.selectedRing();
  if (r !== null && r > 0) store.deleteHole(r);
}

const displayBindings: [string, Parameters<Store['setDisplay']>[0]][] = [
  ['d-tri2d', 'tri2d'],
  ['d-vnum2d', 'vertexNumbers2d'],
  ['d-tnum2d', 'triangleNumbers2d'],
  ['d-coord2d', 'coords2d'],
  ['d-edges3d', 'edges3d'],
  ['d-vtx3d', 'vertices3d'],
  ['d-vnum3d', 'vertexNumbers3d'],
  ['d-tnum3d', 'triangleNumbers3d'],
];
for (const [id, key] of displayBindings) {
  $(id).addEventListener('change', (e) => store.setDisplay(key, (e.target as HTMLInputElement).checked));
}

const gridInput = $('grid-spacing') as HTMLInputElement;
gridInput.addEventListener('input', () => {
  const v = Number(gridInput.value);
  const ok = gridInput.value.trim() !== '' && store.setGridSpacing(v);
  gridInput.classList.toggle('invalid', !ok);
});
gridInput.addEventListener('blur', () => {
  gridInput.classList.remove('invalid');
  gridInput.value = String(store.project.grid.spacing);
});

const heightInput = $('extrude-height') as HTMLInputElement;
heightInput.addEventListener('input', () => {
  const ok = heightInput.value.trim() !== '' && store.setHeightLive(Number(heightInput.value));
  heightInput.classList.toggle('invalid', !ok);
});
heightInput.addEventListener('change', () => {
  const v = Number(heightInput.value);
  if (heightInput.value.trim() === '' || !(v > 0)) store.flash('msg.invalidHeight', 'error');
  store.commitHeight();
  heightInput.classList.remove('invalid');
  heightInput.value = String(store.project.extrudeHeight);
});
heightInput.addEventListener('blur', () => {
  store.commitHeight();
  heightInput.classList.remove('invalid');
  heightInput.value = String(store.project.extrudeHeight);
});

// ------------------------------------------------------------------ menus
function closeMenus(): void {
  document.querySelectorAll<HTMLElement>('.menu').forEach((m) => (m.hidden = true));
}
for (const [btn, menu] of [['btn-stl', 'menu-stl'], ['btn-excel', 'menu-excel']] as const) {
  $(btn).addEventListener('click', (e) => {
    e.stopPropagation();
    const m = $(menu);
    const was = m.hidden;
    closeMenus();
    m.hidden = !was;
  });
}
document.addEventListener('click', closeMenus);

$('menu-stl').addEventListener('click', (e) => {
  const fmtName = (e.target as HTMLElement).dataset.fmt;
  if (!fmtName) return;
  const mesh = store.derived.mesh;
  if (!mesh || !store.canExport) return store.flash('msg.exportDisabled', 'error');
  if (fmtName === 'ascii') download('gridstl.stl', toAsciiStl(mesh), 'model/stl');
  else download('gridstl.stl', toBinaryStl(mesh), 'model/stl');
  toast(t('msg.exported', { name: 'gridstl.stl' }));
});

$('menu-excel').addEventListener('click', (e) => {
  const mode = (e.target as HTMLElement).dataset.mode as ExcelMode | undefined;
  if (!mode) return;
  const d = store.derived;
  if (!d.mesh || !d.section || !store.canExport) return store.flash('msg.exportDisabled', 'error');
  const name = `gridstl-${mode}.xlsx`;
  download(name, exportExcel(d.section, d.mesh, mode), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  toast(t('msg.exported', { name }));
});

// ------------------------------------------------------------------ project file
$('btn-save').addEventListener('click', () => {
  download('gridstl-project.json', serializeProject(store.project), 'application/json');
  toast(t('msg.saved'));
});
const fileInput = $('file-input') as HTMLInputElement;
$('btn-open').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const f = fileInput.files?.[0];
  fileInput.value = '';
  if (!f) return;
  try {
    const proj = parseProject(await f.text());
    if (store.project.shape.outer && !window.confirm(t('confirm.open'))) return;
    store.loadProject(proj);
    editor.fit();
    refreshAll();
    toast(t('msg.loaded'));
  } catch (err) {
    store.flash('msg.loadError', 'error', { e: err instanceof Error ? err.message : String(err) });
  }
});

// ------------------------------------------------------------------ language / help
function applyLanguage(): void {
  applyStaticTranslations();
  document.title = `GridSTL – ${t('app.subtitle')}`;
  refreshAll();
  data.refresh();
  editor.requestDraw();
  preview.requestRender();
}
$('btn-lang').addEventListener('click', () => {
  setLang(getLang() === 'ja' ? 'en' : 'ja');
  applyLanguage();
});
$('btn-help').addEventListener('click', () => ($('help-dialog') as HTMLDialogElement).showModal());

// ------------------------------------------------------------------ keyboard
window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement;
  const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
  if ((e.ctrlKey || e.metaKey) && !typing) {
    const k = e.key.toLowerCase();
    if (k === 'z') {
      e.preventDefault();
      if (e.shiftKey) store.redo();
      else store.undo();
    } else if (k === 'y') {
      e.preventDefault();
      store.redo();
    }
    return;
  }
  if (typing || (document.getElementById('help-dialog') as HTMLDialogElement).open) return;
  if (e.key === 'Escape') {
    if (store.drawing.length) store.cancelDrawing();
    else if (store.mode === 'drawHole') store.setMode('edit');
    else store.select(null);
  } else if (e.key === 'Backspace' && store.mode !== 'edit') {
    e.preventDefault();
    store.undoDrawPoint();
  } else if (e.key === 'Delete' || (e.key === 'Backspace' && store.mode === 'edit')) {
    e.preventDefault();
    if (e.shiftKey) deleteSelectedHole();
    else deleteSelectedVertex();
  }
});

// ------------------------------------------------------------------ splitter + data drawer
{
  const main = $('main');
  const sp = $('splitter');
  sp.addEventListener('pointerdown', (e) => {
    sp.setPointerCapture(e.pointerId);
    sp.classList.add('drag');
  });
  sp.addEventListener('pointermove', (e) => {
    if (!sp.hasPointerCapture(e.pointerId)) return;
    const r = main.getBoundingClientRect();
    const pct = Math.min(75, Math.max(25, ((e.clientX - r.left) / r.width) * 100));
    main.style.setProperty('--left', `${pct}%`);
  });
  sp.addEventListener('pointerup', (e) => {
    sp.releasePointerCapture(e.pointerId);
    sp.classList.remove('drag');
  });
}

// ------------------------------------------------------------------ start
setLang(getLang());
applyLanguage();

// Debug / test hook (used by automated browser checks).
(window as unknown as { __gridstl: unknown }).__gridstl = { store, editor, preview };
