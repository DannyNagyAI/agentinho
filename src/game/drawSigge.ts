import type { TurtleState } from '../engine/interpreter';

export type Mood = 'normal' | 'happy' | 'thinking';

export interface SiggeLook {
  mood: Mood;
  /** Ögonen är stängda (blinkning). */
  blink?: boolean;
  /** Extra höjd över marken (hopp), i ritenheter. */
  hop?: number;
  /** Extra rotation i grader (snurr). */
  spin?: number;
  /** Storlek, 1 = normal. */
  scale?: number;
  /** Hatt-id (se drawHat), t.ex. "party". */
  hat?: string;
  /** Tid i ms när Sigge går – benen trippar. Utelämna när hon står still. */
  walk?: number;
  /** Antal guldfjäll på skalet (ett per märke), 0–5. */
  lights?: number;
}

const INK = '#1b1b2f';
const SKIN = '#8fcf6a';
const SHELL = '#2f7d4a';
const SCUTE = '#4f9f55';
const GOLD = '#ffc61a';
const LENS = '#1b1b2f';

/**
 * Sigge – spelets egen figur: en cool sköldpadda med solglasögon, sedd ovanifrån.
 * Huvudet pekar i färdriktningen. Pennan sitter mitt i skalet och visar vald färg när den är nere.
 * Fjällen runt skalet blir guld ett i taget när eleven tar märken.
 */
export function drawSigge(ctx: CanvasRenderingContext2D, s: TurtleState, look: SiggeLook = { mood: 'normal' }): void {
  const hop = look.hop ?? 0;
  const tucked = look.mood === 'thinking';
  ctx.save();

  // Skugga på marken (krymper när Sigge hoppar)
  const shadow = Math.max(0.4, 1 - hop / 40);
  ctx.fillStyle = `rgba(27,27,47,${0.15 * shadow})`;
  ctx.beginPath();
  ctx.ellipse(s.x + 2, s.y + 5, 17 * shadow, 10 * shadow, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(s.x, s.y - hop);
  ctx.rotate(((s.heading + (look.spin ?? 0)) * Math.PI) / 180);
  const sc = look.scale ?? 1;
  ctx.scale(sc, sc);
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.8;

  // Ben – trippar när hon går (diagonala par rör sig tillsammans)
  const swing = look.walk === undefined ? 0 : Math.sin(look.walk / 70) * 2.8;
  const legs: [number, number, number][] = [
    [-12, -7, swing],
    [12, -7, -swing],
    [-11, 8, -swing],
    [11, 8, swing],
  ];
  ctx.fillStyle = SKIN;
  for (const [x, y, d] of legs) {
    ctx.beginPath();
    ctx.ellipse(x, y + d, 4.6, 3.6, x < 0 ? -0.5 : 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Svans
  ctx.beginPath();
  ctx.moveTo(-2.5, 12);
  ctx.lineTo(0, 18 + swing * 0.3);
  ctx.lineTo(2.5, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Huvud: indraget under skalet när hon funderar
  const drawHead = () => {
    const hy = tucked ? -13.5 : -18.5;
    ctx.fillStyle = SKIN;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, hy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Solglasögon – syns även när huvudet är indraget (då kikar Sigge fram under skalet).
    ctx.fillStyle = LENS;
    ctx.lineWidth = 1;
    for (const ex of [-3.1, 3.1]) {
      ctx.beginPath();
      ctx.ellipse(ex, hy - 0.8, 2.9, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = LENS;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-0.6, hy - 1.4);
    ctx.lineTo(0.6, hy - 1.4);
    ctx.moveTo(-5.8, hy - 0.4);
    ctx.lineTo(-6.8, hy + 2.2);
    ctx.moveTo(5.8, hy - 0.4);
    ctx.lineTo(6.8, hy + 2.2);
    ctx.stroke();
    // Glans i glasen
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (const ex of [-3.1, 3.1]) {
      ctx.moveTo(ex - 1.6, hy - 0.6);
      ctx.lineTo(ex - 0.4, hy - 2);
    }
    ctx.stroke();
    ctx.strokeStyle = INK;
    if (tucked) return;
    // Mun längst fram: ett brett flin när det gått bra, annars ett nöjt litet leende.
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (look.mood === 'happy') ctx.arc(0, hy - 4.4, 2.6, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(0.8, hy - 4.6, 1.6, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
  };
  if (tucked) drawHead();

  // Skal: mörkgrön kant, ljusare fjäll. Ett fjäll per märke blir guld.
  ctx.lineWidth = 2;
  ctx.fillStyle = SHELL;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const lit = Math.max(0, Math.min(5, look.lights ?? 0));
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 5) * Math.PI * 2;
    const x = Math.cos(a) * 9.4;
    const y = Math.sin(a) * 10.2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = i < lit ? GOLD : SCUTE;
    ctx.beginPath();
    ctx.moveTo(-3.6, -2.6);
    ctx.lineTo(3.6, -2.6);
    ctx.lineTo(4.2, 2.4);
    ctx.lineTo(-4.2, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Mittfjället
  ctx.fillStyle = SCUTE;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    ctx.lineTo(Math.cos(a) * 5.6, Math.sin(a) * 6);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Penna mitt i skalet: fylld = nere (ritar), ring = uppe.
  ctx.lineWidth = 2;
  ctx.strokeStyle = s.penDown ? s.color : INK;
  ctx.fillStyle = s.penDown ? s.color : '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = INK;

  if (!tucked) drawHead();
  ctx.restore();

  if (look.hat && look.hat !== 'none') {
    // Hatten sitter på huvudet men ritas alltid upprätt.
    const r = (tucked ? 13.5 : 18.5) * sc;
    const a = ((s.heading + (look.spin ?? 0)) * Math.PI) / 180;
    ctx.save();
    ctx.translate(s.x + Math.sin(a) * r, s.y - hop - Math.cos(a) * r - 4 * sc);
    ctx.scale(sc * 0.8, sc * 0.8);
    drawHat(ctx, look.hat);
    ctx.restore();
  }
}

/** Hattar ritas alltid upprätt ovanpå Sigge. Origo = toppen av huvudet. */
export function drawHat(ctx: CanvasRenderingContext2D, id: string): void {
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#1b1b2f';
  ctx.lineJoin = 'round';
  const fillStroke = () => {
    ctx.fill();
    ctx.stroke();
  };
  switch (id) {
    case 'party': {
      ctx.fillStyle = '#c2185b';
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(0, -22);
      ctx.lineTo(9, 0);
      ctx.closePath();
      fillStroke();
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2.2;
      for (const y of [-6, -13]) {
        const w = (9 * (22 + y)) / 22;
        ctx.beginPath();
        ctx.moveTo(-w + 1, y);
        ctx.lineTo(w - 1, y + 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#1b1b2f';
      ctx.lineWidth = 1.6;
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(0, -23, 3.4, 0, Math.PI * 2);
      fillStroke();
      break;
    }
    case 'cap': {
      ctx.fillStyle = '#2f5fb3';
      ctx.beginPath();
      ctx.arc(0, 0, 11, Math.PI, 0);
      ctx.closePath();
      fillStroke();
      ctx.beginPath();
      ctx.ellipse(10, 0, 9, 2.6, 0, 0, Math.PI * 2);
      fillStroke();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(0, -11, 2, 0, Math.PI * 2);
      fillStroke();
      break;
    }
    case 'flower': {
      const flowers: [number, number, string][] = [[-10, 1, '#ff8a3d'], [0, -3, '#c2185b'], [10, 1, '#6a5acd']];
      ctx.strokeStyle = '#1e6b45';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-13, 3);
      ctx.quadraticCurveTo(0, -4, 13, 3);
      ctx.stroke();
      ctx.strokeStyle = '#1b1b2f';
      ctx.lineWidth = 1.2;
      for (const [fx, fy, c] of flowers) {
        ctx.fillStyle = c;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * 3.2, fy + Math.sin(a) * 3.2, 2.6, 0, Math.PI * 2);
          fillStroke();
        }
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath();
        ctx.arc(fx, fy, 2, 0, Math.PI * 2);
        fillStroke();
      }
      break;
    }
    case 'wizard': {
      ctx.fillStyle = '#5b3fa8';
      ctx.beginPath();
      ctx.moveTo(-12, 1);
      ctx.quadraticCurveTo(-3, -10, 2, -30);
      ctx.quadraticCurveTo(4, -12, 12, 1);
      ctx.closePath();
      fillStroke();
      ctx.beginPath();
      ctx.ellipse(0, 1, 15, 3.5, 0, 0, Math.PI * 2);
      fillStroke();
      ctx.fillStyle = '#ffd23f';
      for (const [x, y, r] of [[-2, -10, 3], [3, -19, 2.2], [-5, -3, 1.8]] as const) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rr = i % 2 === 0 ? r : r * 0.45;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'crown': {
      ctx.fillStyle = '#ffc61a';
      ctx.beginPath();
      ctx.moveTo(-11, 1);
      ctx.lineTo(-12, -12);
      ctx.lineTo(-6, -6);
      ctx.lineTo(0, -15);
      ctx.lineTo(6, -6);
      ctx.lineTo(12, -12);
      ctx.lineTo(11, 1);
      ctx.closePath();
      fillStroke();
      for (const [x, c] of [[-6, '#c62828'], [0, '#2f5fb3'], [6, '#1e7b4a']] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, -2, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
}
