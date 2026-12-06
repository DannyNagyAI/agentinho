import { useEffect, useState } from 'react';

/**
 * Enkel hash-routing (#/larare/rita-med-kod). Fungerar på alla statiska
 * hostar utan omskrivningsregler.
 */
export function currentPath(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : '/' + h;
}

export function href(path: string): string {
  return '#' + path;
}

export function navigate(path: string): void {
  window.location.hash = path;
}

export function usePath(): string {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const on = () => setPath(currentPath());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}

export type Route =
  | { name: 'home' }
  | { name: 'game'; gameId: string; level?: number }
  | { name: 'free'; gameId: string }
  | { name: 'angleLab'; gameId: string }
  | { name: 'diploma'; gameId: string }
  | { name: 'badges'; gameId: string }
  | { name: 'board'; lessonId: string }
  | { name: 'daily' }
  | { name: 'teacher' }
  | { name: 'roleModels'; personId?: string }
  | { name: 'lesson'; lessonId: string }
  | { name: 'notFound' };

export function matchRoute(path: string): Route {
  const parts = path
    .split('/')
    .filter(Boolean)
    .map((p) => {
      // En trasig länk (t.ex. "%E0%A4%A") ska ge "Sidan finns inte", inte en vit sida.
      try {
        return decodeURIComponent(p);
      } catch {
        return p;
      }
    });
  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'spel' && parts[1] && parts[2] === 'fritt') return { name: 'free', gameId: parts[1] };
  if (parts[0] === 'spel' && parts[1] && parts[2] === 'vinkellabbet') return { name: 'angleLab', gameId: parts[1] };
  if (parts[0] === 'spel' && parts[1] && parts[2] === 'diplom') return { name: 'diploma', gameId: parts[1] };
  if (parts[0] === 'spel' && parts[1] && parts[2] === 'marken') return { name: 'badges', gameId: parts[1] };
  if (parts[0] === 'spel' && parts[1]) {
    const level = parts[2] ? Number(parts[2]) : undefined;
    return { name: 'game', gameId: parts[1], level: Number.isInteger(level) ? level : undefined };
  }
  if (parts[0] === 'dagens' && parts.length === 1) return { name: 'daily' };
  if (parts[0] === 'forebilder') return { name: 'roleModels', personId: parts[1] };
  if (parts[0] === 'larare' && parts.length === 1) return { name: 'teacher' };
  if (parts[0] === 'larare' && parts[1] && parts[2] === 'tavla') return { name: 'board', lessonId: parts[1] };
  if (parts[0] === 'larare' && parts[1]) return { name: 'lesson', lessonId: parts[1] };
  return { name: 'notFound' };
}
