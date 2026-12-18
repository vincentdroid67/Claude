// Pimples: drawing, squeezing physics and the gross bits that come out.

import type { PimpleSpec, PimpleKind } from '../game/customer';
import { rgba, mix, darken } from '../game/color';
import { type Pt, clamp, lerp } from './geom';
import { ribbon, px } from './face';
import { makeRng } from '../game/rng';
import { GOO_COLORS, type Goo } from './goo';

export interface Pimple {
  id: number;
  kind: PimpleKind;
  x: number;
  y: number;
  size: number;
  popped: boolean;
  progress: number; // 0..1 how much is out
  damage: number; // 0..1, from squeezing too hard
  spurtsDone: number;
  redness: number; // after popping
  residue: number; // goo left on the skin, wipe with the tissue
  messy: boolean;
  blood: boolean;
  wormAngle: number;
}

interface FallingWorm {
  pts: Pt[];
  widths: number[];
  vy: number;
  vx: number;
  rot: number;
  life: number;
  x: number;
  y: number;
}

export type PimpleEvent =
  | { type: 'spurt'; pimple: Pimple; big: boolean }
  | { type: 'pop'; pimple: Pimple; clean: boolean }
  | { type: 'ouch'; pimple: Pimple }
  | { type: 'ooze'; pimple: Pimple };

export const ZONE_SOFT = 0.35;
export const ZONE_HARD = 0.76;

const RATE: Record<PimpleKind, number> = { pustel: 0.6, mitesser: 0.42, beule: 0.3 };
const SPURTS: Record<PimpleKind, number> = { pustel: 1, mitesser: 0, beule: 3 };

export class PimpleSim {
  pimples: Pimple[];
  active: Pimple | null = null;
  pressure = 0;
  holding = false;
  pinchTarget: number | null = null;
  private worms: FallingWorm[] = [];
  private t = 0;
  private hardTime = 0;

  constructor(specs: PimpleSpec[], private goo: Goo) {
    const r = makeRng(specs.length * 31 + Math.round(specs[0]?.x ?? 0));
    this.pimples = specs.map((s, i) => ({
      id: i,
      kind: s.kind,
      x: s.x,
      y: s.y,
      size: s.size,
      popped: false,
      progress: 0,
      damage: 0,
      spurtsDone: 0,
      redness: 0,
      residue: 0,
      messy: false,
      blood: false,
      wormAngle: -Math.PI / 2 + (r() - 0.5) * 1.6,
    }));
  }

  get left(): number {
    return this.pimples.filter((p) => !p.popped).length;
  }

  get busy(): boolean {
    return this.worms.length > 0 || (this.active !== null && (this.holding || this.pressure > 0.01));
  }

  /** The skin step is over: worms still falling are gone (else they freeze on the face). */
  clearFalling(): void {
    this.worms = [];
  }

  hit(x: number, y: number, slop = 16): Pimple | null {
    let best: Pimple | null = null;
    let bd = Infinity;
    for (const p of this.pimples) {
      if (p.popped) continue;
      const d = Math.hypot(p.x - x, p.y - y) - p.size;
      if (d < slop && d < bd) {
        best = p;
        bd = d;
      }
    }
    return best;
  }

  /** Squeeze physics. Returns what happened this frame. */
  update(dt: number): PimpleEvent[] {
    this.t += dt;
    const events: PimpleEvent[] = [];
    // pressure follows the finger(s)
    if (this.pinchTarget !== null) this.pressure = lerp(this.pressure, this.pinchTarget, 1 - Math.exp(-dt * 14));
    else if (this.holding) {
      // rises fast to the good zone, slowly through it, then fast again: a calm finger can stay in the green
      const p = this.pressure;
      this.pressure = Math.min(1, p + dt * (p < ZONE_SOFT ? 0.65 : p < ZONE_HARD ? 0.22 : 0.5));
    }
    else this.pressure = Math.max(0, this.pressure - dt * 1.6);

    const p = this.active;
    if (p && !p.popped) {
      const pr = this.pressure;
      if (pr >= ZONE_SOFT) {
        const hard = pr > ZONE_HARD;
        p.progress += dt * RATE[p.kind] * (hard ? 1.5 : 1) * (0.6 + pr * 0.6);
        if (hard) {
          p.damage += dt * 0.55;
          this.hardTime += dt;
          if (this.hardTime > 0.5) {
            this.hardTime = 0;
            events.push({ type: 'ouch', pimple: p });
          }
        }
        if (p.kind === 'pustel' && p.progress > 0.55 && Math.random() < dt * 3) events.push({ type: 'ooze', pimple: p });
      }
      // big ones burst in several squirts
      const need = SPURTS[p.kind];
      if (p.kind === 'beule') {
        const due = Math.floor(p.progress * need + 1e-6);
        while (p.spurtsDone < Math.min(due, need - 1)) {
          p.spurtsDone++;
          this.goo.spurt(p.x, p.y, 'pus', 5, 0.9, 0.45);
          events.push({ type: 'spurt', pimple: p, big: true });
        }
      }
      if (p.damage >= 1 && !p.popped) p.progress = 1;
      if (p.progress >= 1) {
        this.pop(p);
        events.push({ type: 'pop', pimple: p, clean: !p.messy });
      }
    }

    // falling sebum worms
    this.worms = this.worms.filter((w) => {
      w.life += dt;
      w.vy += 500 * dt;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.rot += dt * 2;
      return w.life < 1.8;
    });
    return events;
  }

  private pop(p: Pimple): void {
    p.popped = true;
    p.progress = 1;
    p.messy = p.damage > 0.4;
    p.blood = p.damage > 0.7 || p.kind === 'beule';
    p.redness = clamp(0.35 + p.damage * 0.6 + (p.kind === 'beule' ? 0.3 : 0), 0, 1);
    p.residue = p.kind === 'mitesser' ? 0.4 : 1;
    if (p.kind === 'mitesser') {
      // the plug comes out as a long worm and drops
      const pts = this.wormPoints(p, 1);
      this.worms.push({ pts, widths: this.wormWidths(p, pts.length), vx: (Math.random() - 0.5) * 40, vy: -60, rot: 0, life: 0, x: 0, y: 0 });
    } else if (p.kind === 'pustel') {
      this.goo.spurt(p.x, p.y, 'pus', 3 + Math.round(p.size * 0.6), 0.8, 0.5);
    } else {
      this.goo.spurt(p.x, p.y, 'pus', 7, 1, 0.55);
    }
    if (p.blood) this.goo.spurt(p.x, p.y, 'blood', p.kind === 'beule' ? 3 : 2, 0.7, 0.5);
    this.active = null;
    this.pressure = Math.min(this.pressure, 0.5);
  }

  /** Centre line of the sebum worm, curling as it grows. */
  private wormPoints(p: Pimple, grow: number): Pt[] {
    const n = 12;
    const len = (14 + p.size * 4) * grow;
    const pts: Pt[] = [];
    let a = p.wormAngle;
    let x = p.x;
    let y = p.y;
    for (let i = 0; i <= n; i++) {
      pts.push([x, y]);
      a += 0.18 * Math.sin(i * 0.9 + p.id);
      x += Math.cos(a) * (len / n);
      y += Math.sin(a) * (len / n);
    }
    return pts;
  }

  private wormWidths(p: Pimple, n: number): number[] {
    return Array.from({ length: n }, (_, i) => p.size * lerp(0.9, 0.55, i / (n - 1)));
  }

  /** Wipe goo off the skin with the tissue (face space). */
  wipe(x: number, y: number, r: number): boolean {
    let any = false;
    for (const p of this.pimples) {
      if (p.popped && p.residue > 0 && Math.hypot(p.x - x, p.y - y) < r + p.size * 2) {
        p.residue = Math.max(0, p.residue - 0.34);
        any = true;
      }
    }
    return any;
  }

  // ------------------------------------------------------------------ drawing

  /** Draws all pimples in face space (under the make-up). */
  draw(ctx: CanvasRenderingContext2D, skinBase: string, markers: boolean): void {
    for (const p of this.pimples) {
      if (p.popped) this.drawPopped(ctx, p, skinBase);
      else this.drawRipe(ctx, p, skinBase, p === this.active ? this.pressure : 0, markers);
    }
  }

  /** Fingers, worms and progress ring: drawn above everything on the face. */
  drawOver(ctx: CanvasRenderingContext2D): void {
    const p = this.active;
    if (p && !p.popped) {
      this.drawWormOut(ctx, p);
      this.drawFingers(ctx, p, this.pressure);
      // progress ring
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 2.2 + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p.progress, 0, 1));
      ctx.stroke();
    }
    for (const w of this.worms) {
      ctx.save();
      ctx.translate(w.x, w.y);
      this.paintWorm(ctx, w.pts, w.widths);
      ctx.restore();
    }
  }

  private drawRipe(ctx: CanvasRenderingContext2D, p: Pimple, skin: string, pressure: number, markers: boolean): void {
    const s = p.size;
    const swell = 1 + pressure * 0.5 + (pressure > 0 ? Math.sin(this.t * 40) * 0.03 * pressure : 0);
    const red = p.kind === 'mitesser' ? 0.18 : p.kind === 'beule' ? 0.75 : 0.55;
    const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 2.8 * swell);
    halo.addColorStop(0, rgba('#C8363A', red + pressure * 0.25));
    halo.addColorStop(1, rgba('#C8363A', 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s * 2.8 * swell, 0, Math.PI * 2);
    ctx.fill();

    if (p.kind === 'mitesser') {
      ctx.fillStyle = rgba(mix(skin, '#ffffff', 0.25), 0.7);
      ctx.beginPath();
      ctx.arc(p.x - 0.4, p.y - 0.4, s * 0.95 * swell, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3B2A1C';
      ctx.beginPath();
      ctx.arc(p.x, p.y, s * 0.55 * swell, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(p.x - s * 0.2, p.y - s * 0.2, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const r = s * swell;
      const bump = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
      bump.addColorStop(0, mix(skin, '#ffe6da', 0.6));
      bump.addColorStop(0.55, mix(skin, '#e07a6c', p.kind === 'beule' ? 0.75 : 0.55));
      bump.addColorStop(1, rgba(mix(skin, '#b8423c', 0.6), 0.9));
      ctx.fillStyle = bump;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      // the yellow-white head grows while squeezing
      const head = s * (p.kind === 'beule' ? 0.3 : 0.4) + s * 0.3 * clamp(p.progress, 0, 1) + s * 0.12 * pressure;
      ctx.fillStyle = GOO_COLORS.pus.dark;
      ctx.beginPath();
      ctx.arc(p.x + 0.3, p.y + 0.4, head * 1.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mix(GOO_COLORS.pus.base, '#ffffff', 0.25 + pressure * 0.2);
      ctx.beginPath();
      ctx.arc(p.x, p.y, head, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(p.x - head * 0.35, p.y - head * 0.4, head * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    if (markers) {
      // a beautician's eyeliner circle around every pimple
      ctx.strokeStyle = 'rgba(42,26,36,0.55)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([2.5, 2.5]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, s * 2.4 + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  private drawPopped(ctx: CanvasRenderingContext2D, p: Pimple, skin: string): void {
    const s = p.size;
    if (p.redness > 0.01) {
      const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * (2 + p.redness * 1.5));
      halo.addColorStop(0, rgba('#C23535', 0.35 + p.redness * 0.45));
      halo.addColorStop(1, rgba('#C23535', 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s * (2 + p.redness * 1.5), 0, Math.PI * 2);
      ctx.fill();
    }
    // crater
    ctx.fillStyle = mix(skin, '#7a1f22', 0.55);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, s * 0.42, s * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    if (p.blood) {
      ctx.fillStyle = GOO_COLORS.blood.base;
      ctx.beginPath();
      ctx.ellipse(p.x + 0.3, p.y + s * 0.5, s * 0.32, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(p.x, p.y + s * 0.35, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.residue > 0.02) {
      const c = GOO_COLORS.pus;
      ctx.globalAlpha = clamp(p.residue, 0, 1);
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.ellipse(p.x + s * 0.5, p.y + s * 0.2, s * 0.85, s * 0.55, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.base;
      ctx.beginPath();
      ctx.ellipse(p.x + s * 0.4, p.y, s * 0.8, s * 0.5, 0.5, 0, Math.PI * 2);
      ctx.ellipse(p.x + s * 0.95, p.y + s * 0.9, s * 0.32, s * 0.45, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.light;
      ctx.beginPath();
      ctx.ellipse(p.x + s * 0.2, p.y - s * 0.15, s * 0.3, s * 0.14, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  private drawWormOut(ctx: CanvasRenderingContext2D, p: Pimple): void {
    // what is already coming out
    const start = p.kind === 'mitesser' ? 0.12 : 0.6;
    if (p.progress <= start) return;
    const grow = clamp((p.progress - start) / (1 - start), 0, 1);
    if (p.kind === 'mitesser') {
      const pts = this.wormPoints(p, grow);
      this.paintWorm(ctx, pts, this.wormWidths(p, pts.length));
    } else {
      // a pus droplet bulging out of the head
      const r = p.size * (0.35 + grow * 0.55);
      const c = GOO_COLORS.pus;
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.ellipse(p.x + 0.4, p.y - r * 0.55, r * 0.95, r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.base;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - r * 0.6, r * 0.9, r * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.light;
      ctx.beginPath();
      ctx.ellipse(p.x - r * 0.3, p.y - r * 1.05, r * 0.3, r * 0.2, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private paintWorm(ctx: CanvasRenderingContext2D, pts: Pt[], widths: number[]): void {
    if (pts.length < 2) return;
    const c = GOO_COLORS.sebum;
    ctx.fillStyle = c.dark;
    ctx.save();
    ctx.translate(0.5, 0.8);
    ctx.fill(ribbon(pts, widths.map((w) => w + 0.6)));
    ctx.restore();
    ctx.fillStyle = c.base;
    ctx.fill(ribbon(pts, widths));
    ctx.strokeStyle = rgba(c.light, 0.9);
    ctx.lineWidth = Math.max(0.6, widths[0] * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x - 0.5, y - 0.6) : ctx.moveTo(x - 0.5, y - 0.6)));
    ctx.stroke();
    // the dark tip of a blackhead
    const [tx, ty] = pts[pts.length - 1];
    ctx.fillStyle = '#3B2A1C';
    ctx.beginPath();
    ctx.arc(tx, ty, widths[widths.length - 1] * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawFingers(ctx: CanvasRenderingContext2D, p: Pimple, pressure: number): void {
    if (pressure < 0.02 && !this.holding) return;
    const gap = p.size * 2.6 + 9 - pressure * (p.size * 1.3 + 3);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(p.x + side * gap, p.y + 1);
      ctx.rotate(side * 0.25);
      ctx.scale(side, 1);
      // fingertip coming in from the side
      ctx.shadowColor = 'rgba(40,10,10,0.35)';
      ctx.shadowBlur = px(4);
      ctx.fillStyle = '#E7B496';
      ctx.beginPath();
      ctx.moveTo(30, -9);
      ctx.bezierCurveTo(10, -10, 0, -8, 0, 0);
      ctx.bezierCurveTo(0, 8, 10, 10, 30, 9);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      // nail with cherry polish
      ctx.fillStyle = '#B3123B';
      ctx.beginPath();
      ctx.moveTo(18, -6.5);
      ctx.bezierCurveTo(8, -6.5, 3, -4, 3, 0);
      ctx.bezierCurveTo(3, 4, 8, 6.5, 18, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(9, -3, 4, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // skin folds between the fingers
    if (pressure > 0.2) {
      ctx.strokeStyle = rgba(darken('#c0605a', 0.1), 0.35 + pressure * 0.3);
      ctx.lineWidth = 0.9;
      for (const side of [-1, 1]) {
        for (const k of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(p.x + side * (gap - 2), p.y + k * 4);
          ctx.quadraticCurveTo(p.x + side * gap * 0.6, p.y + k * (5 + pressure * 3), p.x + side * p.size * 1.1, p.y + k * p.size * 0.8);
          ctx.stroke();
        }
      }
    }
  }
}
