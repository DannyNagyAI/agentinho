import { SiteFooter } from '../pages/SiteChrome';
import { useEffect } from 'react';
import type { Game } from '../content/types';
import { confetti } from '../fun/confetti';
import { sound } from '../fun/sound';
import { loadProgress } from '../lib/storage';
import { href } from '../router';
import { Logo } from '../pages/Logo';
import { BadgeMedal } from './BadgeMedal';
import { SiggeAvatar } from './SiggeAvatar';

/** "Mina märken" – stort och tydligt, så att eleven kan visa läraren eller klassen. */
export function MyBadgesPage({ game }: { game: Game }) {
  const progress = loadProgress(game.id);
  const earned = game.levels.filter((l) => progress.completed.includes(l.id));
  const stars = progress.bonus.length;
  const secrets = (game.secrets ?? []).filter((s) => progress.secrets.includes(s.id));

  useEffect(() => {
    document.title = `Mina märken – ${game.title} – Sigge`;
    if (earned.length > 0) {
      const t = window.setTimeout(() => {
        confetti({ count: 40 + earned.length * 20, spread: 120, stars: true, gold: stars > 0 });
        sound.sparkle();
      }, 300);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="page narrow my-badges">
      <header className="site-header">
        <Logo />
        <a className="button ghost" href={href(`/spel/${game.id}`)}>
          ← Tillbaka till spelet
        </a>
      </header>

      <div className="my-badges-hero">
        <SiggeAvatar size={150} mood="happy" hat={progress.hat} lights={earned.length} />
        <div>
          <h1 tabIndex={-1}>Mina märken</h1>
          <p className="my-badges-count">
            <strong>{earned.length}</strong> av {game.levels.length} märken
            {stars > 0 && (
              <>
                {' '}
                · <strong>{stars}</strong> <span aria-hidden="true">★</span> guldstjärn{stars === 1 ? 'a' : 'or'}
              </>
            )}
          </p>
          {earned.length === 0 && <p>Inga märken än – klara nivå 1 så får du ditt första!</p>}
        </div>
      </div>

      <ul className="my-badges-grid">
        {game.levels.map((l, i) =>
          l.badge ? (
            <li key={l.id} className={progress.completed.includes(l.id) ? 'got' : 'not'}>
              <BadgeMedal badge={l.badge} earned={progress.completed.includes(l.id)} star={progress.bonus.includes(l.id)} size="large" />
              {!progress.completed.includes(l.id) && <span className="my-badge-name">Nivå {i + 1}</span>}
            </li>
          ) : null,
        )}
      </ul>

      {secrets.length > 0 && (
        <section aria-labelledby="secrets-title">
          <h2 id="secrets-title">Hemliga märken</h2>
          <ul className="my-badges-grid">
            {secrets.map((s) => (
              <li key={s.id} className="got">
                <BadgeMedal badge={{ name: s.name, icon: s.icon }} earned size="large" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="actions">
        {earned.length > 0 && (
          <a className="button primary" href={href(`/spel/${game.id}/diplom`)}>
            Mitt diplom
          </a>
        )}
        <a className="button" href={href(`/spel/${game.id}`)}>
          Fortsätt spela
        </a>
      </div>
      <SiteFooter />
    </div>
  );
}
