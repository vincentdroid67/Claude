// Make-up layers: painting with the finger, erasing, undo, and measuring what is on the face.

import { BRUSHES, LAYER_BLEND, LAYER_ORDER, PRODUCTS, type Kind, type LayerId } from '../data/catalog';
import { px, type FaceGeo } from './face';
import type { Pimple } from './pimples';
import { deltaE, hexToRgb, rgba, type RGB } from '../game/color';
import type { Analysis } from '../game/evaluate';
import { makeRng } from '../game/rng';
import type { Scar } from '../game/save';

/** Colour name the game passes for the unicorn glitter: every speck gets its own colour. */
export const RAINBOW = 'rainbow';
const RAINBOW_COLORS = ['#FF8FC7', '#FFD966', '#8EE3B5', '#8CC8FF', '#C9A2FF', '#FFFFFF'];

export interface DecoItem {
  kind: 'glitter' | 'gem' | 'freckle';
  x: number;
  y: number;
  s: number;
  color: string;
  rot: number;
}

interface Snapshot {
  layers: [LayerId, HTMLCanvasElement][];
  deco: DecoItem[];
  mascara: [number, number];
  mascaraColor: string;
  lashes: [boolean, boolean];
}

export type Tool = Kind | 'eraser';

const Q = 2;
const W = 400;
const H = 560;
const A = 0.5; // analysis scale (face units -> pixels)
const AW = W * A;
const AH = H * A;

type Zone = 'lips' | 'lidL' | 'lidR' | 'bandL' | 'bandR' | 'wingL' | 'wingR' | 'browL' | 'browR' | 'cheekL' | 'cheekR' | 'face';

function union(...paths: Path2D[]): Path2D {
  const p = new Path2D();
  for (const q of paths) p.addPath(q);
  return p;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export class PaintLayers {
  private layers = {} as Partial<Record<LayerId, HTMLCanvasElement>>;
  private ctxs = {} as Partial<Record<LayerId, CanvasRenderingContext2D>>;
  private clips: Record<LayerId, { path: Path2D; rule: CanvasFillRule }>;
  deco: DecoItem[] = [];
  mascara: [number, number] = [0, 0];
  mascaraColor = '#141012';
  /** false lashes glued on, per eye */
  lashes: [boolean, boolean] = [false, false];
  private used = new Set<LayerId>();
  private history: Snapshot[] = [];
  private last: [number, number] | null = null;
  private tool: Tool | null = null;
  private color = '#000000';
  private hit: CanvasRenderingContext2D;
  private rng = makeRng(7);
  private masks: Record<Zone, Uint8Array> | null = null;
  private zoneCounts = {} as Record<Zone, number>;
  version = 0;

  constructor(private geo: FaceGeo) {
    const skin = { path: geo.skin, rule: 'evenodd' as CanvasFillRule };
    this.clips = {
      foundation: skin,
      concealer: skin,
      contour: skin,
      blush: skin,
      highlight: skin,
      shadow: { path: union(geo.eyes[0].lid, geo.eyes[1].lid), rule: 'nonzero' },
      brow: { path: union(geo.eyes[0].browZone, geo.eyes[1].browZone), rule: 'nonzero' },
      liner: { path: union(geo.eyes[0].liner, geo.eyes[1].liner), rule: 'nonzero' },
      lips: { path: geo.lips.all, rule: 'nonzero' },
      gloss: { path: geo.lips.all, rule: 'nonzero' },
      deco: { path: geo.head, rule: 'nonzero' },
    };
    this.hit = makeCanvas(4, 4).getContext('2d')!;
  }

  /** Layer canvases are only made when first painted on (saves memory on phones). */
  private ctxOf(id: LayerId): CanvasRenderingContext2D {
    let ctx = this.ctxs[id];
    if (!ctx) {
      const c = makeCanvas(W * Q, H * Q);
      this.layers[id] = c;
      ctx = c.getContext('2d')!;
      this.ctxs[id] = ctx;
    }
    return ctx;
  }

  get canUndo(): boolean {
    return this.history.length > 0;
  }

  get isEmpty(): boolean {
    return this.used.size === 0 && this.deco.length === 0 && this.mascara[0] + this.mascara[1] === 0 && !this.lashes[0] && !this.lashes[1];
  }

  // ------------------------------------------------------------ strokes

  begin(tool: Tool, color: string, x: number, y: number): void {
    this.tool = tool;
    this.color = color;
    this.last = [x, y];
    const layers: LayerId[] =
      tool === 'eraser'
        ? [...this.used]
        : tool === 'mascara' || tool === 'glitter' || tool === 'gems' || tool === 'freckles' || tool === 'lashes'
          ? []
          : [BRUSHES[tool].layer];
    this.pushHistory(layers);
    if (tool === 'gems') this.addGem(x, y);
    else if (tool === 'lashes') this.addLashes(x, y);
    else this.stampRun([[x, y]]);
  }

  move(x: number, y: number): void {
    if (!this.last || !this.tool || this.tool === 'gems' || this.tool === 'lashes') return;
    const [lx, ly] = this.last;
    const d = Math.hypot(x - lx, y - ly);
    const radius = this.tool === 'eraser' ? 12 : BRUSHES[this.tool].radius;
    const spacing = Math.max(0.6, radius * (this.tool === 'eraser' ? 0.3 : BRUSHES[this.tool].spacing));
    if (d < spacing) return;
    const steps = Math.floor(d / spacing);
    const pts: [number, number][] = [];
    for (let i = 1; i <= steps; i++) pts.push([lx + ((x - lx) * i) / steps, ly + ((y - ly) * i) / steps]);
    this.stampRun(pts);
    this.last = pts[pts.length - 1];
  }

  end(): void {
    this.last = null;
    this.tool = null;
    this.version++;
  }

  private stampRun(pts: [number, number][]): void {
    const tool = this.tool!;
    if (tool === 'eraser') return this.eraseRun(pts);
    if (tool === 'mascara') {
      for (const p of pts) this.mascaraAt(p[0], p[1]);
      return;
    }
    if (tool === 'glitter' || tool === 'freckles') {
      for (const p of pts) this.decoAt(tool, p[0], p[1]);
      return;
    }
    const b = BRUSHES[tool];
    const id = b.layer;
    const ctx = this.ctxOf(id);
    const clip = this.clips[id];
    ctx.save();
    ctx.setTransform(Q, 0, 0, Q, 0, 0);
    ctx.clip(clip.path, clip.rule);
    for (const [x, y] of pts) {
      const r = b.radius;
      const g = ctx.createRadialGradient(x, y, r * (1 - b.soft) * 0.9, x, y, r);
      g.addColorStop(0, rgba(this.color, b.alpha));
      g.addColorStop(1, rgba(this.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
    this.used.add(id);
  }

  private eraseRun(pts: [number, number][]): void {
    const r = 12;
    for (const id of this.used) {
      const ctx = this.ctxOf(id);
      ctx.save();
      ctx.setTransform(Q, 0, 0, Q, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      for (const [x, y] of pts) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(0,0,0,0.7)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.restore();
    }
    for (const [x, y] of pts) {
      this.deco = this.deco.filter((d) => Math.hypot(d.x - x, d.y - y) > r);
      this.geo.eyes.forEach((e, i) => {
        if (Math.abs(x - e.cx) < e.w * 0.7 && y > e.cy - e.h * 2.2 && y < e.cy + e.h) this.mascara[i] = Math.max(0, this.mascara[i] - 0.06);
      });
    }
  }

  private mascaraAt(x: number, y: number): void {
    this.geo.eyes.forEach((e, i) => {
      if (Math.abs(x - e.cx) < e.w * 0.75 && y > e.cy - e.h * 2.4 && y < e.cy + e.h * 1.2) {
        this.mascara[i] = Math.min(1, this.mascara[i] + 0.05);
        this.mascaraColor = this.color;
      }
    });
  }

  private inside(path: Path2D, x: number, y: number, rule: CanvasFillRule = 'nonzero'): boolean {
    return this.hit.isPointInPath(path, x, y, rule);
  }

  private decoAt(tool: 'glitter' | 'freckles', x: number, y: number): void {
    const r = BRUSHES[tool].radius;
    const n = tool === 'glitter' ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const d = Math.sqrt(this.rng()) * r;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d;
      if (tool === 'freckles') {
        if (!this.inside(this.geo.skin, px, py, 'evenodd')) continue;
        if (this.deco.some((o) => o.kind === 'freckle' && Math.hypot(o.x - px, o.y - py) < 2.5)) continue;
        this.deco.push({ kind: 'freckle', x: px, y: py, s: 0.9 + this.rng() * 1.1, color: this.color, rot: 0 });
      } else {
        if (!this.inside(this.geo.head, px, py)) continue;
        const color = this.color === RAINBOW ? RAINBOW_COLORS[Math.floor(this.rng() * RAINBOW_COLORS.length)] : this.color;
        this.deco.push({ kind: 'glitter', x: px, y: py, s: 1.2 + this.rng() * 2.2, color, rot: this.rng() * Math.PI });
      }
    }
  }

  /** Glue a strip of false lashes onto the eye that was tapped. */
  private addLashes(x: number, y: number): void {
    this.geo.eyes.forEach((e, i) => {
      if (Math.abs(x - e.cx) < e.w * 0.9 && y > e.cy - e.h * 3 && y < e.cy + e.h * 1.5) this.lashes[i] = true;
    });
  }

  private addGem(x: number, y: number): void {
    if (!this.inside(this.geo.head, x, y)) return;
    if (this.deco.some((o) => o.kind === 'gem' && Math.hypot(o.x - x, o.y - y) < 6)) return;
    this.deco.push({ kind: 'gem', x, y, s: 3.6, color: this.color, rot: this.rng() * Math.PI });
  }

  // ------------------------------------------------------------ undo

  private pushHistory(layers: LayerId[]): void {
    const snap: Snapshot = {
      layers: layers.map((id) => {
        const c = makeCanvas(W * Q, H * Q);
        const src = this.layers[id];
        if (src) c.getContext('2d')!.drawImage(src, 0, 0);
        return [id, c];
      }),
      deco: this.deco.slice(),
      mascara: [...this.mascara] as [number, number],
      mascaraColor: this.mascaraColor,
      lashes: [...this.lashes] as [boolean, boolean],
    };
    this.history.push(snap);
    // keep memory in check: at most 10 steps and 16 stored layers
    while (this.history.length > 10 || this.history.reduce((s, h) => s + h.layers.length, 0) > 12) this.history.shift();
  }

  undo(): boolean {
    const snap = this.history.pop();
    if (!snap) return false;
    for (const [id, c] of snap.layers) {
      const ctx = this.ctxOf(id);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W * Q, H * Q);
      ctx.drawImage(c, 0, 0);
    }
    this.deco = snap.deco;
    this.mascara = snap.mascara;
    this.mascaraColor = snap.mascaraColor;
    this.lashes = snap.lashes;
    this.version++;
    return true;
  }

  // ------------------------------------------------------------ drawing

  /** Draws the make-up onto ctx, which is set up in face space. */
  composite(ctx: CanvasRenderingContext2D): void {
    for (const id of LAYER_ORDER) {
      const layer = this.layers[id];
      if (id === 'deco' || !layer || !this.used.has(id)) continue;
      const clip = this.clips[id];
      ctx.save();
      ctx.clip(clip.path, clip.rule);
      ctx.globalCompositeOperation = LAYER_BLEND[id];
      ctx.globalAlpha = id === 'foundation' ? 0.92 : 1;
      ctx.drawImage(layer, 0, 0, W, H);
      ctx.restore();
    }
    this.drawDeco(ctx);
  }

  private drawDeco(ctx: CanvasRenderingContext2D): void {
    for (const d of this.deco) {
      if (d.kind === 'freckle') {
        ctx.fillStyle = rgba(d.color, 0.7);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.s, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'glitter') {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = d.color;
        const s = d.s;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.6);
        ctx.lineTo(s * 0.3, 0);
        ctx.lineTo(0, s * 1.6);
        ctx.lineTo(-s * 0.3, 0);
        ctx.closePath();
        ctx.moveTo(-s * 1.6, 0);
        ctx.lineTo(0, s * 0.3);
        ctx.lineTo(s * 1.6, 0);
        ctx.lineTo(0, -s * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        const s = d.s;
        ctx.shadowColor = 'rgba(40,10,20,0.35)';
        ctx.shadowBlur = px(2);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.moveTo(-s * 0.6, -s * 0.2);
        ctx.lineTo(-s * 0.1, -s * 0.7);
        ctx.lineTo(s * 0.2, -s * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // ------------------------------------------------------------ analysis

  private buildMasks(): void {
    const c = makeCanvas(AW, AH);
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const g = this.geo;
    const zones: Record<Zone, [Path2D, CanvasFillRule]> = {
      lips: [g.lips.all, 'nonzero'],
      lidL: [g.eyes[0].lid, 'nonzero'],
      lidR: [g.eyes[1].lid, 'nonzero'],
      bandL: [g.eyes[0].lineBand, 'nonzero'],
      bandR: [g.eyes[1].lineBand, 'nonzero'],
      wingL: [g.eyes[0].wing, 'nonzero'],
      wingR: [g.eyes[1].wing, 'nonzero'],
      browL: [g.eyes[0].brow, 'nonzero'],
      browR: [g.eyes[1].brow, 'nonzero'],
      cheekL: [circlePath(g.cheeks[0].x, g.cheeks[0].y, g.cheeks[0].r), 'nonzero'],
      cheekR: [circlePath(g.cheeks[1].x, g.cheeks[1].y, g.cheeks[1].r), 'nonzero'],
      face: [g.skin, 'evenodd'],
    };
    const masks = {} as Record<Zone, Uint8Array>;
    for (const [zone, [path, rule]] of Object.entries(zones) as [Zone, [Path2D, CanvasFillRule]][]) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, AW, AH);
      ctx.setTransform(A, 0, 0, A, 0, 0);
      ctx.fillStyle = '#fff';
      ctx.fill(path, rule);
      const d = ctx.getImageData(0, 0, AW, AH).data;
      const m = new Uint8Array(AW * AH);
      let n = 0;
      for (let i = 0; i < m.length; i++) {
        m[i] = d[i * 4 + 3] > 128 ? 1 : 0;
        n += m[i];
      }
      masks[zone] = m;
      this.zoneCounts[zone] = Math.max(1, n);
    }
    this.masks = masks;
  }

  private read(id: LayerId): Uint8ClampedArray | null {
    const layer = this.layers[id];
    if (!layer || !this.used.has(id)) return null;
    const c = makeCanvas(AW, AH);
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(layer, 0, 0, AW, AH);
    return ctx.getImageData(0, 0, AW, AH).data;
  }

  private coverage(data: Uint8ClampedArray | null, zone: Zone, threshold = 76): number {
    if (!data || !this.masks) return 0;
    const m = this.masks[zone];
    let n = 0;
    for (let i = 0; i < m.length; i++) if (m[i] && data[i * 4 + 3] > threshold) n++;
    return n / this.zoneCounts[zone];
  }

  private avgColor(data: Uint8ClampedArray | null, zones: Zone[]): RGB | null {
    if (!data || !this.masks) return null;
    let r = 0;
    let g = 0;
    let b = 0;
    let w = 0;
    for (const zone of zones) {
      const m = this.masks[zone];
      for (let i = 0; i < m.length; i++) {
        if (!m[i]) continue;
        const a = data[i * 4 + 3];
        if (a < 30) continue;
        r += data[i * 4] * a;
        g += data[i * 4 + 1] * a;
        b += data[i * 4 + 2] * a;
        w += a;
      }
    }
    return w > 0 ? [r / w, g / w, b / w] : null;
  }

  private family(kind: Kind, color: RGB | null): string | null {
    if (!color) return null;
    let best: string | null = null;
    let bd = Infinity;
    for (const p of PRODUCTS) {
      if (p.kind !== kind) continue;
      for (const s of p.shades) {
        const d = deltaE(color, hexToRgb(s.hex));
        if (d < bd) {
          bd = d;
          best = s.family;
        }
      }
    }
    return best;
  }

  analyze(pimples: Pimple[], skinBase: string, scars: Scar[] = []): Analysis {
    if (!this.masks) this.buildMasks();
    const lips = this.read('lips');
    const gloss = this.read('gloss');
    const shadow = this.read('shadow');
    const liner = this.read('liner');
    const blush = this.read('blush');
    const found = this.read('foundation');
    const conceal = this.read('concealer');
    const contour = this.read('contour');
    const high = this.read('highlight');
    const brow = this.read('brow');

    const foundColor = this.avgColor(found, ['face']);
    const sample = (data: Uint8ClampedArray | null, x: number, y: number): number => {
      if (!data) return 0;
      const ix = Math.max(0, Math.min(AW - 1, Math.round(x * A)));
      const iy = Math.max(0, Math.min(AH - 1, Math.round(y * A)));
      return data[(iy * AW + ix) * 4 + 3] / 255;
    };
    let marks = 0;
    for (const p of pimples) {
      if (!p.popped) continue;
      if (p.residue > 0.25) {
        marks++;
        continue;
      }
      if (p.redness < 0.2) continue;
      let cover = 0;
      const offs = [[0, 0], [p.size * 0.8, 0], [-p.size * 0.8, 0], [0, p.size * 0.8], [0, -p.size * 0.8]];
      for (const [dx, dy] of offs) cover += Math.min(1, sample(conceal, p.x + dx, p.y + dy) + sample(found, p.x + dx, p.y + dy) * 0.75);
      if (cover / offs.length < 0.55) marks++;
    }
    // scars from earlier visits count like red marks until they are covered
    for (const sc of scars) {
      let cover = 0;
      const offs = [[0, 0], [sc.size * 0.6, 0], [-sc.size * 0.6, 0]];
      for (const [dx, dy] of offs) cover += Math.min(1, sample(conceal, sc.x + dx, sc.y + dy) + sample(found, sc.x + dx, sc.y + dy) * 0.75);
      if (cover / offs.length < 0.55) marks++;
    }

    return {
      lips: { coverage: this.coverage(lips, 'lips'), family: this.family('lipstick', this.avgColor(lips, ['lips'])) },
      gloss: this.coverage(gloss, 'lips', 40),
      eyes: {
        coverage: [this.coverage(shadow, 'lidL', 60), this.coverage(shadow, 'lidR', 60)],
        family: this.family('shadow', this.avgColor(shadow, ['lidL', 'lidR'])),
      },
      liner: {
        band: [this.coverage(liner, 'bandL', 90), this.coverage(liner, 'bandR', 90)],
        wing: [this.coverage(liner, 'wingL', 90), this.coverage(liner, 'wingR', 90)],
      },
      mascara: [...this.mascara] as [number, number],
      lashes: this.lashes.filter(Boolean).length,
      cheeks: {
        coverage: [this.coverage(blush, 'cheekL', 40), this.coverage(blush, 'cheekR', 40)],
        family: this.family('blush', this.avgColor(blush, ['cheekL', 'cheekR'])),
      },
      foundation: {
        coverage: this.coverage(found, 'face', 90),
        deltaE: foundColor ? deltaE(foundColor, hexToRgb(skinBase)) : null,
      },
      contour: this.coverage(contour, 'face', 40),
      highlight: this.coverage(high, 'face', 40),
      brows: [this.coverage(brow, 'browL', 50), this.coverage(brow, 'browR', 50)],
      glitter: this.deco.filter((d) => d.kind === 'glitter').length,
      gems: this.deco.filter((d) => d.kind === 'gem').length,
      freckles: this.deco.filter((d) => d.kind === 'freckle').length,
      pimplesLeft: pimples.filter((p) => !p.popped).length,
      marksVisible: marks,
      pimplesTotal: pimples.length + scars.length,
    };
  }
}

function circlePath(x: number, y: number, r: number): Path2D {
  const p = new Path2D();
  p.arc(x, y, r, 0, Math.PI * 2);
  return p;
}
