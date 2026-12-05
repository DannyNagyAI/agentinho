import { getSettings } from './settings';

/**
 * Små ljud som skapas direkt i webbläsaren (Web Audio) – inga ljudfiler,
 * inga externa anrop. Spelas bara om eleven har slagit på ljud.
 */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!getSettings().sound) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, opts: { type?: OscillatorType; to?: number; vol?: number } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(opts.vol ?? 0.15, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sound = {
  /** "Boop!" – en liten studsande ton. */
  boop() {
    tone(520, 0, 0.18, { to: 260, type: 'sine', vol: 0.2 });
  },
  /** Lugnt "inte riktigt än" – två mjuka toner, aldrig ett felljud. */
  hmm() {
    tone(392, 0, 0.16, { type: 'triangle', vol: 0.1 });
    tone(330, 0.14, 0.22, { type: 'triangle', vol: 0.1 });
  },
  /** Klart! – ett glatt ackord uppåt. */
  success() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, { type: 'triangle', vol: 0.14 }));
  },
  /** Nytt märke / extrautmaning – glitter. */
  sparkle() {
    [1319, 1568, 1760, 2093, 2637].forEach((f, i) => tone(f, 0.35 + i * 0.06, 0.18, { vol: 0.07 }));
  },
  /** Alla nivåer klara – liten fanfar. */
  fanfare() {
    const notes: [number, number, number][] = [
      [523, 0, 0.15], [523, 0.16, 0.15], [523, 0.32, 0.15], [659, 0.48, 0.45],
      [587, 0.95, 0.15], [659, 1.11, 0.15], [784, 1.27, 0.7],
    ];
    notes.forEach(([f, s, d]) => tone(f, s, d, { type: 'square', vol: 0.06 }));
    this.sparkle();
  },
  /** Ett block klickar fast. */
  snap() {
    tone(660, 0, 0.06, { to: 990, vol: 0.06 });
  },
  pop() {
    tone(880, 0, 0.08, { to: 1400, vol: 0.08 });
  },
};
