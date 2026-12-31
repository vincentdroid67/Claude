// A picture to send to friends: before and after as Polaroids on the vanity table.

import type { Photo } from '../game/save';
import { kissSvg, productArt } from './art';
import { tableTop } from './frame-art';
import { tr, trAny } from '../i18n';

const W = 1080;
const H = 1350;
const LOGO_W = 340;
const HAND = '"Shantell Sans", "Comic Sans MS", sans-serif';
const INK = '#2A1A24';

type Ctx = CanvasRenderingContext2D;

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('picture does not load'));
    img.src = src;
  });
}

/** Our own drawings as pictures for the canvas. */
const svgImage = (svg: string, w: number, h: number) =>
  load(`data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `))}`);

/** Draws around a middle point, turned by some degrees. */
function placed(ctx: Ctx, x: number, y: number, degrees: number, draw: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((degrees * Math.PI) / 180);
  draw();
  ctx.restore();
}

function withShadow(ctx: Ctx, draw: () => void): void {
  ctx.save();
  ctx.shadowColor = 'rgba(42,26,36,0.4)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 16;
  draw();
  ctx.restore();
}

function lines(ctx: Ctx, text: string, width: number): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const longer = out.length ? `${out[out.length - 1]} ${word}` : word;
    if (out.length && ctx.measureText(longer).width <= width) out[out.length - 1] = longer;
    else out.push(word);
  }
  return out;
}

/** size: width of the picture inside the white frame */
function polaroid(ctx: Ctx, img: HTMLImageElement, size: number, label: string, kisses: HTMLImageElement[]): void {
  const pad = size * 0.055;
  const foot = size * (kisses.length ? 0.29 : 0.19);
  const w = size + pad * 2;
  const h = size + pad + foot;
  withShadow(ctx, () => {
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(-w / 2, -h / 2, w, h);
  });
  const top = -h / 2 + pad;
  ctx.drawImage(img, -size / 2, top, size, size);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = `700 ${size * 0.1}px ${HAND}`;
  ctx.fillText(label, 0, top + size + size * 0.125);
  const kw = size * 0.15;
  kisses.forEach((k, i) => ctx.drawImage(k, (i - (kisses.length - 1) / 2) * kw * 1.15 - kw / 2, top + size + size * 0.155, kw, kw * 0.667));
}

function note(ctx: Ctx, name: string, title: string): void {
  const w = 350;
  ctx.textAlign = 'left';
  ctx.font = `600 38px ${HAND}`;
  const text = title ? lines(ctx, title, w - 60) : [];
  const h = 118 + text.length * 46;
  withShadow(ctx, () => {
    ctx.fillStyle = '#F6E27F';
    ctx.fillRect(-w / 2, -h / 2, w, h);
  });
  ctx.fillStyle = 'rgba(246,239,222,0.8)';
  ctx.fillRect(-60, -h / 2 - 22, 120, 40);
  ctx.fillStyle = INK;
  text.forEach((t, i) => ctx.fillText(t, -w / 2 + 30, -h / 2 + 136 + i * 46));
  // long names get smaller instead of running off the note
  let size = 62;
  do ctx.font = `800 ${size}px ${HAND}`;
  while (ctx.measureText(name).width > w - 56 && (size -= 3) > 24);
  ctx.fillText(name, -w / 2 + 30, -h / 2 + 80);
}

function logo(ctx: Ctx): void {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#B3123B';
  ctx.font = `800 104px ${HAND}`;
  // the English words are longer
  const k = Math.min(1, LOGO_W / Math.max(ctx.measureText(tr('Puder')).width, ctx.measureText(tr('Pickel')).width));
  ctx.scale(k, k);
  ctx.fillText(tr('Puder'), -14, 0);
  ctx.fillText(tr('Pickel'), 18, 136);
  ctx.font = `800 58px ${HAND}`;
  ctx.fillText('&', -40, 56);
}

/** Paints the card. `table`: id of the table top in the salon. */
export async function photoCard(p: Photo, table: string): Promise<HTMLCanvasElement> {
  await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px "Shantell Sans"`, 'Vorher & nachher'))).catch(() => undefined);
  const top = tableTop(table);
  const kisses = p.free ? [] : [0, 1, 2].map((i) => svgImage(kissSvg(i < p.kisses), 180, 120));
  const [tile, after, before, lipstick, ...stamps] = await Promise.all([
    load(top.image.slice(5, -2)),
    load(p.img),
    p.before ? load(p.before) : null,
    svgImage(productArt('tube', ['#C0182B']), 300, 300),
    ...kisses,
  ]);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = top.color;
  ctx.fillRect(0, 0, W, H);
  const [tw, th] = top.size.split(' ').map((v) => parseFloat(v) * 2.2);
  for (let y = 0; y < H; y += th) for (let x = 0; x < W; x += tw) ctx.drawImage(tile!, x, y, tw, th);

  if (before) {
    placed(ctx, 200, 900, -7, () => logo(ctx));
    placed(ctx, 190, 1190, -52, () => ctx.drawImage(lipstick!, -125, -125, 250, 250));
    placed(ctx, 288, 328, -5, () => polaroid(ctx, before, 430, tr('Vorher'), []));
    placed(ctx, 800, 190, 3, () => note(ctx, p.name, trAny(p.title)));
    placed(ctx, 734, 850, 3, () => polaroid(ctx, after!, 560, tr('Nachher'), stamps as HTMLImageElement[]));
  } else {
    placed(ctx, 212, 1138, -7, () => logo(ctx));
    placed(ctx, 545, 516, -3, () => polaroid(ctx, after!, 720, p.name, stamps as HTMLImageElement[]));
    placed(ctx, 815, 1165, 3, () => note(ctx, p.name, trAny(p.title)));
  }
  return c;
}

/** File name without umlauts, so every app can read it. */
export function photoFileName(p: Photo): string {
  const name = p.name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `puder-und-pickel-${name || 'foto'}.jpg`;
}
