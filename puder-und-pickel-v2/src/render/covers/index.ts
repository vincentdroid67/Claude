// Which of them it is today.

import type { CoverId } from '../../data/covers';
import type { FaceGeo } from '../face';
import type { Goo } from '../goo';
import type { Cover } from './cover';
import { Barnacles } from './barnacles';
import { Jelly } from './jelly';
import { Spines } from './spines';
import { Sunburn } from './sunburn';

const MAKE: Record<CoverId, new (geo: FaceGeo, goo: Goo | null, calm: boolean) => Cover> = {
  sonnenbrand: Sunburn,
  stacheln: Spines,
  seepocken: Barnacles,
  qualle: Jelly,
};

/** `goo`: where it splashes. A small picture needs none. */
export const makeCover = (id: CoverId, geo: FaceGeo, goo: Goo | null, calm: boolean): Cover => new MAKE[id](geo, goo, calm);
