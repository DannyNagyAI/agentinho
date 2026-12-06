import type { Program } from '../engine/commands';
import type { CheckConfig, FeedbackCode } from '../engine/checker';
import type { StartPosition } from '../engine/interpreter';
import type { ToolboxBlock } from '../blockly/types';
import type { BonusConfig } from '../engine/bonus';
import type { SecretRule } from '../engine/secrets';

export interface Badge {
  name: string;
  icon: string;
}

export interface LgrRow {
  id: string;
  subject: string;
  stage: string;
  /** Rubriken i kursplanens centrala innehåll, t.ex. "Algebra". */
  heading: string;
  text: string;
  verified: boolean;
}

export interface LgrInfo {
  version: string;
  source: { label: string; url: string };
}

export interface Stage {
  id: string;
  label: string;
}

export interface Level {
  id: string;
  title: string;
  concept: string;
  /** Id för en förebild (content/rolemodels.json) som visas när nivån är klar. */
  roleModel?: string;
  task: string;
  start: StartPosition;
  target: Program;
  targetLabel: string | null;
  startProgram: Program;
  toolbox: ToolboxBlock[];
  check: CheckConfig;
  hints: [string, string, string];
  success: string;
  badge?: Badge;
  bonus?: BonusConfig;
}

/** Texter om programmering på startsidan (content/about.json). */
export interface About {
  hero: { badge: string; titleStart: string; titleHighlight: string; lead: string; play: string; teacher: string; points: string[] };
  game: { eyebrow: string; features: { icon: string; text: string }[] };
  teachers: {
    eyebrow: string;
    title: string;
    lead: string;
    cards: { icon: string; title: string; text: string }[];
    lesson: string;
    overview: string;
    daily: string;
  };
  whatIs: {
    eyebrow: string;
    title: string;
    lead: string;
    ideas: { title: string; text: string; example: { kind: 'move' | 'turn' | 'loop' | 'bug'; label: string }[] }[];
    everywhere: string;
    cta: string;
  };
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
  /** Förklaring till färgerna när ritytan visar skillnaden mot målet. */
  diffLegend?: { missing: string; extra: string };
  cheers: string[];
  tryAgainTitles: string[];
  /** Stora ord som poppar upp över ritytan när man klarar en nivå. */
  praise?: string[];
  finish: { title: string; text: string };
  freeDraw?: {
    title: string;
    task: string;
    start: StartPosition;
    toolbox: ToolboxBlock[];
    ideas: string[];
  };
  angleLab?: AngleLab;
  hats: { id: string; name: string; unlockBadges: number }[];
  secrets: { id: string; name: string; icon: string; teaser: string; rule: SecretRule }[];
  intro: { title: string; text: string }[];
  /** Kort hälsning första gången (ersätter introduktionen i tre steg). */
  welcome?: { title: string; text: string; button: string };
  /** Guidad start på nivå 1: pratbubblor som pekar ut blocket och Boop!. */
  coach?: { block: string; boop: string };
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
  rewards?: string;
  /** Tavelläget: det som visas för klassen på tavlan, steg för steg. */
  board?: LessonBoard;
}

export interface LessonBoard {
  start: { title: string; steps: string[]; button: string };
  work: { title: string; stuck: string[]; levelsTitle: string; timeUp: string };
  reflect: { title: string };
  badges: { title: string; text: string; ask: string; after: string };
  /** Vilken fas i planen varje bild hör till (för lärarens "Säg så här"). */
  phases: { start: number; work: number; reflect: number };
}

export interface AngleLabPreset {
  name: string;
  icon: string;
  angle: number;
  repeats: number;
  length: number;
  grow: number;
  rainbow: boolean;
}

/** Vinkellabbet: reglage i stället för block. Texterna har platshållare som {angle}. */
export interface AngleLab {
  title: string;
  task: string;
  start: StartPosition;
  labels: Record<'angle' | 'repeats' | 'length' | 'grow' | 'dir' | 'right' | 'left' | 'rainbow', string>;
  closes: string;
  lapsOne: string;
  lapsMany: string;
  growing: string;
  presets: AngleLabPreset[];
  ideas: string[];
}

export interface RoleModel {
  id: string;
  name: string;
  years: string;
  from: string;
  color: string;
  icon: string;
  headline: string;
  story: string;
  /** Kopplingen till det eleven gör i spelet. */
  link: string;
  concept: string;
  tags: string[];
}

export interface RoleModels {
  verified: boolean;
  note: string;
  title: string;
  lead: string;
  outro: { title: string; text: string; button: string };
  people: RoleModel[];
}

/** Dagens Sigge: en femminutersuppgift för tavlan (gissa – kör – prata). */
export interface DailyChallenge {
  id: string;
  topic: string;
  stage: string;
  title: string;
  question: string;
  start: { x: number; y: number; heading: number };
  program: Program;
  options: { label: string; program?: Program }[];
  answer: number;
  /** Hur facit kontrolleras i testerna (alternativ med program jämförs alltid med programmet). */
  check?:
    | { kind: 'distance'; value: number }
    | { kind: 'heading'; value: number }
    | { kind: 'turn'; value: number }
    | { kind: 'fix'; program: Program };
  explain: string;
  ponder: string;
}

export interface Daily {
  title: string;
  lead: string;
  phases: string[];
  topics: { id: string; label: string; icon: string }[];
  challenges: DailyChallenge[];
}
