import { useEffect, useMemo, useRef, useState } from 'react';
import { daily } from '../content/loader';
import type { DailyChallenge } from '../content/types';
import type { Command, Program } from '../engine/commands';
import { run } from '../engine/interpreter';
import { ensureIds } from '../puzzle/tree';
import { Stage, type StageHandle } from '../game/Stage';
import { SPEED_FACTOR, useSettings } from '../fun/settings';
import { sound } from '../fun/sound';
import { confettiFrom } from '../fun/confetti';
import { SiteFooter } from '../pages/SiteChrome';
import { TeacherHeader } from './TeacherNav';

const STAGES = [
  { id: '', label: 'Alla' },
  { id: '1-3', label: 'Åk 1–3' },
  { id: '4-6', label: 'Åk 4–6' },
  { id: '7-9', label: 'Åk 7–9' },
];
const LETTERS = ['A', 'B', 'C', 'D'];
/** Ingen målfigur. Samma array varje gång, annars startar ritytan om vid varje omritning. */
const NO_TARGET: never[] = [];
type Phase = 'guess' | 'running' | 'talk';

/** Samma uppgift hela dagen (så att två klasser samma dag får samma), en ny i morgon. */
function dayIndex(n: number): number {
  const d = new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return n > 0 ? day % n : 0;
}

function pieceText(c: Command): { kind: string; text: string } {
  switch (c.op) {
    case 'forward':
      return { kind: 'move', text: `↑ gå fram ${c.n}` };
    case 'turn':
      return { kind: 'turn', text: `${c.dir === 'right' ? '↻ sväng höger' : '↺ sväng vänster'} ${c.deg}°` };
    case 'repeat':
      return { kind: 'loop', text: `🔁 upprepa ${c.n} gånger` };
    case 'penUp':
      return { kind: 'pen', text: 'penna upp' };
    case 'penDown':
      return { kind: 'pen', text: 'penna ner' };
    default:
      return { kind: 'pen', text: 'välj färg' };
  }
}

/** Programmet som pusselbitar (bara att titta på). Biten som körs lyser. */
function ProgramView({ program, running }: { program: Program; running: string | null }) {
  return (
    <ol className="prog-view">
      {program.map((c) => {
        const { kind, text } = pieceText(c);
        return (
          <li key={c.id} className={`prog-piece ${kind}${running === c.id ? ' running' : ''}`}>
            <span className="prog-row">{text}</span>
            {c.op === 'repeat' && <ProgramView program={c.body} running={running} />}
          </li>
        );
      })}
    </ol>
  );
}

/** Ett bildalternativ: vad programmet ritar, som en liten bild. */
function Thumb({ program, start }: { program: Program; start: DailyChallenge['start'] }) {
  const segs = run(program, start).segments;
  return (
    <svg className="daily-thumb" viewBox="0 0 400 400" aria-hidden="true">
      <rect width="400" height="400" rx="28" fill="#fff" />
      <path d="M100 0V400M200 0V400M300 0V400M0 100H400M0 200H400M0 300H400" stroke="#efe6d8" strokeWidth="4" />
      {segs.map((s, i) => (
        <line key={i} x1={s.from.x} y1={s.from.y} x2={s.to.x} y2={s.to.y} stroke="#c2185b" strokeWidth="14" strokeLinecap="round" />
      ))}
    </svg>
  );
}

/**
 * Dagens Sigge: fem minuter matte med programmering, på tavlan.
 * Gissa → Kör → Prata. Ingen förberedelse och inget konto.
 */
export function DailyPage() {
  const settings = useSettings();
  const [topic, setTopic] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const list = useMemo(
    () => daily.challenges.filter((c) => (!topic || c.topic === topic) && (!stageFilter || c.stage === stageFilter)),
    [topic, stageFilter],
  );
  const [index, setIndex] = useState(() => dayIndex(daily.challenges.length));
  const c = list.length ? list[Math.min(index, list.length - 1)] : null;
  const [phase, setPhase] = useState<Phase>('guess');
  const [vote, setVote] = useState<number | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const stage = useRef<StageHandle>(null);
  const frame = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const program = useMemo(() => (c ? ensureIds(c.program) : []), [c]);
  const talk = useRef<HTMLDivElement>(null);
  // När svaret visas: se till att förklaringen syns (på tavlan hamnar den annars under kanten).
  useEffect(() => {
    if (phase !== 'talk') return;
    const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => talk.current?.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' }));
  }, [phase]);

  useEffect(() => {
    document.title = `${daily.title} – Sigge för lärare`;
  }, []);
  // Ny uppgift: börja om från "Gissa".
  useEffect(() => {
    setPhase('guess');
    setVote(null);
    setRunning(null);
  }, [c?.id]);

  const go = () => {
    if (!c || phase === 'running') return;
    setPhase('running');
    sound.boop();
    stage.current?.play(
      run(program, c.start),
      () => {
        setRunning(null);
        setPhase('talk');
        if (vote === c.answer) {
          sound.success();
          if (settings.effects) confettiFrom(frame.current, { count: 60 });
        } else sound.sparkle();
        stage.current?.celebrate(vote === c.answer);
      },
      { onStep: (_i, step) => setRunning(step?.id ?? null) },
    );
  };
  const next = (delta = 1) => {
    stage.current?.stop();
    setIndex((i) => (list.length ? (Math.min(i, list.length - 1) + delta + list.length) % list.length : 0));
  };
  const shuffle = () => {
    if (list.length < 2) return;
    stage.current?.stop();
    setIndex((i) => {
      let n = i;
      while (n === i) n = Math.floor(Math.random() * list.length);
      return n;
    });
  };
  const fullscreen = () => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void el.requestFullscreen?.().catch(() => {});
  };

  // Tangentbord/presentationsklicker: A–C röstar, Enter kör, pil höger = nästa.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!c || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      const k = e.key.toUpperCase();
      const li = LETTERS.indexOf(k);
      if (li >= 0 && li < c.options.length && phase === 'guess') setVote(li);
      else if ((e.key === 'PageDown' || e.key === 'ArrowRight') && t?.tagName !== 'BUTTON') {
        e.preventDefault();
        if (phase === 'guess') go();
        else if (phase === 'talk') next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const topicOf = (id: string) => daily.topics.find((t) => t.id === id);
  const phaseIndex = phase === 'guess' ? 0 : phase === 'running' ? 1 : 2;
  const correct = phase === 'talk' && c ? vote === c.answer : false;

  return (
    <div className="page daily-page" ref={root}>
      <TeacherHeader />
      <div className="daily-top">
        <div>
          <p className="eyebrow">5 minuter · ingen förberedelse</p>
          <h1 tabIndex={-1}>{daily.title}</h1>
          <p className="lead">{daily.lead}</p>
        </div>
        <button type="button" className="button no-print" onClick={fullscreen}>
          ⛶ Helskärm
        </button>
      </div>

      <div className="daily-filters" role="group" aria-label="Välj mattemoment och årskurs">
        <div className="chip-row">
          <button type="button" className="chip" aria-pressed={topic === ''} onClick={() => setTopic('')}>
            Alla moment
          </button>
          {daily.topics.map((t) => (
            <button key={t.id} type="button" className="chip" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)}>
              <span aria-hidden="true">{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
        <div className="chip-row">
          {STAGES.map((s) => (
            <button key={s.id} type="button" className="chip small" aria-pressed={stageFilter === s.id} onClick={() => setStageFilter(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {!c ? (
        <p className="muted">Inga uppgifter för det valet ännu. Välj ett annat moment eller en annan årskurs.</p>
      ) : (
        <section className="daily-card" aria-labelledby="daily-q">
          <div className="daily-left">
            <ol className="daily-phases" aria-label="Steg">
              {daily.phases.map((p, i) => (
                <li key={p} className={i === phaseIndex ? 'current' : i < phaseIndex ? 'done' : ''} aria-current={i === phaseIndex ? 'step' : undefined}>
                  <span className="n" aria-hidden="true">
                    {i + 1}
                  </span>
                  {p}
                </li>
              ))}
            </ol>
            <p className="daily-meta">
              <span aria-hidden="true">{topicOf(c.topic)?.icon}</span> {topicOf(c.topic)?.label} · åk {c.stage.replace('-', '–')} ·{' '}
              {list.indexOf(c) + 1} av {list.length}
            </p>
            <h2 id="daily-q">{c.question}</h2>
            <ProgramView program={program} running={running} />

            <div className="daily-options" role="group" aria-label="Gissa – vilket svar tror klassen på?">
              {c.options.map((o, i) => {
                const state = phase === 'talk' ? (i === c.answer ? ' right' : i === vote ? ' wrong' : ' faded') : '';
                return (
                  <button
                    key={o.label}
                    type="button"
                    className={`daily-option${o.program ? ' has-thumb' : ''}${state}`}
                    aria-pressed={vote === i}
                    disabled={phase !== 'guess'}
                    onClick={() => setVote(i)}
                  >
                    <span className="letter" aria-hidden="true">
                      {LETTERS[i]}
                    </span>
                    {o.program && <Thumb program={o.program} start={c.start} />}
                    <span className="label">{o.label}</span>
                    {phase === 'talk' && i === c.answer && <span className="visually-hidden"> – rätt svar</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="daily-right">
            <div className="stage-frame daily-stage" ref={frame}>
              <Stage
                key={c.id}
                ref={stage}
                width={400}
                height={400}
                start={c.start}
                target={NO_TARGET}
                effects={settings.effects}
                speed={SPEED_FACTOR[settings.speed]}
                label="Ritytan. Här kör Sigge programmet när klassen har gissat."
              />
            </div>
            {phase !== 'talk' ? (
              <button type="button" className="button primary big daily-go" onClick={go} disabled={phase === 'running'}>
                {phase === 'running' ? 'Sigge kör …' : vote === null ? '▶ Kör och se!' : `▶ Kör – klassen gissar ${LETTERS[vote]}`}
              </button>
            ) : (
              <div className="daily-actions">
                <button type="button" className="button" onClick={() => { setPhase('guess'); setVote(null); stage.current?.reset(); }}>
                  ↺ Gissa igen
                </button>
                <button type="button" className="button primary" onClick={() => next()}>
                  Nästa uppgift →
                </button>
              </div>
            )}
          </div>

          <div className="daily-talk" role="status" aria-live="polite" ref={talk}>
            {phase === 'talk' && (
              <>
                <p className="daily-verdict">
                  {vote === null ? `Rätt svar: ${LETTERS[c.answer]} – ${c.options[c.answer].label}.` : correct ? `Rätt! ${LETTERS[c.answer]} – ${c.options[c.answer].label}. 🎉` : `Inte riktigt – rätt svar är ${LETTERS[c.answer]}: ${c.options[c.answer].label}.`}
                </p>
                <p>{c.explain}</p>
                <p className="daily-ponder">
                  <strong>Fundera vidare:</strong> {c.ponder}
                </p>
              </>
            )}
          </div>
        </section>
      )}

      {c && (
        <div className="daily-more no-print">
          <button type="button" className="button ghost" onClick={() => next(-1)}>
            ← Förra
          </button>
          <button type="button" className="button ghost" onClick={shuffle}>
            🎲 Slumpa
          </button>
          <button type="button" className="button ghost" onClick={() => next()}>
            Nästa →
          </button>
        </div>
      )}
      <p className="daily-keys muted no-print">Tips: tangenterna A, B och C röstar. Pil höger kör och går vidare – fungerar med en presentationsklicker.</p>
      <SiteFooter />
    </div>
  );
}
