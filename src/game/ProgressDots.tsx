import type { Level } from '../content/types';

interface Props {
  levels: Level[];
  currentIndex: number;
  completed: string[];
  bonus: string[];
  onSelect: (index: number) => void;
  /** Länk till fritt läge, som en extra prick efter nivåerna. */
  freeHref?: string;
  freeCurrent?: boolean;
  /** Länk till Spiralverkstan. */
  spiralHref?: string;
  spiralCurrent?: boolean;
}

export function ProgressDots({ levels, currentIndex, completed, bonus, onSelect, freeHref, freeCurrent, spiralHref, spiralCurrent }: Props) {
  return (
    <nav aria-label="Nivåer">
      <ol className="dots">
        {levels.map((l, i) => {
          const done = completed.includes(l.id);
          const star = bonus.includes(l.id);
          const current = i === currentIndex;
          return (
            <li key={l.id}>
              <button
                type="button"
                className={`dot-button${done ? ' done' : ''}${star ? ' star' : ''}${current ? ' current' : ''}`}
                aria-current={current ? 'step' : undefined}
                aria-label={`Nivå ${i + 1}: ${l.title}${done ? ' – klar' : ''}${star ? ', med guldstjärna' : ''}`}
                onClick={() => onSelect(i)}
              >
                <span className="dot" aria-hidden="true">{star ? '★' : done ? '✓' : ''}</span>
              </button>
            </li>
          );
        })}
        {freeHref && (
          <li className="dot-free">
            <a
              href={freeHref}
              className={`dot-button${freeCurrent ? ' current' : ''}`}
              aria-current={freeCurrent ? 'page' : undefined}
              aria-label="Rita fritt"
              title="Rita fritt"
            >
              <span className="dot palette" aria-hidden="true">🎨</span>
            </a>
          </li>
        )}
        {spiralHref && (
          <li className="dot-free">
            <a
              href={spiralHref}
              className={`dot-button${spiralCurrent ? ' current' : ''}`}
              aria-current={spiralCurrent ? 'page' : undefined}
              aria-label="Spiralverkstan"
              title="Spiralverkstan"
            >
              <span className="dot palette" aria-hidden="true">🌀</span>
            </a>
          </li>
        )}
      </ol>
    </nav>
  );
}
