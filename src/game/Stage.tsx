import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import type { Segment } from '../engine/geometry';
import { DEFAULT_COLOR, type DrawnSegment, type RunResult, type StartPosition, type Step, type TurtleState } from '../engine/interpreter';
import { drawSigge, type Mood } from './drawSigge';

export interface PlayOptions {
  /** Steg för steg: stannar efter varje steg tills stepOnce() anropas. */
  stepping?: boolean;
  /** Anropas när ett nytt steg blir aktivt (null = klart). */
  onStep?: (index: number, step: Step | null, total: number) => void;
}

export interface StageHandle {
  /** Spelar upp ett körresultat. Anropar onDone när uppspelningen är klar. */
  play(result: RunResult, onDone: () => void, opts?: PlayOptions): void;
  /** Kör nästa steg (i stegläge). */
  stepOnce(): void;
  /** Lämnar stegläget och kör resten i vanlig fart. */
  runRest(): void;
  isPlaying(): boolean;
  stop(): void;
  reset(): void;
  setMood(mood: Mood): void;
  /** Sigge hoppar, snurrar och strör stjärnor. */
  celebrate(big?: boolean): void;
  /** Visar på ritytan var figuren skiljer sig från målet: saknas (orange, blinkar) och i onödan (rött). */
  showDiff(missing: Segment[], extra: Segment[]): void;
  /** Bilden utan rutnät och mål, som PNG (data-URL). */
  snapshot(): string | null;
  /**
   * Tidsresa: visa programmet som det ser ut efter `k` steg – direkt, utan animation.
   * Används när eleven spolar med reglaget eller drar i ett tal.
   */
  showAt(result: RunResult, k: number): void;
}

interface Props {
  width: number;
  height: number;
  start: StartPosition;
  target: Segment[];
  label: string;
  /** Glitter, hopp och blinkningar. Av = lugn, stillastående figur. */
  effects: boolean;
  /** Uppspelningsfart: 0.5 = långsamt, 1 = normalt, 2.5 = snabbt. */
  speed?: number;
  /** Sigges hatt. */
  hat?: string;
  /** Antal guldfjäll på Sigges skal (ett per märke). */
  lights?: number;
  /** Förhandsvisning: vägen programmet kommer att rita, som en streckad skugga. */
  preview?: DrawnSegment[] | null;
  /** Rita förhandsvisningen heldragen (Vinkellabbet) i stället för streckad. */
  previewSolid?: boolean;
}

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string; star: boolean;
}

interface Playback {
  steps: Step[];
  ends: number[];
  idx: number;
  /** Virtuell tid i ms (påverkas av farten). */
  vt: number;
  lastNow: number | null;
  /** Längst fram tiden får gå (för stegläget). */
  limit: number;
  target: number;
  stepping: boolean;
  reported: number;
  onDone: () => void;
  onStep?: PlayOptions['onStep'];
}

interface Arc {
  x: number;
  y: number;
  from: number;
  delta: number;
  total: number;
  alpha: number;
}

const MOVE_SPEED = 260; // steg per sekund
const TURN_SPEED = 540; // grader per sekund
const MAX_TOTAL_MS = 8000; // långa program spelas upp snabbare
const CELEBRATE_MS = 1400;
const DIFF_PULSE_MS = 3200;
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

export const Stage = forwardRef<StageHandle, Props>(function Stage(
  { width, height, start, target, label, effects, speed = 1, hat, lights = 0, preview = null, previewSolid = false },
  ref,
) {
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
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const hatRef = useRef(hat);
  hatRef.current = hat;
  const lightsRef = useRef(lights);
  lightsRef.current = lights;
  const previewRef = useRef(preview);
  previewRef.current = preview;
  const solidRef = useRef(previewSolid);
  solidRef.current = previewSolid;
  const arc = useRef<Arc | null>(null);
  const diff = useRef<{ missing: Segment[]; extra: Segment[]; t0: number } | null>(null);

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

      // Förhandsvisning (streckad) – bara när inget spelas upp
      const pv = previewRef.current;
      if (pv && pv.length > 0 && !playback.current) {
        ctx.save();
        ctx.globalAlpha = solidRef.current ? 0.9 : 0.5;
        ctx.lineWidth = 3;
        if (!solidRef.current) ctx.setLineDash([7, 6]);
        for (const s of pv) {
          ctx.strokeStyle = s.color;
          ctx.beginPath();
          ctx.moveTo(s.from.x, s.from.y);
          ctx.lineTo(s.to.x, s.to.y);
          ctx.stroke();
        }
        ctx.restore();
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

      // Skillnad mot målet
      const d = diff.current;
      if (d) {
        const age = now - d.t0;
        const pulse = age < DIFF_PULSE_MS && !prefersReducedMotion() ? 0.55 + 0.45 * Math.sin(age / 160) : 1;
        ctx.save();
        ctx.lineWidth = 9;
        ctx.globalAlpha = 0.85 * pulse;
        ctx.strokeStyle = '#ff8a3d';
        ctx.shadowColor = '#ffb703';
        ctx.shadowBlur = 10;
        for (const s of d.missing) {
          ctx.beginPath();
          ctx.moveTo(s.from.x, s.from.y);
          ctx.lineTo(s.to.x, s.to.y);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#d32f2f';
        ctx.setLineDash([2, 7]);
        for (const s of d.extra) {
          ctx.beginPath();
          ctx.moveTo(s.from.x, s.from.y);
          ctx.lineTo(s.to.x, s.to.y);
          ctx.stroke();
        }
        ctx.restore();
      }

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

      // Svängbåge: streckad linje = gamla riktningen, båge = hur mycket Sigge svänger.
      const a = arc.current;
      if (a && a.alpha > 0) {
        const rad = (h: number) => ((h - 90) * Math.PI) / 180;
        const r = 34;
        ctx.save();
        ctx.globalAlpha = a.alpha;
        ctx.strokeStyle = '#b35400';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + Math.cos(rad(a.from)) * (r + 22), a.y + Math.sin(rad(a.from)) * (r + 22));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(a.x, a.y, r, rad(a.from), rad(a.from + a.delta), a.delta < 0);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + Math.cos(rad(a.from + a.delta)) * (r + 22), a.y + Math.sin(rad(a.from + a.delta)) * (r + 22));
        ctx.stroke();
        // Etikett
        const mid = rad(a.from + a.delta / 2);
        const lx = Math.min(width - 26, Math.max(26, a.x + Math.cos(mid) * (r + 20)));
        const ly = Math.min(height - 14, Math.max(14, a.y + Math.sin(mid) * (r + 20)));
        const text = `${Math.round(Math.abs(a.delta))}°`;
        ctx.font = '600 14px Lexend, system-ui, sans-serif';
        const tw = ctx.measureText(text).width;
        ctx.fillStyle = '#fff4dc';
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') ctx.roundRect(lx - tw / 2 - 6, ly - 11, tw + 12, 22, 8);
        else ctx.rect(lx - tw / 2 - 6, ly - 11, tw + 12, 22);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#6b3300';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, lx, ly + 1);
        ctx.restore();
      }

      // Sigge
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
      const walking = partial.current !== null || (playback.current !== null && arc.current !== null && arc.current.delta !== arc.current.total);
      drawSigge(ctx, turtle.current, {
        mood: mood.current,
        blink: now < blinkUntil.current,
        hop,
        spin,
        scale: scaleD * 1.25,
        hat: hatRef.current,
        lights: lightsRef.current,
        walk: walking && !prefersReducedMotion() ? now : undefined,
      });
    },
    [width, height, target],
  );

  const loop = useCallback(
    (now: number) => {
      const pb = playback.current;
      if (pb) {
        const dt = pb.lastNow === null ? 0 : now - pb.lastNow;
        pb.lastNow = now;
        pb.vt = Math.min(pb.limit, pb.vt + dt * speedRef.current);
        const t = pb.vt;
        while (pb.idx < pb.steps.length && t >= pb.ends[pb.idx]) {
          const s = pb.steps[pb.idx];
          if (s.kind === 'move' && s.drawn) segments.current.push({ from: s.before, to: s.after, color: s.before.color });
          turtle.current = s.after;
          pb.idx++;
        }
        const paused = pb.stepping && t >= pb.limit;
        const active = paused ? pb.idx - 1 : pb.idx;
        if (active !== pb.reported && pb.idx < pb.steps.length) {
          pb.reported = active;
          pb.onStep?.(active, pb.steps[active] ?? null, pb.steps.length);
        }

        // Svängbågen: syns under svängen och tonar ut under nästa steg.
        const cur = pb.steps[pb.idx];
        const prev = pb.steps[pb.idx - 1];
        const begin = pb.idx === 0 ? 0 : pb.ends[pb.idx - 1];
        const span = cur ? pb.ends[pb.idx] - begin : 0;
        const p = cur && span > 0 ? Math.max(0, Math.min(1, (t - begin) / span)) : 0;
        if (cur && cur.kind === 'turn' && p > 0) {
          arc.current = { x: cur.before.x, y: cur.before.y, from: cur.before.heading, delta: cur.delta * p, total: cur.delta, alpha: 1 };
        } else if (prev && prev.kind === 'turn') {
          arc.current = { x: prev.before.x, y: prev.before.y, from: prev.before.heading, delta: prev.delta, total: prev.delta, alpha: paused ? 1 : Math.max(0, 1 - p * 1.6) };
        } else {
          arc.current = null;
        }

        if (pb.idx >= pb.steps.length) {
          partial.current = null;
          arc.current = null;
          playback.current = null;
          pb.onStep?.(-1, null, pb.steps.length);
          pb.onDone();
        } else if (paused || p === 0) {
          partial.current = null;
        } else {
          const st = lerpState(cur, p);
          turtle.current = st;
          partial.current = cur.kind === 'move' && cur.drawn ? { from: cur.before, to: { x: st.x, y: st.y }, color: cur.before.color } : null;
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
      const animating = playback.current && !(playback.current.stepping && playback.current.vt >= playback.current.limit);
      const pulsing = diff.current !== null && now - diff.current.t0 < DIFF_PULSE_MS;
      const busy = animating || pulsing || particles.current.length > 0 || celebrateAt.current || now < blinkUntil.current;
      raf.current = busy ? requestAnimationFrame(loop) : null;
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
    play(result, onDone, opts = {}) {
      diff.current = null;
      segments.current = [];
      partial.current = null;
      arc.current = null;
      turtle.current = startState();
      mood.current = 'normal';
      celebrateAt.current = null;
      const durations = result.steps.map(stepDuration);
      const total = durations.reduce((a, b) => a + b, 0);
      let speedUp = Math.max(1, total / MAX_TOTAL_MS);
      if (prefersReducedMotion()) speedUp *= 3;
      const ends: number[] = [];
      durations.reduce((acc, d, i) => (ends[i] = acc + d / speedUp), 0);
      const stepping = !!opts.stepping;
      playback.current = {
        steps: result.steps, ends, idx: 0, vt: 0, lastNow: null,
        stepping, target: stepping ? 0 : Infinity, limit: stepping ? (ends[0] ?? 0) : Infinity,
        reported: -2, onDone, onStep: opts.onStep,
      };
      kick();
    },
    stepOnce() {
      const pb = playback.current;
      if (!pb) return;
      // Om förra steget inte är klart än – hoppa fram till dess slut först.
      if (pb.vt < pb.limit) pb.vt = pb.limit;
      pb.target = Math.min(pb.target + 1, pb.steps.length - 1);
      // Hoppa över steg som inte tar någon tid (penna, färg) tillsammans med nästa synliga steg.
      pb.limit = pb.ends[pb.target];
      kick();
    },
    runRest() {
      const pb = playback.current;
      if (!pb) return;
      pb.stepping = false;
      pb.limit = Infinity;
      kick();
    },
    isPlaying() {
      return playback.current !== null;
    },
    stop() {
      playback.current = null;
      partial.current = null;
      arc.current = null;
      paint(performance.now());
    },
    reset() {
      diff.current = null;
      playback.current = null;
      arc.current = null;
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
    showDiff(missing, extra) {
      diff.current = missing.length || extra.length ? { missing, extra, t0: performance.now() } : null;
      kick();
    },
    showAt(result, k) {
      const n = Math.max(0, Math.min(result.steps.length, Math.round(k)));
      playback.current = null;
      partial.current = null;
      diff.current = null;
      celebrateAt.current = null;
      const segs: DrawnSegment[] = [];
      for (let i = 0; i < n; i++) {
        const s = result.steps[i];
        if (s.kind === 'move' && s.drawn) segs.push({ from: { x: s.before.x, y: s.before.y }, to: { x: s.after.x, y: s.after.y }, color: s.after.color });
      }
      segments.current = segs;
      const last = n > 0 ? result.steps[n - 1] : null;
      turtle.current = last ? { ...last.after } : startState();
      // Står vi på en sväng? Visa bågen, så att man ser hur mycket Sigge svängde.
      arc.current =
        last && last.kind === 'turn'
          ? { x: last.before.x, y: last.before.y, from: last.before.heading, delta: last.delta, total: Math.abs(last.delta), alpha: 1 }
          : null;
      mood.current = 'normal';
      if (raf.current === null) paint(performance.now());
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

  // Hatt, guldfjäll eller förhandsvisning ändras: rita om.
  useEffect(() => {
    if (raf.current === null) paint(performance.now());
  }, [hat, lights, preview, paint]);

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

  // Sigge blinkar ibland när effekter är på.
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
