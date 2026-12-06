import { useEffect, useRef } from 'react';
import { DEFAULT_COLOR } from '../engine/interpreter';
import { drawSigge, type Mood } from './drawSigge';

interface Props {
  size?: number;
  mood?: Mood;
  hat?: string;
  label?: string;
  /** Antal guldfjäll på skalet (ett per märke). */
  lights?: number;
  /** Logotypen: Sigge åker åt höger och lämnar ett rosa streck efter sig. */
  trail?: boolean;
}

/** Sigge som en liten bild, t.ex. i garderoben och introduktionen. */
export function SiggeAvatar({ size = 96, mood = 'happy', hat, label, lights = 0, trail = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = size * dpr;
    c.height = size * dpr;
    const s = (size / 64) * dpr;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, 64, 64);
    if (trail) {
      // Strecket Sigge just har ritat, och två fartstreck – programmering i rörelse.
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#c2185b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(3, 36);
      ctx.lineTo(34, 36);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(27,27,47,0.35)';
      ctx.lineWidth = 2.5;
      for (const [x1, x2, y] of [[8, 20, 25], [12, 22, 46]]) {
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();
      }
      drawSigge(ctx, { x: 42, y: 36, heading: 90, penDown: true, color: DEFAULT_COLOR }, { mood, hat, lights, scale: 0.95 });
      return;
    }
    drawSigge(ctx, { x: 32, y: 38, heading: 0, penDown: true, color: DEFAULT_COLOR }, { mood, hat, lights, scale: 1.15 });
  }, [size, mood, hat, lights, trail]);
  return (
    <canvas
      ref={ref}
      className="sigge-avatar"
      style={{ width: size, height: size }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
