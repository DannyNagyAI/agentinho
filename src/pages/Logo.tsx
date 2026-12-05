import { href } from '../router';

export function Logo() {
  return (
    <a className="logo" href={href('/')} aria-label="bygga. – till startsidan">
      bygga<span className="logo-dot">.</span>
    </a>
  );
}
