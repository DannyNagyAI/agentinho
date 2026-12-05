import { describe, expect, it } from 'vitest';
import type { Program } from './commands';
import { check, checkRegularPolygon, compareShapes, mergeStraight, uncoveredParts, type CheckConfig } from './checker';
import { run, type StartPosition } from './interpreter';

const START: StartPosition = { x: 150, y: 300, heading: 0 };
const F = (n: number) => ({ op: 'forward', n }) as const;
const R = (deg: number) => ({ op: 'turn', dir: 'right', deg }) as const;
const L = (deg: number) => ({ op: 'turn', dir: 'left', deg }) as const;
const rep = (n: number, body: Program): Program[number] => ({ op: 'repeat', n, body });

const squareTarget: Program = [rep(4, [F(100), R(90)])];
const target = run(squareTarget, START).segments;
const MATCH: CheckConfig = { mode: 'match' };

function grade(program: Program, config: CheckConfig = MATCH, start = START, tgt = target) {
  return check(config, run(program, start), program, tgt);
}

describe('läget "match": jämför ritade linjer med målfiguren', () => {
  it('godkänner en kvadrat skriven som sekvens', () => {
    const p: Program = [F(100), R(90), F(100), R(90), F(100), R(90), F(100)];
    expect(grade(p)).toMatchObject({ ok: true, code: 'success' });
  });

  it('godkänner samma kvadrat skriven med upprepa', () => {
    expect(grade(squareTarget).ok).toBe(true);
  });

  it('bryr sig inte om ritriktningen (vänstervarv åt andra hållet)', () => {
    // Gå ner runt kvadraten åt andra hållet: först höger, sedan uppåt …
    const p: Program = [R(90), F(100), L(90), F(100), L(90), F(100), L(90), F(100)];
    expect(grade(p).ok).toBe(true);
  });

  it('godkänner när en linje ritas två gånger (överlapp)', () => {
    const p: Program = [rep(5, [F(100), R(90)])];
    expect(grade(p).ok).toBe(true);
  });

  it('godkänner att en sida ritas i två delar', () => {
    const p: Program = [F(50), F(50), R(90), F(100), R(90), F(100), R(90), F(100)];
    expect(grade(p).ok).toBe(true);
  });

  it('godkänner små flyttalsavvikelser inom toleransen', () => {
    const p: Program = [rep(4, [F(101), R(90)])];
    expect(grade(p).ok).toBe(true);
  });

  it('säger "empty" när inget ritas', () => {
    expect(grade([]).code).toBe('empty');
    expect(grade([R(90)]).code).toBe('empty');
    expect(grade([{ op: 'penUp' }, F(100)]).code).toBe('empty');
  });

  it('säger "missing" när en sida saknas', () => {
    const r = grade([F(100), R(90), F(100), R(90), F(100)]);
    expect(r).toMatchObject({ ok: false, code: 'missing' });
    expect(r.missing).toBeGreaterThan(0.2);
    expect(r.extra).toBe(0);
  });

  it('säger "extra" när en linje sticker ut', () => {
    const r = grade([rep(4, [F(100), R(90)]), F(140)]);
    expect(r).toMatchObject({ ok: false, code: 'extra' });
  });

  it('säger "missingAndExtra" när figuren svänger åt fel håll', () => {
    expect(grade([rep(4, [F(100), L(90)])]).code).toBe('missingAndExtra');
  });

  it('underkänner fel vinkel', () => {
    expect(grade([rep(4, [F(100), R(80)])]).ok).toBe(false);
  });

  it('underkänner för långa sidor (utanför toleransen)', () => {
    expect(grade([rep(4, [F(120), R(90)])]).ok).toBe(false);
  });

  it('underkänner en förskjuten figur', () => {
    const p: Program = [{ op: 'penUp' }, R(90), F(30), L(90), { op: 'penDown' }, rep(4, [F(100), R(90)])];
    expect(grade(p).ok).toBe(false);
  });

  it('kräver blocket upprepa när nivån säger det', () => {
    const seq: Program = [F(100), R(90), F(100), R(90), F(100), R(90), F(100)];
    const cfg: CheckConfig = { mode: 'match', mustUse: ['repeat'] };
    expect(grade(seq, cfg)).toMatchObject({ ok: false, code: 'mustUse', op: 'repeat' });
    expect(grade(squareTarget, cfg).ok).toBe(true);
  });

  it('säger "tooLong" när programmet stoppas av stegtaket', () => {
    const p: Program = [rep(1000, [rep(1000, [F(1)])])];
    expect(grade(p).code).toBe('tooLong');
  });

  it('färgbyten påverkar inte jämförelsen', () => {
    const p: Program = [{ op: 'color', color: '#c2185b' }, rep(4, [F(100), R(90), { op: 'color', color: '#2f5fb3' }])];
    expect(grade(p).ok).toBe(true);
  });
});

describe('triangeln (yttervinkel)', () => {
  const start: StartPosition = { x: 150, y: 320, heading: 0 };
  const tri = run([rep(3, [F(140), R(120)])], start).segments;

  it('godkänner sväng 120', () => {
    expect(grade([rep(3, [F(140), R(120)])], MATCH, start, tri).ok).toBe(true);
  });

  it('underkänner innervinkeln 60', () => {
    expect(grade([rep(3, [F(140), R(60)])], MATCH, start, tri).ok).toBe(false);
  });
});

describe('läget "regularPolygon"', () => {
  const start: StartPosition = { x: 160, y: 300, heading: 0 };
  const cfg: CheckConfig = { mode: 'regularPolygon', minSides: 3, mustUse: ['repeat'] };
  const poly = (n: number, side = 50, dir: 'right' | 'left' = 'right'): Program => [
    rep(n, [F(side), { op: 'turn', dir, deg: 360 / n }]),
  ];
  const g = (p: Program, c: CheckConfig = cfg) => check(c, run(p, start), p, []);

  it.each([3, 4, 5, 6, 7, 8, 9, 10, 12, 20, 36])('godkänner en regelbunden %i-hörning', (n) => {
    expect(g(poly(n))).toMatchObject({ ok: true, sides: n });
  });

  it('godkänner vänstervarv', () => {
    expect(g(poly(6, 50, 'left'))).toMatchObject({ ok: true, sides: 6 });
  });

  it('godkänner avrundad vinkel, t.ex. 51.43 för sjuhörning', () => {
    expect(g([rep(7, [F(50), R(51.43)])]).ok).toBe(true);
  });

  it('underkänner en ej sluten figur', () => {
    expect(g([rep(6, [F(50), R(50)])]).code).toBe('notClosed');
  });

  it('underkänner olika långa sidor', () => {
    const p: Program = [rep(2, [F(100), R(90), F(50), R(90)])];
    expect(g(p).code).toBe('unequalSides');
  });

  it('underkänner för få sidor', () => {
    expect(g([F(100)]).code).toBe('tooFewSides');
  });

  it('underkänner en figur som går två varv', () => {
    expect(g(poly(12, 50).map((c) => (c.op === 'repeat' ? { ...c, n: 24 } : c))).ok).toBe(false);
  });

  it('underkänner en stjärna (inte ett varv)', () => {
    expect(g([rep(5, [F(100), R(144)])]).code).toBe('notOneLap');
  });

  it('underkänner linjer som inte hänger ihop', () => {
    const p: Program = [F(50), { op: 'penUp' }, F(10), { op: 'penDown' }, F(50)];
    expect(g(p).code).toBe('notConnected');
  });

  it('kräver upprepa', () => {
    const seq: Program = [F(80), R(120), F(80), R(120), F(80), R(120)];
    expect(g(seq)).toMatchObject({ ok: false, code: 'mustUse' });
  });

  it('slår ihop raka delsträckor', () => {
    const segs = run([F(30), F(20), R(90), F(50)], start).segments;
    expect(mergeStraight(segs)).toHaveLength(2);
    expect(checkRegularPolygon(segs, 3).code).toBe('tooFewSides');
  });
});

describe('compareShapes', () => {
  it('ger 0 i både saknat och extra för identiska figurer', () => {
    expect(compareShapes(target, target)).toEqual({ missing: 0, extra: 0 });
  });

  it('ger 1 i saknat när inget ritats', () => {
    expect(compareShapes([], target).missing).toBe(1);
  });
});

describe('uncoveredParts', () => {
  const sq = [
    { from: { x: 0, y: 0 }, to: { x: 100, y: 0 } },
    { from: { x: 100, y: 0 }, to: { x: 100, y: 100 } },
  ];
  it('hittar sidan som saknas', () => {
    const parts = uncoveredParts(sq, [sq[0]]);
    expect(parts).toHaveLength(1);
    expect(parts[0].from.x).toBeCloseTo(100);
    expect(parts[0].to.y).toBeGreaterThan(90);
  });
  it('är tom när allt är ritat', () => {
    expect(uncoveredParts(sq, sq)).toEqual([]);
  });
  it('hittar en halv sida', () => {
    const half = [{ from: { x: 0, y: 0 }, to: { x: 50, y: 0 } }];
    const parts = uncoveredParts([sq[0]], half);
    expect(parts).toHaveLength(1);
    expect(parts[0].from.x).toBeGreaterThan(50);
  });
});
