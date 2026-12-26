// What the kisses fill: one shape for each place. Also on the stickers, the cups and the curtain.

export type StarShape = 'stern' | 'seestern';

interface Shape {
  /** in a box of 24 */
  path: string;
  fill: string;
  edge: string;
  /** drawn on top of the full one */
  detail: string;
}

const STAR = `M${Array.from({ length: 10 }, (_, i) => {
  const [a, r] = [(i * Math.PI) / 5, i % 2 ? 4.9 : 10.4];
  return `${(12 + Math.sin(a) * r).toFixed(2)} ${(13 - Math.cos(a) * r).toFixed(2)}`;
}).join('L')}z`;

const arms = (draw: (angle: number, i: number) => string): string => Array.from({ length: 5 }, (_, i) => draw(-Math.PI / 2 + (i * Math.PI * 2) / 5, i)).join('');
const at = (angle: number, d: number, between: string): string => `${(12 + Math.cos(angle) * d).toFixed(2)}${between}${(12.6 + Math.sin(angle) * d).toFixed(2)}`;

/** Five round arms, seen from above. */
const STARFISH = `${arms((a, i) => `${i ? '' : `M${at(a - Math.PI / 5, 4.7, ' ')}`}C${at(a - 0.32, 6.6, ' ')} ${at(a - 0.25, 11, ' ')} ${at(a, 11, ' ')}C${at(a + 0.25, 11, ' ')} ${at(a + 0.32, 6.6, ' ')} ${at(a + Math.PI / 5, 4.7, ' ')}`)}z`;
const DOTS = arms((a) => [3.4, 6.2, 8.6].map((d) => `<circle cx="${at(a, d, '" cy="')}" r=".95"/>`).join(''));

export const SHAPES: Record<StarShape, Shape> = {
  stern: { path: STAR, fill: '#F4C04A', edge: '#8C6420', detail: '<path d="M12 5l1.9 4.6 4.6.6-9.500 2.600z" fill="#FFF1BE" opacity=".8"/>' },
  seestern: { path: STARFISH, fill: '#F28A3E', edge: '#8E3F16', detail: `<g fill="#FFE0B8">${DOTS}</g>` },
};
