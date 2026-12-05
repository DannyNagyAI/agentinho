import { useEffect, useRef } from 'react';
import type { Game } from '../content/types';
import { href } from '../router';
import { BadgeShelf } from './BadgeMedal';

interface Props {
  open: boolean;
  game: Game;
  completed: string[];
  bonus: string[];
  onClose: () => void;
}

export function FinishDialog({ open, game, completed, bonus, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const stars = bonus.length;
  // Första nivån är en snabb startvinst utan extrautmaning.
  const possible = game.levels.filter((l) => l.bonus).length;
  return (
    <dialog ref={ref} className="finish-dialog" aria-labelledby="finish-title" onClose={onClose}>
      <p className="finish-trophy" aria-hidden="true">🏆</p>
      <h2 id="finish-title">{game.finish.title}</h2>
      <p>{game.finish.text}</p>
      <BadgeShelf
        items={game.levels.map((l) => ({ id: l.id, badge: l.badge, earned: completed.includes(l.id), star: bonus.includes(l.id) }))}
      />
      <p className="muted">
        {stars >= possible
          ? `Alla ${stars} guldstjärnor! Du är en legend.`
          : `Guldstjärnor: ${stars} av ${possible}. Extrautmaningarna finns kvar på varje nivå om du vill jaga fler.`}
      </p>
      <div className="dialog-actions">
        {game.freeDraw && (
          <a className="button primary" href={href(`/spel/${game.id}/fritt`)} onClick={onClose}>
            {game.freeDraw.title}
          </a>
        )}
        <a className="button" href={href(`/spel/${game.id}/diplom`)} onClick={onClose}>
          Mitt diplom
        </a>
        <form method="dialog">
          <button className="button ghost" type="submit">Stäng</button>
        </form>
      </div>
    </dialog>
  );
}
