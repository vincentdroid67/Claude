// Tools for the skin. Bought once in the shop, then they lie on the table.

export type ToolId = 'pinzette' | 'dampf';

export interface ToolItem {
  id: ToolId;
  name: string;
  price: number;
  text: string;
}

export const TOOLS: ToolItem[] = [
  { id: 'pinzette', name: 'Pinzette', price: 35, text: 'Zieht eingewachsene Haare raus.' },
  { id: 'dampf', name: 'Dampftuch', price: 45, text: 'Macht die Haut weich. Zysten gehen nur so raus.' },
];

export const toolById = (id: string): ToolItem | undefined => TOOLS.find((t) => t.id === id);
