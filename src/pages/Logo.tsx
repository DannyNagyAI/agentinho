import { href } from '../router';
import { SiggeAvatar } from '../game/SiggeAvatar';

/** Logotypen: Sigge själv (med solglasögon) och namnet. */
export function Logo() {
  return (
    <a className="logo" href={href('/')} aria-label="Sigge – till startsidan">
      <SiggeAvatar size={34} mood="happy" />
      <span>
        Sigge<span className="logo-dot">.</span>
      </span>
    </a>
  );
}
