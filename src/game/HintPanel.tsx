import { SpeakButton } from '../fun/SpeakButton';

interface Props {
  hints: string[];
  shown: number;
  onShowNext: () => void;
  headingId?: string;
}

export function HintPanel({ hints, shown, onShowNext, headingId = 'hints-title' }: Props) {
  return (
    <section className="hints" aria-labelledby={headingId}>
      <h2 id={headingId} className="small-heading">Ledtrådar</h2>
      {shown > 0 && (
        <ol className="hint-list">
          {hints.slice(0, shown).map((h, i) => (
            <li key={i}>
              <span className="hint-number">Ledtråd {i + 1}</span> {h} <SpeakButton text={h} what={`ledtråd ${i + 1}`} />
            </li>
          ))}
        </ol>
      )}
      {shown < hints.length ? (
        <button type="button" className="button" onClick={onShowNext}>
          {shown === 0 ? 'Visa en ledtråd' : 'Visa nästa ledtråd'} ({shown + 1} av {hints.length})
        </button>
      ) : (
        <p className="muted">Det var alla ledtrådar. Fråga en kompis eller din lärare om du vill.</p>
      )}
    </section>
  );
}
