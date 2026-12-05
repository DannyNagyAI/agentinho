/**
 * All lagring sker lokalt i webbläsaren (localStorage). Inga konton, ingen server.
 * Allt är inslaget i try/catch – t.ex. privat läge eller full lagring får aldrig krascha appen.
 */
const PREFIX = 'bygga.v1.';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Lagring är inte tillgänglig – appen fungerar ändå, framstegen sparas bara inte.
  }
}

export function remove(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignorera */
  }
}

/* ---------- Elevens framsteg ---------- */

export interface GameProgress {
  completed: string[];
  /** Nivåer där extrautmaningen är klarad (guldstjärna). */
  bonus: string[];
  /** Sant när eleven har sett firandet för att alla nivåer är klara. */
  finished?: boolean;
  /** Hemliga märken som hittats i fritt läge. */
  secrets: string[];
  /** Sigges valda hatt. */
  hat?: string;
  current?: string;
  /** Sparade arbetsytor per nivå (Blocklys JSON). */
  programs: Record<string, unknown>;
}

const emptyProgress = (): GameProgress => ({ completed: [], bonus: [], secrets: [], programs: {} });

export function loadProgress(gameId: string): GameProgress {
  const p = load<Partial<GameProgress>>(`progress.${gameId}`, {});
  return {
    completed: Array.isArray(p.completed) ? p.completed.filter((x) => typeof x === 'string') : [],
    bonus: Array.isArray(p.bonus) ? p.bonus.filter((x) => typeof x === 'string') : [],
    finished: p.finished === true,
    secrets: Array.isArray(p.secrets) ? p.secrets.filter((x) => typeof x === 'string') : [],
    hat: typeof p.hat === 'string' ? p.hat : undefined,
    current: typeof p.current === 'string' ? p.current : undefined,
    programs: p.programs && typeof p.programs === 'object' ? p.programs : {},
  };
}

export function saveProgress(gameId: string, p: GameProgress): void {
  save(`progress.${gameId}`, p);
}

export function resetProgress(gameId: string): GameProgress {
  remove(`progress.${gameId}`);
  return emptyProgress();
}

/* ---------- Lärarens genomförda lektioner ---------- */

export function loadLessonsDone(): Record<string, string> {
  const v = load<Record<string, string>>('teacher.lessonsDone', {});
  return v && typeof v === 'object' ? v : {};
}

export function setLessonDone(lessonId: string, done: boolean): Record<string, string> {
  const all = { ...loadLessonsDone() };
  if (done) all[lessonId] = new Date().toISOString().slice(0, 10);
  else delete all[lessonId];
  save('teacher.lessonsDone', all);
  return all;
}
