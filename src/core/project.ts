import { cloneShape, roundCoord, type Ring, type Shape } from './types';

export const PROJECT_FORMAT = 'gridstl-project';
export const PROJECT_VERSION = 1;

export interface DisplaySettings {
  tri2d: boolean;
  vertexNumbers2d: boolean;
  triangleNumbers2d: boolean;
  coords2d: boolean;
  edges3d: boolean;
  vertices3d: boolean;
  vertexNumbers3d: boolean;
  triangleNumbers3d: boolean;
}

export interface GridSettings {
  /** Grid spacing in mm. */
  spacing: number;
  /** Snap pointer positions to the grid (default). When false, points are placed freely (0.01 mm resolution). */
  snap: boolean;
}

/** Everything that is saved in a project file. */
export interface ProjectData {
  shape: Shape;
  grid: GridSettings;
  extrudeHeight: number;
  display: DisplaySettings;
}

export const defaultDisplay = (): DisplaySettings => ({
  tri2d: true,
  vertexNumbers2d: true,
  triangleNumbers2d: false,
  coords2d: false,
  edges3d: true,
  vertices3d: false,
  vertexNumbers3d: false,
  triangleNumbers3d: false,
});

export const defaultProject = (): ProjectData => ({
  shape: { outer: null, holes: [] },
  grid: { spacing: 5, snap: true },
  extrudeHeight: 5,
  display: defaultDisplay(),
});

export class ProjectFileError extends Error {}

const ring2json = (r: Ring): number[][] => r.map((p) => [p.x, p.y]);

/** Serialises a project to the versioned JSON file format. */
export function serializeProject(p: ProjectData): string {
  return JSON.stringify(
    {
      format: PROJECT_FORMAT,
      version: PROJECT_VERSION,
      outer: p.shape.outer ? ring2json(p.shape.outer) : null,
      holes: p.shape.holes.map(ring2json),
      grid: p.grid,
      extrudeHeight: p.extrudeHeight,
      display: p.display,
    },
    null,
    2,
  );
}

function parseRing(v: unknown, what: string): Ring {
  if (!Array.isArray(v) || v.length < 3) throw new ProjectFileError(`${what}: needs at least 3 vertices`);
  return v.map((p, i) => {
    if (!Array.isArray(p) || p.length !== 2 || !p.every((c) => typeof c === 'number' && Number.isFinite(c))) {
      throw new ProjectFileError(`${what}: vertex ${i + 1} is not a [x, y] pair of numbers`);
    }
    return { x: roundCoord(p[0]), y: roundCoord(p[1]) };
  });
}

/** Parses and validates a project file. Missing optional fields fall back to defaults. */
export function parseProject(text: string): ProjectData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ProjectFileError('Not valid JSON');
  }
  if (typeof raw !== 'object' || raw === null) throw new ProjectFileError('Not a project file');
  const o = raw as Record<string, unknown>;
  if (o.format !== PROJECT_FORMAT) throw new ProjectFileError('Not a GridSTL project file');
  if (typeof o.version !== 'number') throw new ProjectFileError('Missing version');
  if (o.version > PROJECT_VERSION) throw new ProjectFileError(`File version ${o.version} is newer than supported (${PROJECT_VERSION})`);
  // (future versions: migrate older `o` to the current layout here)

  const def = defaultProject();
  const outer = o.outer == null ? null : parseRing(o.outer, 'outer');
  const holesRaw = o.holes ?? [];
  if (!Array.isArray(holesRaw)) throw new ProjectFileError('holes must be an array');
  const holes = holesRaw.map((h, i) => parseRing(h, `hole ${i + 1}`));
  if (!outer && holes.length) throw new ProjectFileError('Holes without an outer outline');

  const g = (o.grid ?? {}) as Partial<GridSettings>;
  const spacing = typeof g.spacing === 'number' && g.spacing > 0 && Number.isFinite(g.spacing) ? g.spacing : def.grid.spacing;
  const snap = typeof g.snap === 'boolean' ? g.snap : def.grid.snap;
  const h = typeof o.extrudeHeight === 'number' && o.extrudeHeight > 0 && Number.isFinite(o.extrudeHeight) ? o.extrudeHeight : def.extrudeHeight;

  const display = defaultDisplay();
  const d = (o.display ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(display) as (keyof DisplaySettings)[]) {
    if (typeof d[k] === 'boolean') display[k] = d[k] as boolean;
  }
  return { shape: cloneShape({ outer, holes }), grid: { spacing, snap }, extrudeHeight: h, display };
}
