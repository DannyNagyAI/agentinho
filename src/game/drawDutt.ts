import type { TurtleState } from '../engine/interpreter';

/**
 * Dutt – spelets egen figur: en liten rund varelse med en spetsig nos som visar
 * vart den tittar, och en penna i mitten som visar vald färg när pennan är nere.
 */
export function drawDutt(ctx: CanvasRenderingContext2D, s: TurtleState): void {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate((s.heading * Math.PI) / 180);

  // Skugga
  ctx.fillStyle = 'rgba(27,27,47,0.15)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 15, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nos (pekar i färdriktningen)
  ctx.fillStyle = '#ff8a3d';
  ctx.strokeStyle = '#1b1b2f';
  ctx.lineWidth = 2;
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

  // Ögon
  for (const ex of [-5.5, 5.5]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#1b1b2f';
    ctx.beginPath();
    ctx.arc(ex, -5.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Penna: fylld prick = nere (ritar), ring = uppe.
  ctx.lineWidth = 2;
  ctx.strokeStyle = s.penDown ? s.color : '#1b1b2f';
  ctx.fillStyle = s.penDown ? s.color : '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 7, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}
