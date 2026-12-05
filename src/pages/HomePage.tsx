import { useEffect } from 'react';
import { games, stages } from '../content/loader';
import { href } from '../router';
import { loadProgress } from '../lib/storage';
import { Logo } from './Logo';

export function HomePage() {
  useEffect(() => {
    document.title = 'bygga. – programmering som är kul';
  }, []);

  return (
    <div className="page">
      <header className="site-header">
        <Logo />
        <nav aria-label="Huvudmeny">
          <a className="button ghost" href={href('/larare')}>För lärare</a>
        </nav>
      </header>

      <section className="hero">
        <h1 tabIndex={-1}>Programmering som är kul.</h1>
        <p className="lead">Bygg med block, tryck <strong>Boop!</strong> och se vad som händer. Inga konton – bara att börja.</p>
      </section>

      {stages.map((stage) => {
        const list = games.filter((g) => g.stage === stage.id);
        if (list.length === 0) return null;
        return (
          <section key={stage.id} className="stage-section" aria-labelledby={`stage-${stage.id}`}>
            <h2 id={`stage-${stage.id}`}>{stage.label}</h2>
            <ul className="card-grid">
              {list.map((g) => {
                const done = loadProgress(g.id).completed.length;
                return (
                  <li key={g.id}>
                    <a className="game-card" href={href(`/spel/${g.id}`)}>
                      <span className="game-card-title">{g.title}</span>
                      <span className="game-card-sub">{g.subject} · {g.tagline}</span>
                      <span className="game-card-progress">
                        {done === 0 ? 'Börja spela' : `${done} av ${g.levels.length} nivåer klara – fortsätt`}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <footer className="site-footer">
        <p>bygga. sparar inga personuppgifter. Framsteg sparas bara i den här webbläsaren.</p>
      </footer>
    </div>
  );
}
