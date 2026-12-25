// The stars of the salon. Kisses fill them. Every star brings something new, and harder customers who pay more.

/** All your kisses together, for the first star, the second … */
export const STAR_KISSES = [20, 50, 95, 150, 220] as const;
export const MAX_STARS = STAR_KISSES.length;

/** So much more everybody pays for each star. */
export const PAY_PER_STAR = 0.12;

/** From this star on famous customers come all the time. */
export const PROMI_STAR = 4;

/** How many stars your kisses are worth. */
export const starsFor = (kisses: number): number => STAR_KISSES.filter((n) => kisses >= n).length;

/** Kisses that are still missing for a star (1 is the first). */
export const missingKisses = (star: number, kisses: number): number => Math.max(0, STAR_KISSES[star - 1] - kisses);

/** How full a star is: 0 .. 1. */
export function starFill(star: number, kisses: number): number {
  const from = star > 1 ? STAR_KISSES[star - 2] : 0;
  return Math.min(1, Math.max(0, (kisses - from) / (STAR_KISSES[star - 1] - from)));
}
