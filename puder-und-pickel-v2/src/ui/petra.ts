// Botch-Petra on your mirror and on your table: her neon sign, and what she has to do with a customer.

import { LETTERS } from '../data/petra';
import { regularById } from '../data/regulars';
import type { Customer } from '../game/customer';
import { tr, type Text } from '../i18n';
import { petraSvg } from './art';
import { h } from './dom';

export const isPetra = (c: Customer): boolean => !!c.regular && !!regularById(c.regular.id)?.rival;

/** Her neon sign with so many letters on. `goesOut`: the next one is just dying. */
export const neonSign = (lit: number, goesOut = false): HTMLElement =>
  h('p', { class: 'petra-sign', role: 'img', 'aria-label': tr('Petras Schild: {n} von {of} Buchstaben leuchten.', { n: lit, of: LETTERS }), html: petraSvg(lit, goesOut) });

/** Why her face looks like that, as a tape on the appointment and as a line under it. */
export function botchNote(c: Customer): { tape: Text; text: Text } | null {
  if (!c.botched) return null;
  if (isPetra(c)) return { tape: 'Die Konkurrenz!', text: 'Petra will bei dir lernen. Zeig ihr, wie es geht!' };
  if (c.botched.petra) return { tape: 'War bei Petra!', text: 'Wisch alles ab. Jeder Kuss kostet Petra einen Punkt.' };
  return { tape: 'Selbst geschminkt!', text: 'Wisch alles ab. Dann mach es richtig.' };
}
