import { describe, expect, it } from 'vitest';
import type { Program } from '../engine/commands';
import { ensureIds, find, insert, isInside, move, nudge, remove, ROOT, update, count } from './tree';

const prog = (): Program => [
  { op: 'forward', n: 100, id: 'a' },
  { op: 'repeat', n: 4, id: 'r', body: [
    { op: 'forward', n: 50, id: 'b' },
    { op: 'turn', dir: 'right', deg: 90, id: 'c' },
  ] },
  { op: 'penUp', id: 'd' },
];

describe('pusselträd', () => {
  it('ger alla bitar unika id', () => {
    const p = ensureIds([{ op: 'forward', n: 1 }, { op: 'repeat', n: 2, body: [{ op: 'penUp', id: 'x' }, { op: 'penDown', id: 'x' }] }]);
    const ids = [p[0].id, p[1].id, (p[1] as { body: Program }).body[0].id, (p[1] as { body: Program }).body[1].id];
    expect(new Set(ids).size).toBe(4);
  });

  it('lägger in och tar bort bitar, även i loopar', () => {
    const p = insert(prog(), { list: 'r', index: 2 }, { op: 'penDown', id: 'e' });
    expect(find(p, 'e')).toEqual({ list: 'r', index: 2 });
    expect(count(p)).toBe(6);
    expect(find(remove(p, 'r'), 'b')).toBeNull();
    expect(count(remove(p, 'r'))).toBe(2);
  });

  it('ändrar en bit utan att röra de andra', () => {
    const p = update(prog(), 'b', { n: 75 });
    expect(p[1]).toMatchObject({ body: [{ n: 75 }, { deg: 90 }] });
    expect(prog()[1]).toMatchObject({ body: [{ n: 50 }, { deg: 90 }] });
  });

  it('flyttar bitar inom och mellan listor', () => {
    expect(move(prog(), 'a', { list: ROOT, index: 3 }).map((c) => c.id)).toEqual(['r', 'd', 'a']);
    expect(find(move(prog(), 'a', { list: 'r', index: 0 }), 'a')).toEqual({ list: 'r', index: 0 });
  });

  it('låter inte en loop hamna i sig själv', () => {
    expect(isInside(prog(), 'r', 'r')).toBe(true);
    expect(move(prog(), 'r', { list: 'r', index: 0 })).toEqual(prog());
  });

  it('knuffar bitar upp och ner – och ut ur loopen vid kanten', () => {
    expect(nudge(prog(), 'c', -1)[1]).toMatchObject({ body: [{ id: 'c' }, { id: 'b' }] });
    expect(nudge(prog(), 'b', -1).map((c) => c.id)).toEqual(['a', 'b', 'r', 'd']);
    expect(nudge(prog(), 'c', 1).map((c) => c.id)).toEqual(['a', 'r', 'c', 'd']);
    expect(nudge(prog(), 'a', -1)).toEqual(prog());
    expect(nudge(prog(), 'a', 1).map((c) => c.id)).toEqual(['r', 'a', 'd']);
  });
});
