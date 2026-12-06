import { useEffect, useMemo, useState } from 'react';
import type { RoleModel } from '../content/types';
import { games, lessons, roleModels } from '../content/loader';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { SpeakButton } from '../fun/SpeakButton';
import { sound } from '../fun/sound';
import { Modal } from '../lib/Modal';
import { href, navigate } from '../router';
import { SiggeAvatar } from '../game/SiggeAvatar';

export function initials(name: string): string {
  const parts = name.replace(/-/g, ' ').split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '');
}

/** Illustrerad avatar: initialer i en färgad cirkel med en symbol för det personen byggde. Inga foton. */
export function RoleAvatar({ person, size = 72 }: { person: RoleModel; size?: number }) {
  return (
    <span className="role-avatar" style={{ width: size, height: size, background: person.color, fontSize: size * 0.36 }} aria-hidden="true">
      {initials(person.name)}
      <span className="role-avatar-icon" style={{ fontSize: size * 0.3 }}>
        {person.icon}
      </span>
    </span>
  );
}

export function RoleModelsPage({ personId }: { personId?: string }) {
  const people = roleModels.people;
  const [tag, setTag] = useState<string>('Alla');
  const tags = useMemo(() => ['Alla', ...Array.from(new Set(people.flatMap((p) => p.tags)))], [people]);
  const shown = tag === 'Alla' ? people : people.filter((p) => p.tags.includes(tag));
  const open = people.find((p) => p.id === personId) ?? null;
  const openIndex = open ? people.indexOf(open) : -1;

  useEffect(() => {
    document.title = open ? `${open.name} – ${roleModels.title} – Sigge` : `${roleModels.title} – Sigge`;
  }, [open]);

  const show = (p: RoleModel) => {
    sound.pop();
    navigate(`/forebilder/${p.id}`);
  };

  return (
    <div className="page role-page">
      <SiteHeader
        compactOnPhone
        links={[
          { href: href('/forebilder'), label: 'Förebilder', current: true },
          { href: href(lessons[0] ? `/larare/${lessons[0].id}` : '/larare'), label: 'För lärare' },
        ]}
      />

      <section className="role-hero">
        <p className="eyebrow">Inspiration</p>
        <h1 tabIndex={-1}>{roleModels.title}</h1>
        <p className="lead">
          {roleModels.lead} <SpeakButton text={roleModels.lead} what="texten" primary />
        </p>
      </section>

      <div className="chip-row" role="group" aria-label="Visa förebilder inom">
        {tags.map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={tag === t} onClick={() => setTag(t)}>
            {t}
          </button>
        ))}
      </div>

      <ul className="role-grid">
        {shown.map((p, i) => (
          <li key={p.id} style={{ ['--i' as string]: i }}>
            <button type="button" className="role-card" onClick={() => show(p)} style={{ ['--c' as string]: p.color }}>
              <RoleAvatar person={p} />
              <span className="role-name">{p.name}</span>
              <span className="role-meta">
                {p.years} · {p.from}
              </span>
              <span className="role-headline">{p.headline}</span>
              <span className="role-concept">Kopplat till: {p.concept}</span>
            </button>
          </li>
        ))}
        <li className="role-outro" style={{ ['--i' as string]: shown.length }}>
          <SiggeAvatar size={84} mood="happy" />
          <h2>{roleModels.outro.title}</h2>
          <p>{roleModels.outro.text}</p>
          {games[0] && (
            <a className="button primary" href={href(`/spel/${games[0].id}`)}>
              {roleModels.outro.button} →
            </a>
          )}
        </li>
      </ul>

      <Modal open={open !== null} onClose={() => navigate('/forebilder')} labelledBy="role-title" className="role-modal">
        {open && (
          <article style={{ ['--c' as string]: open.color }}>
            <div className="role-modal-top">
              <RoleAvatar person={open} size={96} />
              <div>
                <h2 id="role-title">{open.name}</h2>
                <p className="role-meta">
                  {open.years} · {open.from}
                </p>
              </div>
            </div>
            <p className="role-headline big">{open.headline}</p>
            <p>
              {open.story} <SpeakButton text={`${open.name}. ${open.headline}. ${open.story} ${open.link}`} what="berättelsen" primary />
            </p>
            <p className="role-link">
              <span aria-hidden="true">🐢 </span>
              <strong>Precis som du:</strong> {open.link}
            </p>
            <div className="dialog-actions">
              <button type="button" className="button ghost" onClick={() => navigate('/forebilder')}>
                Stäng
              </button>
              <button type="button" className="button primary" onClick={() => show(people[(openIndex + 1) % people.length])} autoFocus data-autofocus>
                Nästa förebild →
              </button>
            </div>
          </article>
        )}
      </Modal>
      <SiteFooter />
    </div>
  );
}
