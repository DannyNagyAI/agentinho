import { SpeakButton } from '../fun/SpeakButton';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Game, AngleLabPreset } from '../content/types';
import type { BlocklyEditorHandle } from '../blockly/BlocklyEditor';
import { run, type RunResult } from '../engine/interpreter';
import type { Program } from '../engine/commands';
import { secretFound } from '../engine/secrets';
import { closesAfter, normalizePattern, patternProgram, patternPython, PATTERN_LIMITS, type PatternSettings } from '../engine/pattern';
import { confettiFrom, fireworks } from '../fun/confetti';
import { SPEED_FACTOR, useSettings } from '../fun/settings';
import { sound } from '../fun/sound';
import { BadgeMedal } from './BadgeMedal';
import { useGameProgress } from './GamePage';
import { GameShell } from './GameShell';
import { ImageDialog } from './ImageDialog';
import { PlayControls } from './PlayControls';
import { PythonDialog } from './PythonDialog';
import { Stage, type StageHandle } from './Stage';
import { usePlayer } from './usePlayer';

const LAB_KEY = 'vinkellabbet';
const NO_TARGET: never[] = [];

type NumKey = 'angle' | 'repeats' | 'length' | 'grow';

function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));
}

/** Vinkellabbet: reglage i stället för block – figuren ritas om medan man drar. */
export function AngleLabPage({ game }: { game: Game }) {
  const lab = game.angleLab!;
  const settings = useSettings();
  const [progress, update] = useGameProgress(game.id);
  const stage = useRef<StageHandle>(null);
  const editor = useRef<BlocklyEditorHandle>(null); // ingen blockyta här
  const stageFrame = useRef<HTMLDivElement>(null);
  const boopButton = useRef<HTMLButtonElement>(null);
  const [s, setS] = useState<PatternSettings>(() => {
    const saved = progress.programs[LAB_KEY] as Partial<PatternSettings> | undefined;
    return normalizePattern(saved ?? { ...lab.presets[0], dir: 'right' });
  });
  const [status, setStatus] = useState('');
  const [secret, setSecret] = useState<Game['secrets'][number] | null>(null);
  const [pythonOpen, setPythonOpen] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);
  const found = useRef(progress.secrets);
  found.current = progress.secrets;

  useEffect(() => {
    document.title = `${lab.title} – ${game.title} – Sigge`;
    return () => window.clearTimeout(saveTimer.current);
  }, [lab.title, game.title]);

  const program = useMemo(() => patternProgram(s), [s]);
  // Flytta startpunkten så att hela figuren hamnar mitt på ritytan.
  const fit = useMemo(() => centeredStart(program, game.stage_size, lab.start.heading), [program, game.stage_size, lab.start.heading]);
  const start = useMemo(() => ({ x: fit.x, y: fit.y, heading: lab.start.heading }), [fit.x, fit.y, lab.start.heading]);
  const preview = useMemo(() => run(program, start).segments, [program, start]);

  const change = (patch: Partial<PatternSettings>) => {
    const next = normalizePattern({ ...s, ...patch });
    setS(next);
    setStatus('');
    setSecret(null);
    setDrawn(false);
    stage.current?.reset();
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => update((p) => ({ ...p, programs: { ...p.programs, [LAB_KEY]: next } })), 400);
  };

  const applyPreset = (p: AngleLabPreset) => {
    sound.pop();
    change({ angle: p.angle, repeats: p.repeats, length: p.length, grow: p.grow, rainbow: p.rainbow });
  };

  const finished = (result: RunResult) => {
    setDrawn(true);
    const n = result.segments.length;
    setStatus(`Sigge ritade ${n} ${n === 1 ? 'linje' : 'linjer'}. Snyggt!`);
    // Hemliga märken räknas bara för egna figurer – inte för de färdiga knapparna.
    const own = !lab.presets.some(
      (p) => p.angle === s.angle && p.repeats === s.repeats && p.length === s.length && p.grow === s.grow && p.rainbow === s.rainbow,
    );
    const newSecret = own ? game.secrets.find((x) => !found.current.includes(x.id) && secretFound(x.rule, result)) : undefined;
    if (newSecret) {
      update((p) => ({ ...p, secrets: [...p.secrets, newSecret.id] }));
      setSecret(newSecret);
      stage.current?.celebrate(true);
      fireworks();
      sound.fanfare();
    } else {
      stage.current?.celebrate(n > 20);
      confettiFrom(stageFrame.current, { count: 50 });
      sound.success();
    }
  };

  const player = usePlayer({
    stage,
    editor,
    boopButton,
    getProgram: () => program,
    start,
    onStart: () => {
      setStatus('');
      setSecret(null);
    },
    onFinished: finished,
  });

  // Matten bakom figuren
  const { turns, laps } = closesAfter(s.angle);
  const insight =
    s.grow > 0
      ? fill(lab.growing, { grow: s.grow })
      : fill(lab.closes, {
          angle: s.angle,
          turns,
          total: turns * s.angle,
          laps: laps === 1 ? lab.lapsOne : fill(lab.lapsMany, { laps }),
        });

  const slider = (key: NumKey) => {
    const [min, max] = PATTERN_LIMITS[key];
    const id = `lab-${key}`;
    const unit = key === 'angle' ? '°' : '';
    return (
      <div className="lab-field">
        <label htmlFor={id}>
          {lab.labels[key]} <output htmlFor={id}>{s[key]}{unit}</output>
        </label>
        <div className="lab-slider">
          <button type="button" className="nudge" aria-label={`${lab.labels[key]} minus 1`} onClick={() => change({ [key]: s[key] - 1 })} disabled={s[key] <= min}>
            −
          </button>
          <input id={id} type="range" min={min} max={max} step={1} value={s[key]} onChange={(e) => change({ [key]: Number(e.target.value) })} />
          <button type="button" className="nudge" aria-label={`${lab.labels[key]} plus 1`} onClick={() => change({ [key]: s[key] + 1 })} disabled={s[key] >= max}>
            +
          </button>
        </div>
      </div>
    );
  };

  return (
    <GameShell game={game} progress={progress} update={update} currentIndex={-2}>
      <div className="level">
        <section className="task" aria-labelledby="lab-title">
          <p className="level-meta">Vinkellabbet</p>
          <h1 id="lab-title" tabIndex={-1}>
            {lab.title} <span aria-hidden="true">🧪</span>
          </h1>
          <p className="task-text">
            {lab.task} <SpeakButton text={lab.task} what="uppgiften" primary />
          </p>
        </section>
        <div className="workarea">
          <div className="stage-col">
            <div className="stage-frame" ref={stageFrame}>
              <Stage
                ref={stage}
                width={game.stage_size.width}
                height={game.stage_size.height}
                start={start}
                target={NO_TARGET}
                effects={settings.effects}
                speed={SPEED_FACTOR[settings.speed]}
                hat={progress.hat}
                lights={progress.completed.length}
                preview={drawn || player.running ? null : preview}
                previewSolid
                label={`Ritytan i Vinkellabbet: vinkel ${s.angle} grader, ${s.repeats} varv, längd ${s.length}, växer ${s.grow}. ${game.character.description}`}
              />
            </div>
            <PlayControls
              running={player.running}
              stepping={player.stepping}
              stepInfo={player.stepInfo}
              boopButton={boopButton}
              onBoop={player.boop}
              onStep={player.step}
            >
              <button
                type="button"
                className="button"
                onClick={() => {
                  const url = stage.current?.snapshot();
                  if (url) {
                    sound.pop();
                    setImage(url);
                  }
                }}
                disabled={!drawn || player.running}
              >
                Spara bild
              </button>
              <button type="button" className="button ghost" onClick={() => setPythonOpen(true)}>
                Visa som text
              </button>
            </PlayControls>
            <div className="feedback-region" role="status" aria-live="polite">
              {secret ? (
                <div className={`feedback ok secret${settings.effects ? ' pop' : ''}`}>
                  <button type="button" className="sheet-close mobile-only" onClick={() => setSecret(null)} aria-label="Stäng">
                    ✕
                  </button>
                  <p className="feedback-title">Hemligt märke upptäckt!</p>
                  <div className="new-badge">
                    <BadgeMedal badge={secret} earned isNew size="large" />
                    <p>
                      Du hittade <strong>{secret.name}</strong>. {status}
                    </p>
                  </div>
                </div>
              ) : (
                status && <p className="free-status">{status}</p>
              )}
            </div>
          </div>

          <div className="blocks-col lab-col">
            <fieldset className="lab-panel" disabled={player.running}>
              <legend className="visually-hidden">Inställningar för figuren</legend>
              <div className="preset-row" role="group" aria-label="Färdiga figurer">
                {lab.presets.map((p) => (
                  <button key={p.name} type="button" className="preset" onClick={() => applyPreset(p)}>
                    <span aria-hidden="true">{p.icon}</span> {p.name}
                  </button>
                ))}
              </div>

              {slider('angle')}
              {slider('repeats')}
              {slider('length')}
              {slider('grow')}

              <div className="lab-options">
                <div className="seg" role="radiogroup" aria-label={lab.labels.dir}>
                  <span className="seg-label" aria-hidden="true">{lab.labels.dir}</span>
                  {(['right', 'left'] as const).map((d) => (
                    <button key={d} type="button" role="radio" aria-checked={s.dir === d} className="seg-option" onClick={() => change({ dir: d })}>
                      {lab.labels[d]}
                    </button>
                  ))}
                </div>
                <button type="button" className={`seg-option rainbow${s.rainbow ? ' on' : ''}`} aria-pressed={s.rainbow} onClick={() => change({ rainbow: !s.rainbow })}>
                  <span aria-hidden="true">🌈</span> {lab.labels.rainbow}
                </button>
              </div>

              <p className="insight">
                <span aria-hidden="true">💡 </span>
                {insight} <SpeakButton text={insight} what="förklaringen" />
              </p>

              <pre className="lab-code" aria-label="Programmet som pusselbitar">
                {`upprepa ${s.repeats} gånger\n  ${s.rainbow ? 'byt färg\n  ' : ''}gå fram ${s.grow ? `${s.length} + varv · ${s.grow}` : s.length} steg\n  sväng ${lab.labels[s.dir]} ${s.angle}°`}
              </pre>

              <details className="lab-ideas">
                <summary>Idéer att testa</summary>
                <ul className="idea-list">
                  {lab.ideas.map((idea, i) => (
                    <li key={i}>{idea}</li>
                  ))}
                </ul>
              </details>
            </fieldset>
          </div>
        </div>
      </div>
      <PythonDialog open={pythonOpen} code={patternPython(s)} onClose={() => setPythonOpen(false)} />
      <ImageDialog open={image !== null} url={image} onClose={() => setImage(null)} />
    </GameShell>
  );
}

/** Startpunkt som centrerar figuren (avrundad, så att små ändringar inte får den att darra). */
function centeredStart(program: Program, size: { width: number; height: number }, heading: number) {
  const r = run(program, { x: 0, y: 0, heading });
  let minX = 0, maxX = 0, minY = 0, maxY = 0;
  for (const seg of r.segments) {
    for (const pt of [seg.from, seg.to]) {
      minX = Math.min(minX, pt.x);
      maxX = Math.max(maxX, pt.x);
      minY = Math.min(minY, pt.y);
      maxY = Math.max(maxY, pt.y);
    }
  }
  return {
    x: Math.round(size.width / 2 - (minX + maxX) / 2),
    y: Math.round(size.height / 2 - (minY + maxY) / 2),
  };
}
