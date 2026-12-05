import { SpeakButton } from '../fun/SpeakButton';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Game, Level } from '../content/types';
import type { BlocklyEditorHandle } from '../blockly/BlocklyEditor';
import { PuzzleEditor } from '../puzzle/PuzzleEditor';
import { programToState, stateToProgram } from '../blockly/generator';
import type { ToolboxBlock, WorkspaceState } from '../blockly/types';
import { bonusAchieved } from '../engine/bonus';
import { check, uncoveredParts, type CheckResult } from '../engine/checker';
import { segLength, type Segment } from '../engine/geometry';
import { run, type RunResult } from '../engine/interpreter';
import { countBlocks, type Program } from '../engine/commands';
import { toPython } from '../engine/python';
import { confettiFrom, fireworks } from '../fun/confetti';
import { getSettings, SPEED_FACTOR, useSettings } from '../fun/settings';
import { sound } from '../fun/sound';
import { load, loadProgress, save, saveProgress, type GameProgress } from '../lib/storage';
import { href, navigate } from '../router';
import { getRoleModel } from '../content/loader';
import { RoleAvatar } from '../pages/RoleModelsPage';
import { BadgeMedal } from './BadgeMedal';
import { FinishDialog } from './FinishDialog';
import { GameShell, IntroOpenContext } from './GameShell';
import { Coach } from './Coach';
import { ConfirmDialog } from './ConfirmDialog';
import { PlayControls } from './PlayControls';
import { usePlayer } from './usePlayer';
import { HintPanel } from './HintPanel';
import { Modal } from '../lib/Modal';
import { PythonDialog } from './PythonDialog';
import { Stage, type StageHandle } from './Stage';
import { TimeTravel } from './TimeTravel';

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

export function useGameProgress(gameId: string) {
  const [progress, setProgress] = useState<GameProgress>(() => loadProgress(gameId));
  const update = useCallback(
    (fn: (p: GameProgress) => GameProgress) => {
      setProgress((p) => {
        const next = fn(p);
        saveProgress(gameId, next);
        return next;
      });
    },
    [gameId],
  );
  return [progress, update] as const;
}

export function GamePage({ game, levelNumber }: Props) {
  const [progress, update] = useGameProgress(game.id);
  const [finishOpen, setFinishOpen] = useState(false);
  const index = initialIndex(game, progress, levelNumber);
  const level = game.levels[index];

  useEffect(() => {
    document.title = `${level.title} – ${game.title} – Sigge`;
    if (progress.current !== level.id) update((p) => ({ ...p, current: level.id }));
  }, [level.id, level.title, game.title, progress.current, update]);

  const goTo = (i: number) => navigate(`/spel/${game.id}/${i + 1}`);

  const complete = (bonusOk: boolean) => {
    const completed = progress.completed.includes(level.id) ? progress.completed : [...progress.completed, level.id];
    const allDone = game.levels.every((l) => completed.includes(l.id));
    const showFinish = allDone && !progress.finished;
    update((p) => ({
      ...p,
      completed: p.completed.includes(level.id) ? p.completed : [...p.completed, level.id],
      bonus: bonusOk && !p.bonus.includes(level.id) ? [...p.bonus, level.id] : p.bonus,
      finished: p.finished || allDone,
    }));
    if (showFinish) {
      window.setTimeout(() => {
        fireworks();
        sound.fanfare();
        setFinishOpen(true);
      }, 1300);
    }
  };

  return (
    <GameShell game={game} progress={progress} update={update} currentIndex={index}>
      <LevelView
        key={level.id}
        game={game}
        level={level}
        index={index}
        wasCompleted={progress.completed.includes(level.id)}
        hadStar={progress.bonus.includes(level.id)}
        allDone={!!progress.finished}
        savedState={progress.programs[level.id] as WorkspaceState | undefined}
        onSave={(state) => update((p) => ({ ...p, programs: { ...p.programs, [level.id]: state } }))}
        onComplete={complete}
        onNext={index < game.levels.length - 1 ? () => goTo(index + 1) : undefined}
        onShowFinish={() => setFinishOpen(true)}
        hat={progress.hat}
        lights={progress.completed.length}
      />
      <FinishDialog
        open={finishOpen}
        game={game}
        completed={progress.completed}
        bonus={progress.bonus}
        onClose={() => setFinishOpen(false)}
      />
    </GameShell>
  );
}

interface LevelProps {
  game: Game;
  level: Level;
  index: number;
  wasCompleted: boolean;
  hadStar: boolean;
  allDone: boolean;
  savedState?: WorkspaceState;
  onSave: (s: WorkspaceState) => void;
  onComplete: (bonusOk: boolean) => void;
  onNext?: () => void;
  onShowFinish: () => void;
  hat?: string;
  /** Antal märken – lika många fjäll på Sigges skal blir guld. */
  lights?: number;
}

interface Feedback {
  result: CheckResult;
  title: string;
  text: string;
  newBadge?: boolean;
  bonusOk?: boolean;
  newStar?: boolean;
  /** Förklaring till färgerna på ritytan. */
  legend?: string;
  /** Hur stor del av målfiguren som redan är ritad (0–1), när bara något saknas. */
  progress?: number;
  /** Rätt figur men fel bitar: visa den här biten i lådan. */
  showPiece?: ToolboxBlock;
}

/** Visa en bit i lådan: svep fram den och låt den gunga en stund. */
function revealTrayPiece(op: ToolboxBlock) {
  const el = document.querySelector<HTMLElement>(`.tray-piece[data-op="${op}"]`);
  if (!el) return;
  el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  el.classList.remove('pulse-hint');
  void el.offsetWidth;
  el.classList.add('pulse-hint');
  window.setTimeout(() => el.classList.remove('pulse-hint'), 2600);
  el.focus({ preventScroll: true });
}

/** Behöver eleven ändra något tal (inte bara standardvärdena 100, 90° och 4 varv)? */
function needsNewValues(program: Program): boolean {
  return program.some((c) =>
    c.op === 'forward' ? c.n !== 100 : c.op === 'turn' ? c.deg !== 90 : c.op === 'repeat' ? c.n !== 4 || needsNewValues(c.body) : false,
  );
}

const totalLength = (segs: Segment[]) => segs.reduce((sum, s) => sum + segLength(s), 0);

function fill(text: string, game: Game, r: CheckResult): string {
  return text
    .replace('{op}', r.op ? (game.blockNames[r.op] ?? r.op) : '')
    .replace('{sides}', r.sides !== undefined ? String(r.sides) : '');
}

function pick<T>(list: T[], i: number): T {
  return list[((i % list.length) + list.length) % list.length];
}

function LevelView(props: LevelProps) {
  const { game, level, index, wasCompleted, hadStar, allDone, savedState, onSave, onComplete, onNext, onShowFinish, hat, lights } = props;
  const settings = useSettings();
  const stage = useRef<StageHandle>(null);
  const stageFrame = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const editor = useRef<BlocklyEditorHandle>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [initialState, setInitialState] = useState<WorkspaceState>(() => savedState ?? programToState(level.startProgram));
  const state = useRef<WorkspaceState>(initialState);
  // Programmet som data, för tidsresan och för att rita om direkt när eleven drar i ett tal.
  const [program, setProgram] = useState<Program>(() => stateToProgram(initialState));
  const [scrubbing, setScrubbing] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);
  const boopButton = useRef<HTMLButtonElement>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [fails, setFails] = useState(0);
  const [wins, setWins] = useState(0);
  const [praise, setPraise] = useState<string | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [pythonOpen, setPythonOpen] = useState(false);
  const [python, setPython] = useState('');
  const done = useRef({ wasCompleted, hadStar });
  done.current = { wasCompleted, hadStar };

  const target = useMemo(() => run(level.target, level.start).segments, [level]);
  // Bitar som är nya jämfört med förra nivån (och bitar nivån kräver) ska synas först i lådan.
  const newPieces = useMemo(() => {
    const prev = index > 0 ? game.levels[index - 1].toolbox : level.toolbox;
    const must = (level.check.mustUse ?? []) as string[];
    return level.toolbox.filter((t) => !prev.includes(t) || must.includes(t));
  }, [game, index, level]);
  const roleModel = getRoleModel(level.roleModel);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);
  useEffect(() => {
    if (feedback?.result.ok) nextButton.current?.focus({ preventScroll: true });
    // På större skärmar kan svaret hamna under kanten – glid dit så att det syns.
    if (feedback && window.innerWidth > 640) {
      const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => document.querySelector('.feedback')?.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' }));
    }
    if (feedback?.newBadge) {
      const t = window.setTimeout(flyMedalToDots, 900);
      return () => window.clearTimeout(t);
    }
  }, [feedback]);

  // Guidad start: bara på första nivån, första gången, när introduktionen är stängd.
  const introOpen = useContext(IntroOpenContext);
  const coachKey = `coachDone.${game.id}`;
  const [coachDone, setCoachDone] = useState(() => wasCompleted || index !== 0 || !game.coach || load<boolean>(coachKey, false));
  const [blockCount, setBlockCount] = useState(() => countBlocks(stateToProgram(initialState)));
  const endCoach = () => {
    setCoachDone(true);
    save(coachKey, true);
  };

  const onChange = (s: WorkspaceState) => {
    state.current = s;
    setProgram(stateToProgram(s));
    if (!coachDone) setBlockCount(countBlocks(stateToProgram(s)));
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => onSave(s), 400);
  };

  const finished = (result: RunResult, program: Program) => {
    if (!coachDone) endCoach();
    const r = check(level.check, result, program, target);
    if (r.ok) {
      const bonusOk = !!level.bonus && bonusAchieved(level.bonus, program, r);
      const newBadge = !done.current.wasCompleted;
      const newStar = bonusOk && !done.current.hadStar;
      onComplete(bonusOk);
      stage.current?.celebrate(newStar || newBadge);
      confettiFrom(stageFrame.current, { count: newBadge ? 140 : 70 });
      if (newStar) window.setTimeout(() => confettiFrom(stageFrame.current, { gold: true, stars: true, count: 60, spread: 180, power: 600 }), 450);
      sound.success();
      if (newBadge || newStar) sound.sparkle();
      setWins((w) => w + 1);
      if (settings.effects && game.praise?.length) {
        setPraise(pick(game.praise, wins + index));
        window.setTimeout(() => setPraise(null), 1700);
      }
      setFeedback({
        result: r,
        title: `Klart! ${pick(game.cheers, wins + index)}`,
        text: fill(level.success, game, r),
        newBadge,
        bonusOk,
        newStar,
      });
    } else {
      stage.current?.setMood('thinking');
      sound.hmm();
      setFails((f) => f + 1);
      // Visa på ritytan var det skiljer sig – mycket tydligare än text, särskilt för yngre elever.
      let legend = '';
      let progress: number | undefined;
      if (level.check.mode === 'match' && (r.code === 'missing' || r.code === 'extra' || r.code === 'missingAndExtra')) {
        const drawn = result.segments;
        const missing = uncoveredParts(target, drawn);
        const extra = uncoveredParts(drawn, target);
        stage.current?.showDiff(missing, extra);
        // Bara något saknas: visa hur långt eleven har kommit. Framsteg peppar mer än "fel".
        if (r.code === 'missing' && extra.length === 0) {
          const all = totalLength(target);
          if (all > 0) progress = Math.max(0, Math.min(0.99, 1 - totalLength(missing) / all));
        }
        if (game.diffLegend) {
          legend = [missing.length ? game.diffLegend.missing : '', extra.length ? game.diffLegend.extra : ''].filter(Boolean).join(' ');
        }
      }
      setFeedback({
        result: r,
        title:
          r.code === 'mustUse' ? 'Rätt figur! 🎉' : progress !== undefined && progress < 0.6 ? 'Bra start!' : pick(game.tryAgainTitles, fails),
        text: fill(game.feedback[r.code], game, r),
        legend,
        progress,
        showPiece: r.code === 'mustUse' && r.op && level.toolbox.includes(r.op as ToolboxBlock) ? (r.op as ToolboxBlock) : undefined,
      });
      if (r.code === 'mustUse' && r.op && level.toolbox.includes(r.op as ToolboxBlock)) {
        const op = r.op as ToolboxBlock;
        window.setTimeout(() => revealTrayPiece(op), 400);
      }
    }
  };

  const player = usePlayer({
    stage,
    editor,
    boopButton,
    getProgram: () => stateToProgram(state.current),
    start: level.start,
    onStart: () => setFeedback(null),
    onFinished: finished,
  });
  const running = player.running;

  const startOver = () => {
    setConfirmOpen(false);
    stage.current?.reset();
    setFeedback(null);
    const fresh = programToState(level.startProgram);
    state.current = fresh;
    setProgram(stateToProgram(fresh));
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
        <h1 id="level-title" tabIndex={-1}>
          {level.title}
          {wasCompleted && level.badge && (
            <span className="title-badge" title={`Märket ${level.badge.name}`}>
              <span aria-hidden="true">{level.badge.icon}</span>
              <span className="visually-hidden"> – klar, märket {level.badge.name}</span>
            </span>
          )}
        </h1>
        <p className="task-text">
          {level.task} <SpeakButton text={`${level.title}. ${level.task}`} what="uppgiften" primary auto />
        </p>
        {wasCompleted && level.bonus && !feedback?.result.ok && (
          <p className={`bonus-note${hadStar ? ' got' : ''}`}>
            <span aria-hidden="true">{hadStar ? '★' : '☆'}</span>{' '}
            <strong>Extrautmaning{hadStar ? ' – klarad!' : ' (frivillig)'}:</strong> {level.bonus.text}
          </p>
        )}
      </section>

      <div className="workarea">
        <div className="stage-col">
          <div className="stage-frame" ref={stageFrame}>
            {praise && (
              <div className="praise" key={wins} aria-hidden="true">
                {praise}
              </div>
            )}
            <Stage
              ref={stage}
              width={game.stage_size.width}
              height={game.stage_size.height}
              start={level.start}
              target={target}
              effects={settings.effects}
              speed={SPEED_FACTOR[settings.speed]}
              hat={hat}
              lights={lights}
              label={`Ritytan. ${game.character.description} Målfiguren visas svagt i bakgrunden.`}
            />
          </div>
          <TimeTravel stage={stage} editor={editor} program={program} start={level.start} hidden={player.running || index < 2} scrubbing={scrubbing} />
          {level.targetLabel && <p className="target-label">{level.targetLabel}</p>}

          <PlayControls
            running={player.running}
            stepping={player.stepping}
            stepInfo={player.stepInfo}
            boopButton={boopButton}
            onBoop={player.boop}
            onStep={player.step}
            showStep={index >= 2}
          >
            <button type="button" className="button show-text" onClick={showPython}>
              Visa som text
            </button>
            <button type="button" className="button ghost" onClick={() => setConfirmOpen(true)} disabled={running}>
              <span aria-hidden="true" className="btn-icon">↺</span> <span className="btn-text">Börja om</span>
            </button>
            <button type="button" className="button mobile-only" onClick={() => setHintsOpen(true)}>
              <span aria-hidden="true" className="btn-icon">💡</span> <span className="btn-text">Ledtråd</span>
            </button>
          </PlayControls>

          <div className="feedback-region" aria-live="polite" role="status">
            {feedback && (
              <div className={`feedback ${feedback.result.ok ? 'ok' : 'try'}${settings.effects ? ' pop' : ''}`}>
                <button type="button" className="sheet-close mobile-only" onClick={() => setFeedback(null)} aria-label="Stäng">
                  ✕
                </button>
                <p className="feedback-title">
                  {feedback.title}{' '}
                  <SpeakButton text={`${feedback.title}${/[.!?]$/.test(feedback.title) ? '' : '.'} ${feedback.text} ${feedback.legend ?? ''}`} what="svaret" auto />
                </p>
                {feedback.progress !== undefined && (
                  <div className="progress-meter">
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-label="Så mycket av figuren är klart"
                      aria-valuenow={Math.round(feedback.progress * 100)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span style={{ width: `${Math.round(feedback.progress * 100)}%` }} />
                    </div>
                    <strong>{Math.round(feedback.progress * 100)} % klart</strong>
                  </div>
                )}
                <p>{feedback.text}</p>
                {feedback.legend && (
                  <p className="diff-legend">
                    <span className="swatch missing" aria-hidden="true" /> {feedback.legend}
                  </p>
                )}

                {feedback.result.ok && feedback.newBadge && level.badge && (
                  <div className="new-badge">
                    <BadgeMedal badge={level.badge} earned isNew size="large" star={feedback.bonusOk} />
                    <p>
                      <strong>Nytt märke!</strong> Du fick märket {level.badge.name}.
                    </p>
                  </div>
                )}
                {feedback.result.ok &&
                  (onNext ? (
                    <button ref={nextButton} type="button" className="button primary sheet-go" onClick={onNext}>
                      Nästa nivå →
                    </button>
                  ) : (
                    isLast &&
                    allDone && (
                      <button ref={nextButton} type="button" className="button primary sheet-go" onClick={onShowFinish}>
                        Se alla dina märken 🏆
                      </button>
                    )
                  ))}
                {feedback.result.ok && roleModel && (
                  <a className="did-you-know" href={href(`/forebilder/${roleModel.id}`)}>
                    <RoleAvatar person={roleModel} size={48} />
                    <span>
                      <small>Visste du?</small>
                      {roleModel.name}: {roleModel.headline.charAt(0).toLowerCase() + roleModel.headline.slice(1)}. <strong>Läs mer →</strong>
                    </span>
                  </a>
                )}

                {feedback.result.ok && level.bonus && (
                  <p className={`bonus-note${feedback.bonusOk ? ' got' : ''}`}>
                    <span aria-hidden="true">{feedback.bonusOk ? '★' : '☆'}</span>{' '}
                    {feedback.bonusOk ? (
                      <>
                        <strong>{feedback.newStar ? 'Guldstjärna! ' : ''}Extrautmaningen klarad:</strong> {level.bonus.text}
                      </>
                    ) : (
                      <>
                        <strong>Vill du ha en guldstjärna? Extrautmaning (frivillig):</strong> {level.bonus.text}
                      </>
                    )}
                  </p>
                )}

                {!feedback.result.ok && fails >= 2 && hintsShown < level.hints.length && (
                  <p className="muted">Kört fast? Tryck på 💡 Ledtråd.</p>
                )}
                {feedback.showPiece ? (
                  <button
                    type="button"
                    className="button primary sheet-go"
                    onClick={() => {
                      const op = feedback.showPiece!;
                      setFeedback(null);
                      window.setTimeout(() => revealTrayPiece(op), 50);
                    }}
                  >
                    Visa biten ”{game.blockNames[feedback.showPiece] ?? feedback.showPiece}” 👇
                  </button>
                ) : (
                  !feedback.result.ok && (
                    <button type="button" className="button primary sheet-go mobile-only" onClick={() => setFeedback(null)}>
                      Fortsätt bygga 👍
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          <div className="desktop-only">
            <HintPanel hints={level.hints} shown={hintsShown} onShowNext={() => setHintsShown((n) => n + 1)} />
          </div>
        </div>

        <div className="blocks-col">
          <PuzzleEditor
            ref={editor}
            key={editorKey}
            toolbox={level.toolbox}
            initialState={initialState}
            onChange={onChange}
            label="Ditt program. Tryck på en bit i lådan för att lägga till den, eller dra den dit du vill."
            valueHint={needsNewValues(level.target)}
            newPieces={newPieces}
            onScrub={setScrubbing}
          />
        </div>
      </div>

      {!coachDone && !introOpen && !running && game.coach && (
        <Coach
          target={blockCount === 0 ? firstToolboxBlock : () => boopButton.current}
          text={blockCount === 0 ? game.coach.block : game.coach.boop}
          onSkip={endCoach}
        />
      )}
      <PythonDialog open={pythonOpen} code={python} onClose={() => setPythonOpen(false)} />
      <Modal open={hintsOpen} onClose={() => setHintsOpen(false)} labelledBy="hints-modal-title" className="hints-modal">
        <HintPanel headingId="hints-modal-title" hints={level.hints} shown={hintsShown} onShowNext={() => setHintsShown((n) => n + 1)} />
        <div className="dialog-actions">
          <button type="button" className="button primary" onClick={() => setHintsOpen(false)}>
            Tillbaka till koden
          </button>
        </div>
      </Modal>
      <ConfirmDialog
        open={confirmOpen}
        title="Börja om?"
        text="Dina bitar på den här nivån tas bort och du börjar från början. Märken och stjärnor du redan har finns kvar."
        confirmLabel="Ja, börja om"
        onConfirm={startOver}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

/** Översta blocket i blocklistan (DOM-ordningen ändras när block väljs, så vi sorterar på position). */
function firstToolboxBlock(): Element | null {
  const blocks = Array.from(document.querySelectorAll('.tray-piece'));
  let best: Element | null = null;
  let bestKey = Infinity;
  for (const b of blocks) {
    const r = b.getBoundingClientRect();
    const key = r.top * 10000 + r.left;
    if (r.width > 0 && key < bestKey) {
      best = b;
      bestKey = key;
    }
  }
  return best;
}

/** Det nya märket flyger upp till nivåns prick i huvudet – man ser var belöningen hamnar. */
function flyMedalToDots() {
  const from = document.querySelector('.new-badge .medal');
  const dot = document.querySelector('.dot-button.current');
  if (!from || !dot || !getSettings().effects) return;
  let reduce = false;
  try {
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    /* ignorera */
  }
  const a = from.getBoundingClientRect();
  const b = dot.getBoundingClientRect();
  if (b.width === 0 || reduce || typeof (from as HTMLElement).animate !== 'function') {
    dot.classList.add('got-it');
    window.setTimeout(() => dot.classList.remove('got-it'), 800);
    return;
  }
  const clone = from.cloneNode(true) as HTMLElement;
  clone.setAttribute('aria-hidden', 'true');
  Object.assign(clone.style, {
    position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`,
    margin: '0', zIndex: '60', pointerEvents: 'none',
  });
  document.body.appendChild(clone);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = clone.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(0.8) rotate(-12deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.25) rotate(8deg)`, opacity: 0.6 },
    ],
    { duration: 850, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
  );
  anim.onfinish = () => {
    clone.remove();
    dot.classList.add('got-it');
    sound.pop();
    confettiFrom(dot, { count: 18, spread: 180, power: 320, stars: true, gold: true });
    window.setTimeout(() => dot.classList.remove('got-it'), 800);
  };
}
