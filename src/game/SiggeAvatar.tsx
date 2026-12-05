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
}

/** Sigge som en liten bild, t.ex. i garderoben och introduktionen. */
export function SiggeAvatar({ size = 96, mood = 'happy', hat, label, lights = 0 }: Props) {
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
    drawSigge(ctx, { x: 32, y: 38, heading: 0, penDown: true, color: DEFAULT_COLOR }, { mood, hat, lights, scale: 1.15 });
  }, [size, mood, hat, lights]);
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
