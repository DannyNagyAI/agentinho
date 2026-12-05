import type { Program } from './commands';

/**
 * Vinkellabbet: ett program byggt från reglage i stället för block.
 * upprepa N gånger: gå fram (längd + i · ökning), sväng (vinkel).
 * Allt blir vanliga kommandon som spelas upp av samma tolk – ingen eval.
 */
export interface PatternSettings {
  /** Hur många grader Sigge svänger varje gång (1–180). */
  angle: number;
  /** Antal varv i loopen (1–360). */
  repeats: number;
  /** Första sträckans längd (2–200). */
  length: number;
  /** Hur mycket längre varje sträcka blir (0–10). */
  grow: number;
  dir: 'right' | 'left';
  /** Byt färg för varje sträcka. */
  rainbow: boolean;
}

export const PATTERN_LIMITS = {
  angle: [1, 180],
  repeats: [1, 360],
  length: [2, 200],
  grow: [0, 10],
} as const;

export const RAINBOW = ['#c62828', '#b35400', '#1e7b4a', '#2f5fb3', '#6a1b9a', '#c2185b'];

function clamp(v: number, [lo, hi]: readonly [number, number]): number {
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, Math.round(v)));
}

/** Rensar värden (t.ex. från sparad data) så att de ligger inom gränserna. */
export function normalizePattern(s: Partial<PatternSettings>): PatternSettings {
  return {
    angle: clamp(s.angle ?? 90, PATTERN_LIMITS.angle),
    repeats: clamp(s.repeats ?? 4, PATTERN_LIMITS.repeats),
    length: clamp(s.length ?? 100, PATTERN_LIMITS.length),
    grow: clamp(s.grow ?? 0, PATTERN_LIMITS.grow),
    dir: s.dir === 'left' ? 'left' : 'right',
    rainbow: !!s.rainbow,
  };
}

export function patternProgram(input: PatternSettings): Program {
  const s = normalizePattern(input);
  const program: Program = [];
  for (let i = 0; i < s.repeats; i++) {
    if (s.rainbow) program.push({ op: 'color', color: RAINBOW[i % RAINBOW.length] });
    program.push({ op: 'forward', n: s.length + i * s.grow });
    program.push({ op: 'turn', dir: s.dir, deg: s.angle });
  }
  return program;
}

/** Samma program som Python med en riktig loop (bara för visning). */
export function patternPython(input: PatternSettings): string {
  const s = normalizePattern(input);
  const step = s.grow === 0 ? `${s.length}` : `${s.length} + i * ${s.grow}`;
  const lines = ['from turtle import *', ''];
  if (s.rainbow) lines.push(`farger = [${RAINBOW.map((c) => `"${c}"`).join(', ')}]`, '');
  lines.push(`for i in range(${s.repeats}):`);
  if (s.rainbow) lines.push('    pencolor(farger[i % len(farger)])');
  lines.push(`    forward(${step})`, `    ${s.dir}(${s.angle})`);
  return lines.join('\n') + '\n';
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Efter hur många svängar pekar Sigge åt samma håll igen?
 * turns · angle = laps · 360. Med lika långa sidor sluts figuren då.
 */
export function closesAfter(angle: number): { turns: number; laps: number } {
  const a = clamp(angle, PATTERN_LIMITS.angle);
  const turns = 360 / gcd(a, 360);
  return { turns, laps: (turns * a) / 360 };
}
