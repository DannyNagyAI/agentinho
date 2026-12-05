import { describe, expect, it } from 'vitest';
import { bonusAchieved } from './bonus';
import { check } from './checker';
import { countBlocks, type Program } from './commands';
import { run } from './interpreter';

const START = { x: 150, y: 300, heading: 0 };
const target = run([{ op: 'repeat', n: 4, body: [{ op: 'forward', n: 100 }, { op: 'turn', dir: 'right', deg: 90 }] }], START).segments;
const grade = (p: Program) => check({ mode: 'match' }, run(p, START), p, target);

describe('extrautmaningar', () => {
  it('räknar block, även inuti upprepa', () => {
    expect(countBlocks([{ op: 'repeat', n: 4, body: [{ op: 'forward', n: 1 }, { op: 'penUp' }] }, { op: 'penDown' }])).toBe(4);
  });

  it('maxBlocks: kort program ger stjärna, långt gör det inte', () => {
    const short: Program = [{ op: 'repeat', n: 4, body: [{ op: 'forward', n: 100 }, { op: 'turn', dir: 'right', deg: 90 }] }];
    const long: Program = [{ op: 'color', color: '#c62828' }, ...short];
    expect(bonusAchieved({ text: '', maxBlocks: 3 }, short, grade(short))).toBe(true);
    expect(bonusAchieved({ text: '', maxBlocks: 3 }, long, grade(long))).toBe(false);
  });

  it('turnDir: kvadraten med bara sväng vänster 270', () => {
    const left: Program = [{ op: 'repeat', n: 4, body: [{ op: 'forward', n: 100 }, { op: 'turn', dir: 'left', deg: 270 }] }];
    const r = grade(left);
    expect(r.ok).toBe(true);
    expect(bonusAchieved({ text: '', turnDir: 'left' }, left, r)).toBe(true);
  });

  it('ger aldrig stjärna om nivån inte är klar', () => {
    const wrong: Program = [{ op: 'forward', n: 100 }];
    expect(bonusAchieved({ text: '', maxBlocks: 10 }, wrong, grade(wrong))).toBe(false);
  });

  it('minSides för månghörningar', () => {
    const p: Program = [{ op: 'repeat', n: 12, body: [{ op: 'forward', n: 30 }, { op: 'turn', dir: 'right', deg: 30 }] }];
    const r = check({ mode: 'regularPolygon' }, run(p, START), p, []);
    expect(bonusAchieved({ text: '', minSides: 10 }, p, r)).toBe(true);
    expect(bonusAchieved({ text: '', minSides: 13 }, p, r)).toBe(false);
  });
});
