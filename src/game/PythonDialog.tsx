import { useEffect, useRef } from 'react';

interface Props {
  open: boolean;
  code: string;
  onClose: () => void;
}

export function PythonDialog({ open, code, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className="python-dialog" aria-labelledby="python-title" onClose={onClose}>
      <h2 id="python-title">Ditt program som text</h2>
      <p>
        Det här är <strong>samma program</strong> skrivet i programspråket Python. Varje pusselbit blir en rad.
        Blocket <em>upprepa</em> blir <code>for … in range(…)</code>, och raderna inuti är indragna.
      </p>
      <pre className="code" aria-label="Pythonkod, skrivskyddad" tabIndex={0}>
        <code>{code}</code>
      </pre>
      <p className="muted">Texten går inte att ändra här – ändra bitarna så ändras texten.</p>
      <form method="dialog">
        <button className="button primary" type="submit" autoFocus data-autofocus>
          Stäng
        </button>
      </form>
    </dialog>
  );
}
