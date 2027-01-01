// The way through a belly button with one finger: what comes next, what she says, and what hangs on the tool.

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Chair } from '../src/ui/dentist';
import type { NavelDoctor as Doctor } from '../src/ui/navel-doctor';
import type { Navel as Button } from '../src/render/navel';
import { stubPaper } from './paper';

beforeAll(stubPaper);
afterAll(() => vi.unstubAllGlobals());

const FRAME = 1 / 30;
const LOOK = { seed: 7, top: '#B3123B', hairColor: '#3A2418', skin: { base: '#E8B08A', shade: '#C98E72', light: '#F6D9C2', lip: '#C67576', blush: '#E68A80' } };

/** One customer with a full belly button, and a finger. */
async function visit(calm = false) {
  const { Navel, NAVEL } = await import('../src/render/navel');
  const { NavelDoctor } = await import('../src/ui/navel-doctor');
  const goo = { spurt: vi.fn(), coverage: () => 0 };
  const navel: Button = new Navel(LOOK as never, goo as never, calm);
  const seen = { hint: null as string | null, said: [] as string[], quiet: false, tables: 0 };
  const stage = { navel, goo, calm, zoomTo: vi.fn(), zoomHome: vi.fn() };
  const chair = {
    stage,
    hint: (t: string | null) => (seen.hint = t),
    say: (t: string) => {
      seen.said.push(t);
      seen.quiet = false;
    },
    quiet: () => (seen.quiet = true),
    changed: () => seen.tables++,
  } as unknown as Chair;
  const doctor: Doctor = new NavelDoctor(chair);
  const [x, y] = NAVEL;
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += FRAME) doctor.tick(FRAME);
  };
  /** Takes hold in the hole and pulls. The finger stays down. */
  const tug = (far: number) => {
    doctor.down(x, y, 1);
    for (let d = 0; d <= far; d += 8) doctor.move(x - d, y + d * 0.4, 1);
    wait(FRAME);
  };
  /** Pulls and lets go. */
  const pull = (far: number) => {
    tug(far);
    doctor.up(1);
    wait(0.1);
  };
  const empty = () => {
    for (let n = 0; n < 12 && navel.fluffLeft; n++) pull(150);
  };
  const clean = () => {
    for (let n = 0; n < 12 && navel.gunk; n++) {
      doctor.down(x + 8, y, 1);
      for (const r of [8, 26, 44, 58]) for (let a = 0; a < 6.3; a += 0.25) doctor.move(x + Math.cos(a) * r, y + Math.sin(a) * r, 1);
      doctor.up(1);
    }
    wait(0.1);
  };
  /** To and fro with the hook. The finger stays down. */
  const wiggle = (times: number) => {
    doctor.down(x, y, 1);
    for (let i = 0; i < times; i++) for (let k = 0; k <= 4; k++) doctor.move(x + (i % 2 ? 14 - k * 7 : k * 7 - 14), y, 1);
    wait(FRAME);
  };
  doctor.begin();
  wait(1);
  return { navel, doctor, seen, stage, wait, tug, pull, empty, clean, wiggle, x, y };
}

describe('the belly button station', () => {
  beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0.4));

  it('leads from the tweezers to the swab to the hook, holds up the ring box, and ends with her face', async () => {
    const { navel, doctor, seen, stage, wait, empty, clean, wiggle, x, y } = await visit();
    expect([doctor.tool, doctor.wanted, doctor.done]).toEqual(['zange', 'zange', false]);
    expect(stage.zoomTo).toHaveBeenCalledTimes(1);
    expect(doctor.todo).toBe('Noch 4 Fussel im Bauchnabel.');
    empty();
    // the next tool jumps into your hand
    expect([doctor.tool, doctor.todo, seen.hint]).toEqual(['staebchen', 'Jetzt der Schmodder.', 'Rubbel den Schmodder aus den Falten.']);
    clean();
    expect([doctor.tool, doctor.todo, seen.hint]).toEqual(['haken', 'Ganz unten steckt ein Stein!', 'Wackel am Stein. Hin und her!']);
    wiggle(12);
    expect(seen.hint).toBe('Locker! Jetzt zieh ihn raus.');
    doctor.move(x - 90, y + 30, 1);
    wait(0.1);
    expect([navel.step, seen.hint]).toEqual([null, 'Lass los! Sie will ihn sehen.']);
    doctor.up(1);
    wait(0.1);
    expect([doctor.waiting, doctor.inHand, seen.hint, seen.quiet, doctor.wanted]).toEqual([true, null, null, true, null]);
    expect(doctor.todo).toBe('Ein schwarzer Diamant! Fast.');
    wait(1);
    doctor.down(200, 300, 1);
    wait(1);
    expect([doctor.waiting, doctor.done]).toEqual([false, true]);
    expect(doctor.todo).toBe('Sauberer Bauchnabel. Geschafft!');
    wait(3);
    expect([navel.view, seen.said.at(-1)]).toEqual([0, 'Endlich wieder bauchfrei!']);
    expect(stage.zoomHome).toHaveBeenCalledTimes(1);
  });

  it('with less motion her belly is there at once, and the camera stays at her face', async () => {
    const { navel, doctor, stage } = await visit(true);
    expect([navel.view, stage.zoomTo.mock.calls.length]).toEqual([1, 0]);
    doctor.end();
    doctor.tick(FRAME);
    expect(navel.view).toBe(0);
  });

  it('tells you to let go, and she says what was in there', async () => {
    const { navel, doctor, seen, tug, wait } = await visit();
    const said: Record<string, string> = {
      knopf: 'Mein Knopf! Den suche ich seit Ostern!',
      keks: 'Ein Keks! Ist der noch gut?',
      kaugummi: 'Da war er also, mein Kaugummi!',
      fliege: 'Iiih! Eine Fliege! Und sie ist TOT!',
      konfetti: 'Konfetti! Das war an Silvester!',
    };
    for (let i = 0; i < 3; i++) {
      tug(90);
      expect([seen.hint, seen.said.at(-1)]).toEqual(['Lass los! Weg damit.', said[navel.find!]]);
      doctor.up(1);
      wait(0.1);
    }
    expect([doctor.todo, seen.hint]).toEqual(['Zieh den Faden ganz raus.', 'Zieh! Da kommt noch mehr!']);
  });

  it('pulls a whole sweater out of her, and goes on only when it is off the tweezers', async () => {
    const { navel, doctor, seen, pull, tug, wait } = await visit();
    for (let i = 0; i < 3; i++) pull(90);
    for (let n = 0; n < 9 && navel.fluffLeft; n++) {
      doctor.up(1);
      tug(150);
    }
    expect(seen.said.at(-1)).toBe('Da kommt ja ein ganzer PULLOVER raus!');
    expect([doctor.tool, seen.hint]).toEqual(['zange', 'Lass los! Weg damit.']);
    doctor.up(1);
    wait(0.1);
    expect(doctor.tool).toBe('staebchen');
  });

  it('makes her laugh with the swab', async () => {
    const { seen, empty, clean } = await visit();
    empty();
    const before = seen.said.length;
    clean();
    expect(seen.said.slice(before)).toContain('Hihihi! Das kitzelt!');
  });

  it('keeps every tool for its turn, and says what comes first', async () => {
    const { navel, doctor, seen, empty, x, y } = await visit();
    for (const tool of ['staebchen', 'haken'] as const) {
      doctor.choose(tool);
      doctor.down(x, y, 1);
      expect([doctor.inHand, seen.hint]).toEqual([null, 'Erst die Fussel raus.']);
      doctor.up(1);
    }
    doctor.choose('zange');
    empty();
    doctor.choose('haken');
    doctor.down(x, y, 1);
    expect([doctor.inHand, seen.hint]).toEqual([null, 'Erst der Schmodder. Dann der Stein.']);
    doctor.up(1);
    // nothing for the tweezers any more, but they may be there
    doctor.choose('zange');
    doctor.down(x, y, 1);
    doctor.move(x - 90, y, 1);
    expect([navel.holds, navel.fluffLeft]).toEqual([false, 0]);
  });

  it('listens to one finger only', async () => {
    const { navel, doctor, wait, x, y } = await visit();
    doctor.down(x, y, 1);
    doctor.down(40, 60, 2);
    doctor.move(40, 400, 2);
    doctor.up(2);
    wait(0.1);
    expect([doctor.inHand, navel.fluffLeft]).toEqual(['zange', 4]);
    doctor.move(x - 90, y, 1);
    expect(navel.fluffLeft).toBe(3);
  });

  it('can be left in the middle, and comes back when you take a tool again', async () => {
    const { navel, doctor, wait, tug } = await visit();
    tug(90);
    doctor.end();
    wait(1);
    expect([navel.view, navel.holds, doctor.inHand]).toEqual([0, false, null]);
    doctor.choose('zange');
    wait(1);
    expect([navel.view, navel.fluffLeft]).toEqual([1, 3]);
  });

  it('shows no box when she is left with the stone still on the hook', async () => {
    const { navel, doctor, wait, empty, clean, wiggle, x, y } = await visit();
    empty();
    clean();
    wiggle(12);
    doctor.move(x - 90, y + 30, 1);
    wait(0.1);
    doctor.end();
    wait(1);
    expect([navel.view, navel.holds, doctor.waiting, doctor.done]).toEqual([0, false, false, true]);
  });

  it('wants a clean mirror first when you took the cloth', async () => {
    const { doctor, seen } = await visit();
    doctor.choose('cloth');
    expect([seen.hint, doctor.inHand]).toEqual(['Wisch über den Spiegel.', null]);
    doctor.up(1);
    expect(doctor.tool).toBe('zange');
  });
});
