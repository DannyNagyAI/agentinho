import type { Command, Program } from './commands';
import { headingVector, type Point, type Segment } from './geometry';

export interface TurtleState {
  x: number;
  y: number;
  /** Grader. 0 = uppåt, positivt = medurs (höger). */
  heading: number;
  penDown: boolean;
  color: string;
}

export interface DrawnSegment extends Segment {
  color: string;
}

/** Ett steg i uppspelningen. `before`/`after` gör det enkelt att animera. */
export type Step =
  | { kind: 'move'; before: TurtleState; after: TurtleState; drawn: boolean }
  | { kind: 'turn'; before: TurtleState; after: TurtleState }
  | { kind: 'pen'; before: TurtleState; after: TurtleState };

export interface RunResult {
  steps: Step[];
  segments: DrawnSegment[];
  final: TurtleState;
  /** Sant om programmet var för långt och stoppades. */
  truncated: boolean;
}

export interface StartPosition {
  x: number;
  y: number;
  heading: number;
}

export const DEFAULT_COLOR = '#1d3557';
/** Tak för antal steg så att t.ex. nästlade upprepa-block inte kan hänga sidan. */
export const MAX_STEPS = 5000;
/** Tak för hur långt figuren får gå i ett enda steg. */
export const MAX_DISTANCE = 2000;

function round(v: number): number {
  // Undvik flyttalsbrus som 99.99999999 i jämförelser och utskrift.
  return Math.round(v * 1e6) / 1e6;
}

function normHeading(h: number): number {
  return ((h % 360) + 360) % 360;
}

class StepLimit extends Error {}

export function run(program: Program, start: StartPosition, maxSteps = MAX_STEPS): RunResult {
  let state: TurtleState = {
    x: start.x,
    y: start.y,
    heading: normHeading(start.heading),
    penDown: true,
    color: DEFAULT_COLOR,
  };
  const steps: Step[] = [];
  const segments: DrawnSegment[] = [];

  const push = (step: Step) => {
    if (steps.length >= maxSteps) throw new StepLimit();
    steps.push(step);
    state = step.after;
  };

  const exec = (cmds: Command[]) => {
    for (const c of cmds) {
      switch (c.op) {
        case 'forward': {
          const n = Math.max(-MAX_DISTANCE, Math.min(MAX_DISTANCE, c.n));
          const v = headingVector(state.heading);
          const after = { ...state, x: round(state.x + v.x * n), y: round(state.y + v.y * n) };
          const before = state;
          push({ kind: 'move', before, after, drawn: state.penDown && n !== 0 });
          if (before.penDown && n !== 0) {
            const from: Point = { x: before.x, y: before.y };
            const to: Point = { x: after.x, y: after.y };
            segments.push({ from, to, color: before.color });
          }
          break;
        }
        case 'turn': {
          const delta = c.dir === 'right' ? c.deg : -c.deg;
          push({ kind: 'turn', before: state, after: { ...state, heading: normHeading(state.heading + delta) } });
          break;
        }
        case 'repeat': {
          const times = Math.max(0, Math.floor(c.n));
          for (let i = 0; i < times; i++) exec(c.body);
          break;
        }
        case 'penUp':
          push({ kind: 'pen', before: state, after: { ...state, penDown: false } });
          break;
        case 'penDown':
          push({ kind: 'pen', before: state, after: { ...state, penDown: true } });
          break;
        case 'color':
          push({ kind: 'pen', before: state, after: { ...state, color: c.color } });
          break;
      }
    }
  };

  let truncated = false;
  try {
    exec(program);
  } catch (e) {
    if (e instanceof StepLimit) truncated = true;
    else throw e;
  }
  return { steps, segments, final: state, truncated };
}
