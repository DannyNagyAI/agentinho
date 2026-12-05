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
        <span aria-hidden="true">{s.sound ? '🔊' : '🔇'}</span> Ljud
      </button>
      <button
        type="button"
        className="toggle"
        aria-pressed={s.effects}
        onClick={() => setSettings({ effects: !s.effects })}
        title={s.effects ? 'Stäng av konfetti och animationer' : 'Slå på konfetti och animationer'}
      >
        <span aria-hidden="true">✨</span> Effekter
      </button>
    </div>
  );
}
