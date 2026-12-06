import { SpeakButton } from '../fun/SpeakButton';
import { useState } from 'react';
import type { Game } from '../content/types';
import { Modal } from '../lib/Modal';
import { SiggeAvatar } from './SiggeAvatar';

interface Props {
  open: boolean;
  game: Game;
  onClose: () => void;
  /** Första besöket: visa bara den korta hälsningen. */
  firstTime?: boolean;
}

/** Kort introduktion i tre steg. Visas första gången och via Hjälp-knappen. */
export function WelcomeDialog({ open, game, onClose, firstTime = false }: Props) {
  const [i, setI] = useState(0);
  const close = () => {
    setI(0);
    onClose();
  };
  if (firstTime && game.welcome) {
    const w = game.welcome;
    return (
      <Modal open={open} onClose={close} labelledBy="welcome-title" className="welcome">
        <div className="welcome-art" aria-hidden="true">
          <SiggeAvatar size={140} mood="happy" />
        </div>
        <h2 id="welcome-title">{w.title}</h2>
        <p className="welcome-lead">
          {w.text} <SpeakButton text={`${w.title} ${w.text}`} what="hälsningen" primary />
        </p>
        <div className="dialog-actions">
          <button type="button" className="button primary big" onClick={close} autoFocus data-autofocus>
            {w.button}
          </button>
        </div>
      </Modal>
    );
  }
  const steps = game.intro;
  const step = steps[i];
  const last = i === steps.length - 1;

  return (
    <Modal open={open} onClose={close} labelledBy="welcome-title" className="welcome">
      <div className="welcome-art" aria-hidden="true">
        {i === 0 && <SiggeAvatar size={120} mood="happy" />}
        {i === 1 && (
          <div className="fake-blocks">
            <span className="fake-block start">när jag trycker på Kör</span>
            <span className="fake-block move">gå fram <b>100</b> steg</span>
            <span className="fake-block turn">sväng höger <b>90</b> grader</span>
          </div>
        )}
        {i === 2 && (
          <div className="fake-boop">
            <span className="button boop" aria-hidden="true">Kör</span>
            <SiggeAvatar size={80} mood="happy" />
          </div>
        )}
      </div>
      <p className="welcome-count">Steg {i + 1} av {steps.length}</p>
      <h2 id="welcome-title">{step.title}</h2>
      <p>
        {step.text} <SpeakButton text={`${step.title} ${step.text}`} what="texten" primary />
      </p>
      <div className="dialog-actions">
        {i > 0 && (
          <button type="button" className="button ghost" onClick={() => setI(i - 1)}>
            ← Tillbaka
          </button>
        )}
        {last ? (
          <button type="button" className="button primary" onClick={close} autoFocus data-autofocus>
            Nu kör vi!
          </button>
        ) : (
          <button type="button" className="button primary" onClick={() => setI(i + 1)} autoFocus data-autofocus>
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
