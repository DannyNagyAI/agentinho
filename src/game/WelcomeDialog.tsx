import { useState } from 'react';
import type { Game } from '../content/types';
import { Modal } from '../lib/Modal';
import { SiggeAvatar } from './SiggeAvatar';

interface Props {
  open: boolean;
  game: Game;
  onClose: () => void;
}

/** Kort introduktion i tre steg. Visas första gången och via Hjälp-knappen. */
export function WelcomeDialog({ open, game, onClose }: Props) {
  const [i, setI] = useState(0);
  const steps = game.intro;
  const step = steps[i];
  const last = i === steps.length - 1;
  const close = () => {
    setI(0);
    onClose();
  };

  return (
    <Modal open={open} onClose={close} labelledBy="welcome-title" className="welcome">
      <div className="welcome-art" aria-hidden="true">
        {i === 0 && <SiggeAvatar size={120} mood="happy" />}
        {i === 1 && (
          <div className="fake-blocks">
            <span className="fake-block start">när jag trycker Boop!</span>
            <span className="fake-block move">gå fram <b>100</b> steg</span>
            <span className="fake-block turn">sväng höger <b>90</b> grader</span>
          </div>
        )}
        {i === 2 && (
          <div className="fake-boop">
            <span className="button boop" aria-hidden="true">Boop!</span>
            <SiggeAvatar size={80} mood="happy" />
          </div>
        )}
      </div>
      <p className="welcome-count">Steg {i + 1} av {steps.length}</p>
      <h2 id="welcome-title">{step.title}</h2>
      <p>{step.text}</p>
      <div className="dialog-actions">
        {i > 0 && (
          <button type="button" className="button ghost" onClick={() => setI(i - 1)}>
            ← Tillbaka
          </button>
        )}
        {last ? (
          <button type="button" className="button primary" onClick={close} autoFocus>
            Nu kör vi!
          </button>
        ) : (
          <button type="button" className="button primary" onClick={() => setI(i + 1)} autoFocus>
            Nästa →
          </button>
        )}
      </div>
      {!last && (
        <button type="button" className="link-button" onClick={close}>
          Hoppa över
        </button>
      )}
    </Modal>
  );
}
