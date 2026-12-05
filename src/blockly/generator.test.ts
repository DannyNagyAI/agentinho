import { describe, expect, it } from 'vitest';
import type { Program } from '../engine/commands';
import { programToState, stateToProgram } from './generator';
import { BLOCK, type WorkspaceState } from './types';

describe('Blockly-generatorn (block → kommandon)', () => {
  it('ger tomt program för tom arbetsyta', () => {
    expect(stateToProgram({})).toEqual([]);
    expect(stateToProgram(null)).toEqual([]);
  });

  it('går fram och tillbaka mellan program och arbetsyta', () => {
    const p: Program = [
      { op: 'color', color: '#1e7b4a' },
      { op: 'penUp' },
      { op: 'repeat', n: 5, body: [{ op: 'forward', n: 90 }, { op: 'turn', dir: 'left', deg: 72 }] },
      { op: 'penDown' },
      { op: 'repeat', n: 2, body: [] },
    ];
    expect(stateToProgram(programToState(p))).toEqual(p);
  });

  it('ignorerar block som inte sitter fast under startblocket', () => {
    const state: WorkspaceState = {
      blocks: {
        languageVersion: 0,
        blocks: [
          { type: BLOCK.forward, fields: { N: 50 } },
          { type: BLOCK.start, next: { block: { type: BLOCK.turnRight, fields: { DEG: 90 } } } },
        ],
      },
    };
    expect(stateToProgram(state)).toEqual([{ op: 'turn', dir: 'right', deg: 90 }]);
  });

  it('hoppar över avstängda och okända block', () => {
    const state: WorkspaceState = {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: BLOCK.start,
            next: {
              block: {
                type: BLOCK.forward,
                disabledReasons: ['MANUALLY_DISABLED'],
                fields: { N: 10 },
                next: { block: { type: 'okänt', next: { block: { type: BLOCK.penUp } } } },
              },
            },
          },
        ],
      },
    };
    expect(stateToProgram(state)).toEqual([{ op: 'penUp' }]);
  });

  it('släpper inte igenom ogiltiga färger eller tal', () => {
    const state: WorkspaceState = {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: BLOCK.start,
            next: {
              block: {
                type: BLOCK.color,
                fields: { COLOR: 'red"); import os' },
                next: { block: { type: BLOCK.forward, fields: { N: 'abc' } } },
              },
            },
          },
        ],
      },
    };
    expect(stateToProgram(state)).toEqual([{ op: 'forward', n: 0 }]);
  });
});
