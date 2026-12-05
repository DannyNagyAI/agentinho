import { setSettings, useSettings } from './settings';

/** Knappar för ljud och effekter. Samma plats på varje sida. */
export function FunToggles() {
  const s = useSettings();
  return (
    <div className="fun-toggles" role="group" aria-label="Ljud och effekter">
      <button
        type="button"
        className="toggle"
        aria-pressed={s.sound}
        onClick={() => setSettings({ sound: !s.sound })}
        title={s.sound ? 'Stäng av ljud' : 'Slå på ljud'}
      >
        <span aria-hidden="true">{s.sound ? '🔊' : '🔇'}</span> <span className="toggle-text">Ljud</span>
      </button>
      <button
        type="button"
        className="toggle"
        aria-pressed={s.effects}
        onClick={() => setSettings({ effects: !s.effects })}
        title={s.effects ? 'Stäng av konfetti och animationer' : 'Slå på konfetti och animationer'}
      >
        <span aria-hidden="true">✨</span> <span className="toggle-text">Effekter</span>
      </button>
      <button
        type="button"
        className="toggle"
        aria-pressed={s.readAloud}
        onClick={() => setSettings({ readAloud: !s.readAloud })}
        title={s.readAloud ? 'Sluta läsa upp automatiskt' : 'Sigge läser upp svar och tips'}
      >
        <span aria-hidden="true">📢</span> <span className="toggle-text">Läs upp</span>
      </button>
    </div>
  );
}
