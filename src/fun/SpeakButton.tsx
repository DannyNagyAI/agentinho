import { canSpeak, speak, stopSpeaking, useSpeaking } from './speech';

interface Props {
  text: string;
  /** Vad som läses upp, t.ex. "uppgiften". */
  what: string;
  className?: string;
}

/** 🔊 Läs upp. Visas bara om webbläsaren kan tala. */
export function SpeakButton({ text, what, className = '' }: Props) {
  const speaking = useSpeaking(text);
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      className={`speak-button${speaking ? ' speaking' : ''} ${className}`}
      onClick={() => (speaking ? stopSpeaking() : speak(text))}
      aria-pressed={speaking}
      title={speaking ? 'Sluta läsa upp' : `Läs upp ${what}`}
    >
      <span aria-hidden="true">{speaking ? '⏹' : '🔊'}</span>
      <span className="visually-hidden">{speaking ? 'Sluta läsa upp' : `Läs upp ${what}`}</span>
    </button>
  );
}
