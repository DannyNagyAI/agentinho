import { useEffect, useState } from 'react';
import type { Lesson } from '../content/types';
import { getGame, getLgr } from '../content/loader';
import { loadLessonsDone, setLessonDone } from '../lib/storage';
import { href } from '../router';
import { printPage } from '../lib/print';
import { TeacherHeader } from './TeacherNav';
import { VerifyNotice } from './LgrBadge';

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const [doneDate, setDoneDate] = useState<string | undefined>(() => loadLessonsDone()[lesson.id]);
  const game = getGame(lesson.gameId);

  useEffect(() => {
    document.title = `${lesson.title} – lektion – bygga.`;
  }, [lesson.title]);

  let minute = 0;

  return (
    <div className="page lesson">
      <TeacherHeader />
      <p className="level-meta">Lektion · {lesson.subject} · {lesson.durationMinutes} minuter</p>
      <h1 tabIndex={-1}>{lesson.title}</h1>
      <p className="lead">{lesson.summary}</p>

      <div className="lesson-actions no-print">
        {game && (
          <a className="button primary" href={href(`/spel/${game.id}/1`)}>
            Öppna spelet
          </a>
        )}
        <button type="button" className="button" onClick={printPage}>
          Skriv ut lektionen
        </button>
        <label className="check">
          <input
            type="checkbox"
            checked={!!doneDate}
            onChange={(e) => setDoneDate(setLessonDone(lesson.id, e.target.checked)[lesson.id])}
          />
          <span>Genomförd{doneDate ? ` (${doneDate})` : ''}</span>
        </label>
      </div>
      <p className="print-only">Genomförd: {doneDate ? `Ja, ${doneDate}` : '☐ ____________'}</p>

      <section aria-labelledby="lgr-title">
        <h2 id="lgr-title">Lgr-rader som lektionen täcker</h2>
        <ul className="lgr-list">
          {lesson.lgr.map((id) => {
            const row = getLgr(id);
            return row ? (
              <li key={id}>
                <span className="muted">{row.subject} åk {row.stage.replace('-', '–')}:</span> {row.text}
                {!row.verified && <span className="tag">Ej verifierad</span>}
              </li>
            ) : null;
          })}
        </ul>
        <VerifyNotice />
      </section>

      <section aria-labelledby="prep-title">
        <h2 id="prep-title">Förberedelse</h2>
        <ul>{lesson.preparation.map((p, i) => <li key={i}>{p}</li>)}</ul>
        <h3>Eleverna ska</h3>
        <ul>{lesson.goals.map((g, i) => <li key={i}>{g}</li>)}</ul>
      </section>

      <section aria-labelledby="plan-title">
        <h2 id="plan-title">Plan för {lesson.durationMinutes} minuter</h2>
        <ol className="timeline">
          {lesson.plan.map((p, i) => {
            const from = minute;
            minute += p.minutes;
            return (
              <li key={i} className="phase">
                <h3>
                  <span className="phase-time">{from}–{minute} min</span> {p.title} <span className="muted">({p.minutes} min)</span>
                </h3>
                <p>{p.description}</p>
                <div className="say">
                  <p className="say-title">Säg så här</p>
                  <ul>{p.say.map((s, j) => <li key={j}>”{s}”</li>)}</ul>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {game && (
        <section aria-labelledby="levels-title">
          <h2 id="levels-title">Nivåerna i spelet</h2>
          <ol className="level-list">
            {game.levels.map((l) => (
              <li key={l.id}>
                <strong>{l.title}</strong> <span className="muted">({l.concept})</span> – {l.task}
              </li>
            ))}
          </ol>
        </section>
      )}

      {lesson.rewards && (
        <section aria-labelledby="rewards-title">
          <h2 id="rewards-title">Märken, stjärnor och diplom</h2>
          <p>{lesson.rewards}</p>
        </section>
      )}

      <section aria-labelledby="mistakes-title">
        <h2 id="mistakes-title">Vanliga fel och hur man löser dem</h2>
        <dl className="mistakes">
          {lesson.commonMistakes.map((m, i) => (
            <div key={i} className="mistake">
              <dt>{m.problem}</dt>
              <dd>{m.solution}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="done-title">
        <h2 id="done-title">När eleven är klar</h2>
        <ul>{lesson.whenDone.map((w, i) => <li key={i}>{w}</li>)}</ul>
      </section>
    </div>
  );
}
