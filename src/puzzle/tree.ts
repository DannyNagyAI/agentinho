import type { Command, Program } from '../engine/commands';

/**
 * Rena funktioner för att ändra ett program som ett träd av pusselbitar.
 * En lista är antingen huvudprogrammet ("root") eller kroppen i en "upprepa"-bit (dess id).
 * Inga funktioner ändrar indata – de returnerar alltid ett nytt program.
 */

export const ROOT = 'root';

export interface Place {
  list: string;
  index: number;
}

let counter = 0;
export function newId(): string {
  counter += 1;
  return `p${Date.now().toString(36)}${counter.toString(36)}`;
}

/** Ger alla bitar ett unikt id (behövs för markering och flytt). */
export function ensureIds(program: Program, seen = new Set<string>()): Program {
  return program.map((c) => {
    let id = c.id;
    if (!id || seen.has(id)) id = newId();
    seen.add(id);
    return c.op === 'repeat' ? { ...c, id, body: ensureIds(c.body, seen) } : { ...c, id };
  });
}

export function getList(program: Program, list: string): Program | null {
  if (list === ROOT) return program;
  for (const c of program) {
    if (c.op === 'repeat') {
      if (c.id === list) return c.body;
      const inner = getList(c.body, list);
      if (inner) return inner;
    }
  }
  return null;
}

function mapList(program: Program, list: string, fn: (items: Program) => Program): Program {
  if (list === ROOT) return fn(program);
  return program.map((c) => {
    if (c.op !== 'repeat') return c;
    if (c.id === list) return { ...c, body: fn(c.body) };
    return { ...c, body: mapList(c.body, list, fn) };
  });
}

export function find(program: Program, id: string, list = ROOT): Place | null {
  for (let i = 0; i < program.length; i++) {
    const c = program[i];
    if (c.id === id) return { list, index: i };
    if (c.op === 'repeat' && c.id) {
      const inner = find(c.body, id, c.id);
      if (inner) return inner;
    }
  }
  return null;
}

export function findCommand(program: Program, id: string): Command | null {
  for (const c of program) {
    if (c.id === id) return c;
    if (c.op === 'repeat') {
      const inner = findCommand(c.body, id);
      if (inner) return inner;
    }
  }
  return null;
}

export function insert(program: Program, place: Place, cmd: Command): Program {
  return mapList(program, place.list, (items) => {
    const i = Math.max(0, Math.min(items.length, place.index));
    return [...items.slice(0, i), cmd, ...items.slice(i)];
  });
}

export function remove(program: Program, id: string): Program {
  return program
    .filter((c) => c.id !== id)
    .map((c) => (c.op === 'repeat' ? { ...c, body: remove(c.body, id) } : c));
}

export function update(program: Program, id: string, patch: Partial<Command>): Program {
  return program.map((c) => {
    if (c.id === id) return { ...c, ...patch } as Command;
    return c.op === 'repeat' ? { ...c, body: update(c.body, id, patch) } : c;
  });
}

/** Är listan `list` samma som – eller ligger inuti – biten `id`? (En loop får inte läggas i sig själv.) */
export function isInside(program: Program, list: string, id: string): boolean {
  if (list === id) return true;
  const cmd = findCommand(program, id);
  return !!cmd && cmd.op === 'repeat' && getList(cmd.body, list) !== null;
}

/** Flyttar en bit till en ny plats. Platsen anges som den ser ut innan biten tas bort. */
export function move(program: Program, id: string, to: Place): Program {
  const from = find(program, id);
  const cmd = findCommand(program, id);
  if (!from || !cmd || isInside(program, to.list, id)) return program;
  let index = to.index;
  if (from.list === to.list && from.index < to.index) index -= 1;
  return insert(remove(program, id), { list: to.list, index }, cmd);
}

/** Var ligger listan `list`? (Platsen för "upprepa"-biten som äger den.) */
function owner(program: Program, list: string): Place | null {
  return list === ROOT ? null : find(program, list);
}

/**
 * Flytta en bit ett steg upp (-1) eller ner (+1). Vid kanten av en loop
 * hoppar biten ut ur loopen – så att man kan flytta allt med bara två knappar.
 */
export function nudge(program: Program, id: string, delta: -1 | 1): Program {
  const at = find(program, id);
  if (!at) return program;
  const items = getList(program, at.list) ?? [];
  const target = at.index + delta;
  if (target >= 0 && target < items.length) {
    return move(program, id, { list: at.list, index: delta > 0 ? target + 1 : target });
  }
  const parent = owner(program, at.list);
  if (!parent) return program;
  return move(program, id, { list: parent.list, index: delta > 0 ? parent.index + 1 : parent.index });
}

export function count(program: Program): number {
  return program.reduce((n, c) => n + 1 + (c.op === 'repeat' ? count(c.body) : 0), 0);
}
