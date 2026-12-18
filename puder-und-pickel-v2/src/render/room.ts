// Things you bought for the salon, seen in the mirror behind the customer.
// Drawn once into the cached background, in screen pixels.

export interface Room {
  /** room top, room bottom */
  wall: [string, string];
  /** colour of the light from the mirror bulbs */
  light: string;
  items: readonly string[];
}

export const DEFAULT_ROOM: Room = { wall: ['#2F5F59', '#1A3936'], light: '#FFE2A0', items: [] };

const CHERRY = '#B3123B';
const BRASS = '#B8862B';
const INK = '#2A1A24';

export function drawRoomItems(ctx: CanvasRenderingContext2D, w: number, h: number, items: readonly string[]): void {
  const u = Math.min(w, h) / 100; // one unit = 1 % of the shorter side
  if (items.includes('poster')) poster(ctx, w * 0.04, h * 0.06, u);
  if (items.includes('neon')) neon(ctx, w * 0.91, h * 0.09, u);
  if (items.includes('pflanze')) plant(ctx, w * 0.07, h, u);
  if (items.includes('diskokugel')) disco(ctx, w * 0.74, h, u);
  if (items.includes('lichterkette')) lights(ctx, w, u);
}

function poster(ctx: CanvasRenderingContext2D, x: number, y: number, u: number): void {
  const pw = 17 * u;
  const ph = 23 * u;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + u, y + u * 1.2, pw, ph);
  ctx.fillStyle = BRASS;
  ctx.fillRect(x, y, pw, ph);
  ctx.fillStyle = '#F6DADA';
  ctx.fillRect(x + u, y + u, pw - 2 * u, ph - 2 * u);
  // big red lips
  ctx.translate(x + pw / 2, y + ph * 0.45);
  const s = pw / 64;
  ctx.scale(s, s);
  ctx.fillStyle = CHERRY;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.bezierCurveTo(-4, -13, -13, -15, -20, -10);
  ctx.bezierCurveTo(-25, -6, -27, -1, -28, 2);
  ctx.bezierCurveTo(-18, 4, -8, 3, 0, 1);
  ctx.bezierCurveTo(8, 3, 18, 4, 28, 2);
  ctx.bezierCurveTo(27, -1, 25, -6, 20, -10);
  ctx.bezierCurveTo(13, -15, 4, -13, 0, -6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-28, 4);
  ctx.bezierCurveTo(-22, 14, -12, 19, 0, 19);
  ctx.bezierCurveTo(12, 19, 22, 14, 28, 4);
  ctx.bezierCurveTo(18, 7, 8, 7, 0, 5);
  ctx.bezierCurveTo(-8, 7, -18, 7, -28, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-9, 11, 6, 2, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // a line of text under the lips
  ctx.fillStyle = 'rgba(42,26,36,0.45)';
  ctx.fillRect(x + pw * 0.2, y + ph * 0.78, pw * 0.6, u * 0.9);
  ctx.fillRect(x + pw * 0.28, y + ph * 0.85, pw * 0.44, u * 0.9);
}

function neon(ctx: CanvasRenderingContext2D, cx: number, cy: number, u: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  const s = (7.5 * u) / 28;
  ctx.scale(s, s);
  const lips = () => {
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.bezierCurveTo(-4, -13, -13, -15, -20, -10);
    ctx.bezierCurveTo(-25, -6, -27, -1, -28, 2);
    ctx.bezierCurveTo(-18, 4, -8, 3, 0, 1);
    ctx.bezierCurveTo(8, 3, 18, 4, 28, 2);
    ctx.bezierCurveTo(27, -1, 25, -6, 20, -10);
    ctx.bezierCurveTo(13, -15, 4, -13, 0, -6);
    ctx.moveTo(-28, 3);
    ctx.bezierCurveTo(-22, 14, -12, 19, 0, 19);
    ctx.bezierCurveTo(12, 19, 22, 14, 28, 3);
  };
  // glow on the wall
  const glow = ctx.createRadialGradient(0, 2, 2, 0, 2, 60);
  glow.addColorStop(0, 'rgba(255,80,160,0.35)');
  glow.addColorStop(1, 'rgba(255,80,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-60, -58, 120, 120);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,95,162,0.45)';
  ctx.lineWidth = 9;
  lips();
  ctx.stroke();
  ctx.strokeStyle = '#FFC3DD';
  ctx.lineWidth = 3;
  lips();
  ctx.stroke();
  ctx.restore();
}

function plant(ctx: CanvasRenderingContext2D, x: number, bottom: number, u: number): void {
  ctx.save();
  ctx.translate(x, bottom);
  const s = u * 0.46;
  ctx.scale(s, s);
  // pot, mostly below the mirror edge
  ctx.fillStyle = '#C46A3E';
  ctx.beginPath();
  ctx.moveTo(-18, -26);
  ctx.lineTo(18, -26);
  ctx.lineTo(14, 4);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#D9824F';
  ctx.fillRect(-21, -30, 42, 8);
  const leaf = (ang: number, len: number, col: string) => {
    ctx.save();
    ctx.translate(0, -28);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-len * 0.45, -len * 0.25, -len * 0.4, -len * 0.85, 0, -len);
    ctx.bezierCurveTo(len * 0.4, -len * 0.85, len * 0.45, -len * 0.25, 0, 0);
    ctx.fill();
    // monstera slits
    ctx.strokeStyle = 'rgba(26,57,54,0.9)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (const t of [0.35, 0.55, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.32, -len * t);
      ctx.lineTo(-len * 0.12, -len * (t - 0.04));
      ctx.moveTo(len * 0.32, -len * t);
      ctx.lineTo(len * 0.12, -len * (t - 0.04));
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -len * 0.95);
    ctx.stroke();
    ctx.restore();
  };
  leaf(-0.95, 52, '#4E9A58');
  leaf(0.85, 48, '#4E9A58');
  leaf(-0.35, 66, '#5DAA5F');
  leaf(0.25, 58, '#6DBB66');
  ctx.restore();
}

function disco(ctx: CanvasRenderingContext2D, cx: number, h: number, u: number): void {
  const r = 6 * u;
  const cy = h * 0.16;
  ctx.save();
  ctx.strokeStyle = 'rgba(20,12,16,0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, cy - r);
  ctx.stroke();
  // little light spots on the walls
  const spots = [
    [-30, -4],
    [-22, 12],
    [-34, 26],
    [24, 8],
    [30, 22],
    [-14, 34],
    [18, 38],
    [36, -2],
  ];
  for (const [dx, dy] of spots) {
    ctx.fillStyle = 'rgba(255,248,220,0.22)';
    ctx.beginPath();
    ctx.arc(cx + dx * u * 0.9, cy + dy * u * 0.9, u * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#9AA3B0';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const n = 7;
  const tile = (r * 2) / n;
  const shades = ['#F4F6FA', '#D5DBE4', '#8E97A6', '#C9D0DA', '#E9EDF3', '#A3ACBA'];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      ctx.fillStyle = shades[(i * 2 + j * 5) % shades.length];
      ctx.fillRect(cx - r + i * tile + 0.5, cy - r + j * tile + 0.5, tile - 1, tile - 1);
    }
  const shade = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  shade.addColorStop(0, 'rgba(255,255,255,0.25)');
  shade.addColorStop(1, 'rgba(20,20,40,0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  // a sparkle
  ctx.fillStyle = '#FFF4D6';
  star(ctx, cx + r * 0.75, cy - r * 0.7, u * 1.6);
  ctx.restore();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.25, y - s * 0.25);
  ctx.lineTo(x + s, y);
  ctx.lineTo(x + s * 0.25, y + s * 0.25);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x - s * 0.25, y + s * 0.25);
  ctx.lineTo(x - s, y);
  ctx.lineTo(x - s * 0.25, y - s * 0.25);
  ctx.closePath();
  ctx.fill();
}

function lights(ctx: CanvasRenderingContext2D, w: number, u: number): void {
  const colors = ['#FF9DBB', '#FFE28A', '#A6E8C6', '#A9CBFF'];
  const sag = 7 * u;
  const top = 1.5 * u;
  const at = (x: number) => {
    // two loops across the mirror
    const t = (x / w) * 2;
    const k = t - Math.floor(t);
    return top + sag * 4 * k * (1 - k);
  };
  ctx.save();
  ctx.strokeStyle = 'rgba(20,12,16,0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 4) (x === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, x, at(x));
  ctx.stroke();
  const step = Math.max(22, 7 * u);
  let i = 0;
  for (let x = step / 2; x < w; x += step, i++) {
    const y = at(x) + u * 1.6;
    const c = colors[i % colors.length];
    const g = ctx.createRadialGradient(x, y, 0, x, y, u * 4);
    g.addColorStop(0, c + 'AA');
    g.addColorStop(1, c + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, u * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(x - u * 0.5, y - u * 1.8, u, u * 0.9);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, u * 0.9, u * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
