import { Modal } from '../lib/Modal';

interface Props {
  open: boolean;
  url: string | null;
  onClose: () => void;
}

/**
 * Visar elevens bild så att den kan sparas. Fungerar överallt: på iPad håller man
 * fingret på bilden, på dator högerklickar man eller använder länken.
 */
export function ImageDialog({ open, url, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="image-title" className="image-dialog">
      <h2 id="image-title">Din bild</h2>
      {url && <img src={url} alt="Bilden som Sigge ritade" className="saved-image" />}
      <p className="muted">
        Spara bilden: håll fingret på den (iPad) eller högerklicka och välj ”Spara bild som …” (dator).
      </p>
      <div className="dialog-actions">
        {url && (
          <a className="button" href={url} download="min-bild-sigge.png">
            Ladda ner
          </a>
        )}
        <button type="button" className="button primary" onClick={onClose} autoFocus data-autofocus>
          Stäng
        </button>
      </div>
    </Modal>
  );
}
