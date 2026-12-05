import { href } from '../router';
import { Logo } from '../pages/Logo';

export function TeacherHeader() {
  return (
    <header className="site-header no-print">
      <Logo />
      <nav aria-label="Lärarmeny">
        <ul className="nav-list">
          <li><a className="button ghost" href={href('/larare')}>Lgr-översikt</a></li>
          <li><a className="button ghost" href={href('/')}>Elevsidan</a></li>
        </ul>
      </nav>
    </header>
  );
}
