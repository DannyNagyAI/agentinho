import { describe, expect, it } from 'vitest';
import type { Program } from './commands';
import { run } from './interpreter';
import { secretFound } from './secrets';

const S = { x: 200, y: 240, heading: 0 };
const rep = (n: number, f: number, deg: number): Program => [{ op: 'repeat', n, body: [{ op: 'forward', n: f }, { op: 'turn', dir: 'right', deg }] }];

describe('hemliga märken', () => {
  it('känner igen en stjärna (144°) men inte en femhörning', () => {
    expect(secretFound({ kind: 'star' }, run(rep(5, 150, 144), S))).toBe(true);
    expect(secretFound({ kind: 'star' }, run(rep(5, 90, 72), S))).toBe(false);
  });

  it('känner igen en "cirkel" med många hörn', () => {
    expect(secretFound({ kind: 'polygon', minSides: 36 }, run(rep(36, 8, 10), S))).toBe(true);
    expect(secretFound({ kind: 'polygon', minSides: 36 }, run(rep(12, 20, 30), S))).toBe(false);
  });

  it('räknar färger', () => {
    const p: Program = ['#c62828', '#1e7b4a', '#2f5fb3'].flatMap((c) => [{ op: 'color', color: c } as const, { op: 'forward', n: 10 } as const]);
    expect(secretFound({ kind: 'colors', min: 3 }, run(p, S))).toBe(true);
    expect(secretFound({ kind: 'colors', min: 4 }, run(p, S))).toBe(false);
  });
});
