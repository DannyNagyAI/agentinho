import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import type { Segment } from '../engine/geometry';
import { DEFAULT_COLOR, type DrawnSegment, type RunResult, type StartPosition, type Step, type TurtleState } from '../engine/interpreter';
import { drawDutt, type Mood } from './drawDutt';

export interface StageHandle {
  /** Spelar upp ett körresultat. Anropar onDone när uppspelningen är klar. */
  play(result: RunResult, onDone: () => void): void;
  stop(): void;
  reset(): void;
  setMood(mood: Mood): void;
  /** Dutt hoppar, snurrar och strör stjärnor. */
  celebrate(big?: boolean): void;
  /** Bilden utan rutnät och mål, som PNG (data-URL). */
  snapshot(): string | null;
}

interface Props {
  width: number;
  height: number;
  start: StartPosition;
  target: Segment[];
  label: string;
  /** Glitter, hopp och blinkningar. Av = lugn, stillastående figur. */
  effects: boolean;
}

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string; star: boolean;
}

interface Playback {
  steps: Step[];
  ends: number[];
  idx: number;
  t0: number | null;
  onDone: () => void;
}

const MOVE_SPEED = 260; // steg per sekund
const TURN_SPEED = 540; // grader per sekund
const MAX_TOTAL_MS = 8000; // långa program spelas upp snabbare
const CELEBRATE_MS = 1400;
const SPARKLE = ['#ffd23f', '#ffb703', '#ff8a3d', '#c2185b', '#6a5acd'];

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

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.35;
    const a = (i * Math.PI) / 4;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

export const Stage = forwardRef<StageHandle, Props>(function Stage({ width, height, start, target, label, effects }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const startState = useCallback((): TurtleState => ({ ...start, penDown: true, color: DEFAULT_COLOR }), [start]);

  // Allt som ritas ligger i refs så att en enda animationsloop kan rita om vid behov.
  const segments = useRef<DrawnSegment[]>([]);
  const partial = useRef<DrawnSegment | null>(null);
  const turtle = useRef<TurtleState>(startState());
  const mood = useRef<Mood>('normal');
  const particles = useRef<Particle[]>([]);
  const celebrateAt = useRef<{ t: number; big: boolean } | null>(null);
  const blinkUntil = useRef(0);
  const playback = useRef<Playback | null>(null);
  const raf = useRef<number | null>(null);
  const lastT = useRef(0);
  const effectsRef = useRef(effects);
  effectsRef.current = effects;

  const paint = useCallback(
    (now: number, opts: { clean?: boolean } = {}) => {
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
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (!opts.clean) {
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
        ctx.strokeStyle = 'rgba(106, 90, 205, 0.22)';
        ctx.lineWidth = 12;
        ctx.beginPath();
        for (const s of target) {
          ctx.moveTo(s.from.x, s.from.y);
          ctx.lineTo(s.to.x, s.to.y);
        }
        ctx.stroke();
      }

      // Det eleven ritat
      ctx.lineWidth = 4;
      const all = partial.current ? [...segments.current, partial.current] : segments.current;
      for (const s of all) {
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(s.from.x, s.from.y);
        ctx.lineTo(s.to.x, s.to.y);
        ctx.stroke();
      }
      if (opts.clean) return;

      // Glitter
      const dt = Math.min(0.05, Math.max(0, (now - lastT.current) / 1000));
      lastT.current = now;
      particles.current = particles.current.filter((p) => (p.life -= dt) > 0);
      for (const p of particles.current) {
        p.vy += 120 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        if (p.star) starPath(ctx, p.x, p.y, p.size);
        else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Dutt
      let hop = 0;
      let spin = 0;
      let scaleD = 1;
      const cel = celebrateAt.current;
      if (cel) {
        const p = (now - cel.t) / CELEBRATE_MS;
        if (p >= 1) celebrateAt.current = null;
        else {
          const hops = cel.big ? 3 : 2;
          hop = Math.abs(Math.sin(p * Math.PI * hops)) * (cel.big ? 26 : 18) * (1 - p * 0.5);
          spin = cel.big ? p * 720 : Math.sin(p * Math.PI * 4) * 20;
          scaleD = 1 + Math.sin(p * Math.PI) * 0.25;
        }
      }
      drawDutt(ctx, turtle.current, { mood: mood.current, blink: now < blinkUntil.current, hop, spin, scale: scaleD });
    },
    [width, height, target],
  );

  const loop = useCallback(
    (now: number) => {
      const pb = playback.current;
      if (pb) {
        pb.t0 ??= now;
        const t = now - pb.t0;
        while (pb.idx < pb.steps.length && t >= pb.ends[pb.idx]) {
          const s = pb.steps[pb.idx];
          if (s.kind === 'move' && s.drawn) segments.current.push({ from: s.before, to: s.after, color: s.before.color });
          pb.idx++;
        }
        if (pb.idx >= pb.steps.length) {
          partial.current = null;
          if (pb.steps.length) turtle.current = pb.steps[pb.steps.length - 1].after;
          playback.current = null;
          pb.onDone();
        } else {
          const s = pb.steps[pb.idx];
          const begin = pb.idx === 0 ? 0 : pb.ends[pb.idx - 1];
          const span = pb.ends[pb.idx] - begin;
          const st = lerpState(s, span > 0 ? (t - begin) / span : 1);
          turtle.current = st;
          partial.current = s.kind === 'move' && s.drawn ? { from: s.before, to: { x: st.x, y: st.y }, color: s.before.color } : null;
          // Glitterspår bakom pennan
          if (effectsRef.current && partial.current && Math.random() < 0.6) {
            particles.current.push({
              x: st.x + (Math.random() - 0.5) * 6, y: st.y + (Math.random() - 0.5) * 6,
              vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20,
              life: 0.5, max: 0.5, size: 2 + Math.random() * 3, color: SPARKLE[Math.floor(Math.random() * SPARKLE.length)], star: Math.random() < 0.3,
            });
          }
        }
      }
      paint(now);
      const busy = playback.current || particles.current.length > 0 || celebrateAt.current || now < blinkUntil.current;
      raf.current = busy ? requestAnimationFrame(loop) : null;
      // En sista omritning när en blinkning just tagit slut.
      if (!busy && blinkUntil.current > 0) {
        blinkUntil.current = 0;
        paint(now);
      }
    },
    [paint],
  );

  const kick = useCallback(() => {
    if (raf.current === null) {
      lastT.current = performance.now();
      raf.current = requestAnimationFrame(loop);
    }
  }, [loop]);

  const cancel = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
  };

  useImperativeHandle(ref, () => ({
    play(result, onDone) {
      segments.current = [];
      partial.current = null;
      turtle.current = startState();
      mood.current = 'normal';
      celebrateAt.current = null;
      const durations = result.steps.map(stepDuration);
      const total = durations.reduce((a, b) => a + b, 0);
      let speedUp = Math.max(1, total / MAX_TOTAL_MS);
      if (prefersReducedMotion()) speedUp *= 4;
      const ends: number[] = [];
      durations.reduce((acc, d, i) => (ends[i] = acc + d / speedUp), 0);
      playback.current = { steps: result.steps, ends, idx: 0, t0: null, onDone };
      kick();
    },
    stop() {
      playback.current = null;
      partial.current = null;
      paint(performance.now());
    },
    reset() {
      playback.current = null;
      segments.current = [];
      partial.current = null;
      turtle.current = startState();
      mood.current = 'normal';
      celebrateAt.current = null;
      particles.current = [];
      paint(performance.now());
    },
    setMood(m) {
      mood.current = m;
      if (raf.current === null) paint(performance.now());
    },
    celebrate(big = false) {
      mood.current = 'happy';
      if (!effectsRef.current) {
        paint(performance.now());
        return;
      }
      celebrateAt.current = { t: performance.now(), big };
      const { x, y } = turtle.current;
      const n = big ? 40 : 22;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const v = 60 + Math.random() * (big ? 140 : 90);
        particles.current.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
          life: 1.1, max: 1.1, size: 3 + Math.random() * 4, color: SPARKLE[i % SPARKLE.length], star: true,
        });
      }
      kick();
    },
    snapshot() {
      const c = canvas.current;
      if (!c) return null;
      paint(performance.now(), { clean: true });
      const url = c.toDataURL('image/png');
      paint(performance.now());
      return url;
    },
  }));

  // Ny nivå: rita startläget.
  useEffect(() => {
    turtle.current = startState();
    segments.current = [];
    paint(performance.now());
    const c = canvas.current;
    if (!c) return;
    const ro = new ResizeObserver(() => {
      if (raf.current === null) paint(performance.now());
    });
    ro.observe(c);
    return () => {
      ro.disconnect();
      cancel();
    };
  }, [paint, startState]);

  // Dutt blinkar ibland när effekter är på.
  useEffect(() => {
    if (!effects) return;
    const id = window.setInterval(() => {
      if (playback.current || mood.current === 'happy') return;
      blinkUntil.current = performance.now() + 140;
      kick();
    }, 3800);
    return () => window.clearInterval(id);
  }, [effects, kick]);

  return <canvas ref={canvas} className="stage-canvas" width={width} height={height} role="img" aria-label={label} />;
});
