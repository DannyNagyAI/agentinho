import { usesOp, type CommandOp, type Program } from './commands';
import { distToSegment, samplePoints, segLength, dist, type Point, type Segment } from './geometry';
import type { RunResult } from './interpreter';

/**
 * Kontrollen jämför det eleven ritade med målet. Den är medvetet förlåtande:
 * ordning, ritriktning och linjer som ritas två gånger spelar ingen roll,
 * och små avvikelser (TOLERANCE) räknas som rätt.
 */

export type CheckConfig =
  | { mode: 'match'; mustUse?: CommandOp[] }
  | { mode: 'regularPolygon'; minSides?: number; mustUse?: CommandOp[] };

export type FeedbackCode =
  | 'success'
  | 'empty'
  | 'tooLong'
  | 'missing'
  | 'extra'
  | 'missingAndExtra'
  | 'mustUse'
  | 'notConnected'
  | 'tooFewSides'
  | 'notClosed'
  | 'unequalSides'
  | 'unequalTurns'
  | 'notOneLap';

export interface CheckResult {
  ok: boolean;
  code: FeedbackCode;
  /** Andel av målet som saknas (0–1), bara för läget "match". */
  missing?: number;
  /** Andel av det ritade som hamnar utanför målet (0–1), bara för läget "match". */
  extra?: number;
  /** Antal sidor i en ritad månghörning. */
  sides?: number;
  /** Blocktyp som saknas vid koden "mustUse". */
  op?: CommandOp;
}

/** Hur långt (i ritenheter) en linje får ligga från målet och ändå räknas som rätt. */
export const TOLERANCE = 6;
/** Hur tätt linjer provtas vid jämförelsen. */
export const SAMPLE_STEP = 3;
/** Andel provpunkter som får avvika innan det räknas som fel (skyddar mot avrundning). */
export const ALLOWED_FRACTION = 0.02;

/** Andel av punkterna längs `a` som ligger längre än TOLERANCE från alla sträckor i `b`. */
export function uncoveredFraction(a: Segment[], b: Segment[], tolerance = TOLERANCE): number {
  const pts: Point[] = a.filter((s) => segLength(s) > 0).flatMap((s) => samplePoints(s, SAMPLE_STEP));
  if (pts.length === 0) return 0;
  if (b.length === 0) return 1;
  let outside = 0;
  for (const p of pts) {
    if (!b.some((s) => distToSegment(p, s) <= tolerance)) outside++;
  }
  return outside / pts.length;
}

/**
 * Delarna av `a` som inte täcks av `b`, som sammanhängande bitar.
 * Används för att visa på ritytan var figuren skiljer sig från målet.
 * Mycket korta bitar (under `minLength`) hoppas över – de är bara avrundning.
 */
export function uncoveredParts(a: Segment[], b: Segment[], tolerance = TOLERANCE, minLength = 8): Segment[] {
  const parts: Segment[] = [];
  for (const s of a) {
    if (segLength(s) === 0) continue;
    const pts = samplePoints(s, SAMPLE_STEP);
    let runStart: Point | null = null;
    let last: Point | null = null;
    const flush = () => {
      if (runStart && last && dist(runStart, last) >= minLength) parts.push({ from: runStart, to: last });
      runStart = null;
    };
    for (const p of pts) {
      const covered = b.some((t) => distToSegment(p, t) <= tolerance);
      if (!covered) {
        if (!runStart) runStart = p;
        last = p;
      } else {
        flush();
      }
    }
    flush();
  }
  return parts;
}

export function compareShapes(drawn: Segment[], target: Segment[]) {
  return {
    missing: uncoveredFraction(target, drawn),
    extra: uncoveredFraction(drawn, target),
  };
}

function checkMustUse(program: Program, mustUse: CommandOp[] | undefined): CommandOp | undefined {
  return (mustUse ?? []).find((op) => !usesOp(program, op));
}

export function check(
  config: CheckConfig,
  result: RunResult,
  program: Program,
  target: Segment[],
): CheckResult {
  if (result.truncated) return { ok: false, code: 'tooLong' };
  const drawn = result.segments.filter((s) => segLength(s) > 0);
  if (drawn.length === 0) return { ok: false, code: 'empty' };

  if (config.mode === 'match') {
    const { missing, extra } = compareShapes(drawn, target);
    const isMissing = missing > ALLOWED_FRACTION;
    const isExtra = extra > ALLOWED_FRACTION;
    if (isMissing && isExtra) return { ok: false, code: 'missingAndExtra', missing, extra };
    if (isMissing) return { ok: false, code: 'missing', missing, extra };
    if (isExtra) return { ok: false, code: 'extra', missing, extra };
    const op = checkMustUse(program, config.mustUse);
    if (op) return { ok: false, code: 'mustUse', op, missing, extra };
    return { ok: true, code: 'success', missing, extra };
  }

  const poly = checkRegularPolygon(drawn, config.minSides ?? 3);
  if (!poly.ok) return poly;
  const op = checkMustUse(program, config.mustUse);
  if (op) return { ok: false, code: 'mustUse', op, sides: poly.sides };
  return poly;
}

const POINT_EPS = 1.5;
const LENGTH_EPS = 2;
const ANGLE_EPS = 2;

function direction(s: Segment): Point {
  const len = segLength(s);
  return { x: (s.to.x - s.from.x) / len, y: (s.to.y - s.from.y) / len };
}

/** Slår ihop sträckor som fortsätter rakt fram, t.ex. två "gå fram 50" efter varandra. */
export function mergeStraight(segments: Segment[]): Segment[] | null {
  const out: Segment[] = [];
  for (const s of segments) {
    const prev = out[out.length - 1];
    if (prev) {
      if (dist(prev.to, s.from) > POINT_EPS) return null; // linjerna hänger inte ihop
      const a = direction(prev);
      const b = direction(s);
      const cross = a.x * b.y - a.y * b.x;
      const dot = a.x * b.x + a.y * b.y;
      if (Math.abs(cross) < 1e-3 && dot > 0) {
        out[out.length - 1] = { from: prev.from, to: s.to };
        continue;
      }
    }
    out.push({ from: s.from, to: s.to });
  }
  return out;
}

/** Svängvinkel i grader mellan två sidor (positiv = medurs på skärmen). */
function turnAngle(a: Segment, b: Segment): number {
  const u = direction(a);
  const v = direction(b);
  return (Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y) * 180) / Math.PI;
}

export function checkRegularPolygon(drawn: Segment[], minSides: number): CheckResult {
  const sides = mergeStraight(drawn);
  if (!sides) return { ok: false, code: 'notConnected' };
  const n = sides.length;
  if (n < minSides) return { ok: false, code: 'tooFewSides', sides: n };
  if (dist(sides[0].from, sides[n - 1].to) > POINT_EPS * 2) return { ok: false, code: 'notClosed', sides: n };

  const lengths = sides.map(segLength);
  const avg = lengths.reduce((a, b) => a + b, 0) / n;
  if (lengths.some((l) => Math.abs(l - avg) > Math.max(LENGTH_EPS, avg * 0.02))) {
    return { ok: false, code: 'unequalSides', sides: n };
  }

  const turns = sides.map((s, i) => turnAngle(s, sides[(i + 1) % n]));
  const total = turns.reduce((a, b) => a + b, 0);
  if (Math.abs(Math.abs(total) - 360) > ANGLE_EPS * 2) return { ok: false, code: 'notOneLap', sides: n };
  if (turns.some((t) => Math.abs(t - turns[0]) > ANGLE_EPS)) return { ok: false, code: 'unequalTurns', sides: n };

  return { ok: true, code: 'success', sides: n };
}
