/**
 * Elevens program som data. Blocken översätts till den här listan av
 * kommandon och appen spelar upp den – ingen elevkod körs någonsin med eval.
 */
export type Command = (
  | { op: 'forward'; n: number }
  | { op: 'turn'; dir: 'right' | 'left'; deg: number }
  | { op: 'repeat'; n: number; body: Command[] }
  | { op: 'penUp' }
  | { op: 'penDown' }
  | { op: 'color'; color: string }
) & {
  /** Id för blocket som kommandot kom från – används för att lysa upp blocket under uppspelning. */
  id?: string;
};

export type Program = Command[];

/** Kommandotyper som kan användas i t.ex. "mustUse" i nivådata. */
export type CommandOp = Command['op'];

export function usesOp(program: Program, op: CommandOp): boolean {
  return program.some((c) => c.op === op || (c.op === 'repeat' && usesOp(c.body, op)));
}

/** Kontrollerar att okänd data (t.ex. från /content) verkligen är ett program. */
export function isProgram(value: unknown): value is Program {
  return Array.isArray(value) && value.every(isCommand);
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isCommand(v: unknown): v is Command {
  if (typeof v !== 'object' || v === null) return false;
  const c = v as Record<string, unknown>;
  switch (c.op) {
    case 'forward':
      return isNum(c.n);
    case 'turn':
      return (c.dir === 'right' || c.dir === 'left') && isNum(c.deg);
    case 'repeat':
      return isNum(c.n) && isProgram(c.body);
    case 'penUp':
    case 'penDown':
      return true;
    case 'color':
      return typeof c.color === 'string';
    default:
      return false;
  }
}

/** Antal block i programmet (ett "upprepa" räknas som ett block plus blocken inuti). */
export function countBlocks(program: Program): number {
  return program.reduce((n, c) => n + 1 + (c.op === 'repeat' ? countBlocks(c.body) : 0), 0);
}

/** Alla svängar i programmet (även inuti loopar). */
export function turnsIn(program: Program): Extract<Command, { op: 'turn' }>[] {
  return program.flatMap((c) => (c.op === 'turn' ? [c] : c.op === 'repeat' ? turnsIn(c.body) : []));
}
