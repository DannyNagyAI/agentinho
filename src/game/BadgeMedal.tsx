import type { Badge } from '../content/types';

interface Props {
  badge: Badge;
  earned: boolean;
  star?: boolean;
  isNew?: boolean;
  size?: 'small' | 'large';
}

/** Ett märke. Inte tagna märken visas som gråa frågetecken – något att se fram emot. */
export function BadgeMedal({ badge, earned, star, isNew, size = 'small' }: Props) {
  return (
    <span
      className={`medal ${size}${earned ? ' earned' : ''}${isNew ? ' is-new' : ''}`}
      aria-label={earned ? `Märket ${badge.name}${star ? ', med guldstjärna' : ''}` : 'Märke som inte är taget än'}
      role="img"
    >
      <span className="medal-icon" aria-hidden="true">{earned ? badge.icon : '?'}</span>
      {star && <span className="medal-star" aria-hidden="true">★</span>}
      <span className="medal-name" aria-hidden="true">{earned ? badge.name : '???'}</span>
    </span>
  );
}

export function BadgeShelf({ items }: { items: { id: string; badge?: Badge; earned: boolean; star: boolean }[] }) {
  return (
    <ul className="badge-shelf">
      {items.map((it) =>
        it.badge ? (
          <li key={it.id}>
            <BadgeMedal badge={it.badge} earned={it.earned} star={it.star} />
          </li>
        ) : null,
      )}
    </ul>
  );
}
