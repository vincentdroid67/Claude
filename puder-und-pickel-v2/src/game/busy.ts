// Who of the day still has time for something that takes long.

import { shuffle, type Rng } from './rng';
import type { Customer } from './customer';

/** How much there is to do already. A feast guest only when nobody else is free. */
const work = (c: Customer): number => c.reqs.length + (c.look.smile || c.throat || c.ear || c.back || c.navel || c.feet || c.cover ? 5 : 0) + (c.trait ? 20 : 0) + (c.feast ? 100 : 0);

/** Which of those who can has the least to do. Undefined: nobody can. */
export function freest(r: Rng, customers: readonly Customer[], can: (c: Customer) => boolean): number | undefined {
  const order = shuffle(r, customers.map((_, i) => i)).filter((i) => can(customers[i]));
  return order.length ? order.reduce((best, i) => (work(customers[i]) < work(customers[best]) ? i : best)) : undefined;
}
