import { useEffect, useRef } from 'react';
import { DEFAULT_COLOR } from '../engine/interpreter';
import { drawDutt, type Mood } from './drawDutt';

interface Props {
  size?: number;
  mood?: Mood;
  hat?: string;
  label?: string;
}

/** Dutt som en liten bild, t.ex. i garderoben och introduktionen. */
export function DuttAvatar({ size = 96, mood = 'happy', hat, label }: Props) {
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
    drawDutt(ctx, { x: 32, y: 40, heading: 0, penDown: true, color: DEFAULT_COLOR }, { mood, hat });
  }, [size, mood, hat]);
  return (
    <canvas
      ref={ref}
      className="dutt-avatar"
      style={{ width: size, height: size }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
