import { describe, expect, it } from 'vitest';
import { validateShape, type IssueKind } from '../src/core/validate';
import type { Shape } from '../src/core/types';
import { reversed, rect, ring, validShapes } from './helpers';

const kinds = (s: Shape): IssueKind[] => validateShape(s).map((i) => i.kind);

describe('validateShape: valid shapes', () => {
  for (const [name, shape] of Object.entries(validShapes)) {
    it(`${name} has no issues`, () => expect(validateShape(shape)).toEqual([]));
  }
  it('is independent of ring orientation', () => {
    const s = validShapes.twoHoles;
    expect(validateShape({ outer: reversed(s.outer!), holes: s.holes.map(reversed) })).toEqual([]);
  });
  it('a missing outline is not an error (nothing to validate yet)', () => {
    expect(validateShape({ outer: null, holes: [] })).toEqual([]);
  });
});

describe('validateShape: single ring problems', () => {
  it('detects a self-intersecting bow-tie', () => {
    const s = { outer: ring([0, 0], [10, 10], [10, 0], [0, 10]), holes: [] };
    const issues = validateShape(s);
    expect(issues.map((i) => i.kind)).toContain('selfIntersection');
    expect(issues.find((i) => i.kind === 'selfIntersection')!.segments.length).toBeGreaterThanOrEqual(2);
  });
  it('detects a vertex touching another edge of the same ring', () => {
    const s = { outer: ring([0, 0], [10, 0], [10, 10], [5, 0], [0, 10]), holes: [] };
    expect(kinds(s)).toContain('selfIntersection');
  });
  it('detects a spike that folds back over its neighbour edge', () => {
    const s = { outer: ring([0, 0], [10, 0], [5, 0], [5, 10]), holes: [] };
    expect(kinds(s)).toContain('selfIntersection');
  });
  it('detects duplicate vertices and reports their position', () => {
    const s = { outer: ring([0, 0], [10, 0], [10, 0], [10, 10], [0, 10]), holes: [] };
    const issue = validateShape(s).find((i) => i.kind === 'duplicateVertex')!;
    expect(issue).toBeTruthy();
    expect(issue.points[0]).toEqual({ x: 10, y: 0 });
  });
  it('detects non-adjacent duplicate vertices', () => {
    const s = { outer: ring([0, 0], [10, 0], [10, 10], [0, 0], [0, 10]), holes: [] };
    expect(kinds(s)).toContain('duplicateVertex');
  });
  it('detects zero-area polygons', () => {
    expect(kinds({ outer: ring([0, 0], [5, 0], [10, 0]), holes: [] })).toContain('zeroArea');
    expect(kinds({ outer: ring([0, 0], [10, 10], [5, 5]), holes: [] })).toContain('zeroArea');
  });
  it('detects a zero-area hole', () => {
    const s = { outer: rect(0, 0, 30, 30), holes: [ring([5, 5], [10, 10], [15, 15])] };
    const issue = validateShape(s).find((i) => i.kind === 'zeroArea')!;
    expect(issue.rings).toEqual([1]);
  });
});

describe('validateShape: holes', () => {
  const outer = rect(0, 0, 30, 30);
  it('detects a hole completely outside the outline', () => {
    expect(kinds({ outer, holes: [rect(40, 40, 50, 50)] })).toEqual(['holeOutside']);
  });
  it('detects a hole that crosses the outline', () => {
    expect(kinds({ outer, holes: [rect(20, 20, 40, 40)] })).toEqual(['holeTouchesOuter']);
  });
  it('detects a hole whose vertex touches the outline', () => {
    expect(kinds({ outer, holes: [ring([0, 15], [10, 10], [10, 20])] })).toEqual(['holeTouchesOuter']);
  });
  it('detects a hole whose edge lies on the outline', () => {
    expect(kinds({ outer, holes: [rect(0, 10, 10, 20)] })).toEqual(['holeTouchesOuter']);
  });
  it('detects a hole that contains the whole outline', () => {
    expect(kinds({ outer, holes: [rect(-10, -10, 40, 40)] })).toEqual(['holeOutside']);
  });
  it('detects two holes that overlap', () => {
    expect(kinds({ outer, holes: [rect(5, 5, 15, 15), rect(10, 10, 20, 20)] })).toEqual(['holeOverlap']);
  });
  it('detects two holes that touch at a vertex or share an edge', () => {
    expect(kinds({ outer, holes: [rect(5, 5, 10, 10), rect(10, 10, 15, 15)] })).toEqual(['holeOverlap']);
    expect(kinds({ outer, holes: [rect(5, 5, 10, 10), rect(10, 5, 15, 10)] })).toEqual(['holeOverlap']);
  });
  it('detects one hole inside another (either order)', () => {
    expect(kinds({ outer, holes: [rect(5, 5, 25, 25), rect(10, 10, 15, 15)] })).toEqual(['holeContained']);
    expect(kinds({ outer, holes: [rect(10, 10, 15, 15), rect(5, 5, 25, 25)] })).toEqual(['holeContained']);
  });
  it('marks the offending segments for visualisation', () => {
    const issue = validateShape({ outer, holes: [rect(20, 20, 40, 40)] })[0];
    expect(issue.segments.length).toBeGreaterThan(0);
    expect(issue.rings).toEqual([0, 1]);
  });
});
