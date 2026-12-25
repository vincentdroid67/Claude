// Wiping a botched face clean, with the real rules and a finger, only without a screen.

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { BotchKind } from '../src/data/petra';
import { generateDay } from '../src/game/customer';
import { STARTER_PRODUCTS } from '../src/data/catalog';

/** Takes every drawing command and draws nothing. Every point is inside every shape. */
const paper = (): unknown =>
  new Proxy({} as Record<string, unknown>, {
    get: (own, name) => own[name as string] ?? (name === 'isPointInPath' ? () => true : String(name).startsWith('create') ? () => ({ addColorStop: () => undefined }) : () => undefined),
  });

beforeAll(() => {
  vi.stubGlobal('Path2D', function Path2D() {
    return paper();
  });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paper() }) });
});
afterAll(() => vi.unstubAllGlobals());

async function face(...kinds: BotchKind[]) {
  const { Botch, PAD } = await import('../src/render/botch');
  const { buildFace } = await import('../src/render/face');
  const geo = buildFace(generateDay(5, STARTER_PRODUCTS, 3)[0].look);
  const botch = new Botch(geo, kinds);
  /** up and down over the whole face, without lifting the finger */
  const wipeAll = () => {
    let down = true;
    for (let y = geo.T - 5; y <= geo.chinY + 5; y += PAD) {
      for (const x of (Math.round((y - geo.T) / PAD) % 2 ? [320, 80] : [80, 320])) {
        botch.wipe(x, y, down);
        down = false;
      }
    }
  };
  return { botch, geo, wipeAll };
}

describe('wiping off a botched face', () => {
  it('begins with everything on it and ends with a clean face, once', async () => {
    const { botch, wipeAll } = await face('orange', 'brows');
    expect([botch.progress, botch.on, botch.busy]).toEqual([0, true, false]);
    expect(botch.update(1)).toBe(false);
    wipeAll();
    expect([botch.progress, botch.on, botch.busy]).toEqual([1, true, true]);
    // the last bit fades away
    expect(botch.update(0.2)).toBe(false);
    expect(botch.update(0.4)).toBe(true);
    expect([botch.on, botch.busy]).toEqual([false, false]);
    expect(botch.update(1)).toBe(false);
  });

  it('is not done when half of the face is still orange', async () => {
    const { botch, geo } = await face('orange');
    for (let y = geo.T; y < geo.chinY; y += 10) botch.wipe(130, y, y === geo.T);
    expect(botch.progress).toBeGreaterThan(0.1);
    expect(botch.progress).toBeLessThan(0.6);
    expect(botch.update(5)).toBe(false);
    expect(botch.on).toBe(true);
  });

  it('gives the pad its colour, but only the first time', async () => {
    const { botch } = await face('orange');
    const first = botch.wipe(200, 330, true);
    expect(first).toHaveLength(1);
    expect(first[0]).toMatch(/^#/);
    expect(botch.wipe(200, 330, true)).toEqual([]);
  });

  it('leaves no gaps when the finger is fast, and none between two touches', async () => {
    const fast = (await face('orange')).botch;
    fast.wipe(110, 320, true);
    fast.wipe(290, 320, false);
    expect(fast.wipe(200, 320, true)).toEqual([]);
    const lifted = (await face('orange')).botch;
    lifted.wipe(110, 320, true);
    lifted.wipe(290, 320, true);
    expect(lifted.wipe(200, 320, true)).toHaveLength(1);
  });

  it('opens the eye that was glued shut', async () => {
    const { botch, geo } = await face('orange', 'lashes');
    const e = geo.eyes[0];
    expect(botch.shut).toBe(0);
    botch.wipe(e.cx - 30, e.cy, true);
    botch.wipe(e.cx + 30, e.cy, false);
    expect(botch.shut).toBeUndefined();
    expect((await face('orange', 'brows')).botch.shut).toBeUndefined();
  });
});
