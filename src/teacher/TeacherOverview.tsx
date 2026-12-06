import { SiteFooter } from '../pages/SiteChrome';
import { useEffect, useState } from 'react';
import { games, lessons, lgrInfo, lgrRows } from '../content/loader';
import { loadLessonsDone } from '../lib/storage';
import { href } from '../router';
import { printPage } from '../lib/print';
import { TeacherHeader } from './TeacherNav';
import { VerifyNotice } from './LgrBadge';

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return iso;
  }
}

const SUBJECTS = ['Matematik', 'Teknik'];
const STAGES = ['1-3', '4-6', '7-9'];

export function TeacherOverview() {
  const [done] = useState(loadLessonsDone);
  useEffect(() => {
    document.title = 'Lgr-översikt – Sigge för lärare';
  }, []);

  const today = new Date().toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="page">
      <TeacherHeader />
      <h1 tabIndex={-1}>Programmering i Lgr22 – översikt</h1>
      <p className="lead">
        Programmering finns i kursplanerna för matematik och teknik, från årskurs 1 till 9. Här ser du varje rad i det
        centrala innehållet och vilka spel och lektioner i Sigge som täcker den. ”Genomförd” bygger på vad du har
        kryssat i på lektionssidorna i den här webbläsaren.
      </p>
      <p className="muted small">
        {lgrInfo.version}. Källa: <a href={lgrInfo.source.url} target="_blank" rel="noopener noreferrer">{lgrInfo.source.label}</a>.
      </p>
      <VerifyNotice />

      <div className="no-print actions">
        <button type="button" className="button primary" onClick={printPage}>
          Skriv ut underlag
        </button>
      </div>

      <div className="print-only print-meta">
        <p>Utskrivet {today}</p>
        <p>Skola: ______________________________ Lärare: ______________________________</p>
      </div>

      {SUBJECTS.flatMap((subject) => STAGES.map((stage) => ({ subject, stage }))).map(({ subject, stage }) => {
        const rows = lgrRows.filter((r) => r.subject === subject && r.stage === stage);
        if (rows.length === 0) return null;
        const key = `${subject}-${stage}`;
        const covered = rows.filter((r) => games.some((g) => g.lgr.includes(r.id))).length;
        return (
          <section key={key} aria-labelledby={`lgr-${key}`} className="lgr-section">
            <h2 id={`lgr-${key}`}>
              {subject} åk {stage.replace('-', '–')}{' '}
              <span className={`coverage${covered ? ' some' : ''}`}>
                {covered} av {rows.length} täcks av Sigge
              </span>
            </h2>
            <div className="table-wrap">
              <table className="lgr-table">
                <caption className="visually-hidden">
                  Lgr-rader för {subject} åk {stage}, med spel, lektioner och om de är genomförda
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Centralt innehåll (Lgr22)</th>
                    <th scope="col">Spel och lektion</th>
                    <th scope="col">Genomförd</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const covering = games.filter((g) => g.lgr.includes(row.id));
                    const rowLessons = lessons.filter((l) => l.lgr.includes(row.id));
                    const doneLessons = rowLessons.filter((l) => done[l.id]);
                    return (
                      <tr key={row.id}>
                        <th scope="row" className="lgr-text">
                          <span className="lgr-heading">{row.heading}</span>
                          {row.text}
                          {!row.verified && <span className="tag">Ej verifierad</span>}
                        </th>
                        <td>
                          {covering.length === 0 ? (
                            <span className="muted">Inget spel ännu</span>
                          ) : (
                            <ul className="plain-list">
                              {covering.map((g) => (
                                <li key={g.id}>
                                  <a href={href(`/larare/${g.lesson}`)}>{g.title}</a>
                                  <span className="muted"> · {g.levels.length} nivåer, 40 min</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                        <td>
                          {rowLessons.length === 0 ? (
                            <span className="muted">–</span>
                          ) : doneLessons.length > 0 ? (
                            <ul className="plain-list">
                              {doneLessons.map((l) => (
                                <li key={l.id}>
                                  <span className="status done">✓ Ja</span> {formatDate(done[l.id])}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <span className="status">Inte än</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <section aria-labelledby="lessons-title" className="no-print">
        <h2 id="lessons-title">Lektioner</h2>
        <ul className="card-grid">
          {lessons.map((l) => (
            <li key={l.id}>
              <a className="game-card" href={href(`/larare/${l.id}`)}>
                <span className="game-card-title">{l.title}</span>
                <span className="game-card-sub">{l.subject} · {l.durationMinutes} min · ingen förberedelse</span>
                <span className="game-card-progress">{done[l.id] ? '✓ Genomförd' : 'Öppna lektionen'}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <SiteFooter />
    </div>
  );
}
