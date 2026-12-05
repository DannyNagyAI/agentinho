import type { Game } from '../content/types';
import { Modal } from '../lib/Modal';
import { sound } from '../fun/sound';
import { SiggeAvatar } from './SiggeAvatar';

interface Props {
  open: boolean;
  game: Game;
  badges: number;
  hat?: string;
  onPick: (hat: string) => void;
  onClose: () => void;
}

/** Garderoben: hattar låses upp med märken. */
export function WardrobeDialog({ open, game, badges, hat = 'none', onPick, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="wardrobe-title" className="wardrobe">
      <h2 id="wardrobe-title">Sigges garderob</h2>
      <p className="muted">Varje märke du tar låser upp en ny hatt. Du har {badges} {badges === 1 ? 'märke' : 'märken'}.</p>
      <ul className="hat-grid" role="radiogroup" aria-labelledby="wardrobe-title">
        {game.hats.map((h) => {
          const unlocked = badges >= h.unlockBadges;
          const selected = hat === h.id;
          return (
            <li key={h.id}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!unlocked}
                className={`hat-option${selected ? ' selected' : ''}`}
                onClick={() => {
                  sound.pop();
                  onPick(h.id);
                }}
              >
                <SiggeAvatar size={72} hat={unlocked ? h.id : "none"} mood={selected ? "happy" : "normal"} lights={badges} />
                <span className="hat-name">{unlocked ? h.name : `🔒 ${h.unlockBadges} märken`}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="dialog-actions">
        <button type="button" className="button primary" onClick={onClose}>
          Klar
        </button>
      </div>
    </Modal>
  );
}
