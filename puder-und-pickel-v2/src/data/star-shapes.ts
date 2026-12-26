// What the kisses fill: one shape for each place. Also on the stickers, the cups and the curtain.

export type StarShape = 'stern' | 'seestern' | 'kuerbis';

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

/** A pumpkin with a short stem, wider than it is high. */
const PUMPKIN = 'M10.6 6.6C10.500 5 9.900 3.900 8.900 3.200L11.300 1.900C12.500 3 13.200 4.600 13.300 6.500C14.600 5.900 16.100 5.900 17.400 6.600C20.600 6.900 22.800 9.900 22.800 13.700C22.800 18.200 20 21.700 16.400 21.500C15 22.400 13.300 22.500 12 21.900C10.700 22.500 9 22.400 7.600 21.500C4 21.700 1.200 18.200 1.200 13.700C1.200 9.900 3.400 6.900 6.600 6.600C7.900 5.900 9.300 5.900 10.600 6.600z';
/** Its stem and its ribs, and the face somebody has carved into it. */
const CARVED = `<path d="M10.600 6.600C10.500 5 9.900 3.900 8.900 3.200L11.300 1.900C12.500 3 13.200 4.600 13.300 6.500z" fill="#5E8C3A"/><path d="M7.300 7.200C4.900 10.500 4.900 17.300 7.700 21M16.700 7.200C19.100 10.500 19.100 17.300 16.300 21" stroke="#B4560F" stroke-width="1.100" fill="none" opacity=".7"/><path d="M6.600 12.600L8.900 9.500L10.600 12.900zM17.400 12.600L15.100 9.500L13.400 12.900zM5.900 15.300L8.100 16.300L9.800 15.500L12 16.600L14.200 15.500L15.900 16.300L18.100 15.300C17.300 18.400 15 19.900 12 19.900C9 19.900 6.700 18.400 5.900 15.300z" fill="#FFE58A" stroke="#7A3708" stroke-width=".7" stroke-linejoin="round"/>`;

export const SHAPES: Record<StarShape, Shape> = {
  stern: { path: STAR, fill: '#F4C04A', edge: '#8C6420', detail: '<path d="M12 5l1.9 4.6 4.6.6-9.500 2.600z" fill="#FFF1BE" opacity=".8"/>' },
  seestern: { path: STARFISH, fill: '#F28A3E', edge: '#8E3F16', detail: `<g fill="#FFE0B8">${DOTS}</g>` },
  kuerbis: { path: PUMPKIN, fill: '#F08522', edge: '#7A3708', detail: CARVED },
};
