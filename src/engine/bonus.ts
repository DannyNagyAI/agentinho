import { countBlocks, turnsIn, type Program } from './commands';
import type { CheckResult } from './checker';

/**
 * Frivilliga extrautmaningar. De ger en extra stjärna – aldrig avdrag.
 * Kontrolleras bara när nivån redan är klar.
 */
export interface BonusConfig {
  text: string;
  /** Högst så här många block. */
  maxBlocks?: number;
  /** Minst så här många sidor (för månghörningar). */
  minSides?: number;
  /** Alla svängar ska gå åt det här hållet. */
  turnDir?: 'left' | 'right';
}

export function bonusAchieved(bonus: BonusConfig, program: Program, result: CheckResult): boolean {
  if (!result.ok) return false;
  if (bonus.maxBlocks !== undefined && countBlocks(program) > bonus.maxBlocks) return false;
  if (bonus.minSides !== undefined && (result.sides ?? 0) < bonus.minSides) return false;
  if (bonus.turnDir) {
    const turns = turnsIn(program);
    if (turns.length === 0 || turns.some((t) => t.dir !== bonus.turnDir)) return false;
  }
  return true;
}
