import { useEffect, useRef, useState } from 'react';
import { SpeakButton } from '../fun/SpeakButton';

interface Props {
  /** Hittar elementet som ska pekas ut (körs om varje bildruta, så att det följer med vid skroll). */
  target: () => Element | null;
  text: string;
  onSkip: () => void;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Guidad start: en pulserande ring runt det man ska trycka på och en pratbubbla från Sigge.
 * Visar i stället för att berätta – fungerar även för elever som inte läser så mycket än.
 */
export function Coach({ target, text, onSkip }: Props) {
  const [box, setBox] = useState<Box | null>(null);
  const targetRef = useRef(target);
  targetRef.current = target;

  useEffect(() => {
    let raf = 0;
    let last = '';
    const tick = () => {
      const el = targetRef.current();
      const r = el?.getBoundingClientRect();
      const next = r && r.width > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
      const key = next ? `${Math.round(next.x)},${Math.round(next.y)},${Math.round(next.w)},${Math.round(next.h)}` : '';
      if (key !== last) {
        last = key;
        setBox(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!box) return null;
  const pad = 6;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bubbleW = Math.min(300, vw - 24);
  // Bubblan under målet om det finns plats, annars ovanför.
  const below = box.y + box.h + 150 < vh;
  const left = Math.max(12, Math.min(vw - bubbleW - 12, box.x + box.w / 2 - bubbleW / 2));
  const arrowX = Math.max(18, Math.min(bubbleW - 18, box.x + box.w / 2 - left));

  return (
    <>
      <div
        className="coach-ring"
        aria-hidden="true"
        style={{ left: box.x - pad, top: box.y - pad, width: box.w + pad * 2, height: box.h + pad * 2 }}
      />
      <div
        className={`coach-bubble ${below ? 'below' : 'above'}`}
        role="status"
        style={{
          left,
          width: bubbleW,
          ...(below ? { top: box.y + box.h + pad + 14 } : { bottom: vh - box.y + pad + 14 }),
          ['--arrow-x' as string]: `${arrowX}px`,
        }}
      >
        <p>
          <span aria-hidden="true">🐢 </span>
          {text} <SpeakButton text={text} what="tipset" auto />
        </p>
        <button type="button" className="link-button" onClick={onSkip}>
          Jag klarar mig själv
        </button>
      </div>
    </>
  );
}
