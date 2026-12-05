import { describe, expect, it } from 'vitest';
import { check } from '../engine/checker';
import { run } from '../engine/interpreter';
import { games, getLesson, getLgr, lessons, lgrRows } from './loader';

describe('innehållet i /content', () => {
  it('har Lgr-rader som är markerade som ej verifierade', () => {
    expect(lgrRows.length).toBeGreaterThan(0);
    for (const r of lgrRows) expect(r.verified).toBe(false);
  });

  it('hänvisar bara till Lgr-rader och lektioner som finns', () => {
    for (const g of games) {
      for (const id of g.lgr) expect(getLgr(id), id).toBeDefined();
      expect(getLesson(g.lesson)).toBeDefined();
    }
    for (const l of lessons) for (const id of l.lgr) expect(getLgr(id), id).toBeDefined();
  });

  it('lektionsplanen är 40 minuter', () => {
    for (const l of lessons) expect(l.plan.reduce((s, p) => s + p.minutes, 0)).toBe(l.durationMinutes);
  });

  for (const game of games) {
    describe(game.title, () => {
      it('har fem nivåer', () => expect(game.levels).toHaveLength(5));

      for (const level of game.levels) {
        it(`${level.id}: målfiguren klarar sin egen kontroll och ryms i rutan`, () => {
          const r = run(level.target, level.start);
          const result = check(level.check, r, level.target, r.segments);
          expect(result.ok, result.code).toBe(true);
          for (const s of r.segments) {
            for (const p of [s.from, s.to]) {
              expect(p.x).toBeGreaterThanOrEqual(0);
              expect(p.x).toBeLessThanOrEqual(game.stage_size.width);
              expect(p.y).toBeGreaterThanOrEqual(0);
              expect(p.y).toBeLessThanOrEqual(game.stage_size.height);
            }
          }
        });
      }

      it('nivån "laga koden" börjar med ett program som ritar fel', () => {
        const level = game.levels.find((l) => l.id === '5-laga-koden')!;
        const target = run(level.target, level.start).segments;
        const before = check(level.check, run(level.startProgram, level.start), level.startProgram, target);
        expect(before.ok).toBe(false);
        // Rätta svängen 60 → 72.
        const fixed = JSON.parse(JSON.stringify(level.startProgram).replace('"deg":60', '"deg":72'));
        expect(check(level.check, run(fixed, level.start), fixed, target).ok).toBe(true);
      });
    });
  }
});
