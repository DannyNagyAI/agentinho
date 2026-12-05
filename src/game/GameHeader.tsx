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
}

/** Samma huvud på varje nivå: logga, prickar, ljud/effekter, byt spel. */
export function GameHeader({ game, currentIndex, progress, onSelect }: Props) {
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
      />
      <FunToggles />
      <a className="button ghost header-link" href={href('/')}>Byt spel</a>
    </header>
  );
}
