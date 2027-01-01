// Slow motion: for a moment the time in the mirror runs slower than your own.

/** So fast is the time in the mirror in the middle of it. */
const SLOWEST = 0.2;
/** How quickly it brakes, and how gently it gets going again. */
const [BRAKE, GO] = [16, 6];

export class SlowMotion {
  private left = 0;
  private pace = 1;

  /** seconds: of your time */
  start(seconds: number): void {
    this.left = seconds;
  }

  stop(): void {
    this.left = 0;
  }

  get on(): boolean {
    return this.left > 0;
  }

  /** 0 as always .. 1 as slow as it gets */
  get depth(): number {
    return (1 - this.pace) / (1 - SLOWEST);
  }

  /** So much time went by in front of the mirror. Returns how much it was in the mirror. */
  step(dt: number): number {
    this.left = Math.max(0, this.left - dt);
    const goal = this.on ? SLOWEST : 1;
    this.pace += (goal - this.pace) * (1 - Math.exp(-dt * (this.on ? BRAKE : GO)));
    if (!this.on && this.pace > 0.98) this.pace = 1;
    return dt * this.pace;
  }
}

/** The edges of the mirror get dark: look here, now! */
export function drawRim(ctx: CanvasRenderingContext2D, w: number, h: number, depth: number): void {
  const rim = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55);
  rim.addColorStop(0, 'rgba(20,4,12,0)');
  rim.addColorStop(1, `rgba(20,4,12,${0.82 * depth})`);
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, w, h);
}
