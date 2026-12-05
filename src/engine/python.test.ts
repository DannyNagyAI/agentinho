import { describe, expect, it } from 'vitest';
import { toPython } from './python';

describe('Python-visning', () => {
  it('översätter en loop', () => {
    expect(
      toPython([{ op: 'repeat', n: 4, body: [{ op: 'forward', n: 100 }, { op: 'turn', dir: 'right', deg: 90 }] }]),
    ).toBe('from turtle import *\n\nfor i in range(4):\n    forward(100)\n    right(90)\n');
  });

  it('hanterar nästlade loopar, penna och färg', () => {
    const py = toPython([
      { op: 'penUp' },
      { op: 'color', color: '#c2185b' },
      { op: 'repeat', n: 2, body: [{ op: 'repeat', n: 3, body: [{ op: 'turn', dir: 'left', deg: 51.4286 }] }] },
      { op: 'penDown' },
    ]);
    expect(py).toContain('penup()');
    expect(py).toContain('pencolor("#c2185b")');
    expect(py).toContain('    for i2 in range(3):\n        left(51.43)');
    expect(py).toContain('pendown()');
  });

  it('visar en tom loop med pass', () => {
    expect(toPython([{ op: 'repeat', n: 2, body: [] }])).toContain('for i in range(2):\n    pass');
  });

  it('visar en kommentar för tomt program', () => {
    expect(toPython([])).toContain('# Programmet är tomt');
  });
});
