import type { Level } from '../content/types';

interface Props {
  levels: Level[];
  currentIndex: number;
  completed: string[];
  bonus: string[];
  onSelect: (index: number) => void;
}

export function ProgressDots({ levels, currentIndex, completed, bonus, onSelect }: Props) {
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
      </ol>
    </nav>
  );
}
