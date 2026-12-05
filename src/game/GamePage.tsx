import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Game, Level } from '../content/types';
import { BlocklyEditor } from '../blockly/BlocklyEditor';
import { programToState, stateToProgram } from '../blockly/generator';
import type { WorkspaceState } from '../blockly/types';
import { check, type CheckResult } from '../engine/checker';
import { run } from '../engine/interpreter';
import { toPython } from '../engine/python';
import { loadProgress, saveProgress, type GameProgress } from '../lib/storage';
import { href, navigate } from '../router';
import { Logo } from '../pages/Logo';
import { ProgressDots } from './ProgressDots';
import { HintPanel } from './HintPanel';
import { PythonDialog } from './PythonDialog';
import { Stage, type StageHandle } from './Stage';

interface Props {
  game: Game;
  /** Nivånummer från adressen (1-baserat), om det finns. */
  levelNumber?: number;
}

function initialIndex(game: Game, progress: GameProgress, levelNumber?: number): number {
  if (levelNumber && levelNumber >= 1 && levelNumber <= game.levels.length) return levelNumber - 1;
  const cur = game.levels.findIndex((l) => l.id === progress.current);
  if (cur >= 0) return cur;
  const firstOpen = game.levels.findIndex((l) => !progress.completed.includes(l.id));
  return firstOpen >= 0 ? firstOpen : 0;
}

export function GamePage({ game, levelNumber }: Props) {
  const [progress, setProgress] = useState<GameProgress>(() => loadProgress(game.id));
  const index = initialIndex(game, progress, levelNumber);
  const level = game.levels[index];

  const update = useCallback(
    (fn: (p: GameProgress) => GameProgress) => {
      setProgress((p) => {
        const next = fn(p);
        saveProgress(game.id, next);
        return next;
      });
    },
    [game.id],
  );

  useEffect(() => {
    document.title = `${level.title} – ${game.title} – bygga.`;
    if (progress.current !== level.id) update((p) => ({ ...p, current: level.id }));
  }, [level.id, level.title, game.title, progress.current, update]);

  const goTo = (i: number) => navigate(`/spel/${game.id}/${i + 1}`);

  return (
    <div className="game-page">
      <header className="game-header">
        <Logo />
        <p className="game-name">{game.title}</p>
        <ProgressDots levels={game.levels} currentIndex={index} completed={progress.completed} onSelect={goTo} />
        <a className="button ghost header-link" href={href('/')}>Byt spel</a>
      </header>
      <LevelView
        key={level.id}
        game={game}
        level={level}
        index={index}
        savedState={progress.programs[level.id] as WorkspaceState | undefined}
        onSave={(state) => update((p) => ({ ...p, programs: { ...p.programs, [level.id]: state } }))}
        onComplete={() =>
          update((p) => (p.completed.includes(level.id) ? p : { ...p, completed: [...p.completed, level.id] }))
        }
        onNext={index < game.levels.length - 1 ? () => goTo(index + 1) : undefined}
      />
    </div>
  );
}

interface LevelProps {
  game: Game;
  level: Level;
  index: number;
  savedState?: WorkspaceState;
  onSave: (s: WorkspaceState) => void;
  onComplete: () => void;
  onNext?: () => void;
}

type Feedback = { result: CheckResult; text: string } | null;

function fill(text: string, game: Game, r: CheckResult): string {
  return text
    .replace('{op}', r.op ? (game.blockNames[r.op] ?? r.op) : '')
    .replace('{sides}', r.sides !== undefined ? String(r.sides) : '');
}

function LevelView({ game, level, index, savedState, onSave, onComplete, onNext }: LevelProps) {
  const stage = useRef<StageHandle>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [initialState, setInitialState] = useState<WorkspaceState>(() => savedState ?? programToState(level.startProgram));
  const state = useRef<WorkspaceState>(initialState);
  const saveTimer = useRef<number | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [fails, setFails] = useState(0);
  const [hintsShown, setHintsShown] = useState(0);
  const [pythonOpen, setPythonOpen] = useState(false);
  const [python, setPython] = useState('');

  const target = useMemo(() => run(level.target, level.start).segments, [level]);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);
  useEffect(() => {
    if (feedback?.result.ok) nextButton.current?.focus();
  }, [feedback]);

  const onChange = (s: WorkspaceState) => {
    state.current = s;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => onSave(s), 400);
  };

  const boop = () => {
    if (running) {
      stage.current?.stop();
      setRunning(false);
      setFeedback(null);
      return;
    }
    const program = stateToProgram(state.current);
    const result = run(program, level.start);
    setFeedback(null);
    setRunning(true);
    stage.current?.play(result, () => {
      setRunning(false);
      const r = check(level.check, result, program, target);
      if (r.ok) {
        onComplete();
        setFeedback({ result: r, text: fill(level.success, game, r) });
      } else {
        setFails((f) => f + 1);
        setFeedback({ result: r, text: fill(game.feedback[r.code], game, r) });
      }
    });
  };

  const startOver = () => {
    if (!window.confirm('Vill du börja om? Dina block på den här nivån tas bort.')) return;
    stage.current?.reset();
    setRunning(false);
    setFeedback(null);
    const fresh = programToState(level.startProgram);
    state.current = fresh;
    setInitialState(fresh);
    setEditorKey((k) => k + 1);
    onSave(fresh);
  };

  const showPython = () => {
    setPython(toPython(stateToProgram(state.current)));
    setPythonOpen(true);
  };

  const isLast = index === game.levels.length - 1;

  return (
    <div className="level">
      <section className="task" aria-labelledby="level-title">
        <p className="level-meta">
          Nivå {index + 1} av {game.levels.length} · {level.concept}
        </p>
        <h1 id="level-title" tabIndex={-1}>{level.title}</h1>
        <p className="task-text">{level.task}</p>
      </section>

      <div className="workarea">
        <div className="stage-col">
          <div className="stage-frame">
            <Stage
              ref={stage}
              width={game.stage_size.width}
              height={game.stage_size.height}
              start={level.start}
              target={target}
              label={`Ritytan. ${game.character.description} Målfiguren visas svagt i bakgrunden.`}
            />
          </div>
          {level.targetLabel && <p className="target-label">{level.targetLabel}</p>}

          <div className="controls">
            <button type="button" className={`button boop${running ? ' running' : ''}`} onClick={boop}>
              {running ? 'Stoppa' : 'Boop!'}
            </button>
            <button type="button" className="button" onClick={showPython}>
              Visa som text
            </button>
            <button type="button" className="button ghost" onClick={startOver}>
              Börja om
            </button>
          </div>

          <div className="feedback-region" aria-live="polite" role="status">
            {feedback && (
              <div className={`feedback ${feedback.result.ok ? 'ok' : 'try'}`}>
                <p className="feedback-title">{feedback.result.ok ? 'Klart!' : 'Inte riktigt än'}</p>
                <p>{feedback.text}</p>
                {!feedback.result.ok && fails >= 2 && hintsShown < level.hints.length && (
                  <p className="muted">Du kan ta en ledtråd längre ner om du vill.</p>
                )}
                {feedback.result.ok &&
                  (onNext ? (
                    <button ref={nextButton} type="button" className="button primary" onClick={onNext}>
                      Nästa nivå →
                    </button>
                  ) : (
                    isLast && <p><strong>Du har klarat alla nivåer i {game.title}!</strong></p>
                  ))}
              </div>
            )}
          </div>

          <HintPanel hints={level.hints} shown={hintsShown} onShowNext={() => setHintsShown((n) => n + 1)} />
        </div>

        <div className="blocks-col">
          <BlocklyEditor
            key={editorKey}
            toolbox={level.toolbox}
            initialState={initialState}
            onChange={onChange}
            label="Blockarbetsyta. Dra block från listan till vänster och fäst dem under startblocket."
          />
        </div>
      </div>

      <PythonDialog open={pythonOpen} code={python} onClose={() => setPythonOpen(false)} />
    </div>
  );
}
