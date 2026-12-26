// Geometry helpers for building smooth shapes as Path2D.

export type Pt = [number, number];

/** Closed smooth shape through all points (Catmull-Rom converted to cubic Beziers). */
export function smoothClosed(points: Pt[], tension = 1): Path2D {
  const p = new Path2D();
  const n = points.length;
  if (n < 3) return p;
  p.moveTo(points[0][0], points[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const k = tension / 6;
    p.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * k,
      p1[1] + (p2[1] - p0[1]) * k,
      p2[0] - (p3[0] - p1[0]) * k,
      p2[1] - (p3[1] - p1[1]) * k,
      p2[0],
      p2[1],
    );
  }
  p.closePath();
  return p;
}

/** The same shape as points: `n` for each side, for those who have to calculate with it. */
export function sampleClosed(points: Pt[], n: number): Pt[] {
  const at = (i: number): Pt => points[(i + points.length) % points.length];
  return points.flatMap((p1, i) => {
    const [p0, p2, p3] = [at(i - 1), at(i + 1), at(i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return Array.from({ length: n }, (_, k) => bez(p1, c1, c2, p2, k / n));
  });
}

/** How big a shape is, in square units. */
export function area(points: readonly Pt[]): number {
  const twice = points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    return sum + x * ny - nx * y;
  }, 0);
  return Math.abs(twice) / 2;
}

/** Adds an open smooth curve through the points to an existing path (no moveTo when join is true). */
export function smoothOpenInto(path: Path2D | CanvasRenderingContext2D, points: Pt[], join = false, tension = 1): void {
  const n = points.length;
  if (n < 2) return;
  if (!join) path.moveTo(points[0][0], points[0][1]);
  else path.lineTo(points[0][0], points[0][1]);
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];
    const k = tension / 6;
    path.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * k,
      p1[1] + (p2[1] - p0[1]) * k,
      p2[0] - (p3[0] - p1[0]) * k,
      p2[1] - (p3[1] - p1[1]) * k,
      p2[0],
      p2[1],
    );
  }
}

export function smoothOpen(points: Pt[], tension = 1): Path2D {
  const p = new Path2D();
  smoothOpenInto(p, points, false, tension);
  return p;
}

/** Point on a cubic Bezier. */
export function bez(p0: Pt, c1: Pt, c2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0], a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1]];
}

/** Samples a cubic Bezier into n+1 points. */
export function sampleBez(p0: Pt, c1: Pt, c2: Pt, p3: Pt, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) out.push(bez(p0, c1, c2, p3, i / n));
  return out;
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, rot = 0): Path2D {
  const p = new Path2D();
  p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  return p;
}

export function circle(cx: number, cy: number, r: number): Path2D {
  return ellipse(cx, cy, r, r);
}

export function polygonPath(points: Pt[]): Path2D {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const smoothstep = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
