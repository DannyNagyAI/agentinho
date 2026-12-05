import type { Game } from '../content/types';
import { FunToggles } from '../fun/FunToggles';
import type { GameProgress } from '../lib/storage';
import { href } from '../router';
import { Logo } from '../pages/Logo';
import { ProgressDots } from './ProgressDots';

interface Props {
  game: Game;
  currentIndex: number;
  progress: GameProgress;
  onSelect: (i: number) => void;
  onHelp: () => void;
  onWardrobe: () => void;
}

/** Samma huvud på varje nivå: logga, prickar, hjälp, garderob, ljud/effekter, byt spel. */
export function GameHeader({ game, currentIndex, progress, onSelect, onHelp, onWardrobe }: Props) {
  return (
    <header className="game-header">
      <Logo />
      <p className="game-name">{game.title}</p>
      <ProgressDots
        levels={game.levels}
        currentIndex={currentIndex}
        completed={progress.completed}
        bonus={progress.bonus}
        onSelect={onSelect}
        freeHref={game.freeDraw ? href(`/spel/${game.id}/fritt`) : undefined}
        freeCurrent={currentIndex === -1}
        labHref={game.angleLab ? href(`/spel/${game.id}/vinkellabbet`) : undefined}
        labCurrent={currentIndex === -2}
      />
      <div className="header-tools">
        <button type="button" className="toggle icon help-button" onClick={onHelp} title="Hjälp: så funkar det">
          <span aria-hidden="true">❓</span>
          <span className="visually-hidden">Hjälp</span>
        </button>
        <a className="toggle icon badges-link" href={href(`/spel/${game.id}/marken`)} title="Mina märken">
          <span aria-hidden="true">🏅</span>
          <span className="visually-hidden">Mina märken</span>
          {progress.completed.length > 0 && <span className="badge-count" aria-hidden="true">{progress.completed.length}</span>}
        </a>
        <button type="button" className="toggle icon" onClick={onWardrobe} title="Sigges garderob">
          <span aria-hidden="true">👒</span>
          <span className="visually-hidden">Sigges garderob</span>
        </button>
        <FunToggles />
      </div>
      <a className="button ghost header-link" href={href('/')}>Byt spel</a>
    </header>
  );
}
