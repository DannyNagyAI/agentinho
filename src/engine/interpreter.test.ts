import { describe, expect, it } from 'vitest';
import { run } from './interpreter';

describe('tolken', () => {
  const start = { x: 100, y: 100, heading: 0 };

  it('går uppåt vid heading 0 och svänger medurs med höger', () => {
    const r = run([{ op: 'forward', n: 10 }, { op: 'turn', dir: 'right', deg: 90 }, { op: 'forward', n: 10 }], start);
    expect(r.final).toMatchObject({ x: 110, y: 90, heading: 90 });
    expect(r.segments).toHaveLength(2);
  });

  it('ritar inte med pennan uppe', () => {
    const r = run([{ op: 'penUp' }, { op: 'forward', n: 10 }, { op: 'penDown' }, { op: 'forward', n: 10 }], start);
    expect(r.segments).toHaveLength(1);
    expect(r.segments[0].from).toEqual({ x: 100, y: 90 });
  });

  it('använder vald färg', () => {
    const r = run([{ op: 'color', color: '#c2185b' }, { op: 'forward', n: 10 }], start);
    expect(r.segments[0].color).toBe('#c2185b');
  });

  it('upprepar kroppen n gånger (även nästlat)', () => {
    const r = run([{ op: 'repeat', n: 3, body: [{ op: 'repeat', n: 2, body: [{ op: 'forward', n: 1 }] }] }], start);
    expect(r.segments).toHaveLength(6);
  });

  it('stoppar program som är för långa', () => {
    const r = run([{ op: 'repeat', n: 1e9, body: [{ op: 'turn', dir: 'left', deg: 1 }] }], start, 100);
    expect(r.truncated).toBe(true);
    expect(r.steps).toHaveLength(100);
  });

  it('normaliserar riktningen till 0–359', () => {
    const r = run([{ op: 'turn', dir: 'left', deg: 90 }], start);
    expect(r.final.heading).toBe(270);
  });
});
