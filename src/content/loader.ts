import { isProgram } from '../engine/commands';
import { TOOLBOX_BLOCKS } from '../blockly/types';
import type { About, Daily, Game, Lesson, Level, LgrInfo, LgrRow, RoleModels, Stage } from './types';
import aboutJson from '../../content/about.json';
import dailyJson from '../../content/daily.json';
import lgrJson from '../../content/lgr.json';
import stagesJson from '../../content/stages.json';
import roleModelsJson from '../../content/rolemodels.json';

/**
 * Läser in allt innehåll från /content. Nya spel, nivåer och lektioner
 * hittas automatiskt – ingen kodändring behövs.
 */
const gameFiles = import.meta.glob('../../content/games/*/game.json', { eager: true, import: 'default' });
const levelFiles = import.meta.glob('../../content/games/*/levels/*.json', { eager: true, import: 'default' });
const lessonFiles = import.meta.glob('../../content/lessons/*.json', { eager: true, import: 'default' });

class ContentError extends Error {}

function fail(file: string, msg: string): never {
  throw new ContentError(`Fel i innehållet (${file}): ${msg}`);
}

function validateLevel(file: string, raw: unknown): Level {
  const l = raw as Level;
  if (!l || typeof l.id !== 'string') fail(file, 'saknar id');
  if (!isProgram(l.target)) fail(file, '"target" är inte ett giltigt program');
  if (!isProgram(l.startProgram)) fail(file, '"startProgram" är inte ett giltigt program');
  if (!Array.isArray(l.hints) || l.hints.length !== 3) fail(file, 'ska ha exakt tre ledtrådar');
  if (!Array.isArray(l.toolbox) || l.toolbox.some((b) => !TOOLBOX_BLOCKS.includes(b))) fail(file, 'okänt block i "toolbox"');
  if (!l.check || (l.check.mode !== 'match' && l.check.mode !== 'regularPolygon')) fail(file, 'okänt "check.mode"');
  return l;
}

function loadGames(): Game[] {
  return Object.entries(gameFiles).map(([file, raw]) => {
    const g = raw as Omit<Game, 'levels'> & { levels: string[] };
    const dir = file.replace(/game\.json$/, 'levels/');
    const levels = g.levels.map((levelId) => {
      const levelFile = `${dir}${levelId}.json`;
      const lr = levelFiles[levelFile];
      if (!lr) fail(file, `nivån "${levelId}" finns inte (${levelFile})`);
      const level = validateLevel(levelFile, lr);
      if (level.id !== levelId) fail(levelFile, `id "${level.id}" matchar inte filnamnet`);
      return level;
    });
    if (g.freeDraw && g.freeDraw.toolbox.some((b) => !TOOLBOX_BLOCKS.includes(b))) fail(file, 'okänt block i "freeDraw.toolbox"');
    if (g.angleLab && (!Array.isArray(g.angleLab.presets) || g.angleLab.presets.length === 0)) fail(file, 'saknar "angleLab.presets"');
    if (!Array.isArray(g.cheers) || g.cheers.length === 0) fail(file, 'saknar "cheers"');
    return { ...g, levels };
  });
}

export const roleModels: RoleModels = roleModelsJson as RoleModels;

export function getRoleModel(id: string | undefined) {
  return id ? roleModels.people.find((p) => p.id === id) : undefined;
}

export const daily = dailyJson as unknown as Daily;
export const lgrRows: LgrRow[] = (lgrJson as { rows: LgrRow[] }).rows;
export const lgrInfo: LgrInfo = lgrJson as unknown as LgrInfo;
export const stages: Stage[] = (stagesJson as { stages: Stage[] }).stages;
export const games: Game[] = loadGames();
export const lessons: Lesson[] = Object.values(lessonFiles) as Lesson[];

export function getGame(id: string): Game | undefined {
  return games.find((g) => g.id === id);
}

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id);
}

export function getLgr(id: string): LgrRow | undefined {
  return lgrRows.find((r) => r.id === id);
}

/** Texterna om vad programmering är (startsidan). */
export const about = aboutJson as About;
