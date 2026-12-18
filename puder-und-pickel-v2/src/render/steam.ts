// Steam from the hot towel: white puffs rising, and a fogged-up mirror you can wipe clear again.

interface Puff {
  x: number; // css px on the glass
  y: number;
  r: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

export class Steam {
  private puffs: Puff[] = [];
  private fog: HTMLCanvasElement;
  private fctx: CanvasRenderingContext2D;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private foggy = false;
  private fadeIn = 0;

  constructor() {
    this.fog = document.createElement('canvas');
    this.fctx = this.fog.getContext('2d')!;
  }

  resize(w: number, h: number, dpr: number): void {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.fog.width = Math.max(1, Math.round(w * dpr));
    this.fog.height = Math.max(1, Math.round(h * dpr));
    this.foggy = false;
  }

  get busy(): boolean {
    return this.puffs.length > 0 || this.foggy;
  }

  clear(): void {
    this.puffs = [];
    this.fctx.setTransform(1, 0, 0, 1, 0, 0);
    this.fctx.clearRect(0, 0, this.fog.width, this.fog.height);
    this.foggy = false;
  }

  /** Steam rises from (x, y) and slowly fogs the glass above it. */
  puff(x: number, y: number): void {
    for (let i = 0; i < 2; i++) {
      this.puffs.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y - Math.random() * 10,
        r: 10 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 20,
        vy: -40 - Math.random() * 50,
        life: 0,
        max: 1.1 + Math.random() * 0.8,
      });
    }
    const g = this.fctx;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // condensation spreads wide and above the towel, it is thin and even
    const fx = x + (Math.random() - 0.5) * 240;
    const fy = y - 40 - Math.random() * 200;
    const r = 70 + Math.random() * 60;
    const gr = g.createRadialGradient(fx, fy, 0, fx, fy, r);
    gr.addColorStop(0, 'rgba(226,236,233,0.07)');
    gr.addColorStop(0.7, 'rgba(226,236,233,0.04)');
    gr.addColorStop(1, 'rgba(226,236,233,0)');
    g.fillStyle = gr;
    g.fillRect(fx - r, fy - r, r * 2, r * 2);
    this.foggy = true;
  }

  update(dt: number): void {
    this.puffs = this.puffs.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += dt * 26;
      return p.life < p.max;
    });
    // the fog clears by itself, slowly
    if (this.foggy) {
      this.fadeIn += dt;
      if (this.fadeIn > 0.4) {
        this.fadeIn = 0;
        const g = this.fctx;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.save();
        g.globalCompositeOperation = 'destination-out';
        g.fillStyle = 'rgba(0,0,0,0.06)';
        g.fillRect(0, 0, this.fog.width, this.fog.height);
        g.restore();
        if (this.puffs.length === 0 && this.coverage() < 0.01) this.clear();
      }
    }
  }

  /** The cloth wipes the fog off, like the goo. */
  wipe(x0: number, y0: number, x1: number, y1: number, r: number): void {
    if (!this.foggy) return;
    const g = this.fctx;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.lineCap = 'round';
    g.lineWidth = r * 2;
    g.strokeStyle = 'rgba(0,0,0,0.8)';
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1 + 0.01, y1);
    g.stroke();
    g.restore();
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (this.foggy) ctx.drawImage(this.fog, 0, 0, this.w, this.h);
    for (const p of this.puffs) {
      const a = Math.sin((p.life / p.max) * Math.PI) * 0.22;
      const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      gr.addColorStop(0, `rgba(255,255,255,${a})`);
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Share of the glass that is fogged (0..1), measured small and rough. */
  coverage(): number {
    const s = document.createElement('canvas');
    s.width = 24;
    s.height = 32;
    const c = s.getContext('2d', { willReadFrequently: true })!;
    c.drawImage(this.fog, 0, 0, 24, 32);
    const d = c.getImageData(0, 0, 24, 32).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 12) n++;
    return n / (24 * 32);
  }
}
