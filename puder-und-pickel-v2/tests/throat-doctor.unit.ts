// The way through a throat with one finger: what comes next, what she says, and what the meter shows.

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BackChair } from '../src/ui/back-doctor';
import type { ThroatDoctor as Doctor } from '../src/ui/throat-doctor';
import type { Throat as Gullet } from '../src/render/throat';
import { rows, stubPaper } from './paper';

beforeAll(stubPaper);
afterAll(() => vi.unstubAllGlobals());

const FRAME = 1 / 30;
const LOOK = { seed: 7, skin: { base: '#E8B08A', shade: '#C98E72', light: '#F6D9C2', lip: '#C67576', blush: '#E68A80' } };

/** One customer who stinks from the mouth, and a finger. */
async function visit() {
  const { Throat, UVULA } = await import('../src/render/throat');
  const { ThroatDoctor } = await import('../src/ui/throat-doctor');
  const goo = { spurt: vi.fn(), coverage: () => 0 };
  const throat: Gullet = new Throat(LOOK as never, goo as never, false);
  const seen = { hint: null as string | null, said: [] as string[], quiet: false, tables: 0, gauge: null as number | null };
  const stage = { throat, goo, geo: { lips: { y: 360 } }, zoomTo: vi.fn(), zoomHome: vi.fn() };
  const chair = {
    stage,
    hint: (t: string | null) => (seen.hint = t),
    say: (t: string) => {
      seen.said.push(t);
      seen.quiet = false;
    },
    quiet: () => (seen.quiet = true),
    changed: () => seen.tables++,
    gauge: (p: number | null) => (seen.gauge = p),
  } as unknown as BackChair;
  const doctor: Doctor = new ThroatDoctor(chair);
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += FRAME) doctor.tick(FRAME);
  };
  /** Presses this stone out, with as many tries as it takes. The finger stays down at the end. */
  const pressOut = (i: number) => {
    const s = throat.stones[i];
    for (let n = 0; n < 400 && !s.gone; n++) {
      if (!doctor.inHand) doctor.down(s.x, s.y, 1);
      wait(FRAME);
      if (throat.pressure > 0.7) {
        doctor.up(1);
        wait(0.6);
      }
    }
    expect(s.gone).toBe(true);
  };
  const pressAll = () =>
    throat.stones.forEach((_, i) => {
      pressOut(i);
      doctor.up(1);
      wait(0.3);
    });
  const scrape = () => {
    for (let n = 0; n < 12 && throat.coat; n++) {
      const [first, ...way] = rows(92, 288, 216, 130, 18);
      doctor.down(...first, 1);
      for (const p of way) doctor.move(...p, 1);
      doctor.up(1);
    }
  };
  doctor.begin();
  wait(1);
  return { throat, doctor, seen, stage, wait, pressOut, pressAll, scrape, UVULA };
}

describe('the throat station', () => {
  beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0.4));

  it('leads from the swab to the scraper, holds up the bag, and ends with her face', async () => {
    const { throat, doctor, seen, stage, wait, pressAll, scrape } = await visit();
    expect([doctor.tool, doctor.wanted, doctor.done]).toEqual(['staebchen', 'staebchen', false]);
    expect(stage.zoomTo).toHaveBeenCalledTimes(1);
    expect(doctor.todo).toBe('Noch 5 Stinke-Brocken im Hals.');
    pressAll();
    // the scraper jumps into your hand
    expect([doctor.tool, doctor.stones]).toEqual(['schaber', 5]);
    expect([doctor.todo, seen.hint]).toEqual(['Jetzt die Zunge abschaben.', 'Schab den Belag von der Zunge.']);
    scrape();
    expect([doctor.waiting, doctor.inHand, seen.hint, seen.quiet]).toEqual([true, null, null, true]);
    wait(1);
    doctor.down(200, 300, 1);
    wait(1);
    expect([doctor.waiting, doctor.done]).toEqual([false, true]);
    expect(doctor.todo).toBe('Sauberer Hals. Geschafft!');
    wait(3);
    expect([throat.view, seen.said.at(-1)]).toEqual([0, 'Endlich darf ich wieder KÜSSEN!']);
    expect(stage.zoomHome).toHaveBeenCalledTimes(1);
  });

  it('shows how hard you press, as long as you press', async () => {
    const { throat, doctor, seen, wait } = await visit();
    const [s] = throat.stones;
    expect(seen.gauge).toBeNull();
    doctor.down(s.x, s.y, 1);
    wait(0.5);
    expect(seen.gauge).toBeGreaterThan(0.2);
    doctor.up(1);
    wait(1);
    expect(seen.gauge).toBeNull();
  });

  it('tells you to let go when a stone sticks to the swab', async () => {
    const { doctor, seen, pressOut, wait } = await visit();
    pressOut(0);
    expect([seen.hint, seen.gauge]).toEqual(['Lass los! Ab in die Tüte.', null]);
    doctor.up(1);
    wait(0.1);
    expect([seen.hint, doctor.todo]).toEqual(['Drück neben einen gelben Brocken.', 'Noch 4 Stinke-Brocken im Hals.']);
  });

  it('says why she gags', async () => {
    const { throat, doctor, seen, wait, UVULA } = await visit();
    doctor.down(...UVULA, 1);
    wait(0.1);
    expect(seen.said.at(-1)).toBe('WÜRG! Nicht ans Zäpfchen!');
    doctor.up(1);
    wait(2);
    const fat = throat.stones.reduce((a, b) => (a.r > b.r ? a : b));
    doctor.down(fat.x, fat.y, 1);
    wait(3);
    expect(seen.said.at(-1)).toBe('WÜRG! Nicht so fest!');
  });

  it('goes on by itself when she has swallowed the last stone', async () => {
    const { throat, doctor, seen, pressOut, wait, UVULA } = await visit();
    for (let i = 0; i < 4; i++) {
      pressOut(i);
      doctor.up(1);
      wait(0.3);
    }
    pressOut(4);
    doctor.move(...UVULA, 1);
    wait(0.1);
    expect(seen.said.at(-1)).toBe('GLUCK! … Hab ich den VERSCHLUCKT?!');
    doctor.up(1);
    wait(0.1);
    expect([throat.stonesLeft, doctor.tool]).toEqual([0, 'schaber']);
  });

  it('keeps the scraper for later, and the swab for nothing when the stones are out', async () => {
    const { throat, doctor, seen, pressAll, wait } = await visit();
    doctor.choose('schaber');
    doctor.down(200, 360, 1);
    expect([doctor.inHand, seen.hint, throat.coat]).toEqual([null, 'Erst alle Brocken raus. Dann die Zunge.', 1]);
    doctor.up(1);
    doctor.choose('staebchen');
    pressAll();
    doctor.choose('staebchen');
    doctor.down(throat.stones[0].x, throat.stones[0].y, 1);
    wait(0.5);
    expect([throat.pressure, seen.gauge]).toEqual([0, null]);
  });

  it('goes on pressing under a finger that holds still while she gags', async () => {
    const { throat, doctor, wait } = await visit();
    const fat = throat.stones.reduce((a, b) => (a.r > b.r ? a : b));
    doctor.down(fat.x, fat.y, 1);
    for (let n = 0; n < 200 && !throat.gags; n++) wait(FRAME);
    expect(throat.gags).toBe(true);
    for (let n = 0; n < 200 && throat.gags; n++) wait(FRAME);
    wait(0.4);
    expect(throat.pressure).toBeGreaterThan(0.1);
  });

  it('listens to one finger only', async () => {
    const { throat, doctor, wait } = await visit();
    const [s] = throat.stones;
    doctor.down(s.x, s.y, 1);
    doctor.down(200, 300, 2);
    doctor.move(200, 300, 2);
    doctor.up(2);
    wait(0.4);
    expect([doctor.inHand, throat.presses]).toEqual(['staebchen', true]);
  });

  it('can be left in the middle, and comes back when you take a tool again', async () => {
    const { throat, doctor, wait, pressOut } = await visit();
    pressOut(0);
    doctor.end();
    wait(1);
    expect([throat.view, throat.holds, doctor.inHand]).toEqual([0, false, null]);
    doctor.choose('staebchen');
    wait(1);
    expect([throat.view, throat.stonesLeft]).toEqual([1, 4]);
  });
});
