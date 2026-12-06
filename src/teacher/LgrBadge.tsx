import { lgrInfo } from '../content/loader';

/** Källan till Lgr-raderna. Lugn ton – men ärlig om att vissa rader är förkortade. */
export function VerifyNotice() {
  return (
    <p className="source-note" role="note">
      <span aria-hidden="true">📘</span> Raderna kommer från Skolverkets kursplaner ({lgrInfo.version}). Några är förkortade –
      originaltexten finns på{' '}
      <a href={lgrInfo.source.url} target="_blank" rel="noopener noreferrer">
        skolverket.se
      </a>
      .
    </p>
  );
}
