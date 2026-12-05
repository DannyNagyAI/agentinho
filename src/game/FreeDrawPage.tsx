import { SpeakButton } from '../fun/SpeakButton';
import { useEffect, useRef, useState } from 'react';
import type { Game } from '../content/types';
import type { BlocklyEditorHandle } from '../blockly/BlocklyEditor';
import { PuzzleEditor } from '../puzzle/PuzzleEditor';
import { programToState, stateToProgram } from '../blockly/generator';
import type { Program } from '../engine/commands';
import type { WorkspaceState } from '../blockly/types';
import { run, type DrawnSegment, type RunResult, type StartPosition } from '../engine/interpreter';
import { secretFound } from '../engine/secrets';
import { toPython } from '../engine/python';
import { confettiFrom, fireworks } from '../fun/confetti';
import { SPEED_FACTOR, useSettings } from '../fun/settings';
import { sound } from '../fun/sound';
import { useGameProgress } from './GamePage';
import { GameShell } from './GameShell';
import { ImageDialog } from './ImageDialog';
import { PlayControls } from './PlayControls';
import { PythonDialog } from './PythonDialog';
import { Stage, type StageHandle } from './Stage';
import { TimeTravel } from './TimeTravel';
import { BadgeMedal } from './BadgeMedal';
import { usePlayer } from './usePlayer';
import { Modal } from '../lib/Modal';

const FREE_KEY = 'fritt';
const NO_TARGET: never[] = [];

/** Fritt läge: inget facit, bara att bygga och rita. Här finns också hemliga märken. */
export function FreeDrawPage({ game }: { game: Game }) {
  const free = game.freeDraw!;
  const settings = useSettings();
  const [progress, update] = useGameProgress(game.id);
  const stage = useRef<StageHandle>(null);
  const editor = useRef<BlocklyEditorHandle>(null);
  const stageFrame = useRef<HTMLDivElement>(null);
  const boopButton = useRef<HTMLButtonElement>(null);
  const [initialState] = useState<WorkspaceState>(
    () => (progress.programs[FREE_KEY] as WorkspaceState | undefined) ?? programToState([]),
  );
  const state = useRef<WorkspaceState>(initialState);
  const [program, setProgram] = useState<Program>(() => stateToProgram(initialState));
  const [scrubbing, setScrubbing] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);
  const [drawn, setDrawn] = useState(0);
  const [status, setStatus] = useState('');
  const [secret, setSecret] = useState<Game['secrets'][number] | null>(null);
  const [pythonOpen, setPythonOpen] = useState(false);
  const [python, setPython] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [ideasOpen, setIdeasOpen] = useState(false);
  // Live-skugga: vägen programmet kommer att rita, uppdateras medan eleven bygger.
  const [preview, setPreview] = useState<DrawnSegment[]>(() => previewOf(initialState, free.start));
  const previewTimer = useRef<number | undefined>(undefined);
  const found = useRef(progress.secrets);
  found.current = progress.secrets;

  useEffect(() => {
    document.title = `${free.title} – ${game.title} – Sigge`;
    return () => {
      window.clearTimeout(saveTimer.current);
      window.clearTimeout(previewTimer.current);
    };
  }, [free.title, game.title]);

  const onChange = (s: WorkspaceState) => {
    state.current = s;
    setProgram(stateToProgram(s));
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => update((p) => ({ ...p, programs: { ...p.programs, [FREE_KEY]: s } })), 400);
    window.clearTimeout(previewTimer.current);
    previewTimer.current = window.setTimeout(() => setPreview(previewOf(s, free.start)), 120);
  };

  const finished = (result: RunResult) => {
    setDrawn(result.segments.length);
    if (result.truncated) {
      setStatus('Programmet blev väldigt långt, så Sigge stannade. Prova färre upprepningar.');
      stage.current?.setMood('thinking');
      return;
    }
    if (result.segments.length === 0) {
      setStatus('Sigge ritade inget den här gången. Lägg till ”gå fram”.');
      return;
    }
    const n = result.segments.length;
    setStatus(`Sigge ritade ${n} ${n === 1 ? 'linje' : 'linjer'}. Snyggt!`);

    const newSecret = game.secrets.find((s) => !found.current.includes(s.id) && secretFound(s.rule, result));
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
    getProgram: () => stateToProgram(state.current),
    start: free.start,
    onStart: () => {
      setStatus('');
      setSecret(null);
    },
    onFinished: finished,
  });

  const showPicture = () => {
    const url = stage.current?.snapshot();
    if (!url) return;
    sound.pop();
    setImage(url);
  };

  const extras = (
    <>
            <section className="hints" >
              <h2 className="small-heading">
                Hemliga märken: {progress.secrets.length} av {game.secrets.length}
              </h2>
              <ul className="secret-list">
                {game.secrets.map((s) => {
                  const got = progress.secrets.includes(s.id);
                  return (
                    <li key={s.id} className={got ? 'got' : ''}>
                      <span className="secret-icon" aria-hidden="true">{got ? s.icon : '?'}</span>
                      <span>{got ? <strong>{s.name}</strong> : s.teaser}</span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="hints" >
              <h2 className="small-heading">Idéer att testa</h2>
              <ul className="idea-list">
                {free.ideas.map((idea, i) => <li key={i}>{idea}</li>)}
              </ul>
            </section>
    </>
  );

  return (
    <GameShell game={game} progress={progress} update={update} currentIndex={-1}>
      <div className="level">
        <section className="task" aria-labelledby="free-title">
          <p className="level-meta">Fritt läge</p>
          <h1 id="free-title" tabIndex={-1}>
            {free.title} <span aria-hidden="true">🎨</span>
          </h1>
          <p className="task-text">
            {free.task} <SpeakButton text={free.task} what="uppgiften" primary />
          </p>
        </section>
        <div className="workarea">
          <div className="stage-col">
            <div className="stage-frame" ref={stageFrame}>
              <Stage
                ref={stage}
                width={game.stage_size.width}
                height={game.stage_size.height}
                start={free.start}
                target={NO_TARGET}
                effects={settings.effects}
                speed={SPEED_FACTOR[settings.speed]}
                hat={progress.hat}
                preview={preview}
                lights={progress.completed.length}
                label={`Ritytan i fritt läge. ${game.character.description}`}
              />
            </div>
            <TimeTravel stage={stage} editor={editor} program={program} start={free.start} hidden={player.running} scrubbing={scrubbing} />
            <PlayControls
              running={player.running}
              stepping={player.stepping}
              stepInfo={player.stepInfo}
              boopButton={boopButton}
              onBoop={player.boop}
              onStep={player.step}
            >
              <button type="button" className="button" onClick={showPicture} disabled={drawn === 0 || player.running}>
                Spara bild
              </button>
              <button
                type="button"
                className="button ghost"
                onClick={() => {
                  setPython(toPython(stateToProgram(state.current)));
                  setPythonOpen(true);
                }}
              >
                Visa som text
              </button>
              <button type="button" className="button mobile-only" onClick={() => setIdeasOpen(true)}>
                <span aria-hidden="true">💡</span> Idéer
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

            <div className="desktop-only extras">{extras}</div>
          </div>
          <div className="blocks-col">
            <PuzzleEditor
              ref={editor}
              toolbox={free.toolbox}
              initialState={initialState}
              onChange={onChange}
              onScrub={setScrubbing}
              label="Ditt program. Tryck på en bit i lådan för att lägga till den, eller dra den dit du vill."
            />
          </div>
        </div>
      </div>
      <PythonDialog open={pythonOpen} code={python} onClose={() => setPythonOpen(false)} />
      <ImageDialog open={image !== null} url={image} onClose={() => setImage(null)} />
      <Modal open={ideasOpen} onClose={() => setIdeasOpen(false)} labelledBy="ideas-modal-title" className="hints-modal">
        <h2 id="ideas-modal-title" className="visually-hidden">Idéer och hemliga märken</h2>
        {extras}
        <div className="dialog-actions">
          <button type="button" className="button primary" onClick={() => setIdeasOpen(false)}>
            Tillbaka till koden
          </button>
        </div>
      </Modal>
    </GameShell>
  );
}

/** Segmenten programmet ritar – för den streckade skuggan. Kör aldrig elevkod, bara vår tolk. */
function previewOf(state: WorkspaceState, start: StartPosition): DrawnSegment[] {
  try {
    return run(stateToProgram(state), start, 2000).segments;
  } catch {
    return [];
  }
}
