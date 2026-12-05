import type { Command, Program } from '../engine/commands';
import { BLOCK, type SerializedBlock, type WorkspaceState } from './types';

/**
 * Egen "generator": läser Blocklys JSON-tillstånd och gör om det till en lista
 * med kommandon. Ren funktion utan DOM – därför lätt att testa och helt fri från eval.
 * Bara block som sitter fast under startblocket räknas.
 */

function numField(block: SerializedBlock, name: string, fallback = 0): number {
  const v = Number(block.fields?.[name]);
  return Number.isFinite(v) ? v : fallback;
}

function isDisabled(block: SerializedBlock): boolean {
  return block.enabled === false || (block.disabledReasons?.length ?? 0) > 0;
}

function blockToCommand(block: SerializedBlock): Command | null {
  const cmd = blockToCommandInner(block);
  if (cmd && block.id) cmd.id = block.id;
  return cmd;
}

function blockToCommandInner(block: SerializedBlock): Command | null {
  switch (block.type) {
    case BLOCK.forward:
      return { op: 'forward', n: numField(block, 'N') };
    case BLOCK.turnRight:
      return { op: 'turn', dir: 'right', deg: numField(block, 'DEG') };
    case BLOCK.turnLeft:
      return { op: 'turn', dir: 'left', deg: numField(block, 'DEG') };
    case BLOCK.repeat:
      return { op: 'repeat', n: numField(block, 'TIMES'), body: chainToProgram(block.inputs?.DO?.block) };
    case BLOCK.penUp:
      return { op: 'penUp' };
    case BLOCK.penDown:
      return { op: 'penDown' };
    case BLOCK.color: {
      const c = String(block.fields?.COLOR ?? '');
      return /^#[0-9a-fA-F]{6}$/.test(c) ? { op: 'color', color: c } : null;
    }
    default:
      return null;
  }
}

function chainToProgram(first: SerializedBlock | undefined): Program {
  const out: Program = [];
  let b = first;
  let guard = 0;
  while (b && guard++ < 10000) {
    if (!isDisabled(b)) {
      const cmd = blockToCommand(b);
      if (cmd) out.push(cmd);
    }
    b = b.next?.block;
  }
  return out;
}

export function stateToProgram(state: WorkspaceState | null | undefined): Program {
  const top = state?.blocks?.blocks ?? [];
  const start = top.find((b) => b.type === BLOCK.start);
  return start ? chainToProgram(start.next?.block) : [];
}

function commandToBlock(c: Command): SerializedBlock {
  switch (c.op) {
    case 'forward':
      return { type: BLOCK.forward, fields: { N: c.n } };
    case 'turn':
      return { type: c.dir === 'right' ? BLOCK.turnRight : BLOCK.turnLeft, fields: { DEG: c.deg } };
    case 'repeat': {
      const body = programToChain(c.body);
      return { type: BLOCK.repeat, fields: { TIMES: c.n }, ...(body ? { inputs: { DO: { block: body } } } : {}) };
    }
    case 'penUp':
      return { type: BLOCK.penUp };
    case 'penDown':
      return { type: BLOCK.penDown };
    case 'color':
      return { type: BLOCK.color, fields: { COLOR: c.color } };
  }
}

function programToChain(program: Program): SerializedBlock | undefined {
  let next: SerializedBlock | undefined;
  for (let i = program.length - 1; i >= 0; i--) {
    const b = commandToBlock(program[i]);
    if (program[i].id) b.id = program[i].id;
    if (next) b.next = { block: next };
    next = b;
  }
  return next;
}

/** Bygger ett arbetsytetillstånd med startblocket och (valfritt) ett färdigt program under det. */
export function programToState(program: Program): WorkspaceState {
  const body = programToChain(program);
  const start: SerializedBlock = {
    type: BLOCK.start,
    x: 24,
    y: 24,
    deletable: false,
    ...(body ? { next: { block: body } } : {}),
  };
  return { blocks: { languageVersion: 0, blocks: [start] } };
}
