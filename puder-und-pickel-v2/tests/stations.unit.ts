// The close-up stations with the real rules and a finger, only without a screen.
// At the feet you may take the tools in any order, so every order has to end well.
// The back leads you through, but nothing stops a second finger.

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BackStep } from '../src/render/back';
import type { FeetStep } from '../src/render/foot';
import type { FeetKind } from '../src/game/customer';
import type { BackChair, BackDoctor as Masseur } from '../src/ui/back-doctor';
import type { FootDoctor as Doctor } from '../src/ui/foot-doctor';
import type { Chair } from '../src/ui/dentist';
import type { EarDoctor as Ears } from '../src/ui/ear-doctor';
import { SlowMotion } from '../src/render/slowmo';
import { paper, rows, stubPaper } from './paper';

beforeAll(stubPaper);
afterAll(() => vi.unstubAllGlobals());

/** Takes every drop, and the mirror stays as dirty as you want. */
const goop = (dirt = (): number => 0): unknown => new Proxy({ coverage: dirt } as Record<string, unknown>, { get: (own, name) => own[name as string] ?? (() => undefined) });

/** One customer with dirty feet, and what she says and what the hint on the mirror says. */
async function visit(kind: FeetKind = 'corn') {
  const { Feet } = await import('../src/render/foot');
  const { FootDoctor } = await import('../src/ui/foot-doctor');
  const { CORN, GAPS } = await import('../src/render/foot-art');
  const goo = goop();
  const feet = new Feet({ look: { seed: 5, skin: { base: '#E8B08A' } } } as never, goo as never, kind, false);
  const slow = new SlowMotion();
  const seen = { hint: null as string | null, said: [] as string[], quiet: false, tables: 0, gauge: null as number | null, out: [] as string[] };
  const chair = {
    stage: { feet, goo, slow },
    hint: (t: string | null) => (seen.hint = t),
    say: (t: string) => {
      seen.said.push(t);
      seen.quiet = false;
    },
    quiet: () => (seen.quiet = true),
    changed: () => seen.tables++,
    gauge: (p: number | null) => (seen.gauge = p),
    popped: (p: { kind: string }, _clean: boolean, perfect: boolean) => seen.out.push(`${p.kind}${perfect ? ' perfect' : ''}`),
    soak: () => undefined,
  } as unknown as BackChair;
  const doctor: Doctor = new FootDoctor(chair);
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 30) doctor.tick(1 / 30, slow.step(1 / 30));
  };
  const waitFor = (over: () => boolean) => {
    for (let i = 0; i < 900 && !over(); i++) wait(1 / 30);
    expect(over()).toBe(true);
  };
  /** one finger along these points */
  const drag = (pts: [number, number][], up = true) => {
    doctor.down(...pts[0], 1);
    for (const p of pts.slice(1)) doctor.move(...p, 1);
    if (up) doctor.up(1);
  };
  /** Squeezes the thick toe until the pus is out. */
  const squeeze = () => {
    const { sim, sore } = feet.ingrown!;
    for (let n = 0; n < 60 && !sore.popped; n++) {
      doctor.down(sore.x, sore.y, 1);
      waitFor(() => sore.popped || sim.pressure > (sim.zoneSoft + sim.zoneHard) / 2);
      doctor.up(1);
      wait(0.1);
    }
    expect(sore.popped).toBe(true);
    waitFor(() => !slow.on);
  };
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
    naehnadel: () => {
      const bags = feet.blisters!.bags;
      for (const b of bags) drag([[b.x, b.y]]);
      waitFor(() => bags.every((b) => !b.water));
      for (const b of bags) drag(Array.from({ length: 60 }, (_, i) => [b.x - b.r * 0.8 + (i / 59) * b.r * 4.5, b.y + i * 0.1]));
      wait(2);
    },
    kneifzange: () => {
      const nail = feet.ingrown!;
      squeeze();
      const [x, y] = nail.tip;
      drag([[x, y], [x - 20, y + 200]], false);
      waitFor(() => nail.gone);
      doctor.up(1);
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
  return { feet, doctor, seen, slow, wait, waitFor, drag, take, work, squeeze, lumpAt };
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

  it.each([
    ['blisters', 'naehnadel', 'blister', { blisters: 3, nails: 0 }],
    ['ingrown', 'kneifzange', 'nail', { blisters: 0, nails: 1 }],
  ] as [FeetKind, FeetStep, string, { blisters: number; nails: number }][])('has %s in place of the corn, and another tool', async (kind, tool, at, out) => {
    const { feet, doctor, work } = await visit(kind);
    const steps: string[] = [];
    expect(feet.state).toBe(0);
    expect(feet.steps).toEqual(['raspel', tool, 'spatel', 'lack']);
    for (const step of feet.steps) {
      steps.push(`${doctor.tool} ${feet.place}`);
      work[step]();
      expect(feet.state).toBeGreaterThan(steps.length * 0.2);
    }
    expect(steps).toEqual(['raspel heel', `${tool} ${at}`, 'spatel toes', 'lack toes']);
    expect(doctor.done).toBe(true);
    expect(feet.state).toBeCloseTo(1);
    expect({ corns: doctor.corns, blisters: doctor.blisters, nails: doctor.nails }).toEqual({ corns: 0, ...out });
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
    ['the corn', 'corn', ['spatel', 'lack', 'raspel', 'korken']],
    ['the cheese', 'corn', ['raspel', 'korken', 'spatel', 'lack']],
    ['the polish', 'corn', ['spatel', 'raspel', 'korken', 'lack']],
    ['the last blister', 'blisters', ['spatel', 'lack', 'raspel', 'naehnadel']],
    ['the hard skin', 'blisters', ['naehnadel', 'spatel', 'lack', 'raspel']],
    ['the hard skin', 'ingrown', ['kneifzange', 'spatel', 'lack', 'raspel']],
  ] as [string, FeetKind, FeetStep[]][])('shows both feet at the end, also when %s came last (%s)', async (_, kind, order) => {
    const { feet, doctor, seen, wait, take } = await visit(kind);
    for (const tool of order) take(tool);
    expect(doctor.done).toBe(true);
    expect(feet.place).toBe('both');
    wait(4);
    expect(feet.view).toBe(0);
    expect(seen.said.at(-1)).toMatch(/Sandalen|Welt/);
  });

  it('lets every blister run out before you can pull at it', async () => {
    const { feet, doctor, seen, wait, drag } = await visit('blisters');
    doctor.choose('naehnadel');
    wait(1.5);
    const [big] = feet.blisters!.bags;
    expect(seen.hint).toBe('Stich in eine Blase!');
    drag([[big.x, big.y]], false);
    expect(seen.hint).toBe('Lass das Wasser raus.');
    expect(doctor.inHand).toBe('naehnadel');
    // nothing to pull yet
    drag([[big.x, big.y], [big.x + 60, big.y]]);
    expect(feet.blisters!.holds).toBe(false);
    wait(5);
    expect(seen.hint).toBe('Zieh die nasse Haut ab.');
    drag([[big.x - 20, big.y], [big.x, big.y]], false);
    expect(feet.blisters!.holds).toBe(true);
    // wet skin is for the tweezers
    expect(doctor.inHand).toBe('zange');
    // a second finger takes another tool
    doctor.choose('spatel');
    expect(feet.blisters!.holds).toBe(false);
  });

  it('squeezes the toe first, shows how hard, and gives the nail to the pliers then', async () => {
    const { feet, doctor, seen, slow, wait, waitFor, drag, squeeze } = await visit('ingrown');
    doctor.choose('kneifzange');
    expect(seen.gauge).toBeNull();
    wait(1.5);
    expect(seen.gauge).toBe(0);
    expect(seen.hint).toBe('Drück auf die dicke Stelle.');
    squeeze();
    expect(seen.gauge).toBeNull();
    // a calm finger: the big show, and it counts for the jar
    expect(seen.out).toEqual(['beule perfect']);
    waitFor(() => !slow.on && !slow.depth);
    expect(seen.hint).toBe('Pack den Nagel. Zieh ganz fest!');
    const [x, y] = feet.ingrown!.tip;
    drag([[x, y], [x, y + 30]], false);
    wait(0.5);
    // the pliers are at the nail, not in the hand
    expect(doctor.inHand).toBeNull();
    // and when another tool comes, they let go
    doctor.choose('lack');
    wait(0.5);
    expect(feet.ingrown!.holds).toBe(false);
    drag([[60, 300], [380, 440]]);
    expect(seen.hint).toBe('Erst den Nagel raus. Dann der Lack.');
    expect(feet.nailsLeft).toBe(5);
  });

  it('hides the gauge when you go away from the toe', async () => {
    const { feet, doctor, seen, wait } = await visit('ingrown');
    doctor.choose('kneifzange');
    wait(1.5);
    const { sore, sim } = feet.ingrown!;
    doctor.down(sore.x, sore.y, 1);
    wait(0.3);
    expect(seen.gauge).toBeGreaterThan(0);
    doctor.choose('raspel');
    wait(0.1);
    expect(seen.gauge).toBeNull();
    expect(sim.holding).toBe(false);
    doctor.choose('kneifzange');
    wait(1.5);
    expect(seen.gauge).not.toBeNull();
    doctor.end();
    wait(0.1);
    expect(seen.gauge).toBeNull();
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

/** One customer with a bad back. `mirror`: how big it is, and how dirty (share). */
async function backVisit(mirror = { w: 340, h: 517, dirt: 0 }) {
  const { Back } = await import('../src/render/back');
  const { BackDoctor } = await import('../src/ui/back-doctor');
  const { GIANT } = await import('../src/game/back');
  const goo = goop(() => mirror.dirt);
  const back = new Back({ look: { seed: 5, browColor: '#3A2418', skin: { base: '#E8B08A' } } } as never, goo as never, false);
  const seen = { hint: null as string | null, said: [] as string[], out: [] as string[], perfect: 0, gauge: null as number | null, soaked: 0 };
  const slow = new SlowMotion();
  const chair = {
    stage: Object.assign(mirror, { back, goo, slow }),
    hint: (t: string | null) => (seen.hint = t),
    say: (t: string) => seen.said.push(t),
    quiet: () => undefined,
    changed: () => undefined,
    gauge: (p: number | null) => (seen.gauge = p),
    popped: (p: { kind: string }, _clean: boolean, perfect: boolean) => {
      seen.out.push(p.kind);
      if (perfect && p.kind === 'vulkan') seen.perfect++;
    },
    soak: (kinds: string[]) => (seen.soaked += kinds.length),
  } as unknown as BackChair;
  const doctor: Masseur = new BackDoctor(chair, 'rose');
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 30) {
      now += 1000 / 30;
      doctor.tick(1 / 30, slow.step(1 / 30));
    }
  };
  const waitFor = (over: () => boolean) => {
    for (let i = 0; i < 900 && !over(); i++) wait(1 / 30);
    expect(over()).toBe(true);
  };
  /** one finger along these points, a picture every 16 ms */
  const drag = (pts: [number, number][], up = true, ms = 16) => {
    doctor.down(...pts[0], 1);
    for (const p of pts.slice(1)) {
      now += ms;
      doctor.move(...p, 1);
    }
    if (up) doctor.up(1);
  };
  const place = () => (back as unknown as { place: string }).place;
  const small = (dirty = false) => back.sim.pimples.filter((p) => p !== back.giant && p.popped === dirty).map((p): [number, number] => [p.x, p.y]);
  /** Lays the next strip on and rubs it until it sticks. Returns where it is. */
  const stick = (): [number, number] => {
    const [x, y] = back.patch!.at;
    drag([[x, y], ...rows(x - 40, y - 20, 80, 40, 5)]);
    expect(back.patch!.phase).toBe('stuck');
    return [x, y];
  };
  const rip = () => {
    const [x, y] = stick();
    drag([[x - 40, y], [x - 10, y - 5], [x + 30, y - 10]]);
  };
  /** Holds the giant until it is nearly too much, lets go, and again. */
  const press = (until: () => boolean) => {
    for (let n = 0; n < 60 && !until(); n++) {
      doctor.down(GIANT.x, GIANT.y, 1);
      waitFor(() => until() || !back.sim.holding || back.sim.pressure > back.sim.zoneHard - 0.05);
      doctor.up(1);
      wait(0.1);
    }
    expect(until()).toBe(true);
  };
  /** Does the whole work of one tool, like a player who knows how. */
  const work: Record<BackStep, () => void> = {
    wachs: () => {
      while (back.patch) {
        rip();
        wait(1.5);
      }
      waitFor(() => !doctor.waiting && !back.moving);
    },
    druecken: () => {
      while (back.smallLeft) {
        const before = place();
        drag(small().filter(([, y]) => before === 'all' || (before === 'upper' ? y < 255 : y >= 255)));
        waitFor(() => place() !== before && !back.moving);
      }
      press(() => back.giant.popped);
      waitFor(() => !doctor.waiting && !back.moving);
    },
    tuch: () => {
      for (let n = 0; n < 6 && back.needs('tuch'); n++) {
        drag(rows(60, 90, 280, 350, 20));
        wait(2);
      }
    },
    nadel: () => {
      drag(rows(110, 170, 180, 180, 10));
      wait(0.1);
    },
  };
  doctor.begin();
  waitFor(() => !back.moving && place() === 'left');
  return { back, doctor, seen, slow, mirror, wait, waitFor, drag, stick, rip, work, place, small, press, GIANT };
}

describe('back station', () => {
  beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0.4));

  it('leads through all four tools by itself, and ends with her face', async () => {
    const { back, doctor, seen, waitFor, work, place } = await backVisit();
    const steps: string[] = [];
    expect(back.state).toBe(0);
    for (const [tool, worth] of [['wachs', 0.25], ['druecken', 0.5625], ['tuch', 0.75], ['nadel', 1]] as const) {
      waitFor(() => !back.moving);
      steps.push(`${doctor.tool} ${place()}`);
      work[tool]();
      expect(back.state).toBeCloseTo(worth);
    }
    expect(steps).toEqual(['wachs left', 'druecken all', 'tuch all', 'nadel tattoo']);
    expect(doctor.done).toBe(true);
    expect(place()).toBe('whole');
    // for the jar, the tasks and the stickers
    expect(doctor.rips).toBe(3);
    expect(seen.out).toHaveLength(19);
    expect(seen.out.at(-1)).toBe('vulkan');
    expect(seen.soaked).toBeGreaterThan(0);
    waitFor(() => back.view === 0);
    expect(seen.said.at(-1)).toMatch(/rückwärts|T-Shirt/);
  });

  it('lets only the giant swell up, in slow motion, and nobody says then that more will come', async () => {
    const { back, seen, slow, waitFor, work } = await backVisit();
    work.wachs();
    work.druecken();
    expect(back.sim.pimples.filter((p) => p.swell).map((p) => p.kind)).toEqual(['vulkan']);
    expect(seen.perfect).toBe(1);
    // after the first and the second part, not after the last one
    expect(seen.said.filter((t) => /Da kommt noch mehr|Vulkan/.test(t))).toHaveLength(2);
    waitFor(() => !slow.on && !slow.depth);
  });

  it('shows the strips before the pimples, and a tap puts them away', async () => {
    const { back, doctor, rip, wait, waitFor, place } = await backVisit();
    for (const from of ['left', 'right', 'low']) {
      waitFor(() => !back.moving);
      expect(place()).toBe(from);
      rip();
      wait(1);
    }
    expect(doctor.waiting).toBe(true);
    expect(doctor.hintNow).toBeNull();
    doctor.down(200, 200, 1);
    doctor.up(1);
    wait(0.8);
    expect(doctor.waiting).toBe(false);
    expect(doctor.tool).toBe('druecken');
  });

  it('gets the fur off slowly too, but that is no good rip', async () => {
    const { back, doctor, drag, stick } = await backVisit();
    const [x, y] = stick();
    drag(Array.from({ length: 160 }, (_, i): [number, number] => [x - 45 + i * 2, y]), true, 100);
    expect(back.furLeft).toBe(2);
    expect(doctor.rips).toBe(0);
  });

  it.each([
    ['druecken', [200, 262]],
    ['tuch', [200, 262]],
    ['nadel', [200, 262]],
  ] as [BackStep, [number, number]][])('says what comes first when you take %s too early', async (tool, [x, y]) => {
    const { back, doctor, seen, wait, drag } = await backVisit();
    doctor.choose(tool);
    wait(1);
    drag([[x - 80, y - 60], [x, y], [x + 80, y + 60]]);
    wait(1);
    expect(seen.hint).toBe('Erst das Wachs.');
    expect(back.state).toBe(0);
    expect(back.tattoo).toBeNull();
    expect(doctor.wanted).toBe('wachs');
  });

  it('keeps the giant for the end', async () => {
    const { back, doctor, seen, drag, wait, work, GIANT } = await backVisit();
    work.wachs();
    drag([[GIANT.x, GIANT.y], [GIANT.x + 2, GIANT.y]]);
    expect(seen.hint).toBe('Den Riesen heben wir uns auf!');
    wait(1);
    expect(back.giant.progress).toBe(0);
    expect(doctor.todo).toBe('Noch 18 und der Riese.');
  });

  it('stops you twice at the giant: you think that was it', async () => {
    const { back, doctor, seen, waitFor, work, small, drag, press, GIANT } = await backVisit();
    work.wachs();
    drag(small());
    waitFor(() => back.atGiant);
    for (const part of [1, 2]) {
      const before = seen.said.length;
      press(() => back.giant.progress * 3 >= part);
      expect(seen.said.slice(before).join()).toMatch(/kommt noch mehr|Vulkan/);
      expect(back.giant.popped).toBe(false);
    }
    // it needs a new press
    doctor.down(GIANT.x, GIANT.y, 1);
    expect(back.sim.holding).toBe(true);
    press(() => back.giant.popped);
    expect(seen.gauge).toBeNull();
    expect(doctor.todo).toBe('Das saß ganz tief drin!');
  });

  it('wants a clean mirror before you wipe her back', async () => {
    const { back, doctor, mirror, wait, waitFor, work } = await backVisit();
    work.wachs();
    mirror.dirt = 0.3;
    work.druecken();
    expect([doctor.tool, doctor.wanted]).toEqual(['cloth', 'cloth']);
    doctor.up(1);
    expect(doctor.tool).toBe('cloth');
    mirror.dirt = 0.01;
    doctor.up(1);
    expect(doctor.tool).toBe('tuch');
    waitFor(() => !back.moving);
    work.tuch();
    wait(1);
    expect(back.state).toBeCloseTo(0.75);
  });

  it('lets you wipe in between, then goes on with the rest', async () => {
    const { back, doctor, drag, wait, waitFor, work, small } = await backVisit();
    work.wachs();
    const [a, b] = small();
    drag([a]);
    waitFor(() => back.smallLeft === 17);
    wait(0.5);
    doctor.choose('tuch');
    wait(1);
    drag([[a[0] - 20, a[1] - 20], a, [a[0] + 10, a[1] + 30], [a[0] - 10, a[1] + 60], [a[0], a[1] + 90]]);
    wait(1);
    expect(doctor.tool).toBe('druecken');
    expect(back.needs('tuch')).toBe(true);
    drag([b]);
    waitFor(() => back.smallLeft === 16);
  });

  it('squeezes nothing any more when a second finger takes another tool', async () => {
    const { back, doctor, seen, drag, wait, work, small } = await backVisit();
    work.wachs();
    drag(small(), false);
    wait(0.6);
    const left = back.smallLeft;
    expect(left).toBeLessThan(18);
    expect(left).toBeGreaterThan(10);
    doctor.choose('nadel');
    wait(3);
    expect(back.smallLeft).toBe(left);
    expect(seen.gauge).toBeNull();
    expect(seen.hint).toBe('Erst die Pickel.');
  });

  it('changes the stencil until the needle was there', async () => {
    const { back, doctor, seen, drag, wait, work } = await backVisit();
    work.wachs();
    work.druecken();
    work.tuch();
    wait(1);
    expect(doctor.chooses).toBe(true);
    expect(back.tattoo!.motif).toBe('rose');
    doctor.pickMotif('katze');
    expect(back.tattoo!.motif).toBe('katze');
    drag([[190, 250], [210, 250]]);
    doctor.pickMotif('mond');
    expect([back.tattoo!.motif, doctor.motif]).toEqual(['katze', 'katze']);
    expect(seen.hint).toBe('Zu spät! Ein Tattoo bleibt.');
    // the picture is still there when you were somewhere else
    doctor.choose('cloth');
    doctor.choose('nadel');
    expect(back.tattoo!.share).toBeGreaterThan(0);
    expect(back.tattoo!.motif).toBe('katze');
  });

  it('does not start the end again when you wipe the mirror meanwhile', async () => {
    const { back, doctor, seen, waitFor, wait, work } = await backVisit();
    for (const tool of ['wachs', 'druecken', 'tuch', 'nadel'] as const) {
      waitFor(() => !back.moving);
      work[tool]();
      wait(1);
    }
    const said = seen.said.length;
    doctor.choose('cloth');
    doctor.down(200, 200, 1);
    doctor.up(1);
    expect(seen.said).toHaveLength(said);
    wait(3);
    expect(back.view).toBe(0);
  });

  it('shows one half after the other on a small mirror', async () => {
    const { back, doctor, waitFor, drag, work, place, small } = await backVisit({ w: 288, h: 304, dirt: 0 });
    work.wachs();
    expect(place()).toBe('upper');
    drag(small().filter(([, y]) => y < 255));
    waitFor(() => place() === 'lower' && !back.moving);
    drag(small());
    waitFor(() => back.atGiant);
    expect(doctor.tool).toBe('druecken');
  });

  it('looks at the right place again when the phone is turned round', async () => {
    const { mirror, wait, work, place } = await backVisit();
    work.wachs();
    expect(place()).toBe('all');
    Object.assign(mirror, { w: 448, h: 264 });
    wait(1);
    expect(place()).toBe('upper');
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

describe('a film of dirt', () => {
  it('fades together with the picture it lies on', async () => {
    const { Film } = await import('../src/render/teeth');
    const film = new Film([[0, 0]]);
    const seen: number[] = [];
    const ctx = { globalAlpha: 0.5, save: () => undefined, restore: () => undefined, drawImage: () => seen.push(ctx.globalAlpha) };
    film.draw(ctx as never);
    // clean: the last bit goes by itself
    film.rub(0, 0, 10, 1);
    film.update(0.2);
    ctx.globalAlpha = 0.5;
    film.draw(ctx as never);
    expect(seen).toEqual([0.5, 0.25]);
  });
});

/** One of the close-ups, with everything in it still to do. */
async function closeUp(what: string, calm: boolean) {
  const { buildFace } = await import('../src/render/face');
  const { generateCustomer } = await import('../src/game/customer');
  const { Throat } = await import('../src/render/throat');
  const { Back } = await import('../src/render/back');
  const { Navel } = await import('../src/render/navel');
  const { Feet } = await import('../src/render/foot');
  const geo = buildFace(generateCustomer(7, 3, []).look);
  const goo = goop() as never;
  if (what === 'throat') return new Throat(geo.look, goo, calm);
  if (what === 'back') return new Back(geo, goo, calm);
  return what === 'navel' ? new Navel(geo.look, goo, calm) : new Feet(geo, goo, what as FeetKind, calm);
}

describe('a close-up that fills the mirror', () => {
  it.each(['throat', 'ear', 'back', 'navel', 'feet'])('hides the salon: behind the %s nobody paints it', async (what) => {
    const { Stage } = await import('../src/render/stage');
    const painted = (view: number): string[] => {
      const seen: string[] = [];
      const mirror = Object.assign(Object.create(Stage.prototype) as object, { [what]: { view }, drawRoom: () => seen.push('salon'), drawFront: () => seen.push('front'), drawFlies: () => undefined });
      (mirror as unknown as { draw(): void }).draw();
      return seen;
    };
    expect(painted(0.9)).toEqual(['salon', 'front']);
    expect(painted(1)).toEqual(['front']);
  });

  it.each([['back', 'navel'], ['navel', 'feet'], ['throat', 'ear']])('is painted until it stands still, the last step too: %s, then %s', async (first, second) => {
    const { Stage } = await import('../src/render/stage');
    const part = () => ({ view: 0, goal: 0, get busy() { return this.view !== this.goal; } });
    const [a, b] = [part(), part()];
    let seen: number[][] = [];
    const still = { camT: 1, slow: new SlowMotion(), goo: { busy: false }, steam: { busy: false }, flies: { update: () => false } };
    const mirror = Object.assign(Object.create(Stage.prototype) as object, still, { [first]: a, [second]: b, draw: () => seen.push([a.view, b.view]) }) as unknown as { onTick: () => void; tick(dt: number): void };
    /** what is painted on the way there, in steps this big */
    const pictures = (one: number, two: number, step: number): number[][] => {
      seen = [];
      [a.goal, b.goal] = [one, two];
      mirror.onTick = () => [a, b].forEach((p) => (p.view += Math.min(step, Math.max(-step, p.goal - p.view))));
      for (let i = 0; i < 5; i++) mirror.tick(0.016);
      return seen;
    };
    expect(pictures(0, 0, 1)).toEqual([]);
    expect(pictures(1, 0, 0.5)).toEqual([[0.5, 0], [1, 0]]);
    // less motion: one is there at once, and the other one is gone at once
    expect(pictures(0, 1, 1)).toEqual([[0, 1]]);
    expect(pictures(0, 0, 1)).toEqual([[0, 0]]);
  });

  it.each([['throat', 'throat'], ['back', 'back'], ['navel', 'navel'], ['corn', 'feet']])('needs only a few pictures as long as nobody touches it, that saves battery: %s', async (what, place) => {
    const { Stage } = await import('../src/render/stage');
    const near = await closeUp(what, false);
    const still = { camT: 1, camTo: { z: 2 }, slow: new SlowMotion(), goo: { busy: false }, steam: { busy: false }, flies: { update: () => false } };
    let painted = 0;
    const mirror = Object.assign(Object.create(Stage.prototype) as object, still, {
      [place]: near,
      onTick: (dt: number) => near.update(dt),
      draw: () => {
        painted++;
        near.draw(paper() as never, 400, 500, 1, {} as never);
      },
    }) as unknown as { tick(dt: number): void };
    const seconds = (n: number): number => {
      painted = 0;
      for (let i = 0; i < n * 60; i++) mirror.tick(1 / 60);
      return painted / n;
    };
    near.openTo(1);
    seconds(3);
    expect(near.view).toBe(1);
    expect(seconds(3)).toBeGreaterThan(10);
    expect(seconds(3)).toBeLessThan(19);
  });
});

/** Every command of one picture. */
function commands(draw: (ctx: CanvasRenderingContext2D) => void): string[] {
  const said: string[] = [];
  const word = (a: unknown): string => (typeof a === 'number' ? a.toFixed(3) : typeof a === 'string' ? a : typeof a);
  const plain = paper() as Record<string, (...args: unknown[]) => unknown>;
  const ctx = new Proxy({}, {
    get: (_, name) => (...args: unknown[]) => (said.push([String(name), ...args.map(word)].join(' ')), plain[name as string](...args)),
    set: (_, name, value) => said.push(`${String(name)} = ${word(value)}`) > 0,
  });
  draw(ctx as CanvasRenderingContext2D);
  return said;
}

describe('less motion', () => {
  it('keeps the animals in the barnacles still, and you still see them', async () => {
    const { buildFace } = await import('../src/render/face');
    const { makeCover } = await import('../src/render/covers');
    const { generateCustomer } = await import('../src/game/customer');
    const shells = makeCover('seepocken', buildFace(generateCustomer(7, 3, []).look), null, true);
    const legs = (): number[] => (shells as unknown as { shells: { out: number }[] }).shells.map((s) => s.out);
    shells.update(1 / 60);
    const first = legs();
    expect(Math.min(...first)).toBeGreaterThan(0.4);
    for (let i = 0; i < 90; i++) shells.update(1 / 60);
    expect(legs()).toEqual(first);
  });

  it.each(['throat', 'back', 'navel', 'corn', 'blisters', 'ingrown'])('moves nothing by itself, a second later it all looks the same: %s', async (what) => {
    const near = await closeUp(what, true);
    const wait = (): void => {
      for (let i = 0; i < 40; i++) near.update(1 / 30);
    };
    const picture = (): string[] => commands((ctx) => near.draw(ctx, 400, 500, 1, {} as never));
    near.openTo(1);
    wait();
    // the first one also prepares everything that stays
    picture();
    const first = picture();
    expect(first.length).toBeGreaterThan(20);
    expect(near.busy).toBe(false);
    wait();
    expect(picture()).toEqual(first);
  });

  it.each(['sonnenbrand', 'stacheln', 'seepocken', 'qualle', 'mumie', 'spinnen', 'warzen', 'schleim'] as const)('moves nothing by itself on a journey either: %s', async (id) => {
    const { buildFace } = await import('../src/render/face');
    const { makeCover } = await import('../src/render/covers');
    const { generateCustomer } = await import('../src/game/customer');
    const cover = makeCover(id, buildFace(generateCustomer(7, 3, []).look), null, true);
    const wait = (): void => {
      for (let i = 0; i < 40; i++) cover.update(1 / 30);
    };
    const picture = (): string[] => commands((ctx) => (cover.drawSkin(ctx), cover.draw(ctx), cover.drawOver(ctx)));
    wait();
    picture();
    const first = picture();
    expect(first.length).toBeGreaterThan(20);
    expect(cover.busy).toBe(false);
    wait();
    expect(picture()).toEqual(first);
  });

  it('shows every change near by, even if nothing moves: the other hand takes a new tool', async () => {
    const { Game } = await import('../src/ui/game');
    const stage = { clearFalling: vi.fn(), invalidate: vi.fn() };
    const calls = { setPhase: vi.fn(), quiet: vi.fn(), gauge: vi.fn(), runAnalysis: vi.fn() };
    const game = Object.assign(Object.create(Game.prototype) as object, calls, { stage }) as unknown as { startCloseUp(phase: string, table: () => void): Chair };
    const table = vi.fn();
    const chair = game.startCloseUp('back', table);
    expect(stage.invalidate).not.toHaveBeenCalled();
    chair.changed();
    expect(table).toHaveBeenCalledOnce();
    expect(stage.invalidate).toHaveBeenCalledOnce();
  });
});
