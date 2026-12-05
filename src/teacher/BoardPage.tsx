import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lesson } from '../content/types';
import { getGame } from '../content/loader';
import { confetti, confettiFrom, fireworks } from '../fun/confetti';
import { sound } from '../fun/sound';
import { BadgeMedal } from '../game/BadgeMedal';
import { SiggeAvatar } from '../game/SiggeAvatar';
import { setLessonDone } from '../lib/storage';
import { href } from '../router';
import { Logo } from '../pages/Logo';

const SLIDES = ['Start', 'Bygg', 'Prata', 'Märken'] as const;

function mmss(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Adressen eleverna ska gå till – bara om den ser ut som en vanlig webbadress. */
function studentAddress(): string | null {
  try {
    const { host, pathname, protocol } = window.location;
    if (!host || !protocol.startsWith('http') || /usercontent|sandbox|localhost|127\.0\.0\.1/.test(host)) return null;
    return (host + pathname).replace(/\/$/, '');
  } catch {
    return null;
  }
}

/**
 * Tavelläget: läraren visar det här på tavlan och klickar sig fram.
 * Start → Bygg (med timer) → Prata → Märken. Inget konto, inget att förbereda.
 */
export function BoardPage({ lesson }: { lesson: Lesson }) {
  const game = getGame(lesson.gameId);
  const b = lesson.board!;
  const [slide, setSlide] = useState(0);
  const [notes, setNotes] = useState(false);
  const [question, setQuestion] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const total = (lesson.plan[b.phases.work]?.minutes ?? 25) * 60;
  const [left, setLeft] = useState(total);
  const [ticking, setTicking] = useState(false);
  const [started, setStarted] = useState(false);
  const address = studentAddress();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = `${SLIDES[slide]} – ${lesson.title} – Sigge`;
  }, [slide, lesson.title]);

  useEffect(() => {
    if (!ticking) return;
    const t = window.setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          setTicking(false);
          sound.fanfare();
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [ticking]);

  const go = useCallback(
    (n: number) => {
      const next = Math.max(0, Math.min(SLIDES.length - 1, n));
      setSlide(next);
      setNotes(false);
      if (next === 1 && !started) {
        setStarted(true);
        setTicking(true);
      }
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    },
    [started],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        go(slide + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        go(slide - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, slide]);

  const fullscreen = () => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.();
    } catch {
      /* helskärm stöds inte – det gör inget */
    }
  };

  const kickoff = () => {
    sound.success();
    confetti({ count: 120, spread: 120 });
    go(1);
  };

  const pick = (id: string, el: HTMLElement) => {
    setPicked(id);
    sound.sparkle();
    confettiFrom(el, { count: 60, spread: 180, power: 500, stars: true, gold: true });
  };

  const finish = () => {
    setEnded(true);
    setLessonDone(lesson.id, true);
    fireworks();
    sound.fanfare();
  };

  const phaseFor = [b.phases.start, b.phases.work, b.phases.reflect, b.phases.reflect][slide];
  const say = lesson.plan[phaseFor]?.say ?? [];
  const questions = lesson.plan[b.phases.reflect]?.say ?? [];
  const pickedLevel = game?.levels.find((l) => l.id === picked);

  return (
    <div className="board">
      <header className="board-top">
        <Logo />
        <nav className="board-tabs" aria-label="Lektionens delar">
          {SLIDES.map((s, i) => (
            <button key={s} type="button" className="board-tab" aria-current={i === slide ? 'step' : undefined} onClick={() => go(i)}>
              <span className="board-tab-n" aria-hidden="true">
                {i + 1}
              </span>
              {s}
            </button>
          ))}
        </nav>
        <div className="board-top-tools">
          <button type="button" className="button small" onClick={fullscreen} title="Helskärm">
            <span aria-hidden="true">⛶</span> Helskärm
          </button>
          <a className="button small ghost" href={href(`/larare/${lesson.id}`)}>
            Avsluta
          </a>
        </div>
      </header>

      <section className={`board-slide s${slide}`} aria-live="polite">
        {slide === 0 && (
          <div className="board-start">
            <SiggeAvatar size={180} mood="happy" />
            <div>
              <h1 ref={heading} tabIndex={-1}>
                {b.start.title}
              </h1>
              <ol className="board-steps">
                {b.start.steps.map((s, i) => (
                  <li key={i}>{i === 0 && address ? <>Gå till <strong className="board-address">{address}</strong></> : s}</li>
                ))}
              </ol>
              <button type="button" className="button primary board-go" onClick={kickoff}>
                <span aria-hidden="true">▶</span> {b.start.button}
              </button>
            </div>
          </div>
        )}

        {slide === 1 && (
          <div className="board-work">
            <div className="board-work-main">
              <h1 ref={heading} tabIndex={-1}>
                {b.work.title}
              </h1>
              <div className={`board-timer${left === 0 ? ' up' : ''}`} role="timer" aria-label={`Tid kvar: ${mmss(left)}`}>
                <span className="board-time">{mmss(left)}</span>
                <div className="board-timer-tools">
                  <button type="button" className="button small" onClick={() => setTicking((t) => !t)} disabled={left === 0}>
                    {ticking ? '⏸ Pausa' : '▶ Starta'}
                  </button>
                  <button type="button" className="button small" onClick={() => setLeft((l) => l + 300)}>
                    +5 min
                  </button>
                </div>
              </div>
              {left === 0 && <p className="board-banner">{b.work.timeUp}</p>}
              <div className="board-stuck">
                <h2>Fastnat?</h2>
                <ol>
                  {b.work.stuck.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
            </div>
            {game && (
              <div className="board-levels">
                <h2>{b.work.levelsTitle}</h2>
                <ol>
                  {game.levels.map((l) => (
                    <li key={l.id}>
                      <span className="board-level-icon" aria-hidden="true">
                        {l.badge?.icon}
                      </span>
                      <span>
                        <strong>{l.title}</strong>
                        <small>{l.concept}</small>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}

        {slide === 2 && (
          <div className="board-reflect">
            <h1 ref={heading} tabIndex={-1}>
              {b.reflect.title}
            </h1>
            {questions.length > 0 && (
              <>
                <p className="board-count">
                  Fråga {question + 1} av {questions.length}
                </p>
                <p className="board-question" key={question}>
                  {questions[question]}
                </p>
                <div className="board-row">
                  <button type="button" className="button" onClick={() => setQuestion((q) => Math.max(0, q - 1))} disabled={question === 0}>
                    ← Förra frågan
                  </button>
                  {question < questions.length - 1 ? (
                    <button type="button" className="button primary" onClick={() => setQuestion((q) => q + 1)}>
                      Nästa fråga →
                    </button>
                  ) : (
                    <button type="button" className="button primary" onClick={() => go(3)}>
                      Dags för märkena! 🏅
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {slide === 3 && game && (
          <div className="board-badges">
            <h1 ref={heading} tabIndex={-1}>
              {b.badges.title}
            </h1>
            <p className="board-lead">{b.badges.text}</p>
            <ul className="board-medals">
              {game.levels.map((l) =>
                l.badge ? (
                  <li key={l.id}>
                    <button
                      type="button"
                      className="board-medal"
                      aria-pressed={picked === l.id}
                      onClick={(e) => pick(l.id, e.currentTarget)}
                    >
                      <BadgeMedal badge={l.badge} earned size="large" />
                    </button>
                  </li>
                ) : null,
              )}
            </ul>
            <p className="board-ask" aria-live="polite">
              {pickedLevel?.badge ? (
                <>
                  {b.badges.ask} <strong>{pickedLevel.badge.name}</strong> {pickedLevel.badge.icon}!
                </>
              ) : (
                'Klicka på ett märke.'
              )}
            </p>
            <p className="board-after">{b.badges.after}</p>
            {ended ? (
              <p className="board-banner ok">Bra jobbat allihop! Lektionen är markerad som genomförd.</p>
            ) : (
              <button type="button" className="button primary board-go" onClick={finish}>
                🎆 Avsluta lektionen
              </button>
            )}
          </div>
        )}
      </section>

      <footer className="board-bottom">
        <button type="button" className="button" onClick={() => go(slide - 1)} disabled={slide === 0}>
          ← Tillbaka
        </button>
        {say.length > 0 && (
          <button type="button" className="button ghost" aria-expanded={notes} onClick={() => setNotes((n) => !n)}>
            🗣 {notes ? 'Dölj' : 'Säg så här'}
          </button>
        )}
        <button type="button" className="button primary" onClick={() => go(slide + 1)} disabled={slide === SLIDES.length - 1}>
          Nästa →
        </button>
      </footer>
      {notes && (
        <aside className="board-notes" aria-label="Säg så här (för läraren)">
          <ul>
            {say.map((s, i) => (
              <li key={i}>”{s}”</li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
