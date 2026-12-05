import { describe, expect, it } from 'vitest';
import { closesAfter, normalizePattern, patternProgram, patternPython } from './pattern';
import { run } from './interpreter';

const base = { angle: 90, repeats: 4, length: 100, grow: 0, dir: 'right' as const, rainbow: false };
const start = { x: 200, y: 200, heading: 0 };

describe('vinkellabbet', () => {
  it('90° och 4 varv ger en sluten kvadrat', () => {
    const r = run(patternProgram(base), start);
    expect(r.segments).toHaveLength(4);
    expect(r.final.x).toBeCloseTo(200);
    expect(r.final.y).toBeCloseTo(200);
  });

  it('ökningen gör varje sträcka längre', () => {
    const p = patternProgram({ ...base, grow: 5, repeats: 3 });
    expect(p.filter((c) => c.op === 'forward').map((c) => (c.op === 'forward' ? c.n : 0))).toEqual([100, 105, 110]);
  });

  it('regnbåge lägger till färgbyten', () => {
    const p = patternProgram({ ...base, rainbow: true });
    expect(p.filter((c) => c.op === 'color')).toHaveLength(4);
  });

  it('klämmer orimliga värden', () => {
    expect(normalizePattern({ angle: 999, repeats: -3, length: NaN, grow: 50 })).toMatchObject({ angle: 180, repeats: 1, length: 2, grow: 10 });
  });

  it('räknar ut när figuren sluts', () => {
    expect(closesAfter(90)).toEqual({ turns: 4, laps: 1 });
    expect(closesAfter(72)).toEqual({ turns: 5, laps: 1 });
    expect(closesAfter(144)).toEqual({ turns: 5, laps: 2 });
    expect(closesAfter(7)).toEqual({ turns: 360, laps: 7 });
  });

  it('visar en riktig loop i Python', () => {
    expect(patternPython({ ...base, grow: 2, dir: 'left' })).toContain('for i in range(4):\n    forward(100 + i * 2)\n    left(90)');
  });
});
