import { useEffect } from 'react';
import { setSettings, useSettings } from './settings';
import { canSpeak, speak, stopSpeaking, useSpeaking } from './speech';

interface Props {
  text: string;
  /** Vad som läses upp, t.ex. "uppgiften". */
  what: string;
  className?: string;
  /**
   * Visas alltid (uppgiften och välkomsten). Ett tryck här slår också på "Läs upp",
   * så att Sigge sedan läser svar och tips själv. Övriga 🔊 visas bara när "Läs upp" är på –
   * färre knappar för den som läser själv, mer hjälp för den som behöver det.
   */
  primary?: boolean;
  /** Läs upp texten direkt när den dyker upp, om "Läs upp" är på. */
  auto?: boolean;
}

/** 🔊 Läs upp. Visas bara om webbläsaren kan tala. */
export function SpeakButton({ text, what, className = '', primary = false, auto = false }: Props) {
  const speaking = useSpeaking(text);
  const { readAloud } = useSettings();

  useEffect(() => {
    if (auto && readAloud && canSpeak()) {
      const t = window.setTimeout(() => speak(text), 250);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  if (!canSpeak() || (!primary && !readAloud)) return null;
  return (
    <button
      type="button"
      className={`speak-button${speaking ? ' speaking' : ''} ${className}`}
      onClick={() => {
        if (speaking) {
          stopSpeaking();
          return;
        }
        if (!readAloud) setSettings({ readAloud: true });
        speak(text);
      }}
      aria-pressed={speaking}
      title={speaking ? 'Sluta läsa upp' : `Läs upp ${what}`}
    >
      <span aria-hidden="true">{speaking ? '⏹' : '🔊'}</span>
      <span className="visually-hidden">{speaking ? 'Sluta läsa upp' : `Läs upp ${what}`}</span>
    </button>
  );
}
