import { describe, expect, it } from 'vitest';
import { daily } from './loader';
import { run } from '../engine/interpreter';
import { segLength } from '../engine/geometry';
import { isProgram, type Program } from '../engine/commands';
import type { DailyChallenge } from './types';

const SIZE = 400;
const key = (n: number) => Math.round(n);
/** Ritningen som en mängd sträckor, oberoende av riktning – för att jämföra två program. */
function drawing(program: Program, c: DailyChallenge): string {
  return run(program, c.start)
    .segments.map((s) => {
      const a = `${key(s.from.x)},${key(s.from.y)}`;
      const b = `${key(s.to.x)},${key(s.to.y)}`;
      return a < b ? `${a}-${b}` : `${b}-${a}`;
    })
    .sort()
    .join(' ');
}
function shape(program: Program, c: DailyChallenge): string {
  // Formen utan hänsyn till var den ligger: flytta så att minsta punkten hamnar i 0,0.
  const segs = run(program, c.start).segments;
  const xs = segs.flatMap((s) => [s.from.x, s.to.x]);
  const ys = segs.flatMap((s) => [s.from.y, s.to.y]);
  const mx = Math.min(...xs), my = Math.min(...ys);
  return segs
    .map((s) => {
      const a = `${key(s.from.x - mx)},${key(s.from.y - my)}`;
      const b = `${key(s.to.x - mx)},${key(s.to.y - my)}`;
      return a < b ? `${a}-${b}` : `${b}-${a}`;
    })
    .sort()
    .join(' ');
}

describe('Dagens Sigge', () => {
  it('har uppgifter i alla ämnen och giltiga stadier', () => {
    expect(daily.challenges.length).toBeGreaterThanOrEqual(12);
    const topics = new Set(daily.topics.map((t) => t.id));
    for (const t of topics) expect(daily.challenges.some((c) => c.topic === t), t).toBe(true);
    expect(new Set(daily.challenges.map((c) => c.id)).size).toBe(daily.challenges.length);
    for (const c of daily.challenges) {
      expect(topics.has(c.topic), c.id).toBe(true);
      expect(['1-3', '4-6', '7-9']).toContain(c.stage);
      expect(c.options.length, c.id).toBe(3);
      expect(c.answer, c.id).toBeGreaterThanOrEqual(0);
      expect(c.answer, c.id).toBeLessThan(c.options.length);
    }
  });

  for (const c of daily.challenges) {
    it(`${c.id}: facit stämmer och allt får plats på ritytan`, () => {
      expect(isProgram(c.program), c.id).toBe(true);
      const r = run(c.program, c.start);
      expect(r.truncated).toBe(false);
      const all = [c.program, ...c.options.flatMap((o) => (o.program ? [o.program] : []))];
      for (const p of all) {
        for (const s of run(p, c.start).segments)
          for (const pt of [s.from, s.to]) {
            expect(pt.x, c.id).toBeGreaterThanOrEqual(10);
            expect(pt.x, c.id).toBeLessThanOrEqual(SIZE - 10);
            expect(pt.y, c.id).toBeGreaterThanOrEqual(10);
            expect(pt.y, c.id).toBeLessThanOrEqual(SIZE - 10);
          }
      }
      // Bildalternativ: rätt svar ritar exakt samma sak, fel svar ritar en annan form.
      if (c.options.some((o) => o.program)) {
        c.options.forEach((o, i) => {
          expect(o.program, `${c.id} alternativ ${i}`).toBeDefined();
          if (i === c.answer) expect(drawing(o.program!, c)).toBe(drawing(c.program, c));
          else expect(shape(o.program!, c)).not.toBe(shape(c.program, c));
        });
      }
      const ch = c.check;
      if (ch?.kind === 'distance') expect(Math.round(r.segments.reduce((sum, s) => sum + segLength(s), 0))).toBe(ch.value);
      if (ch?.kind === 'heading') expect(((r.final.heading % 360) + 360) % 360).toBe(ch.value);
      if (ch?.kind === 'turn') {
        const turns = r.steps.filter((s) => s.kind === 'turn');
        expect(turns.length).toBeGreaterThan(0);
        for (const t of turns) expect(Math.abs(t.kind === 'turn' ? t.delta : 0)).toBe(ch.value);
      }
      if (ch?.kind === 'fix') {
        // Buggen: figuren går inte ihop. Lagad: Sigge kommer tillbaka dit hon började.
        const closes = (p: Program) => {
          const f = run(p, c.start).final;
          return Math.hypot(f.x - c.start.x, f.y - c.start.y) < 0.5;
        };
        expect(closes(c.program), `${c.id} buggen`).toBe(false);
        expect(closes(ch.program), `${c.id} lagad`).toBe(true);
      }
      if (!c.options.some((o) => o.program)) expect(ch, `${c.id} saknar kontroll av facit`).toBeDefined();
    });
  }
});
