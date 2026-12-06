import { describe, expect, it } from 'vitest';
import { check } from '../engine/checker';
import { bonusAchieved } from '../engine/bonus';
import type { Program } from '../engine/commands';
import { run } from '../engine/interpreter';
import { about, games, getLesson, getLgr, getRoleModel, lessons, lgrRows, roleModels } from './loader';

describe('innehållet i /content', () => {
  it('har Lgr-rader som är markerade som ej verifierade', () => {
    expect(lgrRows.length).toBeGreaterThan(0);
    for (const r of lgrRows) expect(r.verified).toBe(false);
    for (const r of lgrRows) expect(r.heading.length, r.id).toBeGreaterThan(0);
    expect(new Set(lgrRows.map((r) => r.id)).size).toBe(lgrRows.length);
  });

  it('hänvisar bara till Lgr-rader och lektioner som finns', () => {
    for (const g of games) {
      for (const id of g.lgr) expect(getLgr(id), id).toBeDefined();
      expect(getLesson(g.lesson)).toBeDefined();
    }
    for (const l of lessons) for (const id of l.lgr) expect(getLgr(id), id).toBeDefined();
  });

  it('förebilderna är kompletta, unika och markerade som ej verifierade', () => {
    expect(roleModels.verified).toBe(false);
    const ids = roleModels.people.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of roleModels.people) {
      for (const k of ['name', 'years', 'from', 'headline', 'story', 'link', 'concept'] as const) expect(p[k], `${p.id}.${k}`).toBeTruthy();
      expect(p.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('nivåer hänvisar bara till förebilder som finns', () => {
    for (const g of games) for (const l of g.levels) if (l.roleModel) expect(getRoleModel(l.roleModel), l.roleModel).toBeDefined();
  });

  it('lektionsplanen är 40 minuter', () => {
    for (const l of lessons) expect(l.plan.reduce((s, p) => s + p.minutes, 0)).toBe(l.durationMinutes);
  });

  for (const game of games) {
    describe(game.title, () => {
      it('har sex nivåer', () => expect(game.levels).toHaveLength(6));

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

      it('varje nivå har ett märke, och alla utom startnivån en extrautmaning som går att klara', () => {
        const rep = (n: number, f: number, dir: 'left' | 'right', deg: number): Program => [
          { op: 'repeat', n, body: [{ op: 'forward', n: f }, { op: 'turn', dir, deg }] },
        ];
        const solutions: Record<string, Program> = {
          '1-kvadrat': rep(4, 100, 'left', 270),
          '2-kvadrat-upprepa': rep(4, 100, 'right', 90),
          '3-triangel': rep(3, 140, 'left', 240),
          '4-manghorning': rep(12, 30, 'right', 30),
          '5-laga-koden': rep(5, 90, 'right', 72),
        };
        for (const level of game.levels) {
          expect(level.badge?.name, level.id).toBeTruthy();
          if (level === game.levels[0]) {
            // Startnivån: en enda bit räcker – snabb första vinst.
            const r0 = run(level.target, level.start);
            expect(check(level.check, r0, level.target, r0.segments).ok).toBe(true);
            expect(level.target).toHaveLength(1);
            continue;
          }
          expect(level.bonus, level.id).toBeDefined();
          const p = solutions[level.id];
          const r = run(p, level.start);
          const res = check(level.check, r, p, run(level.target, level.start).segments);
          expect(bonusAchieved(level.bonus!, p, res), level.id).toBe(true);
        }
      });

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

describe('startsidans text om programmering', () => {
  it('har rubrik, ingress och fyra idéer med exempel', () => {
    expect(about.whatIs.title).toBeTruthy();
    expect(about.whatIs.lead).toBeTruthy();
    expect(about.whatIs.ideas).toHaveLength(4);
    for (const idea of about.whatIs.ideas) {
      expect(idea.title && idea.text, idea.title).toBeTruthy();
      expect(idea.example.length, idea.title).toBeGreaterThan(0);
    }
  });
});
