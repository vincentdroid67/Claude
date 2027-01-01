// The jar on the table: everything you squeeze out ends up in it. Helga buys the full ones for her films.

import type { PimpleKind } from './customer';

/** what comes out of each of them, in millilitres */
export const ML: Record<PimpleKind, number> = { pustel: 2, mitesser: 1, beule: 8, riesig: 20, zyste: 10, haar: 0, sieb: 15, made: 3, popel: 5, vulkan: 60, schorf: 3 };
/** a full jar, and what Helga pays for it */
export const JAR = 100;
export const JAR_PRICE = 12;

/** How many jars got full on the way from one amount to the next. */
export const jarsFilled = (before: number, after: number): number => Math.floor(after / JAR) - Math.floor(before / JAR);
