// The fluffy powder brush that follows the finger.

import { mix, rgba } from '../game/color';

/** (x, y) is where the bristles touch the skin, r how wide they paint. The handle points down to the hand. */
export function drawPowderBrush(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, powder: string): void {
  const w = Math.max(11, r * 0.72); // half width of the bristles
  const len = w * 2.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.62); // tip up left, handle down right
  ctx.translate(0, -w * 0.45);

  // handle
  const hw = w * 0.34;
  ctx.shadowColor = 'rgba(30,10,20,0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  const handle = ctx.createLinearGradient(-hw, 0, hw, 0);
  handle.addColorStop(0, '#D8325C');
  handle.addColorStop(0.45, '#B3123B');
  handle.addColorStop(1, '#7C0A28');
  ctx.fillStyle = handle;
  ctx.beginPath();
  ctx.moveTo(-hw, len + w * 0.8);
  ctx.quadraticCurveTo(-hw * 1.25, len + w * 3, -hw * 0.45, len + w * 6.4);
  ctx.quadraticCurveTo(0, len + w * 6.8, hw * 0.45, len + w * 6.4);
  ctx.quadraticCurveTo(hw * 1.25, len + w * 3, hw, len + w * 0.8);
  ctx.closePath();
  ctx.fill();

  // bristles: a soft dome, dusted with powder at the tip
  const hair = ctx.createLinearGradient(0, 0, 0, len);
  hair.addColorStop(0, mix(powder, '#ffffff', 0.35));
  hair.addColorStop(0.35, '#EBCDB9');
  hair.addColorStop(1, '#6B4334');
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, len);
  ctx.bezierCurveTo(-w * 1.15, len * 0.62, -w * 1.1, len * 0.06, 0, 0);
  ctx.bezierCurveTo(w * 1.1, len * 0.06, w * 1.15, len * 0.62, w * 0.42, len);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  ctx.lineWidth = Math.max(0.8, w * 0.045);
  for (let i = -5; i <= 5; i++) {
    const t = i / 5.5;
    ctx.strokeStyle = i % 2 ? rgba('#FFF6EC', 0.45) : rgba('#5A3428', 0.22);
    ctx.beginPath();
    ctx.moveTo(t * w * 0.4, len);
    ctx.quadraticCurveTo(t * w * 1.15, len * 0.5, t * w * 0.8, 0);
    ctx.stroke();
  }
  ctx.restore();

  // brass ring, drawn after the clip is gone
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.62);
  ctx.translate(0, -w * 0.45);
  const brass = ctx.createLinearGradient(-w * 0.45, 0, w * 0.45, 0);
  brass.addColorStop(0, '#E9C877');
  brass.addColorStop(0.4, '#FFF0C2');
  brass.addColorStop(1, '#8C6420');
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, len - w * 0.12);
  ctx.lineTo(w * 0.46, len - w * 0.12);
  ctx.lineTo(hw * 1.02, len + w * 0.95);
  ctx.lineTo(-hw * 1.02, len + w * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
