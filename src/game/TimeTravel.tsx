import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { Program } from '../engine/commands';
import { run, type StartPosition } from '../engine/interpreter';
import type { BlocklyEditorHandle } from '../blockly/BlocklyEditor';
import type { StageHandle } from './Stage';

interface Props {
  stage: RefObject<StageHandle | null>;
  editor: RefObject<BlocklyEditorHandle | null>;
  program: Program;
  start: StartPosition;
  /** Programmet körs just nu – då göms reglaget. */
  hidden: boolean;
  /** Eleven drar i ett tal: rita om hela bilden direkt vid varje ändring. */
  scrubbing: boolean;
}

/**
 * Tidsresa: ett reglage som spolar fram och tillbaka genom programmet.
 * Sigge står där den var efter varje steg och biten som körs lyser.
 * Programmet tolkas av vår egen tolk – ingen elevkod körs som JavaScript.
 */
export function TimeTravel({ stage, editor, program, start, hidden, scrubbing }: Props) {
  const result = useMemo(() => run(program, start), [program, start]);
  const total = result.steps.length;
  const [rawK, setK] = useState(total);
  // Programmet kan ha blivit kortare sedan sist – håll steget inom programmet.
  const k = Math.min(rawK, total);
  const shown = useRef(false);

  // Programmet ändrades: drar eleven i ett tal ritas allt om direkt, annars släpps tidsresan.
  useEffect(() => {
    setK(total);
    if (scrubbing) {
      stage.current?.showAt(result, total);
      shown.current = true;
    } else if (shown.current) {
      shown.current = false;
      stage.current?.reset();
      editor.current?.highlight(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  useEffect(() => {
    if (hidden) shown.current = false;
  }, [hidden]);

  if (hidden || total < 2) return null;

  const label = k === 0 ? 'Början' : result.steps[k - 1]?.label ?? '';
  const seek = (n: number) => {
    setK(n);
    shown.current = true;
    stage.current?.showAt(result, n);
    editor.current?.highlight(n > 0 ? result.steps[n - 1].id ?? null : null);
  };
  const release = () => editor.current?.highlight(null);

  return (
    <div className="time-travel">
      <span className="tt-icon" aria-hidden="true">
        ⏪
      </span>
      <input
        type="range"
        min={0}
        max={total}
        step={1}
        value={k}
        aria-label="Tidsresa – spola genom programmet"
        aria-valuetext={`Steg ${k} av ${total}: ${label}`}
        onChange={(e) => seek(Number(e.target.value))}
        onPointerUp={release}
        onBlur={release}
        style={{ ['--tt' as string]: `${(k / total) * 100}%` }}
      />
      <span className="tt-count" aria-hidden="true">
        {k}/{total}
      </span>
    </div>
  );
}
