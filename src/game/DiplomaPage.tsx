import { useEffect } from 'react';
import type { Game } from '../content/types';
import { loadProgress } from '../lib/storage';
import { href } from '../router';
import { printPage } from '../lib/print';
import { Logo } from '../pages/Logo';
import { BadgeShelf } from './BadgeMedal';

/**
 * Diplom att skriva ut. Inget namn sparas – eleven skriver sitt namn för hand.
 */
export function DiplomaPage({ game }: { game: Game }) {
  const progress = loadProgress(game.id);
  const done = game.levels.filter((l) => progress.completed.includes(l.id)).length;
  const all = done === game.levels.length;
  const today = new Date().toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' });

  useEffect(() => {
    document.title = `Diplom – ${game.title} – bygga.`;
  }, [game.title]);

  return (
    <div className="page narrow">
      <header className="site-header no-print">
        <Logo />
        <nav aria-label="Diplommeny">
          <ul className="nav-list">
            <li><a className="button ghost" href={href(`/spel/${game.id}`)}>Tillbaka till spelet</a></li>
          </ul>
        </nav>
      </header>

      <div className="diploma">
        <p className="diploma-logo">bygga<span className="logo-dot">.</span></p>
        <h1 tabIndex={-1}>Diplom</h1>
        <p className="diploma-line">Det här intygar att</p>
        <p className="diploma-name"><span className="visually-hidden">Plats för ditt namn</span></p>
        <p className="diploma-line">
          {all ? (
            <>har klarat alla nivåer i <strong>{game.title}</strong> och är en riktig kodbyggare!</>
          ) : (
            <>har klarat {done} av {game.levels.length} nivåer i <strong>{game.title}</strong>.</>
          )}
        </p>
        <BadgeShelf
          items={game.levels.map((l) => ({
            id: l.id,
            badge: l.badge,
            earned: progress.completed.includes(l.id),
            star: progress.bonus.includes(l.id),
          }))}
        />
        <p className="diploma-skills">Algoritmer · Loopar · Yttervinklar · Mönster · Felsökning</p>
        <p className="diploma-date">{today}</p>
      </div>

      <div className="actions no-print">
        <button type="button" className="button primary" onClick={printPage}>
          Skriv ut diplomet
        </button>
        <p className="muted">Skriv ditt namn på linjen när du har skrivit ut. Namnet sparas inte någonstans.</p>
      </div>
    </div>
  );
}
