import { getSettings } from './settings';

/**
 * Egen, liten konfetti – ingen extern kod. Ritas på en canvas ovanpå sidan
 * som inte tar emot klick och som försvinner när konfettin har landat.
 * Visas bara när "Effekter" är på.
 */
type Shape = 'rect' | 'circle' | 'star';

interface Piece {
  x: number; y: number; vx: number; vy: number;
  rot: number; vr: number; size: number; color: string; shape: Shape;
  life: number; wobble: number;
}

const PALETTE = ['#c2185b', '#ffd23f', '#2f5fb3', '#1e7b4a', '#ff8a3d', '#6a1b9a', '#00a6a6'];
const GOLD = ['#ffd23f', '#ffb703', '#ffe58a', '#f4a300'];

let canvas: HTMLCanvasElement | null = null;
let pieces: Piece[] = [];
let raf: number | null = null;
let last = 0;

function ensureCanvas(): CanvasRenderingContext2D | null {
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
  }
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== Math.round(w * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function star(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function tick(now: number) {
  const ctx = ensureCanvas();
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  pieces = pieces.filter((p) => p.y < window.innerHeight + 40 && p.life > 0);
  for (const p of pieces) {
    p.vy += 900 * dt;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.wobble += dt * 8;
    p.x += (p.vx + Math.sin(p.wobble) * 30) * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.life -= dt;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === 'rect') {
      ctx.scale(1, Math.abs(Math.cos(p.wobble)) * 0.8 + 0.2);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      star(ctx, p.size / 1.6);
    }
    ctx.restore();
  }
  if (pieces.length > 0) {
    raf = requestAnimationFrame(tick);
  } else {
    raf = null;
    canvas.remove();
    canvas = null;
  }
}

export interface BurstOptions {
  /** Startpunkt i fönstret (px). Standard: mitten nedtill. */
  x?: number;
  y?: number;
  count?: number;
  /** Spridning i grader runt rakt upp. */
  spread?: number;
  power?: number;
  gold?: boolean;
  stars?: boolean;
}

export function confetti(opts: BurstOptions = {}): void {
  if (!getSettings().effects) return;
  const x = opts.x ?? window.innerWidth / 2;
  const y = opts.y ?? window.innerHeight * 0.75;
  const count = opts.count ?? 120;
  const spread = ((opts.spread ?? 70) * Math.PI) / 180;
  const power = opts.power ?? 900;
  const colors = opts.gold ? GOLD : PALETTE;
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread * 2;
    const speed = power * (0.45 + Math.random() * 0.6);
    const shapes: Shape[] = opts.stars ? ['star', 'star', 'circle'] : ['rect', 'rect', 'circle', 'star'];
    pieces.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 12,
      size: 8 + Math.random() * 8,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      life: 3 + Math.random() * 1.5,
      wobble: Math.random() * 10,
    });
  }
  if (raf === null) {
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

/** Konfetti från ett element på sidan (t.ex. ritytan eller ett märke). */
export function confettiFrom(el: Element | null, opts: BurstOptions = {}): void {
  if (!el) return confetti(opts);
  const r = el.getBoundingClientRect();
  confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, ...opts });
}

/** Fyrverkeri: flera salvor över hela skärmen. */
export function fireworks(): void {
  if (!getSettings().effects) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  confetti({ x: w * 0.1, y: h, spread: 25, power: 1300, count: 90 });
  confetti({ x: w * 0.9, y: h, spread: 25, power: 1300, count: 90 });
  [300, 700, 1100, 1500].forEach((delay, i) =>
    window.setTimeout(
      () => confetti({ x: w * (0.2 + 0.2 * i), y: h * 0.45, spread: 180, power: 550, count: 70, stars: i % 2 === 0, gold: i === 3 }),
      delay,
    ),
  );
}
