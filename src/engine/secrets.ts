import { mergeStraight, checkRegularPolygon } from './checker';
import { dist, segLength } from './geometry';
import type { RunResult } from './interpreter';

/**
 * Hemliga märken ("påskägg") i fritt läge. Beskrivs som data i game.json
 * ({ "kind": "star" } osv.) – här finns bara hur de känns igen.
 */
export type SecretRule =
  | { kind: 'star' }
  | { kind: 'polygon'; minSides: number }
  | { kind: 'colors'; min: number }
  | { kind: 'lines'; min: number };

function isStar(result: RunResult): boolean {
  const sides = mergeStraight(result.segments);
  if (!sides || sides.length < 5) return false;
  const n = sides.length;
  if (dist(sides[0].from, sides[n - 1].to) > 3) return false;
  const lengths = sides.map(segLength);
  const avg = lengths.reduce((a, b) => a + b, 0) / n;
  if (lengths.some((l) => Math.abs(l - avg) > Math.max(2, avg * 0.02))) return false;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = sides[i];
    const b = sides[(i + 1) % n];
    const ux = a.to.x - a.from.x, uy = a.to.y - a.from.y;
    const vx = b.to.x - b.from.x, vy = b.to.y - b.from.y;
    total += (Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy) * 180) / Math.PI;
  }
  // En stjärna svänger mer än ett varv (t.ex. 5 × 144° = 720°) men kommer tillbaka.
  return Math.abs(total) > 400;
}

export function secretFound(rule: SecretRule, result: RunResult): boolean {
  if (result.truncated) return false;
  switch (rule.kind) {
    case 'star':
      return isStar(result);
    case 'polygon': {
      const r = checkRegularPolygon(result.segments, rule.minSides);
      return r.ok;
    }
    case 'colors':
      return new Set(result.segments.map((s) => s.color)).size >= rule.min;
    case 'lines':
      return result.segments.length >= rule.min;
  }
}
