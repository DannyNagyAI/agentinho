import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Program } from '../engine/commands';
import { run } from '../engine/interpreter';
import { drawSigge } from '../game/drawSigge';

interface Pattern {
  name: string;
  program: Program;
  /** Hur många sträckor varje varv i den yttre loopen ritar (för färgbytet). */
  perLoop: number;
}

const rep = (n: number, body: Program): Program[number] => ({ op: 'repeat', n, body });
const fd = (n: number): Program[number] => ({ op: 'forward', n });
const rt = (deg: number): Program[number] => ({ op: 'turn', dir: 'right', deg });

/** Mönstren Sigge ritar på startsidan – riktiga program som eleverna själva kan bygga. */
const PATTERNS: Pattern[] = [
  {
    name: 'en blomma av kvadrater',
    program: [rep(12, [rep(4, [fd(95), rt(90)]), rt(30)])],
    perLoop: 4,
  },
  {
    name: 'en rosett av sexhörningar',
    program: [rep(10, [rep(6, [fd(58), rt(60)]), rt(36)])],
    perLoop: 6,
  },
  {
    name: 'en stjärna av trianglar',
    program: [rep(9, [rep(3, [fd(120), rt(120)]), rt(40)])],
    perLoop: 3,
  },
];

const COLORS = ['#c2185b', '#d1495b', '#e0662f', '#e8a317', '#3f9b5a', '#2f7fb3', '#2958b5', '#6a3fc0', '#a3367a'];
const SIZE = 400;
const DRAW_MS = 7000;
const HOLD_MS = 2200;
const FADE_MS = 700;

function reduceMotion(): boolean {
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Placera mönstret mitt på ritytan: kör en gång och flytta starten så att bilden centreras. */
function layout(p: Pattern) {
  const probe = run(p.program, { x: 0, y: 0, heading: 0 }).segments;
  const xs = probe.flatMap((s) => [s.from.x, s.to.x]);
  const ys = probe.flatMap((s) => [s.from.y, s.to.y]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const start = { x: SIZE / 2 - cx, y: SIZE / 2 - cy, heading: 0 };
  const segs = run(p.program, start).segments;
  const lens = segs.map((s) => Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y));
  return { start, segs, lens, total: lens.reduce((a, b) => a + b, 0) };
}

/**
 * Startsidans hjälte: Sigge loopar och ritar vackra mönster, ett i taget, om och om igen.
 * Programmet visas bredvid och biten som körs lyser. Ingen elevkod – bara vår egen tolk.
 */
export function HeroLoop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pi, setPi] = useState(0);
  const [active, setActive] = useState(-1);
  const pattern = PATTERNS[pi];

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = SIZE * dpr;
    c.height = SIZE * dpr;
    const { start, segs, lens, total } = layout(pattern);
    const still = reduceMotion();
    let raf = 0;
    let t0 = performance.now();
    let visible = true;
    let lastActive = -2;

    const frame = (now: number) => {
      const t = still ? DRAW_MS : now - t0;
      const drawn = Math.min(1, t / DRAW_MS) * total;
      const fade = still ? 1 : t > DRAW_MS + HOLD_MS ? Math.max(0, 1 - (t - DRAW_MS - HOLD_MS) / FADE_MS) : 1;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      // Rutat papper
      ctx.strokeStyle = '#f1e9dc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let g = 25; g < SIZE; g += 25) {
        ctx.moveTo(g, 0);
        ctx.lineTo(g, SIZE);
        ctx.moveTo(0, g);
        ctx.lineTo(SIZE, g);
      }
      ctx.stroke();

      // Linjerna, färg per varv i den yttre loopen
      ctx.globalAlpha = fade;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      let left = drawn;
      let pos = { x: start.x, y: start.y };
      let heading = 0;
      let seg = 0;
      let segF = 0;
      for (let i = 0; i < segs.length && left > 0; i++) {
        const s = segs[i];
        const f = Math.min(1, left / lens[i]);
        const x = s.from.x + (s.to.x - s.from.x) * f;
        const y = s.from.y + (s.to.y - s.from.y) * f;
        ctx.strokeStyle = COLORS[Math.floor(i / pattern.perLoop) % COLORS.length];
        ctx.beginPath();
        ctx.moveTo(s.from.x, s.from.y);
        ctx.lineTo(x, y);
        ctx.stroke();
        pos = { x, y };
        heading = (Math.atan2(s.to.x - s.from.x, -(s.to.y - s.from.y)) * 180) / Math.PI;
        seg = i;
        segF = f;
        left -= lens[i];
      }
      ctx.globalAlpha = 1;

      const done = drawn >= total;
      drawSigge(ctx, { ...pos, heading, penDown: true, color: COLORS[0] }, {
        mood: done ? 'happy' : 'normal',
        scale: 0.85,
        walk: done || still ? undefined : now,
        hop: done && !still ? Math.max(0, Math.sin((t - DRAW_MS) / 140) * 6) : 0,
      });

      // Vilken bit körs? Mitt på en sträcka: "gå fram". I slutet: svängen – och efter
      // sista sidan i den inre loopen också den yttre svängen som vrider hela figuren.
      const lastSide = seg % pattern.perLoop === pattern.perLoop - 1;
      const a = done ? -1 : segF < 0.82 ? 2 : lastSide ? 4 : 3;
      if (a !== lastActive) {
        lastActive = a;
        setActive(a);
      }

      if (still) return;
      if (t > DRAW_MS + HOLD_MS + FADE_MS) {
        setPi((i) => (i + 1) % PATTERNS.length);
        return;
      }
      if (visible) raf = requestAnimationFrame(frame);
    };

    // Spara batteri: rita bara när bilden syns och fliken är aktiv.
    const io =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([e]) => {
            const was = visible;
            visible = e.isIntersecting && !document.hidden;
            if (visible && !was) {
              t0 = performance.now() - Math.min(DRAW_MS, performance.now() - t0);
              raf = requestAnimationFrame(frame);
            }
          })
        : null;
    io?.observe(c);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, [pattern]);

  let n = 0;
  /** Koden som pusselbitar, byggd direkt från programmet. Numren följer körordningen (för markeringen). */
  const code = (prog: Program): ReactNode =>
    prog.map((c) => {
      const i = n++;
      const on = active === i ? ' on' : '';
      if (c.op === 'repeat')
        return (
          <span key={i} className="code-loop">
            <span className={`mini-piece loop${on}`}>🔁 upprepa {c.n}</span>
            <span className="code-body">{code(c.body)}</span>
          </span>
        );
      if (c.op === 'forward') return <span key={i} className={`mini-piece move${on}`}>↑ gå fram {c.n}</span>;
      if (c.op === 'turn') return <span key={i} className={`mini-piece turn${on}`}>↻ sväng {c.deg}°</span>;
      return null;
    });

  return (
    <div className="hero-loop-wrap">
    <div className="hero-loop">
      <canvas
        ref={canvas}
        className="hero-loop-canvas"
        role="img"
        aria-label={`Sköldpaddan Sigge loopar och ritar ${pattern.name} i regnbågens färger.`}
      />
      </div>
      <p className="hero-code" aria-hidden="true">
        {code(pattern.program)}
      </p>
    </div>
  );
}
