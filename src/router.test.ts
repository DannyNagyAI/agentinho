import { describe, expect, it } from 'vitest';
import { matchRoute } from './router';

describe('matchRoute', () => {
  it('känner igen spel, nivåer och lärarsidor', () => {
    expect(matchRoute('/')).toEqual({ name: 'home' });
    expect(matchRoute('/spel/rita-med-kod/3')).toEqual({ name: 'game', gameId: 'rita-med-kod', level: 3 });
    expect(matchRoute('/spel/rita-med-kod/abc')).toEqual({ name: 'game', gameId: 'rita-med-kod', level: undefined });
    expect(matchRoute('/larare')).toEqual({ name: 'teacher' });
    expect(matchRoute('/larare/rita-med-kod/tavla')).toEqual({ name: 'board', lessonId: 'rita-med-kod' });
  });

  it('kraschar inte på en trasig länk', () => {
    expect(() => matchRoute('/%E0%A4%A')).not.toThrow();
    expect(matchRoute('/%E0%A4%A').name).toBe('notFound');
  });
});
