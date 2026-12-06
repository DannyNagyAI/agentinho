import { games, lessons } from '../content/loader';
import { FunToggles } from '../fun/FunToggles';
import { SiggeAvatar } from '../game/SiggeAvatar';
import { href } from '../router';
import { Logo } from './Logo';

export interface NavLink {
  href: string;
  label: string;
  current?: boolean;
}

interface HeaderProps {
  links: NavLink[];
  /** Namn på menyn för skärmläsare. */
  label?: string;
  /** Visa ljud, effekter och uppläsning. */
  settings?: boolean;
  /** På mobil: göm länkarna (de finns i sidans innehåll och i sidfoten). */
  compactOnPhone?: boolean;
  className?: string;
}

/** Sidhuvudet: loggan till vänster, länkar och inställningar till höger. */
export function SiteHeader({ links, label = 'Huvudmeny', settings = true, compactOnPhone = false, className = '' }: HeaderProps) {
  return (
    <header className={`site-header ${className}`}>
      <Logo />
      <nav aria-label={label} className={`site-nav${compactOnPhone ? ' compact-phone' : ''}`}>
        {links.map((l) => (
          <a key={l.href} className="nav-link" href={l.href} aria-current={l.current ? 'page' : undefined}>
            {l.label}
          </a>
        ))}
      </nav>
      {settings && (
        <div className="settings-pill">
          <FunToggles />
        </div>
      )}
    </header>
  );
}

/** Sidfoten: vem som gjort Sigge, genvägar och löftet om integritet. */
export function SiteFooter() {
  const game = games[0];
  return (
    <footer className="site-footer no-print">
      <div className="footer-brand">
        <SiggeAvatar size={48} mood="happy" />
        <div>
          <p className="footer-name">
            Sigge<span className="logo-dot">.</span>
          </p>
          <p className="footer-made">Utvecklad av Danne – för grundskolan och framtidens programmerare.</p>
        </div>
      </div>
      <nav aria-label="Sidfot" className="footer-links">
        {game && <a href={href(`/spel/${game.id}`)}>Spela</a>}
        <a href={href('/forebilder')}>Förebilder</a>
        <a href={href(lessons[0] ? `/larare/${lessons[0].id}` : '/larare')}>För lärare</a>
        <a href={href('/dagens')}>Dagens Sigge</a>
        <a href={href('/larare')}>Lgr-översikt</a>
      </nav>
      <p className="footer-privacy">
        <span aria-hidden="true">🔒</span> Inga konton, ingen spårning och inga personuppgifter. Framstegen sparas bara i den här webbläsaren.
      </p>
    </footer>
  );
}
