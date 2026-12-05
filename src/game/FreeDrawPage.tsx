import { useEffect, useRef, useState } from 'react';
import type { Game } from '../content/types';
import { BlocklyEditor } from '../blockly/BlocklyEditor';
import { programToState, stateToProgram } from '../blockly/generator';
import type { WorkspaceState } from '../blockly/types';
import { run } from '../engine/interpreter';
import { toPython } from '../engine/python';
import { confettiFrom } from '../fun/confetti';
import { useSettings } from '../fun/settings';
import { sound } from '../fun/sound';
import { navigate } from '../router';
import { bounce, useGameProgress } from './GamePage';
import { GameHeader } from './GameHeader';
import { PythonDialog } from './PythonDialog';
import { Stage, type StageHandle } from './Stage';

const FREE_KEY = 'fritt';
const NO_TARGET: never[] = [];

/** Fritt läge: inget facit, bara att bygga och rita. Bilden kan sparas som PNG. */
export function FreeDrawPage({ game }: { game: Game }) {
  const free = game.freeDraw!;
  const settings = useSettings();
  const [progress, update] = useGameProgress(game.id);
  const stage = useRef<StageHandle>(null);
  const stageFrame = useRef<HTMLDivElement>(null);
  const boopButton = useRef<HTMLButtonElement>(null);
  const [initialState] = useState<WorkspaceState>(
    () => (progress.programs[FREE_KEY] as WorkspaceState | undefined) ?? programToState([]),
  );
  const state = useRef<WorkspaceState>(initialState);
  const saveTimer = useRef<number | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [drawn, setDrawn] = useState(0);
  const [status, setStatus] = useState('');
  const [pythonOpen, setPythonOpen] = useState(false);
  const [python, setPython] = useState('');

  useEffect(() => {
    document.title = `${free.title} – ${game.title} – bygga.`;
    return () => window.clearTimeout(saveTimer.current);
  }, [free.title, game.title]);

  const onChange = (s: WorkspaceState) => {
    state.current = s;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => update((p) => ({ ...p, programs: { ...p.programs, [FREE_KEY]: s } })), 400);
  };

  const boop = () => {
    if (running) {
      stage.current?.stop();
      setRunning(false);
      return;
    }
    sound.boop();
    bounce(boopButton.current, settings.effects);
    const result = run(stateToProgram(state.current), free.start);
    setRunning(true);
    setStatus('');
    stage.current?.play(result, () => {
      setRunning(false);
      setDrawn(result.segments.length);
      if (result.truncated) {
        setStatus('Programmet blev väldigt långt, så Dutt stannade. Prova färre upprepningar.');
        stage.current?.setMood('thinking');
      } else if (result.segments.length > 0) {
        setStatus(`Dutt ritade ${result.segments.length} ${result.segments.length === 1 ? 'linje' : 'linjer'}. Snyggt!`);
        stage.current?.celebrate(result.segments.length > 20);
        confettiFrom(stageFrame.current, { count: 50 });
        sound.success();
      } else {
        setStatus('Dutt ritade inget den här gången. Lägg till ”gå fram”.');
      }
    });
  };

  const savePicture = () => {
    const url = stage.current?.snapshot();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'min-bild-bygga.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    sound.pop();
    setStatus('Bilden är sparad som min-bild-bygga.png.');
  };

  return (
    <div className="game-page">
      <GameHeader game={game} currentIndex={-1} progress={progress} onSelect={(i) => navigate(`/spel/${game.id}/${i + 1}`)} />
      <div className="level">
        <section className="task" aria-labelledby="free-title">
          <p className="level-meta">Fritt läge</p>
          <h1 id="free-title" tabIndex={-1}>{free.title} <span aria-hidden="true">🎨</span></h1>
          <p className="task-text">{free.task}</p>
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
                label={`Ritytan i fritt läge. ${game.character.description}`}
              />
            </div>
            <div className="controls">
              <button ref={boopButton} type="button" className={`button boop${running ? ' running' : ''}`} onClick={boop}>
                {running ? 'Stoppa' : 'Boop!'}
              </button>
              <button type="button" className="button" onClick={savePicture} disabled={drawn === 0 || running}>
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
            </div>
            <p className="free-status" role="status" aria-live="polite">{status}</p>
            <section className="hints" aria-labelledby="ideas-title">
              <h2 id="ideas-title" className="small-heading">Idéer att testa</h2>
              <ul className="idea-list">
                {free.ideas.map((idea, i) => <li key={i}>{idea}</li>)}
              </ul>
            </section>
          </div>
          <div className="blocks-col">
            <BlocklyEditor
              toolbox={free.toolbox}
              initialState={initialState}
              onChange={onChange}
              label="Blockarbetsyta. Dra block från listan till vänster och fäst dem under startblocket."
            />
          </div>
        </div>
      </div>
      <PythonDialog open={pythonOpen} code={python} onClose={() => setPythonOpen(false)} />
    </div>
  );
}
