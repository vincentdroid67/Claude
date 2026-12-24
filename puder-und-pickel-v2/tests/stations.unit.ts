// The close-up stations with the real rules and a finger, only without a screen.
// At the feet you may take the tools in any order, so every order has to end well.

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FeetStep } from '../src/render/foot';
import type { FootDoctor as Doctor } from '../src/ui/foot-doctor';
import type { Chair } from '../src/ui/dentist';
import type { EarDoctor as Ears } from '../src/ui/ear-doctor';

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

/** One customer with dirty feet, and what she says and what the hint on the mirror says. */
async function visit() {
  const { Feet } = await import('../src/render/foot');
  const { FootDoctor } = await import('../src/ui/foot-doctor');
  const { CORN, GAPS } = await import('../src/render/foot-art');
  const feet = new Feet({ look: { seed: 5 } } as never, false);
  const seen = { hint: null as string | null, said: [] as string[], quiet: false, tables: 0 };
  const chair = {
    stage: { feet, goo: { coverage: () => 0 } },
    hint: (t: string | null) => (seen.hint = t),
    say: (t: string) => {
      seen.said.push(t);
      seen.quiet = false;
    },
    quiet: () => (seen.quiet = true),
    changed: () => seen.tables++,
  } as unknown as Chair;
  const doctor: Doctor = new FootDoctor(chair);
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 30) doctor.tick(1 / 30);
  };
  /** one finger along these points */
  const drag = (pts: [number, number][], up = true) => {
    doctor.down(...pts[0], 1);
    for (const p of pts.slice(1)) doctor.move(...p, 1);
    if (up) doctor.up(1);
  };
  const rows = (x: number, y: number, w: number, h: number, gap: number): [number, number][] =>
    Array.from({ length: Math.ceil(h / gap) + 1 }, (_, i) => i).flatMap((i): [number, number][] => (i % 2 ? [[x + w, y + i * gap], [x, y + i * gap]] : [[x, y + i * gap], [x + w, y + i * gap]]));
  const lumpAt = (i: number): [number, number] => [GAPS[Math.max(0, i - 1)][0], GAPS[Math.max(0, i - 1)][1] + (i === 0 ? -12 : i === 1 ? 24 : 9)];
  /** Does the whole work of one tool, like a player who knows how. */
  const work: Record<FeetStep, () => void> = {
    raspel: () => {
      for (const place of ['heel', 'ball'] as const) {
        const [x, y, w, h] = place === 'heel' ? [132, 376, 142, 128] : [98, 140, 210, 102];
        for (let n = 0; n < 20 && feet.place === place && feet.here; n++) drag(rows(x, y, w, h, 14));
        wait(2);
      }
    },
    korken: () => {
      drag(Array.from({ length: 90 }, (_, i) => [CORN[0] + Math.cos(i / 4) * 26, CORN[1] + Math.sin(i / 4) * 26]));
      wait(2);
    },
    spatel: () => {
      for (let i = 0; i < 5; i++) {
        const [x, y] = lumpAt(i);
        drag([[x, y], [x + 6, y + 30], [x + 12, y + 70]]);
      }
      wait(5);
    },
    lack: () => {
      drag(rows(44, 296, 342, 152, 4));
      wait(1.5);
    },
  };
  const take = (tool: FeetStep) => {
    doctor.choose(tool);
    wait(1.5);
    work[tool]();
  };
  doctor.begin();
  wait(2.5);
  return { feet, doctor, seen, wait, drag, take, work, lumpAt };
}

describe('feet station', () => {
  beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0.4));

  it('leads through all four tools by itself and ends with both feet, then with her face', async () => {
    const { feet, doctor, seen, wait, work } = await visit();
    const steps: string[] = [];
    expect(feet.state).toBe(0);
    for (const tool of ['raspel', 'korken', 'spatel', 'lack'] as const) {
      steps.push(`${doctor.tool} ${feet.place}`);
      work[tool]();
    }
    expect(steps).toEqual(['raspel heel', 'korken corn', 'spatel toes', 'lack toes']);
    expect(doctor.done).toBe(true);
    expect(feet.state).toBeCloseTo(1);
    expect(feet.place).toBe('both');
    // for the tasks and the stickers
    expect({ corns: doctor.corns, cheese: doctor.cheese }).toEqual({ corns: 1, cheese: 5 });
    wait(3);
    expect(feet.view).toBe(0);
    expect(seen.said.at(-1)).toMatch(/Sandalen|Welt/);
  });

  it('is worth 0.8 when everything is clean but not polished', async () => {
    const { feet, work } = await visit();
    work.raspel();
    work.korken();
    work.spatel();
    expect(feet.state).toBeCloseTo(0.8);
    expect(feet.step).toBe('lack');
  });

  it('does not send her home when only the nails are done', async () => {
    const { feet, doctor, wait, take } = await visit();
    take('spatel');
    take('lack');
    expect(feet.nailsLeft).toBe(0);
    wait(5);
    expect(doctor.done).toBe(false);
    expect(feet.view).toBe(1);
    expect(`${doctor.tool} ${feet.place}`).toBe('raspel heel');
  });

  it.each([
    ['the hard skin and the corn', ['spatel', 'lack', 'raspel', 'korken']],
    ['the cheese', ['raspel', 'korken', 'spatel', 'lack']],
    ['the polish', ['spatel', 'raspel', 'korken', 'lack']],
  ] as [string, FeetStep[]][])('shows both feet at the end, also when %s came last', async (_, order) => {
    const { feet, doctor, seen, wait, take } = await visit();
    for (const tool of order) take(tool);
    expect(doctor.done).toBe(true);
    expect(feet.place).toBe('both');
    wait(4);
    expect(feet.view).toBe(0);
    expect(seen.said.at(-1)).toMatch(/Sandalen|Welt/);
  });

  it('lets go of the cheese when you take another tool', async () => {
    const { feet, doctor, wait, drag, lumpAt } = await visit();
    doctor.choose('spatel');
    wait(1.5);
    const [x, y] = lumpAt(2);
    drag([[x, y], [x + 3, y + 10]], false);
    expect(feet.holds).toBe(true);
    // a second finger
    doctor.choose('lack');
    expect(feet.holds).toBe(false);
    expect(feet.lumpsLeft).toBe(5);
  });

  it('shows the bottles again after the cheese board, whatever you tapped meanwhile', async () => {
    const { feet, doctor, seen, wait, take, drag, lumpAt } = await visit();
    take('raspel');
    take('korken');
    for (let i = 0; i < 4; i++) {
      const [x, y] = lumpAt(i);
      drag([[x, y], [x + 12, y + 70]]);
    }
    const [x, y] = lumpAt(4);
    drag([[x, y], [x + 12, y + 70]], false);
    // the last piece still hangs on the stick
    doctor.choose('lack');
    expect(doctor.waiting).toBe(true);
    expect(seen.quiet).toBe(true);
    const before = seen.tables;
    wait(4);
    expect(doctor.waiting).toBe(false);
    expect(doctor.tool).toBe('lack');
    expect(seen.tables).toBeGreaterThan(before);
    expect(seen.hint).toBe('Such eine Farbe aus. Mal alle Nägel an.');
    expect(feet.nailsLeft).toBe(5);
  });

  it('keeps the tool you took while the cheese board was there', async () => {
    const { doctor, wait, drag, lumpAt } = await visit();
    doctor.choose('spatel');
    wait(1.5);
    for (let i = 0; i < 5; i++) {
      const [x, y] = lumpAt(i);
      drag([[x, y], [x + 12, y + 70]]);
    }
    expect(doctor.waiting).toBe(true);
    doctor.choose('cloth');
    wait(4);
    expect(doctor.waiting).toBe(false);
    expect(doctor.tool).toBe('cloth');
    // the mirror is clean: on with the work
    doctor.up(1);
    expect(doctor.tool).toBe('raspel');
  });

  it('says so when there is nothing left to do for a tool', async () => {
    const { doctor, seen, take } = await visit();
    take('raspel');
    take('korken');
    doctor.choose('korken');
    expect(seen.hint).toBe('Hier ist schon alles fertig.');
    doctor.choose('raspel');
    expect(seen.hint).toBe('Hier ist schon alles fertig.');
    doctor.choose('spatel');
    expect(seen.hint).toBe('Pack den Käse und zieh ihn raus.');
  });

  it('lets you paint a nail again in another color', async () => {
    const { feet, doctor, seen, wait, take, work } = await visit();
    take('spatel');
    take('lack');
    doctor.choose('lack');
    wait(1.5);
    expect(seen.hint).toBe('Such eine Farbe aus. Mal alle Nägel an.');
    doctor.pickColor(4);
    work.lack();
    const { nails } = feet as unknown as { nails: { color: string; done: boolean }[] };
    expect(nails.map((n) => n.color)).toEqual(Array(5).fill('#2F6FD6'));
    expect(feet.nailsLeft).toBe(0);
  });

  it('finishes every nail with two quick strokes, even when one stroke wets all that was still dry', async () => {
    const { TOES, toNail } = await import('../src/render/foot-art');
    const { feet, drag, take, doctor, wait } = await visit();
    take('spatel');
    doctor.choose('lack');
    wait(1.5);
    /** the point of the foot that is at (u, v) on a nail */
    const onFoot = (i: number, u: number, v: number): [number, number] => {
      const { to } = TOES[i];
      const [ox, oy] = toNail(i, ...to);
      const [ax, ay] = toNail(i, to[0] + 1, to[1]);
      const [cos, sin] = [ax - ox, ay - oy];
      return [to[0] + (u - ox) * cos + (v - oy) * sin, to[1] - (u - ox) * sin + (v - oy) * cos];
    };
    // the small toes: a big nail needs more than two strokes
    for (const i of [3, 4]) {
      for (const u of [-4.5, 4.5]) drag([onFoot(i, u, -14), onFoot(i, u, 14)]);
    }
    expect(feet.nailsLeft).toBe(3);
  });

  it('explains what comes first', async () => {
    const { feet, doctor, seen, wait, drag } = await visit();
    doctor.choose('korken');
    wait(1);
    drag([[250, 172], [226, 196], [202, 172], [226, 148], [250, 172]]);
    expect(feet.cornOut).toBe(0);
    expect(seen.hint).toBe('Erst die Hornhaut. Dann das Hühnerauge.');
    doctor.choose('lack');
    wait(1);
    drag([[60, 300], [380, 440]]);
    expect(feet.nailsLeft).toBe(5);
    expect(seen.hint).toBe('Erst den Käse raus. Dann der Lack.');
  });
});

describe('a second finger takes another tool', () => {
  const chairFor = (stage: object) => ({ stage: { goo: { coverage: () => 0 }, zoomTo: () => undefined, scale: () => 1, cam: { z: 1 }, w: 400, ...stage }, hint: () => undefined, say: () => undefined, quiet: () => undefined, changed: () => undefined }) as unknown as Chair;
  const geo = { look: { seed: 5 }, lips: { y: 330 }, hwC: 100 };

  it('at the ear: the wax does not stay in the air', async () => {
    const { Ear } = await import('../src/render/ear');
    const { EarDoctor } = await import('../src/ui/ear-doctor');
    const ear = new Ear(geo as never, true);
    const doctor = new EarDoctor(chairFor({ ear, geo }));
    doctor.begin();
    for (let i = 0; i < 60; i++) doctor.tick(1 / 30);
    const [lump] = (ear as unknown as { lumps: { x: number; y: number }[] }).lumps;
    doctor.down(lump.x, lump.y, 1);
    expect(ear.holds).toBe(true);
    doctor.choose('staebchen');
    expect(ear.holds).toBe(false);
  });

  it('at the ear: after the pad you see what to do with the new tool', async () => {
    const { Ear } = await import('../src/render/ear');
    const { EarDoctor } = await import('../src/ui/ear-doctor');
    const ear = new Ear(geo as never, true);
    const seen = { hint: null as string | null, todo: '' };
    const chair = chairFor({ ear, geo });
    const doctor: Ears = new EarDoctor({ ...chair, hint: (t) => (seen.hint = t), changed: () => (seen.todo = doctor.todo) });
    doctor.begin();
    const wait = (n: number) => {
      for (let i = 0; i < n * 30; i++) doctor.tick(1 / 30);
    };
    wait(2);
    const { lumps, plug } = ear as unknown as { lumps: { x: number; y: number }[]; plug: { tip: [number, number]; gone: boolean } };
    for (const { x, y } of lumps) {
      doctor.down(x, y, 1);
      doctor.move(x + 60, y, 1);
      doctor.up(1);
    }
    const [x, y] = plug.tip;
    doctor.down(x, y, 1);
    for (let i = 1; !plug.gone && i < 200; i++) doctor.move(x + i * 4, y, 1);
    expect(plug.gone).toBe(true);
    doctor.choose('staebchen');
    expect(doctor.waiting).toBe(true);
    wait(4);
    expect(doctor.waiting).toBe(false);
    expect(seen).toEqual({ hint: 'Reib den Dreck weg. Überall!', todo: 'Jetzt alles sauber reiben.' });
  });

  it('at the teeth: the leftovers do not stay in the air', async () => {
    const { Dental } = await import('../src/render/dental');
    const { Dentist } = await import('../src/ui/dentist');
    const teeth = new Dental(geo as never, null, true);
    const doctor = new Dentist(chairFor({ teeth, geo }));
    doctor.begin();
    for (let i = 0; i < 60; i++) doctor.tick(1 / 30);
    const inside = teeth as unknown as { bits: { row: 0 | 1; x: number; v: number }[]; held: object | null; spot(b: object, v: number): [number, number] };
    const [bit] = inside.bits;
    doctor.down(...inside.spot(bit, bit.v), 1);
    expect(inside.held).not.toBeNull();
    doctor.choose('kratzer');
    expect(inside.held).toBeNull();
  });
});

describe('the smell of her feet', () => {
  it('does not move the rest of the picture', async () => {
    const { Stage } = await import('../src/render/stage');
    let moved = false;
    const before: boolean[] = [];
    const move = () => (moved = true);
    const brush: Record<string, () => void> = { save: () => before.push(moved), restore: () => (moved = before.pop()!), setTransform: () => (moved = false), translate: move, scale: move, rotate: move };
    const plain = paper() as Record<string, () => void>;
    const ctx = new Proxy({}, { get: (_, name) => brush[name as string] ?? plain[name as string], set: () => true });
    const mirror = { w: 400, h: 500, dpr: 1, base: 1, cam: { x: 200, y: 250, z: 1 }, calm: true, feet: { smelly: true } };
    (Stage.prototype as unknown as { drawRoom(ctx: unknown): void }).drawRoom.call(mirror, ctx);
    expect(moved).toBe(false);
    expect(before).toEqual([]);
  });
});
