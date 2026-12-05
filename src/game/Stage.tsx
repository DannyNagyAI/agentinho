import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import type { Segment } from '../engine/geometry';
import { DEFAULT_COLOR, type DrawnSegment, type RunResult, type StartPosition, type Step, type TurtleState } from '../engine/interpreter';
import { drawDutt } from './drawDutt';

export interface StageHandle {
  /** Spelar upp ett körresultat. Anropar onDone när uppspelningen är klar. */
  play(result: RunResult, onDone: () => void): void;
  stop(): void;
  reset(): void;
}

interface Props {
  width: number;
  height: number;
  start: StartPosition;
  target: Segment[];
  label: string;
}

const MOVE_SPEED = 260; // steg per sekund
const TURN_SPEED = 540; // grader per sekund
const MAX_TOTAL_MS = 8000; // långa program spelas upp snabbare

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function stepDuration(s: Step): number {
  if (s.kind === 'move') return (Math.hypot(s.after.x - s.before.x, s.after.y - s.before.y) / MOVE_SPEED) * 1000;
  if (s.kind === 'turn') {
    let d = Math.abs(s.after.heading - s.before.heading) % 360;
    if (d > 180) d = 360 - d;
    return (d / TURN_SPEED) * 1000;
  }
  return 60;
}

function lerpState(s: Step, t: number): TurtleState {
  const a = s.before;
  const b = s.after;
  if (s.kind === 'turn') {
    let d = b.heading - a.heading;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return { ...a, heading: a.heading + d * t };
  }
  if (s.kind === 'move') return { ...a, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  return t < 1 ? a : b;
}

export const Stage = forwardRef<StageHandle, Props>(function Stage({ width, height, start, target, label }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const raf = useRef<number | null>(null);
  const lastFrame = useRef<[DrawnSegment[], DrawnSegment | null, TurtleState] | null>(null);
  const startState: TurtleState = { ...start, penDown: true, color: DEFAULT_COLOR };

  const draw = useCallback(
    (segments: DrawnSegment[], partial: DrawnSegment | null, turtle: TurtleState) => {
      lastFrame.current = [segments, partial, turtle];
      const c = canvas.current;
      const ctx = c?.getContext('2d');
      if (!c || !ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const cssW = c.clientWidth || width;
      const scale = (cssW / width) * dpr;
      if (c.width !== Math.round(width * scale)) {
        c.width = Math.round(width * scale);
        c.height = Math.round(height * scale);
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Rutnät
      ctx.strokeStyle = '#efebe4';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 50; x < width; x += 50) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 50; y < height; y += 50) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Målfiguren, svagt i bakgrunden
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(106, 90, 205, 0.22)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      for (const s of target) {
        ctx.moveTo(s.from.x, s.from.y);
        ctx.lineTo(s.to.x, s.to.y);
      }
      ctx.stroke();

      // Det eleven ritat
      ctx.lineWidth = 4;
      for (const s of partial ? [...segments, partial] : segments) {
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(s.from.x, s.from.y);
        ctx.lineTo(s.to.x, s.to.y);
        ctx.stroke();
      }

      drawDutt(ctx, turtle);
    },
    [width, height, target],
  );

  const cancel = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
  };

  useImperativeHandle(ref, () => ({
    play(result, onDone) {
      cancel();
      const steps = result.steps;
      const durations = steps.map(stepDuration);
      const total = durations.reduce((a, b) => a + b, 0);
      let speedUp = Math.max(1, total / MAX_TOTAL_MS);
      if (prefersReducedMotion()) speedUp *= 4;
      const ends: number[] = [];
      durations.reduce((acc, d, i) => (ends[i] = acc + d / speedUp), 0);

      const done: DrawnSegment[] = [];
      let idx = 0;
      let t0: number | null = null;

      const frame = (now: number) => {
        t0 ??= now;
        const t = now - t0;
        while (idx < steps.length && t >= ends[idx]) {
          const s = steps[idx];
          if (s.kind === 'move' && s.drawn) done.push({ from: s.before, to: s.after, color: s.before.color });
          idx++;
        }
        if (idx >= steps.length) {
          draw(done, null, steps.length ? steps[steps.length - 1].after : startState);
          raf.current = null;
          onDone();
          return;
        }
        const s = steps[idx];
        const begin = idx === 0 ? 0 : ends[idx - 1];
        const span = ends[idx] - begin;
        const p = span > 0 ? (t - begin) / span : 1;
        const turtle = lerpState(s, p);
        const partial = s.kind === 'move' && s.drawn ? { from: s.before, to: { x: turtle.x, y: turtle.y }, color: s.before.color } : null;
        draw(done, partial, turtle);
        raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    },
    stop() {
      cancel();
    },
    reset() {
      cancel();
      draw([], null, startState);
    },
  }));

  // Rita startläget när nivån eller storleken ändras.
  useEffect(() => {
    draw([], null, startState);
    const c = canvas.current;
    if (!c) return;
    const ro = new ResizeObserver(() => {
      if (raf.current === null && lastFrame.current) draw(...lastFrame.current);
    });
    ro.observe(c);
    return () => {
      ro.disconnect();
      cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw, start.x, start.y, start.heading]);

  return <canvas ref={canvas} className="stage-canvas" width={width} height={height} role="img" aria-label={label} />;
});
