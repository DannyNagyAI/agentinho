import { createContext, useState, type ReactNode } from 'react';
import type { Game } from '../content/types';
import { load, save, type GameProgress } from '../lib/storage';
import { navigate } from '../router';
import { GameHeader } from './GameHeader';
import { WardrobeDialog } from './WardrobeDialog';
import { WelcomeDialog } from './WelcomeDialog';

interface Props {
  game: Game;
  progress: GameProgress;
  update: (fn: (p: GameProgress) => GameProgress) => void;
  currentIndex: number;
  children: ReactNode;
}

/** Är introduktionen öppen? Den guidade starten väntar tills den är stängd. */
export const IntroOpenContext = createContext(false);

/** Ramen runt spelet: huvud, introduktion första gången och garderob. */
export function GameShell({ game, progress, update, currentIndex, children }: Props) {
  const introKey = `introSeen.${game.id}`;
  const [helpOpen, setHelpOpen] = useState(() => !load<boolean>(introKey, false) && progress.completed.length === 0);
  // Första gången: bara en kort hälsning – resten visar den guidade starten.
  const [firstVisit, setFirstVisit] = useState(helpOpen);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);

  return (
    <div className="game-page">
      <GameHeader
        game={game}
        currentIndex={currentIndex}
        progress={progress}
        onSelect={(i) => navigate(`/spel/${game.id}/${i + 1}`)}
        onHelp={() => setHelpOpen(true)}
        onWardrobe={() => setWardrobeOpen(true)}
      />
      <IntroOpenContext.Provider value={helpOpen}>{children}</IntroOpenContext.Provider>
      <WelcomeDialog
        open={helpOpen}
        game={game}
        firstTime={firstVisit}
        onClose={() => {
          setHelpOpen(false);
          setFirstVisit(false);
          save(introKey, true);
        }}
      />
      <WardrobeDialog
        open={wardrobeOpen}
        game={game}
        badges={progress.completed.length}
        hat={progress.hat}
        onPick={(hat) => update((p) => ({ ...p, hat }))}
        onClose={() => setWardrobeOpen(false)}
      />
    </div>
  );
}
