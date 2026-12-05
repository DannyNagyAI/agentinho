import type { TurtleState } from '../engine/interpreter';

export type Mood = 'normal' | 'happy' | 'thinking';

export interface DuttLook {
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
}

/**
 * Dutt – spelets egen figur: en liten rund varelse med en spetsig nos som visar
 * vart den tittar, och en penna i mitten som visar vald färg när pennan är nere.
 */
export function drawDutt(ctx: CanvasRenderingContext2D, s: TurtleState, look: DuttLook = { mood: 'normal' }): void {
  const hop = look.hop ?? 0;
  ctx.save();

  // Skugga på marken (krymper när Dutt hoppar)
  const shadow = Math.max(0.4, 1 - hop / 40);
  ctx.fillStyle = `rgba(27,27,47,${0.15 * shadow})`;
  ctx.beginPath();
  ctx.ellipse(s.x + 2, s.y + 5, 15 * shadow, 8 * shadow, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(s.x, s.y - hop);
  ctx.rotate(((s.heading + (look.spin ?? 0)) * Math.PI) / 180);
  const sc = look.scale ?? 1;
  ctx.scale(sc, sc);

  // Nos (pekar i färdriktningen)
  ctx.fillStyle = '#ff8a3d';
  ctx.strokeStyle = '#1b1b2f';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -11);
  ctx.lineTo(0, -22);
  ctx.lineTo(6, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kropp
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosiga kinder när Dutt är glad
  if (look.mood === 'happy') {
    ctx.fillStyle = 'rgba(232, 93, 117, 0.55)';
    for (const cx of [-9, 9]) {
      ctx.beginPath();
      ctx.ellipse(cx, 2, 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ögon
  ctx.lineCap = 'round';
  for (const ex of [-5.5, 5.5]) {
    if (look.mood === 'happy' || look.blink) {
      // ^ ^ eller stängda ögon
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (look.mood === 'happy') ctx.arc(ex, -3, 3.2, Math.PI * 1.1, Math.PI * 1.9);
      else {
        ctx.moveTo(ex - 3, -4);
        ctx.lineTo(ex + 3, -4);
      }
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ex, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b1b2f';
    ctx.beginPath();
    const px = look.mood === 'thinking' ? ex + 1.5 : ex;
    ctx.arc(px, -5.8, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mun
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (look.mood === 'happy') {
    ctx.fillStyle = '#7a1f3d';
    ctx.arc(0, 2, 4, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath();
    ctx.fill();
  } else if (look.mood === 'thinking') {
    ctx.moveTo(-2.5, 4);
    ctx.quadraticCurveTo(0, 3, 3, 4.5);
    ctx.stroke();
  } else {
    ctx.arc(0, 2, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Penna: fylld prick = nere (ritar), ring = uppe.
  ctx.lineWidth = 2;
  ctx.strokeStyle = s.penDown ? s.color : '#1b1b2f';
  ctx.fillStyle = s.penDown ? s.color : '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 9.5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  if (look.hat && look.hat !== 'none') {
    ctx.save();
    ctx.translate(s.x, s.y - hop - 10 * sc);
    ctx.scale(sc, sc);
    drawHat(ctx, look.hat);
    ctx.restore();
  }
}

/** Hattar ritas alltid upprätt ovanpå Dutt. Origo = toppen av huvudet. */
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
