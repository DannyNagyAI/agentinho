import type { RefObject, ReactNode } from 'react';
import { setSettings, useSettings, type Speed } from '../fun/settings';
import type { StepInfo } from './usePlayer';

interface Props {
  running: boolean;
  stepping: boolean;
  stepInfo: StepInfo | null;
  boopButton: RefObject<HTMLButtonElement | null>;
  onBoop: () => void;
  onStep: () => void;
  /** Steg-knappen visas först när programmen blir längre (loopar) – färre knappar i början. */
  showStep?: boolean;
  children?: ReactNode;
}

const SPEEDS: { id: Speed; label: string; icon: string }[] = [
  { id: 'slow', label: 'Långsamt', icon: '🐢' },
  { id: 'normal', label: 'Normalt', icon: '🚶' },
  { id: 'fast', label: 'Snabbt', icon: '🚀' },
];

/** Knapparna under ritytan. Samma ordning och plats på varje nivå. */
export function PlayControls({ running, stepping, stepInfo, boopButton, onBoop, onStep, showStep = true, children }: Props) {
  const settings = useSettings();
  const boopLabel = running ? (stepping ? 'Kör resten' : 'Stoppa') : 'Kör';

  return (
    <div className="play-controls">
      <div className="controls main">
        <button
          ref={boopButton}
          type="button"
          className={`button boop${running && !stepping ? ' running' : ''}`}
          onClick={onBoop}
          aria-keyshortcuts="Control+Enter"
          title="Kör programmet (Ctrl + Enter)"
        >
          <span className="boop-icon" aria-hidden="true">{running ? (stepping ? '⏩' : '■') : '▶'}</span> {boopLabel}
        </button>
        {showStep && (
          <button
            type="button"
            className="button step"
            onClick={onStep}
            disabled={running && !stepping}
            title="Kör en bit i taget"
          >
            <StepIcon /> {running && stepping ? 'Nästa steg' : 'Steg'}
          </button>
        )}
      </div>

      <div className="controls sub">
        {children}
      <div className="speed" role="radiogroup" aria-label="Fart">
        <span className="speed-label" aria-hidden="true">Fart</span>
        {SPEEDS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={settings.speed === s.id}
            className="speed-option"
            onClick={() => setSettings({ speed: s.id })}
            title={s.label}
          >
            <span aria-hidden="true">{s.icon}</span>
            <span className="visually-hidden">{s.label}</span>
          </button>
        ))}
      </div>
      </div>

      <p className="step-status" aria-live="polite">
        {stepInfo ? (
          <>
            <span className="step-count">
              Steg {stepInfo.index + 1} av {stepInfo.total}
            </span>{' '}
            {stepInfo.label}
          </>
        ) : stepping ? (
          'Tryck ”Nästa steg” för att fortsätta.'
        ) : null}
      </p>
    </div>
  );
}

/** "Steg"-ikon som egen bild – ⏭ blir en blå emoji-ruta på iPhone. */
function StepIcon() {
  return (
    <svg className="step-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 5.5v13l10-6.5z" fill="currentColor" />
      <rect x="16.5" y="5.5" width="3" height="13" rx="1" fill="currentColor" />
    </svg>
  );
}
