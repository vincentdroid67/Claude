// A browser that draws nothing: for everything that paints while it starts.

import { vi } from 'vitest';

/** Takes every drawing command and draws nothing. Every point is inside every shape, and all of it is full of colour. */
export const paper = (canvas = { width: 0, height: 0 }): unknown =>
  new Proxy({ canvas, getImageData: (_x: number, _y: number, w: number, h: number) => ({ width: w, data: new Uint8ClampedArray(w * h * 4).fill(255) }) } as Record<string, unknown>, {
    get: (own, name) => own[name as string] ?? (name === 'isPointInPath' ? () => true : String(name).startsWith('create') ? () => ({ addColorStop: () => undefined }) : () => undefined),
  });

/** Call it before the first thing paints, and `vi.unstubAllGlobals()` at the end. */
export function stubPaper(): void {
  vi.stubGlobal('Path2D', function Path2D() {
    return paper();
  });
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = { width: 0, height: 0, getContext: () => ctx };
      const ctx = paper(canvas);
      return canvas;
    },
  });
}

/** A finger that goes line by line over a field. */
export const rows = (x: number, y: number, w: number, h: number, gap: number): [number, number][] =>
  Array.from({ length: Math.ceil(h / gap) + 1 }, (_, i) => i).flatMap((i): [number, number][] => (i % 2 ? [[x + w, y + i * gap], [x, y + i * gap]] : [[x, y + i * gap], [x + w, y + i * gap]]));
