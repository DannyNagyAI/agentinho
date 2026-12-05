import type { Program } from '../engine/commands';
import type { CheckConfig, FeedbackCode } from '../engine/checker';
import type { StartPosition } from '../engine/interpreter';
import type { ToolboxBlock } from '../blockly/types';

export interface LgrRow {
  id: string;
  subject: string;
  stage: string;
  text: string;
  verified: boolean;
}

export interface Stage {
  id: string;
  label: string;
}

export interface Level {
  id: string;
  title: string;
  concept: string;
  task: string;
  start: StartPosition;
  target: Program;
  targetLabel: string | null;
  startProgram: Program;
  toolbox: ToolboxBlock[];
  check: CheckConfig;
  hints: [string, string, string];
  success: string;
}

export interface Game {
  id: string;
  title: string;
  subject: string;
  stage: string;
  tagline: string;
  lgr: string[];
  lesson: string;
  character: { name: string; description: string };
  stage_size: { width: number; height: number };
  blockNames: Record<string, string>;
  feedback: Record<FeedbackCode, string>;
  levels: Level[];
}

export interface Lesson {
  id: string;
  title: string;
  gameId: string;
  stage: string;
  subject: string;
  durationMinutes: number;
  summary: string;
  lgr: string[];
  preparation: string[];
  goals: string[];
  plan: { minutes: number; title: string; description: string; say: string[] }[];
  commonMistakes: { problem: string; solution: string }[];
  whenDone: string[];
}
