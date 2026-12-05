import { useEffect } from 'react';
import { games, lessons, roleModels, stages } from '../content/loader';
import { RoleAvatar } from './RoleModelsPage';
import { href } from '../router';
import { loadProgress } from '../lib/storage';
import { Logo } from './Logo';
import { BadgeShelf } from '../game/BadgeMedal';
import { FunToggles } from '../fun/FunToggles';
import { HeroArt } from './HeroArt';

export function HomePage() {
  useEffect(() => {
    document.title = 'Sigge – programmering som är kul';
  }, []);

  return (
    <div className="page">
      <header className="site-header">
        <Logo />
        <nav aria-label="Huvudmeny" className="home-nav">
          <FunToggles />
          <a className="button ghost" href={href('/forebilder')}>Förebilder</a>
          <a className="button ghost" href={href('/larare')}>För lärare</a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-text">
          <h1 tabIndex={-1}>Programmering som är kul.</h1>
          <p className="lead">
            Lägg pusselbitar, tryck <strong>Kör</strong> och se Sigge rita. Lär dig algoritmer, loopar och vinklar –
            i din egen takt. Inga konton, bara att börja.
          </p>
          <div className="hero-actions">
            {games[0] && (
              <a className="button primary big" href={href(`/spel/${games[0].id}`)}>
                Börja spela →
              </a>
            )}
            <a className="button big" href={href(lessons[0] ? `/larare/${lessons[0].id}` : '/larare')}>Jag är lärare</a>
          </div>
          <ul className="hero-points">
            <li>Gratis lektioner för Lgr22</li>
            <li>Chromebook och iPad</li>
            <li>Sparar inga personuppgifter</li>
          </ul>
        </div>
        <HeroArt />
      </section>

      {stages.map((stage) => {
        const list = games.filter((g) => g.stage === stage.id);
        if (list.length === 0) return null;
        return (
          <section key={stage.id} className="stage-section" aria-labelledby={`stage-${stage.id}`}>
            <h2 id={`stage-${stage.id}`}>{stage.label}</h2>
            <ul className="card-grid">
              {list.map((g) => {
                const p = loadProgress(g.id);
                const done = p.completed.length;
                return (
                  <li key={g.id} className="game-card-wrap">
                    <a className="game-card" href={href(`/spel/${g.id}`)}>
                      <span className="game-card-art" aria-hidden="true">✏️🟨📐</span>
                      <span className="game-card-title">{g.title}</span>
                      <span className="game-card-sub">{g.subject} · {g.tagline}</span>
                      <span className="game-card-progress">
                        {done === 0 ? 'Börja spela →' : done === g.levels.length ? 'Alla nivåer klara! Spela igen →' : `${done} av ${g.levels.length} nivåer klara – fortsätt →`}
                      </span>
                    </a>
                    {done > 0 && (
                      <div className="card-extras">
                        <p className="small-heading">
                          Dina märken {p.bonus.length > 0 && <span className="muted">· ★ {p.bonus.length}</span>}
                          {g.secrets.length > 0 && <span className="muted"> · hemliga {p.secrets.length} av {g.secrets.length}</span>}
                        </p>
                        <BadgeShelf
                          items={[
                            ...g.levels.map((l) => ({ id: l.id, badge: l.badge, earned: p.completed.includes(l.id), star: p.bonus.includes(l.id) })),
                            ...g.secrets.filter((x) => p.secrets.includes(x.id)).map((x) => ({ id: x.id, badge: x, earned: true, star: false })),
                          ]}
                        />
                        <p className="card-links">
                          {g.freeDraw && <a href={href(`/spel/${g.id}/fritt`)}>🎨 {g.freeDraw.title}</a>}
                          {g.angleLab && <a href={href(`/spel/${g.id}/vinkellabbet`)}>🧪 {g.angleLab.title}</a>}
                          <a href={href(`/spel/${g.id}/diplom`)}>📜 Mitt diplom</a>
                        </p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <section className="role-teaser" aria-labelledby="role-teaser-title">
        <div className="faces" aria-hidden="true">
          {roleModels.people.slice(0, 6).map((p) => (
            <RoleAvatar key={p.id} person={p} size={56} />
          ))}
        </div>
        <h2 id="role-teaser-title">De lärde sig koda – och byggde coola saker</h2>
        <p>Från månlandningen och GPS till Spotify. Läs om {roleModels.people.length} förebilder som började precis som du.</p>
        <a className="button primary" href={href('/forebilder')}>
          Möt förebilderna →
        </a>
      </section>

      <footer className="site-footer">
        <p>Sigge sparar inga personuppgifter. Framsteg sparas bara i den här webbläsaren.</p>
      </footer>
    </div>
  );
}
