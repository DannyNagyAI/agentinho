export interface Point {
  x: number;
  y: number;
}

export interface Segment {
  from: Point;
  to: Point;
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function segLength(s: Segment): number {
  return dist(s.from, s.to);
}

/** Kortaste avståndet från punkten p till sträckan s. */
export function distToSegment(p: Point, s: Segment): number {
  const dx = s.to.x - s.from.x;
  const dy = s.to.y - s.from.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return dist(p, s.from);
  let t = ((p.x - s.from.x) * dx + (p.y - s.from.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return dist(p, { x: s.from.x + t * dx, y: s.from.y + t * dy });
}

/** Punkter längs sträckan, med högst `step` enheters mellanrum (ändpunkterna ingår). */
export function samplePoints(s: Segment, step: number): Point[] {
  const len = segLength(s);
  const count = Math.max(1, Math.ceil(len / step));
  const pts: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    pts.push({ x: s.from.x + (s.to.x - s.from.x) * t, y: s.from.y + (s.to.y - s.from.y) * t });
  }
  return pts;
}

/**
 * Riktning i grader: 0 = uppåt, 90 = höger (medurs). Skärmens y-axel pekar nedåt.
 */
export function headingVector(headingDeg: number): Point {
  const r = (headingDeg * Math.PI) / 180;
  return { x: Math.sin(r), y: -Math.cos(r) };
}
