// Squeezed perfectly: the finger got into the green and stayed there until the pimple burst.

import type { PimpleKind } from './customer';

/** So many seconds beside the green nobody minds. */
export const LEEWAY = 0.25;
/** Small ones burst all the time: only every third perfect one in a row gets the big show. */
export const SMALL_ROW = 3;

export const isSmall = (kind: PimpleKind): boolean => kind === 'pustel' || kind === 'mitesser';

/** off: seconds beside the green, since the finger got there */
export const isPerfect = ({ off }: { off: number }): boolean => off < LEEWAY;

/** So many perfect small ones are missing until the next big show. 0: this one gets it. row: perfect small ones in a row, with this one */
export const untilShow = (kind: PimpleKind, row: number): number => (isSmall(kind) ? (SMALL_ROW - (row % SMALL_ROW)) % SMALL_ROW : 0);

/** The row goes on with every perfect small one and ends with a mistake. Big ones do not count for it. */
export const nextRow = (kind: PimpleKind, row: number, perfect: boolean): number => (!perfect ? 0 : isSmall(kind) ? row + 1 : row);
