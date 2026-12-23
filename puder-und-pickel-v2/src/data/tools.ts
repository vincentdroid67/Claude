// Tools for the skin. Bought once in the shop, then they lie on the table.

import type { Text } from '../i18n';

export type ToolId = 'pinzette' | 'dampf' | 'maske' | 'streifen';

export interface ToolItem {
  id: ToolId;
  name: Text;
  price: number;
  text: Text;
}

export const TOOLS: ToolItem[] = [
  { id: 'pinzette', name: 'Pinzette', price: 35, text: 'Zieht eingewachsene Haare raus. Zupft Augenbrauen.' },
  { id: 'dampf', name: 'Dampftuch', price: 45, text: 'Macht die Haut weich. Zysten gehen nur so raus.' },
  { id: 'streifen', name: 'Mitesser-Streifen', price: 30, text: 'Auf die Nase kleben, festreiben, abreißen. Ihh!' },
  { id: 'maske', name: 'Gesichtsmaske', price: 40, text: 'Aufstreichen, trocknen lassen, abziehen. Rote Stellen werden blasser.' },
];

export const toolById = (id: string): ToolItem | undefined => TOOLS.find((t) => t.id === id);
