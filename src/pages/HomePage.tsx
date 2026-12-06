import { useEffect } from 'react';
import { about, games, lessons, lgrRows, roleModels } from '../content/loader';
import { RoleAvatar } from './RoleModelsPage';
import { href } from '../router';
import { loadProgress } from '../lib/storage';
import { BadgeShelf } from '../game/BadgeMedal';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { HeroLoop } from './HeroLoop';

const COVER = [
  { subject: 'Matematik', label: 'Matematik åk 1–9' },
];

export function HomePage() {
  const hero = about.hero;
  const teach = about.teachers;
  const game = games[0];
  const lessonHref = href(lessons[0] ? `/larare/${lessons[0].id}` : '/larare');
  useEffect(() => {
    document.title = 'Sigge – programmering som är kul';
  }, []);

  return (
    <div className="page">
      <SiteHeader
        compactOnPhone
        links={[
          { href: href('/forebilder'), label: 'Förebilder' },
          { href: href(lessons[0] ? `/larare/${lessons[0].id}` : '/larare'), label: 'För lärare' },
        ]}
      />

      <section className="hero">
        <div className="hero-text">
          <p className="hero-badge">{hero.badge}</p>
          <h1 tabIndex={-1}>
            {hero.titleStart} <span className="hero-highlight">{hero.titleHighlight}</span>
          </h1>
          <p className="lead">{hero.lead}</p>
          <div className="hero-actions">
            {game && (
              <a className="button primary big" href={href(`/spel/${game.id}`)}>
                {hero.play} →
              </a>
            )}
            <a className="button big" href={lessonHref}>
              {hero.teacher}
            </a>
          </div>
          <ul className="hero-points">
            {hero.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div className="hero-visual">
          <HeroLoop />
        </div>
      </section>

      <section className="what-is landing-section" aria-labelledby="what-is-title">
        <p className="eyebrow">{about.whatIs.eyebrow}</p>
        <h2 id="what-is-title">{about.whatIs.title}</h2>
        <p className="what-is-lead">{about.whatIs.lead}</p>
        <ol className="what-is-grid">
          {about.whatIs.ideas.map((idea, i) => (
            <li key={idea.title} className="what-is-card">
              <span className="what-is-n" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{idea.title}</h3>
              <p>{idea.text}</p>
              <span className="what-is-example" aria-hidden="true">
                {idea.example.map((e, k) => (
                  <span key={k} className={`mini-piece ${e.kind}`}>
                    {e.label}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
        <p className="what-is-everywhere">{about.whatIs.everywhere}</p>
        {games[0] && (
          <a className="button primary" href={href(`/spel/${games[0].id}`)}>
            {about.whatIs.cta} →
          </a>
        )}
      </section>

      {games.map((g) => {
        const p = loadProgress(g.id);
        const done = p.completed.length;
        return (
          <section key={g.id} className="landing-section game-feature" aria-labelledby={`game-${g.id}`}>
            <p className="eyebrow">{about.game.eyebrow}</p>
            <div className="game-feature-card">
              <div className="game-feature-text">
                <h2 id={`game-${g.id}`}>{g.title}</h2>
                <p className="game-feature-tagline">{g.tagline}</p>
                <ul className="feature-list">
                  {about.game.features.map((f) => (
                    <li key={f.text}>
                      <span aria-hidden="true">{f.icon}</span> {f.text}
                    </li>
                  ))}
                </ul>
                <a className="button primary big" href={href(`/spel/${g.id}`)}>
                  {done === 0 ? 'Börja spela →' : done === g.levels.length ? 'Spela igen →' : `Fortsätt – ${done} av ${g.levels.length} klara →`}
                </a>
              </div>
              <div className="game-feature-side">
                <p className="small-heading">
                  {g.levels.length} nivåer · {done > 0 ? 'dina märken' : 'märken att samla'}
                  {p.bonus.length > 0 && <span className="muted"> · ★ {p.bonus.length}</span>}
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
                  {done > 0 && <a href={href(`/spel/${g.id}/diplom`)}>📜 Mitt diplom</a>}
                </p>
              </div>
            </div>
          </section>
        );
      })}

      <section className="landing-section teachers" aria-labelledby="teachers-title">
        <p className="eyebrow">{teach.eyebrow}</p>
        <h2 id="teachers-title">{teach.title}</h2>
        <p className="what-is-lead">{teach.lead}</p>
        <ul className="teacher-cards">
          {teach.cards.map((c) => (
            <li key={c.title}>
              <span className="teacher-card-icon" aria-hidden="true">
                {c.icon}
              </span>
              <h3>{c.title}</h3>
              <p>{c.text.replace('{min}', String(lessons[0]?.durationMinutes ?? 40))}</p>
            </li>
          ))}
        </ul>
        <div className="lgr-coverage" aria-label="Täckning av Lgr22">
          {COVER.map(({ subject, label }) => {
            const rows = lgrRows.filter((r) => r.subject === subject);
            const covered = rows.filter((r) => games.some((g) => g.lgr.includes(r.id))).length;
            return (
              <p key={subject} className="lgr-meter">
                <span className="lgr-meter-label">{label}</span>
                <span className="lgr-meter-bar" aria-hidden="true">
                  <span style={{ width: `${rows.length ? (covered / rows.length) * 100 : 0}%` }} />
                </span>
                <span className="lgr-meter-n">
                  {covered} av {rows.length} rader om programmering
                </span>
              </p>
            );
          })}
        </div>
        <div className="hero-actions">
          <a className="button primary" href={href('/dagens')}>
            {teach.daily} →
          </a>
          <a className="button" href={lessonHref}>
            {teach.lesson}
          </a>
          <a className="button" href={href('/larare')}>
            {teach.overview}
          </a>
        </div>
      </section>

      <section className="role-teaser landing-section" aria-labelledby="role-teaser-title">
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

      <SiteFooter />
    </div>
  );
}
