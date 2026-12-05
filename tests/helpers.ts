import type { Ring, Shape, Vec2 } from '../src/core/types';

export const ring = (...pts: [number, number][]): Ring => pts.map(([x, y]) => ({ x, y }));

export const rect = (x0: number, y0: number, x1: number, y1: number): Ring => ring([x0, y0], [x1, y0], [x1, y1], [x0, y1]);

export const reversed = (r: Ring): Ring => [...r].reverse();

export const square10: Shape = { outer: rect(0, 0, 10, 10), holes: [] };

export const lShape: Shape = { outer: ring([0, 0], [20, 0], [20, 10], [10, 10], [10, 20], [0, 20]), holes: [] };

/** Concave "C"-like polygon with sharp notches. */
export const cShape: Shape = {
  outer: ring([0, 0], [30, 0], [30, 10], [10, 10], [10, 20], [30, 20], [30, 30], [0, 30]),
  holes: [],
};

export const oneHole: Shape = { outer: rect(0, 0, 30, 30), holes: [rect(10, 10, 20, 20)] };

export const twoHoles: Shape = { outer: rect(0, 0, 40, 20), holes: [rect(5, 5, 15, 15), ring([25, 5], [35, 5], [30, 15])] };

/** Square whose edges carry extra collinear vertices. */
export const collinear: Shape = {
  outer: ring([0, 0], [5, 0], [10, 0], [10, 5], [10, 10], [5, 10], [0, 10], [0, 5]),
  holes: [],
};

export const validShapes: Record<string, Shape> = { square10, lShape, cShape, oneHole, twoHoles, collinear };

/** Deterministic PRNG so the fuzz tests are reproducible. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random star-shaped (hence simple, usually concave) polygon on integer grid points. */
export function randomStar(rand: () => number, cx: number, cy: number, rMin: number, rMax: number, n: number): Ring {
  const pts: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + rand() * 0.6) / n) * Math.PI * 2;
    const r = rMin + rand() * (rMax - rMin);
    pts.push({ x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) });
  }
  return pts;
}
