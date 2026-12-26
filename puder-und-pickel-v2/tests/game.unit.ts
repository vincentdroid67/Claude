import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkReq, evaluate, kissesFor, EMPTY_ANALYSIS, type Analysis } from '../src/game/evaluate';
import { atMouth, dirtyTeeth, feastCustomer, generateCustomer, generateDay, isSpot, runnyNose, withEar, withGross, withTeeth, withTroubles, type Customer, type PimpleSpec } from '../src/game/customer';
import { squeezeFace } from '../src/game/squeeze';
import { nightShift } from '../src/game/monsters';
import { MONSTERS, NIGHT } from '../src/data/monsters';
import { TREATMENTS, cheapestFor, isTreatment, missingFor, reqLabel, type Req, type Treatment } from '../src/game/orders';
import { deltaEHex, hexToRgb, mix, contrast, rgbToHex, type RGB } from '../src/game/color';
import { buy, defaultSave, getStore, loadSave, newCounters, normalize, placeDecor, writeSave, addPhoto, MAX_PHOTOS, OLD_SAVE_KEY, SAVE_KEY, type KeyValueStore, type RegularState, type SaveData } from '../src/game/save';
import { packSave, unpackSave } from '../src/game/backup';
import { DECOR } from '../src/data/decor';
import { tableTop } from '../src/ui/art';
import { ADVENT_PRODUCTS, BRUSHES, LAYER_BLEND, RARE_PRODUCTS, STARTER_PRODUCTS, PRODUCTS } from '../src/data/catalog';
import { OCCASIONS } from '../src/data/occasions';
import { TOOLS } from '../src/data/tools';
import { PROMI_NAMES, PROMI_OCCASIONS, TRAITS, hurryTime } from '../src/data/traits';
import { REGULARS } from '../src/data/regulars';
import { GAP, afterVisit, newRegularState, planDay, regularCustomer } from '../src/game/regulars';
import { QUESTS, checkQuests, makeQuests, questDef } from '../src/game/quests';
import { JAR, ML, jarsFilled } from '../src/game/jar';
import { MAX_STARS, STAR_KISSES, missingKisses, starFill, starsFor } from '../src/game/stars';
import { STARS } from '../src/data/stars';
import { STICKERS, newStickers } from '../src/game/stickers';
import { photoFileName } from '../src/ui/photo-card';
import { BROW_TYPES, browParts, browShape } from '../src/data/brows';
import { FACE_GROUPS, MAX_FACES, designLook, faceList, newFace, randomParts, surpriseFace } from '../src/game/faces';
import { FEASTS, GIFTS, doorOn, easter, feastOn, openDoor, openedDoors, viewOn, waitingDoors } from '../src/game/season';
import { BAND_IDS } from '../src/render/headband';
import { SKIN_TONES } from '../src/render/face';
import { PimpleSim } from '../src/render/pimples';
import { StrayHairs } from '../src/render/strays';
import { Crawler } from '../src/render/maggot';
import { Ear } from '../src/render/ear';
import type { Goo } from '../src/render/goo';
import { makeRng } from '../src/game/rng';
import { breakable, genitive } from '../src/game/words';
import { EN } from '../src/data/en';
import { phoneLanguage, setLanguage, tr, trAny } from '../src/i18n';

const a = (patch: Partial<Analysis>): Analysis => ({ ...EMPTY_ANALYSIS, ...patch });

/** What is left of a save after writing and reading it. */
const loadSaveOf = (s: SaveData): SaveData => normalize(JSON.parse(JSON.stringify(s)));

describe('requirements', () => {
  it('clean needs all pimples gone and marks covered', () => {
    expect(checkReq({ kind: 'clean' }, a({ pimplesTotal: 4, pimplesLeft: 2 })).done).toBe(false);
    expect(checkReq({ kind: 'clean' }, a({ pimplesTotal: 4, pimplesLeft: 2 })).hint).toBe('Noch 2 Pickel');
    expect(checkReq({ kind: 'clean' }, a({ pimplesTotal: 4, marksVisible: 1 })).hint).toBe('Rote Stellen abdecken');
    expect(checkReq({ kind: 'clean' }, a({ pimplesTotal: 4 })).done).toBe(true);
  });

  it('lips need the right colour family and enough coverage', () => {
    const req: Req = { kind: 'lips', family: 'rot' };
    expect(checkReq(req, a({ lips: { coverage: 0.9, family: 'rot' } })).done).toBe(true);
    expect(checkReq(req, a({ lips: { coverage: 0.9, family: 'rosa' } })).hint).toBe('Andere Farbe nehmen');
    expect(checkReq(req, a({ lips: { coverage: 0.35, family: 'rot' } })).score).toBeCloseTo(0.5, 1);
  });

  it('eyes ask for both sides', () => {
    const r = checkReq({ kind: 'eyes', family: 'gold' }, a({ eyes: { coverage: [0.8, 0.1], family: 'gold' } }));
    expect(r.done).toBe(false);
    expect(r.hint).toBe('Beide Augen gleich schminken');
  });

  it('winged liner needs band and wing', () => {
    const req: Req = { kind: 'liner', wing: true };
    expect(checkReq(req, a({ liner: { band: [0.8, 0.8], wing: [0, 0] } })).hint).toBe('Schwung nach außen ziehen');
    expect(checkReq(req, a({ liner: { band: [0.8, 0.8], wing: [0.5, 0.5] } })).done).toBe(true);
  });

  it('subtle fails with loud colours', () => {
    expect(checkReq({ kind: 'subtle' }, a({})).done).toBe(true);
    expect(checkReq({ kind: 'subtle' }, a({ lips: { coverage: 0.8, family: 'schwarz' } })).done).toBe(false);
    expect(checkReq({ kind: 'subtle' }, a({ glitter: 3 })).hint).toBe('Kein Glitzer');
    for (const p of PRODUCTS.filter((x) => x.kind === 'lipstick'))
      for (const { family } of p.shades) expect(checkReq({ kind: 'subtle' }, a({ lips: { coverage: 0.8, family } })).done, family).toBe(['nude', 'rosa'].includes(family));
  });

  it('what customers say fits every age', () => {
    // "Ich werde heute 70!" is wrong for somebody who is 58
    for (const o of OCCASIONS) for (const text of [o.title, ...o.wishes]) expect(text).not.toMatch(/\d/);
  });

  it('every requirement has a German label', () => {
    for (const o of OCCASIONS) for (const r of o.build(() => 0.3)) expect(reqLabel(r).length).toBeGreaterThan(3);
  });
});

describe('verdict', () => {
  it('maps score to kisses', () => {
    expect(kissesFor(0.95)).toBe(3);
    expect(kissesFor(0.75)).toBe(2);
    expect(kissesFor(0.5)).toBe(1);
    expect(kissesFor(0.2)).toBe(0);
  });

  it('accepts one clearly visible contour stroke per cheek', () => {
    expect(checkReq({ kind: 'contour' }, a({ contour: 0.035 })).done).toBe(true);
    expect(checkReq({ kind: 'contour' }, a({ contour: 0.01 })).done).toBe(false);
  });

  it('pays more for better work', () => {
    const reqs: Req[] = [{ kind: 'clean' }, { kind: 'gloss' }];
    const skin = { total: 3, popped: 3, cleanPops: 3, messyPops: 0, mirrorGoo: 0 };
    const good = evaluate(reqs, a({ pimplesTotal: 3, gloss: 0.6 }), skin, 40);
    const bad = evaluate(reqs, a({ pimplesTotal: 3, pimplesLeft: 3 }), { ...skin, popped: 0, cleanPops: 0 }, 40);
    expect(good.kisses).toBe(3);
    expect(good.pay).toBe(40);
    expect(bad.pay).toBeLessThan(good.pay);
    expect(good.tip).toBeGreaterThan(bad.tip);
  });
});

describe('squeezing and wiping', () => {
  const squeezed = (kind: PimpleSpec['kind']) => {
    const sim = new PimpleSim([{ kind, x: 100, y: 100, size: 10 }], { spurt: () => {} } as unknown as Goo);
    sim.active = sim.pimples[0];
    sim.holding = true;
    for (let i = 0; i < 900 && !sim.pimples[0].popped; i++) sim.update(1 / 30);
    for (let i = 0; i < 300; i++) sim.update(1 / 30);
    return sim;
  };

  it('a burst boil leaves pus and blood that run down, the tissue takes both away', () => {
    const sim = squeezed('beule');
    const [p] = sim.pimples;
    expect(p.popped).toBe(true);
    expect(p.blood).toBe(1);
    expect(p.runs.map((r) => r.kind)).toContain('blood');
    expect(sim.sticky).toBe('pus');
    const got = new Set<string>();
    for (let y = 90; y < 180; y += 4) for (const x of [90, 100, 110]) for (const g of sim.wipe(x, y, 16)) got.add(g);
    expect([...got].sort()).toEqual(['blood', 'pus']);
    expect([p.blood, p.residue, p.runs.length, p.dots.length]).toEqual([0, 0, 0, 0]);
    expect(sim.sticky).toBe(null);
  });

  it('nothing keeps moving once the make-up begins', () => {
    const sim = squeezed('riesig');
    sim.pimples[0].runs.forEach((r) => (r.len = 1));
    expect(sim.busy).toBe(true);
    sim.clearFalling();
    expect(sim.busy).toBe(false);
  });
});

describe('plucking', () => {
  it('no hair hangs in the air once the make-up begins', () => {
    const hairs = new StrayHairs([{ x: 160, y: 200, angle: 0, len: 8, width: 1 }], '#000000');
    expect(hairs.grab(164, 200)).toBe(true);
    expect(hairs.pull(200, 200)).toBe(true);
    hairs.update(0.1);
    expect(hairs.busy).toBe(true);
    hairs.clearFalling();
    expect(hairs.busy).toBe(false);
    expect(hairs.left).toBe(0);
  });
});

describe('sieves, maggots and snotty noses', () => {
  const owned = PRODUCTS.map((p) => p.id);
  const days: { day: number; before: Customer[]; after: Customer[] }[] = [];
  for (let base = 1; base < 25; base++)
    for (let day = 1; day < 20; day++) {
      const before = withTeeth(day, generateDay(day, owned, base), base);
      days.push({ day, before, after: withGross(day, before, base) });
    }
  const having = (cs: Customer[], kind: PimpleSpec['kind']) => cs.filter((c) => c.pimples.some((p) => p.kind === kind));

  it('come from day 2 on, and a snotty nose every day', () => {
    for (const { day, before, after } of days) {
      if (day === 1) expect(after).toEqual(before);
      else expect([1, 2]).toContain(having(after, 'popel').length);
      if (day < 3) expect(having(after, 'made')).toHaveLength(0);
      for (const kind of ['sieb', 'made', 'popel'] as const) for (const c of after) expect(c.pimples.filter((p) => p.kind === kind).length).toBeLessThanOrEqual(1);
    }
    const share = (kind: PimpleSpec['kind']) => days.filter((d) => having(d.after, kind).length > 0).length / days.length;
    for (const kind of ['sieb', 'made'] as const) {
      expect(share(kind)).toBeGreaterThan(0.4);
      expect(share(kind)).toBeLessThan(0.8);
    }
  });

  it('are fair: nobody in a hurry has them, and no maggot on sensitive skin', () => {
    for (const { before, after } of days)
      after.forEach((c, i) => {
        if (c.trait === 'eilig') expect(c).toEqual(before[i]);
        if (c.trait === 'empfindlich') expect(having([c], 'made')).toHaveLength(0);
        // the same person with the same order, only the skin is worse
        expect({ ...c, pimples: [] }).toEqual({ ...before[i], pimples: [] });
      });
  });

  it('find a free place on the skin', () => {
    for (const c of days.flatMap((d) => d.after)) {
      const spots = c.pimples.filter(isSpot);
      expect(spots.length).toBeGreaterThan(0);
      for (const p of spots.filter((x) => x.kind === 'sieb' || x.kind === 'made')) {
        if (c.look.smile) expect(atMouth(c.look, p)).toBe(false);
        for (const q of spots) if (q !== p) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(p.size + q.size);
      }
    }
  });

  /** Pulls a booger `ahead` units further than it has come out. */
  const pull = (ahead: number) => {
    const spec = runnyNose({ ...days[30].before[0], pimples: [] }, makeRng(3)).pimples[0];
    const shots: string[] = [];
    const sim = new PimpleSim([spec], { spurt: (_x: number, _y: number, kind: string) => shots.push(kind) } as unknown as Goo);
    const p = (sim.active = sim.pimples[0]);
    const [x, y] = sim.hairTip(p);
    expect(sim.grab(x, y, 0)).toBe(true);
    const events: string[] = [];
    for (let i = 0; i < 400 && !p.popped; i++) {
      sim.pull(p.x, p.y + 1 + p.len * p.progress + ahead, i * 33);
      for (const e of sim.update(1 / 30)) events.push(e.type === 'pop' ? (e.clean ? 'clean' : 'sneeze') : e.type);
    }
    return { p, events, shots, sim };
  };

  it('a booger comes out whole when you pull slowly', () => {
    const { p, events } = pull(9);
    expect(events).toEqual(['clean']);
    expect([p.messy, p.redness, p.blood]).toEqual([false, 0, 0]);
  });

  it('a booger can be grabbed at its end, down at the lip', () => {
    const spec = runnyNose({ ...days[30].before[0], pimples: [] }, makeRng(3)).pimples[0];
    const sim = new PimpleSim([spec], { spurt: () => {} } as unknown as Goo);
    const p = (sim.active = sim.pimples[0]);
    expect(p.lip).toBeGreaterThan(10);
    expect(sim.hit(p.x, p.y + p.lip)).toBe(p);
    expect(sim.grab(p.x, p.y + p.lip + 40, 0)).toBe(false);
    expect(sim.grab(p.x, p.y + p.lip + 6, 0)).toBe(true);
    // holding it does not tickle, only pulling does
    const events = Array.from({ length: 60 }, () => sim.update(1 / 30)).flat();
    expect(events).toEqual([]);
    expect(p.damage).toBeLessThan(0.05);
  });

  it('too fast tickles first, then she sneezes', () => {
    const { p, events, shots, sim } = pull(60);
    expect(events).toEqual(['tickle', 'sneeze']);
    expect(shots.filter((k) => k === 'rotz').length).toBeGreaterThanOrEqual(2);
    // no scar and no blood, but snot to wipe off
    expect([p.messy, p.redness, p.blood]).toEqual([true, 0, 0]);
    expect(sim.sticky).toBe('rotz');
  });

  it('a maggot creeps back when you let go, and jumps onto the mirror when it is out', () => {
    let thrown = 0;
    const sim = new PimpleSim([{ kind: 'made', x: 100, y: 100, size: 10 }], { spurt: () => {}, fling: () => thrown++ } as unknown as Goo);
    const p = (sim.active = sim.pimples[0]);
    const run = (seconds: number) => {
      for (let i = 0; i < seconds * 30 && !p.popped; i++) {
        // stay in the green part of the gauge
        sim.holding = sim.holding && sim.pressure < 0.5;
        sim.update(1 / 30);
        if (squeeze) sim.holding = sim.pressure < 0.5;
      }
    };
    let squeeze = true;
    sim.holding = true;
    run(2);
    const out = p.progress;
    expect(out).toBeGreaterThan(0.1);
    squeeze = sim.holding = false;
    run(1.5);
    expect(p.progress).toBeLessThan(out);
    squeeze = sim.holding = true;
    run(30);
    expect([p.popped, p.messy, thrown]).toEqual([true, false, 1]);
  });

  it('a maggot on the mirror crawls out of the picture by itself', () => {
    const m = new Crawler([100, 100], [150, 200], 20, 60, makeRng(5), 'made');
    let t = 0;
    while (m.update(1 / 30, 360, 460) && t < 90) t += 1 / 30;
    expect(m.landed).toBe(true);
    expect(t).toBeGreaterThan(3);
    expect(t).toBeLessThan(90);
  });

  it('a full jar is paid once', () => {
    expect(jarsFilled(0, JAR - 1)).toBe(0);
    expect(jarsFilled(JAR - 1, JAR)).toBe(1);
    expect(jarsFilled(JAR, JAR + 20)).toBe(0);
    expect(jarsFilled(JAR - 1, JAR * 2 + 5)).toBe(2);
  });
});

describe('contour', () => {
  /** One stroke of the brush, multiplied onto the skin. */
  const stroke = (skin: string, brown: string) => {
    const b = BRUSHES.contour;
    let bare = 1;
    for (let d = -b.radius; d <= b.radius; d += b.radius * b.spacing) bare *= 1 - b.alpha * (1 - Math.abs(d) / b.radius);
    const [s, c] = [hexToRgb(skin), hexToRgb(brown)];
    return rgbToHex(s.map((v, i) => v * bare + ((v * c[i]) / 255) * (1 - bare)) as RGB);
  };

  it('has several browns, and one stroke shows on every skin', () => {
    expect(LAYER_BLEND.contour).toBe('multiply');
    const { shades } = PRODUCTS.find((p) => p.id === 'contour')!;
    expect(shades.length).toBeGreaterThanOrEqual(4);
    for (const skin of SKIN_TONES) {
      for (const s of shades) expect(deltaEHex(skin.base, stroke(skin.base, s.hex)), `${s.name} on ${skin.id}`).toBeGreaterThan(8);
      // the one that is chosen first
      expect(deltaEHex(skin.base, stroke(skin.base, shades[0].hex)), skin.id).toBeGreaterThan(14);
    }
  });
});

describe('customers', () => {
  it('are reproducible from a seed', () => {
    const x = generateCustomer(1234, 2, STARTER_PRODUCTS);
    const y = generateCustomer(1234, 2, STARTER_PRODUCTS);
    expect(x).toEqual(y);
  });

  it('have pimples that do not overlap', () => {
    for (let seed = 1; seed < 60; seed++) {
      const c = generateCustomer(seed, 3, STARTER_PRODUCTS);
      expect(c.pimples.length).toBeGreaterThanOrEqual(2);
      for (let i = 0; i < c.pimples.length; i++)
        for (let j = i + 1; j < c.pimples.length; j++)
          expect(Math.hypot(c.pimples[i].x - c.pimples[j].x, c.pimples[i].y - c.pimples[j].y)).toBeGreaterThanOrEqual(20);
      expect(c.pimples.filter((p) => p.kind === 'beule').length).toBeLessThanOrEqual(1);
    }
  });

  it('day one is doable with starter products', () => {
    for (let base = 1; base < 30; base++) {
      const day = generateDay(1, STARTER_PRODUCTS, base);
      expect(day).toHaveLength(3);
      for (const c of day) expect(missingFor(c.reqs, STARTER_PRODUCTS)).toEqual([]);
      expect(new Set(day.map((c) => c.name)).size).toBe(3);
    }
  });

  it('every requirement can be bought somewhere', () => {
    for (const o of OCCASIONS)
      for (const v of [0, 0.3, 0.5, 0.7, 0.99])
        for (const r of o.build(() => v)) if (r.kind !== 'subtle') expect(cheapestFor(r), `${o.id}: ${reqLabel(r)}`).not.toBeNull();
  });
});

describe('brow types', () => {
  it('are real shapes that never touch the eye', () => {
    for (const { id } of BROW_TYPES)
      for (const [w, thick, arch] of [[48, 0.75, 0], [52, 1, 0.7], [57, 1.25, 1.4]]) {
        const { line, widths } = browShape(id, w, thick, arch);
        for (let i = 0; i < line.length; i++) {
          if (i > 0) expect(line[i][0], id).toBeGreaterThan(line[i - 1][0]);
          expect(widths[i], id).toBeGreaterThan(0.5);
          expect(line[i][1] + widths[i] / 2, id).toBeLessThan(-22);
        }
        expect(browParts(id, { line, widths })).toHaveLength(id === 'schlitz' ? 2 : 1);
      }
  });

  it('all turn up on customers', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 400; seed++) seen.add(generateCustomer(seed, 3, STARTER_PRODUCTS).look.brow);
    expect([...seen].sort()).toEqual(BROW_TYPES.map((b) => b.id).sort());
  });

  it('can be ordered, but never the one the customer already has', () => {
    let n = 0;
    for (let base = 1; base < 60; base++)
      for (const c of generateDay(2, STARTER_PRODUCTS, base))
        for (const q of c.reqs)
          if (q.kind === 'browshape') {
            n++;
            expect(q.shape).not.toBe(c.look.brow);
          }
    expect(n).toBeGreaterThan(15);
    const without = STARTER_PRODUCTS.filter((id) => id !== 'brauen-schablone');
    for (let base = 1; base < 60; base++) for (const c of generateDay(2, without, base)) expect(c.reqs.some((q) => q.kind === 'browshape')).toBe(false);
  });

  it('nobody wants thin and strong brows at once', () => {
    const ALL = [...PRODUCTS.map((p) => p.id), ...TOOLS.map((t) => t.id)];
    let strong = 0;
    let thin = 0;
    for (let base = 1; base < 120; base++)
      for (const day of [2, 5, 9])
        for (const c of generateDay(day, ALL, base)) {
          const [s, t] = [c.reqs.some((q) => q.kind === 'brows'), c.reqs.some((q) => q.kind === 'browshape' && q.shape === 'schmal')];
          expect(s && t).toBe(false);
          strong += Number(s);
          thin += Number(t);
        }
    expect(strong).toBeGreaterThan(20);
    expect(thin).toBeGreaterThan(20);
  });

  it('must be right on both sides', () => {
    const req: Req = { kind: 'browshape', shape: 'bogen' };
    expect(checkReq(req, a({ browTypes: ['bogen', 'bogen'] })).done).toBe(true);
    expect(checkReq(req, a({ browTypes: ['bogen', 'natur'] })).hint).toBe('Beide Augenbrauen');
    expect(checkReq(req, a({})).score).toBe(0);
  });
});

describe('treatments', () => {
  const make = PRODUCTS.map((p) => p.id);
  const wishes = (owned: string[]) => {
    const out: { kind: Treatment; c: ReturnType<typeof generateDay>[number] }[] = [];
    for (let base = 1; base < 120; base++)
      for (const c of generateDay(4, owned, base)) {
        const own = c.reqs.filter(isTreatment);
        expect(own.length).toBeLessThanOrEqual(1);
        if (own.length) out.push({ kind: own[0].kind, c });
        // only who asks for it has something to treat
        expect(!!c.strays).toBe(own[0]?.kind === 'pluck');
        expect(!!c.pores).toBe(own[0]?.kind === 'strip');
      }
    return out;
  };

  it('are only ordered when you own the tool', () => {
    expect(wishes(make)).toEqual([]);
    for (const [kind, tool] of Object.entries(TREATMENTS)) {
      const list = wishes([...make, tool]);
      expect(list.length).toBeGreaterThan(20);
      expect(new Set(list.map((w) => w.kind))).toEqual(new Set([kind]));
    }
    expect(new Set(wishes([...make, ...TOOLS.map((t) => t.id)]).map((w) => w.kind)).size).toBe(3);
  });

  it('stray hairs sit at the brows, and a monobrow becomes two', () => {
    let monos = 0;
    for (const { c } of wishes([...make, 'pinzette'])) {
      const s = c.strays!;
      expect(s.length).toBeGreaterThanOrEqual(5);
      expect(c.look.brow).not.toBe('zusammen');
      for (const h of s) {
        expect(Math.abs(h.x - 200)).toBeLessThan(105);
        expect(h.y).toBeGreaterThan(190);
        expect(h.y).toBeLessThan(236);
        expect(h.len).toBeGreaterThan(5);
      }
      if (c.look.brow === 'buschig' && s.every((h) => Math.abs(h.x - 200) < 40)) monos++;
    }
    expect(monos).toBeGreaterThan(0);
  });

  it('are done when the work is done', () => {
    const care = (patch: Partial<Analysis['care']>) => a({ care: { ...EMPTY_ANALYSIS.care, ...patch } });
    expect(checkReq({ kind: 'mask' }, care({})).hint).toBe('Vergessen');
    expect(checkReq({ kind: 'mask' }, care({ mask: true })).done).toBe(true);
    expect(checkReq({ kind: 'strip' }, care({ strip: true })).done).toBe(true);
    expect(checkReq({ kind: 'pluck' }, care({ strays: 8, straysLeft: 8 })).score).toBe(0);
    expect(checkReq({ kind: 'pluck' }, care({ strays: 8, straysLeft: 2 })).hint).toBe('Noch 2 Härchen');
    expect(checkReq({ kind: 'pluck' }, care({ strays: 8, straysLeft: 0 })).done).toBe(true);
    for (const [kind, tool] of Object.entries(TREATMENTS)) expect(cheapestFor({ kind } as Req)).toBe(tool);
  });
});

describe('difficult customers', () => {
  const ALL = [...PRODUCTS.filter((p) => p.price >= 0).map((p) => p.id), ...TOOLS.map((t) => t.id)];

  it('come from day 3, at most one a day, and every kind shows up', () => {
    const seen = new Set<string>();
    for (let base = 1; base < 80; base++) {
      for (const day of [1, 2]) expect(generateDay(day, ALL, base).some((c) => c.trait)).toBe(false);
      for (let day = 3; day <= 9; day++) {
        const hard = generateDay(day, ALL, base).filter((c) => c.trait);
        expect(hard.length).toBeLessThanOrEqual(1);
        for (const c of hard) seen.add(c.trait!);
      }
    }
    expect([...seen].sort()).toEqual(TRAITS.filter((t) => !t.stars).map((t) => t.id).sort());
  });

  it('are fair: each one fits its kind and can be done with what you own', () => {
    for (let base = 1; base < 80; base++)
      for (let day = 3; day <= 9; day++)
        for (const owned of [STARTER_PRODUCTS, ALL])
          for (const c of generateDay(day, owned, base)) {
            if (c.trait) expect(missingFor(c.reqs, owned)).toEqual([]);
            if (c.trait === 'eilig') expect(c.timeLimit).toBe(hurryTime(c.reqs.length, c.pimples.length));
            if (c.trait === 'notfall') {
              expect(c.pimples.length).toBeGreaterThanOrEqual(10);
              expect(c.pimples.some((p) => p.kind === 'riesig')).toBe(true);
              expect(c.reqs.some((q) => q.kind === 'clean')).toBe(true);
            }
            if (c.trait === 'waehlerisch') expect(missingFor(c.reqs.slice(-2), owned)).toEqual([]);
            if (c.trait === 'promi') {
              expect(PROMI_NAMES).toContain(c.name);
              expect(PROMI_OCCASIONS).toContain(c.occasion);
              expect(missingFor(c.reqs, owned)).toEqual([]);
            }
          }
  });

  it('picky ones give fewer kisses for the same work', () => {
    expect(kissesFor(0.92)).toBe(3);
    expect(kissesFor(0.92, true)).toBe(2);
    expect(kissesFor(0.5, true)).toBe(0);
  });
});

describe('the stars of the salon', () => {
  const ALL = [...PRODUCTS.filter((p) => p.price >= 0).map((p) => p.id), ...TOOLS.map((t) => t.id)];
  /** The three customers of a day, with everything that is wrong with them. */
  const dayOf = (day: number, base: number, stars: number, owned: readonly string[] = ALL) => withTroubles(day, generateDay(day, owned, base, [], stars), owned, base, stars);
  const days = [0, 1, 2, 3, 4, 5].map((stars) => {
    const list: { day: number; cs: Customer[] }[] = [];
    for (let base = 1; base < 25; base++) for (let day = 3; day < 23; day++) list.push({ day, cs: dayOf(day, base, stars) });
    return list;
  });
  const everybody = (stars: number) => days[stars].flatMap((d) => d.cs);
  const average = (stars: number, f: (c: Customer) => number) => everybody(stars).reduce((n, c) => n + f(c), 0) / everybody(stars).length;

  it('fill up with kisses', () => {
    expect(STARS).toHaveLength(MAX_STARS);
    expect([0, 19, 20, 49, 50, 219, 220, 9999].map((n) => starsFor(n))).toEqual([0, 0, 1, 1, 2, 4, 5, 5]);
    expect([starFill(1, 0), starFill(1, 10), starFill(1, 20), starFill(1, 80)]).toEqual([0, 0.5, 1, 1]);
    expect([starFill(2, 10), starFill(2, 35), starFill(2, 50)]).toEqual([0, 0.5, 1]);
    expect([missingKisses(1, 5), missingKisses(2, 47), missingKisses(2, 60)]).toEqual([15, 3, 0]);
    for (const [i, n] of STAR_KISSES.entries()) expect(starsFor(n)).toBe(i + 1);
  });

  it('change nothing as long as there are none', () => {
    for (let base = 1; base < 15; base++)
      for (let day = 1; day < 20; day++) {
        const plain = generateDay(day, ALL, base);
        expect(withTroubles(day, plain, ALL, base, 0)).toEqual(withEar(day, withGross(day, withTeeth(day, plain, base), base), base));
        expect(nightShift(day, 'winter', ALL, base, 0)).toEqual(nightShift(day, 'winter', ALL, base));
      }
    expect(everybody(0).some((c) => c.feet || c.trait === 'haertefall')).toBe(false);
  });

  it('bring somebody with terrible feet every day, but never in a hurry', () => {
    for (const stars of [1, 2, 3, 4, 5])
      for (const { cs } of days[stars]) {
        const feet = cs.filter((c) => c.feet);
        expect(feet).toHaveLength(1 + Math.max(0, cs.filter((c) => c.trait === 'haertefall').length - 1));
        for (const c of cs) expect(c.reqs.filter((r) => r.kind === 'feet')).toHaveLength(c.feet ? 1 : 0);
        for (const c of feet) expect(c.trait).not.toBe('eilig');
      }
  });

  it('bring harder customers who pay more, star after star', () => {
    for (const stars of [1, 2, 3, 4, 5]) {
      expect(average(stars, (c) => c.pay * (TRAITS.find((t) => t.id === c.trait)?.payFactor ?? 1)), `${stars}: pay`).toBeGreaterThan(average(stars - 1, (c) => c.pay * (TRAITS.find((t) => t.id === c.trait)?.payFactor ?? 1)));
      const hard = days[stars].map(({ cs }) => cs.filter((c) => c.trait));
      for (const cs of hard) {
        expect(cs.length).toBeLessThanOrEqual(stars < 2 ? 1 : 2);
        expect(new Set(cs.map((c) => c.trait)).size).toBe(cs.length);
      }
      expect(hard.filter((cs) => cs.length > 0).length / hard.length, `${stars}: difficult ones`).toBeGreaterThan(0.95);
      if (stars > 1) expect(hard.filter((cs) => cs.length > 1).length / hard.length, `${stars}: two of them`).toBeGreaterThan((stars - 1) * 0.2);
    }
    expect(average(5, (c) => c.pimples.length)).toBeGreaterThan(average(0, (c) => c.pimples.length) + 2);
    const promis = (stars: number) => everybody(stars).filter((c) => c.trait === 'promi').length;
    expect(promis(4)).toBeGreaterThan(promis(3) * 2);
  });

  it('stay fair: you can do every order, and every pimple has its place', () => {
    // wishes that come with the stars never need something you do not own
    for (let base = 1; base < 25; base++)
      for (const stars of [1, 5]) {
        const plain = generateDay(4, STARTER_PRODUCTS, base, [], stars);
        dayOf(4, base, stars, STARTER_PRODUCTS).forEach((c, i) => expect(missingFor(c.reqs, STARTER_PRODUCTS)).toEqual(missingFor(plain[i].reqs, STARTER_PRODUCTS)));
      }
    const bad: string[] = [];
    for (const stars of [1, 2, 3, 4, 5])
      for (const c of everybody(stars)) {
        const spots = c.pimples.filter(isSpot);
        if (missingFor(c.reqs, ALL).length) bad.push(`${c.id}: something is missing`);
        if (c.reqs.length > 12 || new Set(c.reqs.map((r) => r.kind)).size < c.reqs.length) bad.push(`${c.id}: wishes ${c.reqs.map((r) => r.kind)}`);
        if (c.trait === 'eilig' && c.timeLimit !== hurryTime(c.reqs.length, c.pimples.length)) bad.push(`${c.id}: time`);
        if (c.look.smile && spots.some((p) => atMouth(c.look, p))) bad.push(`${c.id}: a pimple at the mouth`);
        spots.forEach((p, i) => spots.slice(i + 1).forEach((q) => Math.hypot(p.x - q.x, p.y - q.y) <= p.size + q.size && bad.push(`${c.id}: ${p.kind} on ${q.kind}`)));
      }
    expect(bad).toEqual([]);
  });

  it('a tough case brings everything at once, but only a little make-up', () => {
    const worst = [2, 3, 4, 5].flatMap((stars) => everybody(stars).filter((c) => c.trait === 'haertefall'));
    expect(worst.length).toBeGreaterThan(50);
    expect(everybody(1).some((c) => c.trait === 'haertefall')).toBe(false);
    for (const c of worst) {
      expect([c.look.smile, c.ear, c.feet]).toEqual([true, true, true]);
      expect(c.look.hair).not.toBe('kopftuch');
      const kinds = c.pimples.map((p) => p.kind);
      expect(kinds).toEqual(expect.arrayContaining(['riesig', 'sieb', 'made', 'popel']));
      for (const kind of ['sieb', 'made', 'popel', 'riesig'] as const) expect(kinds.filter((k) => k === kind)).toHaveLength(1);
      expect(c.reqs.map((r) => r.kind)).toEqual(expect.arrayContaining(['clean', 'teeth', 'ear', 'feet']));
      expect(c.reqs.length).toBeLessThanOrEqual(7);
    }
  });

  it('open the shop for the big conversions', () => {
    const big = DECOR.filter((d) => d.stars);
    expect(big.map((d) => d.stars)).toEqual([1, 2, 3, 4, 5]);
    for (const d of big) {
      const rich = { ...defaultSave(1), money: 99999 };
      expect(buy({ ...rich, stars: d.stars! - 1 }, d.id)).toEqual({ ok: false, reason: 'stars' });
      const got = buy({ ...rich, stars: d.stars! }, d.id);
      expect(got.ok && got.save.decor.owned).toContain(d.id);
      expect(d.text).toBeTruthy();
    }
  });

  it('survive a save, and old saves earn theirs again', () => {
    const d = { ...defaultSave(5), stars: 2, dayStars: 1 };
    d.totals.kisses = 60;
    expect(loadSaveOf(d)).toMatchObject({ stars: 2, dayStars: 1 });
    // nobody has more stars than kisses, or begins the day with more than there are
    expect(normalize({ ...d, stars: 5, dayStars: 5 })).toMatchObject({ stars: 2, dayStars: 2 });
    expect(normalize({ ...d, stars: 'x', dayStars: -3 })).toMatchObject({ stars: 0, dayStars: 0 });
    const old: Partial<SaveData> = JSON.parse(JSON.stringify(d));
    delete old.stars;
    delete old.dayStars;
    expect(normalize(old)).toMatchObject({ stars: 0, dayStars: 0 });
  });
});

describe('regulars', () => {
  it('only order things that exist', () => {
    for (const reg of REGULARS) for (const ch of reg.chapters) expect(OCCASIONS.some((o) => o.id === ch.occasion), `${reg.id}: ${ch.occasion}`).toBe(true);
  });

  it('come back one part after another, with a break in between', () => {
    const states: Record<string, RegularState> = {};
    const seen: Record<string, { day: number; chapter: number }[]> = {};
    for (let day = 1; day <= 60; day++) {
      // Petra from across the street has to close on day 20
      const visits = planDay(day, states, 5, MAX_STARS, day >= 20);
      expect(new Set(visits.map((v) => v.slot)).size).toBe(visits.length);
      for (const v of visits) {
        const reg = REGULARS.find((r) => r.id === v.id)!;
        expect(day).toBeGreaterThanOrEqual(reg.unlockDay);
        (seen[v.id] ??= []).push({ day, chapter: v.chapter });
        states[v.id] = afterVisit(states[v.id] ?? newRegularState(reg), { day, kisses: 2, messy: [] });
      }
    }
    for (const reg of REGULARS.filter((r) => !r.place)) {
      const list = seen[reg.id];
      expect(list.map((x) => x.chapter), reg.id).toEqual(reg.chapters.map((_, i) => i));
      for (let i = 1; i < list.length; i++) expect(list[i].day - list[i - 1].day).toBeGreaterThanOrEqual(GAP);
    }
  });

  it('wait for the stars of the salon', () => {
    for (const stars of [0, 2, 3, 4])
      for (let base = 1; base < 20; base++)
        for (let day = 1; day <= 30; day++) for (const v of planDay(day, {}, base, stars)) expect(REGULARS.find((r) => r.id === v.id)!.stars ?? 0).toBeLessThanOrEqual(stars);
  });

  it('the Queen comes with her crown, dirty teeth and smelly feet, and you can always do it', () => {
    const queen = REGULARS.find((r) => r.id === 'kunigunde')!;
    const owned = PRODUCTS.map((p) => p.id);
    for (const chapter of [0, 1, 2]) {
      const c = regularCustomer(queen, newRegularState(queen), chapter, 40, owned);
      expect([c.look.band, c.look.smile, c.feet]).toEqual(['krone', true, true]);
      expect(missingFor(c.reqs, owned)).toEqual([]);
      expect(c.pimples.some((p) => atMouth(c.look, p))).toBe(false);
      expect(c.pay).toBeGreaterThan(100);
    }
  });

  it('look the same on every visit, and remember how the last one went', () => {
    const lena = REGULARS.find((r) => r.id === 'lena')!;
    const st = newRegularState(lena);
    const a = regularCustomer(lena, st, 0, 2, STARTER_PRODUCTS);
    const good = regularCustomer(lena, { ...st, visits: 1, lastKisses: 3 }, 1, 5, STARTER_PRODUCTS);
    const bad = regularCustomer(lena, { ...st, visits: 1, lastKisses: 0 }, 1, 5, STARTER_PRODUCTS);
    expect(good.look).toEqual(a.look);
    expect(good.name).toBe('Lena');
    expect(good.regular).toEqual({ id: 'lena', chapter: 1, of: 4 });
    expect(good.wish).toBe(lena.chapters[1].wish);
    expect(bad.wish).toBe(lena.chapters[1].wishBad);
  });

  it('get scars from messy pops, and the scars fade after gentle visits', () => {
    const helga = REGULARS.find((r) => r.id === 'helga')!;
    let st = afterVisit(newRegularState(helga), { day: 7, kisses: 3, messy: [{ x: 150, y: 300, size: 11, kind: 'beule' }, { x: 220, y: 380, size: 3, kind: 'haar' }] });
    expect(st.scars).toEqual([{ x: 150, y: 300, size: 9.9, depth: 3 }]);
    expect(st.hearts).toBe(2);
    expect(st.skin).toBeLessThan(helga.skin);
    for (let i = 0; i < 3; i++) st = afterVisit(st, { day: 9 + i * 2, kisses: 1, messy: [] });
    expect(st.scars).toEqual([]);
    expect(st.hearts).toBe(0);
  });

  it('with problem skin bring more pimples', () => {
    const zeynep = REGULARS.find((r) => r.id === 'zeynep')!;
    const c = regularCustomer(zeynep, newRegularState(zeynep), 0, 5, STARTER_PRODUCTS);
    expect(c.pimples.length).toBeGreaterThanOrEqual(9);
  });
});

describe('daily tasks', () => {
  const ALL = [...PRODUCTS.filter((p) => p.price >= 0).map((p) => p.id), ...TOOLS.map((t) => t.id)];

  it('are three different ones a day, and today you can do all of them', () => {
    for (let base = 1; base < 40; base++)
      for (let day = 1; day <= 10; day++)
        for (const owned of [STARTER_PRODUCTS, ALL]) {
          const customers = withGross(day, withTeeth(day, generateDay(day, owned, base), base), base);
          const list = makeQuests({ day, customers, owned }, base);
          expect(list).toHaveLength(3);
          expect(new Set(list.map((q) => q.id)).size).toBe(3);
          const pimples = (kinds: string[]) => customers.reduce((n, c) => n + c.pimples.filter((p) => kinds.includes(p.kind)).length, 0);
          for (const q of list) {
            if (q.id === 'mitesser') expect(q.target).toBeLessThanOrEqual(pimples(['mitesser']));
            if (q.id === 'haare') expect(q.target).toBeLessThanOrEqual(pimples(['haar']));
            if (q.id === 'riesig') expect(pimples(['riesig'])).toBeGreaterThan(0);
            if (q.id === 'zyste') expect(pimples(['zyste'])).toBeGreaterThan(0);
            if (q.id === 'sieb') expect(pimples(['sieb'])).toBeGreaterThan(0);
            if (q.id === 'made') expect(pimples(['made'])).toBeGreaterThan(0);
            if (q.id === 'popel') expect(pimples(['popel'])).toBeGreaterThan(0);
            if (q.id === 'eiter') expect(q.target).toBeLessThanOrEqual(customers.reduce((n, c) => n + c.pimples.reduce((m, p) => m + ML[p.kind], 0), 0));
            if (q.id === 'glitzer') expect(owned).toContain('glitzer');
            if (q.id === 'dampf') expect(owned).toContain('dampf');
            if (q.id === 'maske') expect(owned).toContain('maske');
            if (q.id === 'zupfen') expect(q.target).toBeLessThanOrEqual(customers.reduce((n, c) => n + (c.strays?.length ?? 0), 0));
            expect(questDef(q.id)!.text(q.target).length).toBeGreaterThan(8);
          }
        }
  });

  it('count up and pay out once', () => {
    const list = [{ id: 'mitesser', target: 2, reward: 10, done: false }];
    const day = { ...newCounters(), mitesser: 1 };
    expect(checkQuests(list, day).fresh).toEqual([]);
    const r = checkQuests(list, { ...day, mitesser: 2 });
    expect(r.fresh).toHaveLength(1);
    expect(checkQuests(r.list, { ...day, mitesser: 3 }).fresh).toEqual([]);
  });
});

describe('feasts and seasons', () => {
  const on = (day: string) => new Date(`${day}T12:00:00`);

  it('know when Easter is', () => {
    const date = (y: number) => new Date(easter(y) * 86_400_000).toISOString().slice(0, 10);
    expect([2024, 2025, 2026, 2027].map(date)).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28']);
  });

  it('come on the right days', () => {
    const days: Record<string, string | undefined> = {
      '2026-11-30': undefined,
      '2026-12-01': 'advent',
      '2026-12-26': 'advent',
      '2026-12-27': 'silvester',
      '2026-12-31': 'silvester',
      '2027-01-01': 'neujahr',
      '2027-01-07': undefined,
      '2027-02-09': 'fasching', // Shrove Tuesday
      '2027-02-10': undefined,
      '2027-02-14': 'valentin',
      '2026-02-14': 'valentin', // in the middle of Fasching
      '2026-02-17': 'fasching',
      '2027-03-28': 'ostern',
      '2027-03-30': undefined,
      '2026-09-20': 'wiesn',
      '2026-10-31': 'halloween',
    };
    for (const [day, feast] of Object.entries(days)) expect([day, feastOn(on(day))]).toEqual([day, feast]);
  });

  it('change the view from the window', () => {
    const views = { '2026-12-22': 'winter', '2026-12-31': 'silvester', '2027-01-01': 'silvester', '2027-01-02': 'winter', '2027-04-10': 'fruehling', '2027-07-10': 'sommer', '2026-10-25': 'halloween', '2026-11-10': 'herbst' };
    for (const [day, view] of Object.entries(views)) expect([day, viewOn(on(day))]).toEqual([day, view]);
  });

  it('bring a guest whose order you can always do', () => {
    const ALL = PRODUCTS.map((p) => p.id);
    for (const { id } of FEASTS)
      for (let base = 1; base < 30; base++)
        for (const owned of [STARTER_PRODUCTS, ALL]) {
          const names = generateDay(2, owned, base).map((c) => c.name);
          const c = feastCustomer(id, 2, owned, base, names);
          expect(c.feast).toBe(id);
          expect(BAND_IDS).toContain(c.look.band);
          expect(names).not.toContain(c.name);
          expect(missingFor(c.reqs, owned)).toEqual([]);
          expect(c.reqs.length).toBeGreaterThanOrEqual(3);
          expect(new Set(c.reqs.map((q) => q.kind)).size).toBe(c.reqs.length);
          expect(feastCustomer(id, 2, owned, base, names)).toEqual(c); // the same after a restart
        }
  });

  it('stay away on normal days', () => {
    const feasts = OCCASIONS.filter((o) => o.feast).map((o) => o.id);
    for (let base = 1; base < 40; base++) for (let day = 1; day <= 12; day++) for (const c of generateDay(day, PRODUCTS.map((p) => p.id), base)) expect(feasts).not.toContain(c.occasion);
  });
});

describe('advent calendar', () => {
  const on = (day: string) => new Date(`${day}T12:00:00`);
  const save = defaultSave(1);

  it('has 24 doors, and its things are nowhere else', () => {
    expect(GIFTS).toHaveLength(24);
    const items = GIFTS.flatMap((g) => g.item ?? []);
    expect(new Set(items).size).toBe(items.length);
    for (const p of ADVENT_PRODUCTS) expect(items).toContain(p.id);
    for (const id of items) expect([...PRODUCTS, ...DECOR].find((x) => x.id === id)!.price).toBeLessThan(0);
    for (const p of RARE_PRODUCTS) expect(items).not.toContain(p.id);
    for (const g of GIFTS) expect(g.money).toBeGreaterThan(0);
  });

  it('opens a door only once and never too early', () => {
    const day = on('2026-12-05');
    expect(openDoor(save, 6, day)).toBeNull();
    const first = openDoor(save, 5, day)!;
    expect(first.save.money).toBe(save.money + 10);
    expect(waitingDoors(first.save, day)).toBe(4);
    expect(openDoor(first.save, 5, day)).toBeNull();
    expect(openDoor(save, 0, day)).toBeNull();
    // the phone was set back in time
    const late = openDoor(first.save, 20, on('2026-12-20'))!.save;
    expect(waitingDoors(late, day)).toBe(4);
    expect(waitingDoors(late, on('2026-12-03'))).toBe(3);
  });

  it('is there in December only, and you can catch up until New Year', () => {
    expect(doorOn(on('2026-11-30'))).toBeNull();
    expect(doorOn(on('2026-12-31'))).toBe(24);
    expect(doorOn(on('2027-01-01'))).toBeNull();
    expect(openDoor(save, 3, on('2027-01-01'))).toBeNull();
    expect(openDoor(save, 24, on('2026-12-31'))!.save.decor.items).toContain('christbaum');
  });

  it('puts things into the salon, and pays for what you have next year', () => {
    const day = on('2026-12-24');
    let s = save;
    for (let n = 1; n <= 24; n++) s = openDoor(s, n, day)!.save;
    expect(waitingDoors(s, day)).toBe(0);
    for (const g of GIFTS) if (g.item) expect([...s.owned, ...s.decor.owned]).toContain(g.item);
    expect(s.decor.bulbs).toBe('birnen-zucker');
    expect(loadSaveOf(s)).toEqual(s);
    expect(newStickers(s)).toContain('tuerchen');
    const next = on('2027-12-24');
    expect(openedDoors(s, next)).toEqual([]);
    const again = openDoor(s, 4, next)!;
    expect(again.got).toBe('money');
    expect(again.save.money).toBe(s.money + 20);
    expect(again.save.owned).toEqual(s.owned);
  });

  it('survives broken saves', () => {
    const s = normalize({ advent: { year: 2026, opened: [1, 1, 99, 'x', 2.5] }, plan: { day: 3, visits: [], feast: 'quatsch' } });
    expect(s.advent).toEqual({ year: 2026, opened: [1] });
    expect(s.plan).toEqual({ day: 3, visits: [] });
    expect(normalize({ plan: { day: 3, visits: [], feast: 'advent' } }).plan!.feast).toBe('advent');
    expect(normalize({}).advent.opened).toEqual([]);
  });
});

describe('dirty teeth', () => {
  it('count only when they are clean and white', () => {
    const teeth = (n: number) => checkReq({ kind: 'teeth' }, a({ teeth: n }));
    expect(teeth(0).hint).toBe('Vergessen');
    expect(teeth(0.45)).toMatchObject({ done: false, hint: 'Noch nicht sauber' });
    expect(teeth(0.7)).toMatchObject({ done: false, hint: 'Noch zu gelb' });
    expect(teeth(1)).toMatchObject({ done: true, hint: null });
    // they weigh more than a single product
    const reqs: Req[] = [{ kind: 'gloss' }, { kind: 'teeth' }];
    const skin = { total: 1, popped: 1, cleanPops: 1, messyPops: 0, mirrorGoo: 0 };
    expect(evaluate(reqs, a({ teeth: 1 }), skin, 20).score).toBeGreaterThan(evaluate(reqs, a({ gloss: 1 }), skin, 20).score);
  });

  it('come every day from day 2 on, and never in a hurry', () => {
    const owned = PRODUCTS.map((p) => p.id);
    for (let base = 1; base < 25; base++)
      for (let day = 1; day < 25; day++) {
        const before = generateDay(day, owned, base);
        const after = withTeeth(day, before, base);
        const smiling = after.filter((c) => c.look.smile);
        if (day === 1) expect(smiling).toHaveLength(0);
        else expect([1, 2]).toContain(smiling.length);
        for (const c of smiling) {
          expect(c.trait).not.toBe('eilig');
          expect(c.reqs.filter((r) => r.kind === 'teeth')).toHaveLength(1);
          expect(c.pay).toBeGreaterThan(before.find((b) => b.name === c.name)!.pay);
        }
        // the same people again when you open the game a second time
        expect(withTeeth(day, generateDay(day, owned, base), base)).toEqual(after);
      }
  });

  it('leave no pimple under the open mouth, but always one to pop', () => {
    for (let base = 1; base < 40; base++)
      for (const c of withTeeth(6, generateDay(6, STARTER_PRODUCTS, base), base).filter((x) => x.look.smile)) {
        expect(c.pimples.length).toBeGreaterThan(0);
        expect(c.pimples.some((p) => atMouth(c.look, p))).toBe(false);
      }
    const c = generateDay(3, STARTER_PRODUCTS, 5)[0];
    const y = 372;
    expect(dirtyTeeth({ ...c, pimples: [{ kind: 'pustel', x: 200, y, size: 6 }, { kind: 'pustel', x: 150, y: 160, size: 6 }] }).pimples).toHaveLength(1);
  });
});

describe('blocked ears', () => {
  const owned = PRODUCTS.map((p) => p.id);
  const days: { day: number; before: Customer[]; after: Customer[] }[] = [];
  for (let base = 1; base < 25; base++)
    for (let day = 1; day < 20; day++) {
      const before = withGross(day, withTeeth(day, generateDay(day, owned, base), base), base);
      days.push({ day, before, after: withEar(day, before, base) });
    }

  it('count when everything is out and clean', () => {
    expect(checkReq({ kind: 'ear' }, a({ ear: 1 })).done).toBe(true);
    expect(checkReq({ kind: 'ear' }, a({ ear: 0 })).hint).toBe('Vergessen');
    expect(checkReq({ kind: 'ear' }, a({ ear: 0.6 })).done).toBe(false);
  });

  it('are the right way up in every mirror, however low it is', () => {
    for (const height of [60, 119, 126, 180, 256, 420]) expect(Ear.camera(300, height).s, `${height} px`).toBeGreaterThan(0.05);
  });

  it('come on most days from day 2 on, one at a time, and change nothing else', () => {
    for (const { day, before, after } of days) {
      const ears = after.filter((c) => c.ear);
      expect(ears.length).toBeLessThanOrEqual(day < 2 ? 0 : 1);
      after.forEach((c, i) => {
        if (!c.ear) return expect(c).toEqual(before[i]);
        expect(c.reqs).toEqual([...before[i].reqs, { kind: 'ear' }]);
        expect(c.pay).toBeGreaterThan(before[i].pay);
        expect({ ...c, ear: undefined, reqs: [], pay: 0 }).toEqual({ ...before[i], ear: undefined, reqs: [], pay: 0 });
      });
    }
    const late = days.filter((d) => d.day > 2);
    const share = late.filter((d) => d.after.some((c) => c.ear)).length / late.length;
    expect(share).toBeGreaterThan(0.6);
    expect(share).toBeLessThan(0.9);
  });

  it('are fair: never in a hurry, not with the teeth, not under a headscarf', () => {
    for (const c of days.flatMap((d) => d.after).filter((x) => x.ear)) {
      expect(c.trait).not.toBe('eilig');
      expect(c.look.smile).toBeUndefined();
      expect(c.look.hair).not.toBe('kopftuch');
    }
  });
});

describe('terrible feet', () => {
  const visit = (day: number, base: number, stars: number) => withTroubles(day, generateDay(day, STARTER_PRODUCTS, base, [], stars), STARTER_PRODUCTS, base, stars);

  it('count when they are clean and polished', () => {
    const feet = (n: number) => checkReq({ kind: 'feet' }, a({ feet: n }));
    expect(feet(1).done).toBe(true);
    expect([0, 0.5, 0.8, 0.96].map((n) => feet(n).hint)).toEqual(['Vergessen', 'Noch nicht sauber', 'Nägel lackieren', 'Nägel lackieren']);
    expect([0, 0.5, 0.8, 0.96].some((n) => feet(n).done)).toBe(false);
    // so much work counts more than a little make-up
    const skin = { total: 0, popped: 0, cleanPops: 0, messyPops: 0, mirrorGoo: 0 };
    const reqs = [{ kind: 'feet' }, { kind: 'gloss' }] as const;
    expect(evaluate([...reqs], a({ feet: 1 }), skin, 20).score).toBeGreaterThan(evaluate([...reqs], a({ gloss: 1 }), skin, 20).score);
  });

  it('bring their own tasks, but only when somebody with feet comes', () => {
    const seen = new Set<string>();
    for (let base = 1; base < 150; base++)
      for (const stars of [0, 1, 5]) {
        const customers = visit(6, base, stars);
        for (const q of makeQuests({ day: 6, customers, owned: STARTER_PRODUCTS }, base)) {
          if (q.id !== 'fuss' && q.id !== 'kaese') continue;
          seen.add(q.id);
          expect(customers.filter((c) => c.feet).length, `${q.id} without feet`).toBeGreaterThan(0);
          expect(q.target).toBe(q.id === 'fuss' ? 1 : 4);
          expect(checkQuests([q], { ...newCounters(), [questDef(q.id)!.key]: q.target }).fresh).toHaveLength(1);
        }
      }
    expect([...seen].sort()).toEqual(['fuss', 'kaese']);
  });

  it('bring three stickers', () => {
    const s = defaultSave(1);
    const got = (n: Partial<SaveData['totals']>) => newStickers({ ...s, totals: { ...s.totals, ...n } });
    expect(got({ fuesse: 1 })).toEqual(['fuss']);
    expect([got({ huehneraugen: 4 }), got({ huehneraugen: 5 })]).toEqual([[], ['huehnerauge']]);
    expect([got({ kaese: 29 }), got({ kaese: 30 })]).toEqual([[], ['kaese']]);
  });
});

describe('only squeezing', () => {
  const rounds = Array.from({ length: 12 }, (_, round) => Array.from({ length: 60 }, (_, seed) => squeezeFace(seed * 977 + round, round)));

  it('every face is a disaster that a finger can handle', () => {
    for (const [round, faces] of rounds.entries())
      for (const c of faces) {
        const worst = c.pimples.filter((p) => ['riesig', 'sieb', 'made', 'popel'].includes(p.kind));
        expect(worst.length).toBeGreaterThanOrEqual(Math.min(4, 2 + Math.floor(round / 2)));
        // no tweezers and no steam on this table
        expect(c.pimples.some((p) => p.kind === 'haar' || p.kind === 'zyste')).toBe(false);
        const spots = c.pimples.filter(isSpot);
        for (const p of spots) for (const q of spots) if (p !== q) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(p.size + q.size);
      }
  });

  it('gets worse from face to face', () => {
    const ml = rounds.map((faces) => faces.reduce((n, c) => n + c.pimples.reduce((m, p) => m + ML[p.kind], 0), 0) / faces.length);
    expect(ml[0]).toBeGreaterThan(20);
    expect(ml[4]).toBeGreaterThan(ml[0] * 1.3);
  });

  it('the record survives, and old saves start at 0', () => {
    const d = defaultSave(5);
    d.totals.bestSqueeze = 412;
    expect(loadSaveOf(d).totals.bestSqueeze).toBe(412);
    const old = JSON.parse(JSON.stringify(defaultSave(5)));
    for (const k of ['bestSqueeze', 'ohren', 'schmalz', 'kneifer']) delete old.totals[k];
    expect(normalize(old).totals).toMatchObject({ bestSqueeze: 0, ohren: 0, schmalz: 0, kneifer: 0 });
  });
});

describe('the night shift', () => {
  const nights = (Object.keys(NIGHT) as (keyof typeof NIGHT)[]).flatMap((view) =>
    Array.from({ length: 40 }, (_, i) => ({ view, crew: nightShift(1 + (i % 9), view, STARTER_PRODUCTS, i * 77 + 1), again: nightShift(1 + (i % 9), view, STARTER_PRODUCTS, i * 77 + 1) })),
  );
  const everybody = nights.flatMap((n) => n.crew);

  it('brings three different monsters that fit the season outside', () => {
    for (const { view, crew, again } of nights) {
      const ids = crew.map((c) => c.look.monster!);
      expect(new Set(ids).size).toBe(3);
      for (const id of ids) expect(NIGHT[view]).toContain(id);
      expect(new Set(crew.map((c) => c.id)).size).toBe(3);
      // the same ones when you open the game again
      expect(again).toEqual(crew);
    }
    // nobody comes in two seasons, and nobody is forgotten
    expect(Object.values(NIGHT).flat().sort()).toEqual(Object.keys(MONSTERS).sort());
    expect(new Set(everybody.map((c) => c.look.monster)).size).toBe(Object.keys(MONSTERS).length);
  });

  it('nobody wants something you do not own, but everybody wants make-up', () => {
    for (const c of everybody) {
      expect(missingFor(c.reqs, STARTER_PRODUCTS)).toEqual([]);
      expect(c.reqs[0].kind).toBe('clean');
      expect(c.reqs.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('they are really disgusting, but a finger is enough', () => {
    for (const c of everybody) {
      const kinds = c.pimples.map((p) => p.kind);
      for (const kind of MONSTERS[c.look.monster!].worst) if (kind !== 'popel') expect(kinds).toContain(kind);
      expect(kinds).not.toContain('haar');
      expect(kinds).not.toContain('zyste');
      const spots = c.pimples.filter(isSpot);
      for (const p of spots) for (const q of spots) if (p !== q) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(p.size + q.size);
    }
  });

  it('is in the save, and old saves start in the daytime', () => {
    expect(loadSaveOf({ ...defaultSave(5), night: 'winter' }).night).toBe('winter');
    expect(normalize({ ...defaultSave(5), night: 'quatsch' }).night).toBeNull();
    const old = JSON.parse(JSON.stringify(defaultSave(5)));
    delete old.night;
    delete old.totals.monster;
    expect(normalize(old)).toMatchObject({ night: null, totals: { monster: 0 } });
  });
});

describe('stickers', () => {
  it('have unique ids and German hints', () => {
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
    for (const st of STICKERS) expect(st.hint).toMatch(/\.$/);
    expect(STICKERS.find((s) => s.id === 'story-doris')!.hint).toBe("Erleb Doris' ganze Geschichte.");
  });

  it('come when you have earned them, and only once', () => {
    const s = defaultSave(1);
    expect(newStickers(s)).toEqual([]);
    const t = { ...s, totals: { ...s.totals, pimples: 1, riesig: 1 }, regulars: { mai: { visits: 3, lastDay: 9, hearts: 2, skin: 0.5, scars: [], lastKisses: 2 } } };
    expect(newStickers(t).sort()).toEqual(['erster-pickel', 'mega', 'story-mai']);
    expect(newStickers({ ...t, stickers: ['erster-pickel', 'mega', 'story-mai'] })).toEqual([]);
  });
});

describe('long words', () => {
  it('may break where you would write a hyphen, and nowhere else', () => {
    const at = (s: string) => breakable(s).replaceAll('\u00AD', '-');
    expect(at('Morgen ist mein Vorstellungsgespräch!')).toBe('Morgen ist mein Vorstellungs-gespräch!');
    expect(at('Bewerbungsfotos, Gesichtsmaske, Stammkundinnen')).toBe('Bewerbungs-fotos, Gesichts-maske, Stamm-kundinnen');
    expect(at('Montag, Ball, aussehen, Feierabend')).toBe('Montag, Ball, aussehen, Feierabend');
    expect(at('Sonnenuntergang, Meerjungfrauen-Show')).toBe('Sonnen-untergang, Meerjung-frauen-Show');
  });
});

describe('colour', () => {
  it('measures distance', () => {
    expect(deltaEHex('#ff0000', '#ff0000')).toBe(0);
    expect(deltaEHex('#ff0000', '#00ff00')).toBeGreaterThan(50);
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('keeps the main text colours readable', () => {
    expect(contrast('#2A1A24', '#E8C4B6')).toBeGreaterThan(7);
    expect(contrast('#FFFFFF', '#B3123B')).toBeGreaterThan(4.5);
    expect(contrast('#2A1A24', '#F6E27F')).toBeGreaterThan(7);
  });
});

describe('save', () => {
  const memory = (): KeyValueStore & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  };

  it('round-trips', () => {
    const store = memory();
    const s = { ...defaultSave(42), money: 77, day: 3 };
    expect(writeSave(store, s)).toBe(true);
    expect(loadSave(store)).toEqual(s);
  });

  it('repairs broken data', () => {
    const s = normalize({ day: -3, money: 'viel', owned: ['quatsch', 'glitzer'] });
    expect(s.day).toBe(1);
    expect(s.money).toBe(20);
    expect(s.owned).toContain('glitzer');
    expect(s.owned).not.toContain('quatsch');
    for (const id of STARTER_PRODUCTS) expect(s.owned).toContain(id);
  });

  it('goes into a file and comes back the same', () => {
    let s = { ...defaultSave(42), day: 12, money: 340, stickers: ['mega'] };
    s = addPhoto(s, { id: '12-c1', name: 'Aylin', title: 'Gala', kisses: 3, day: 12, img: 'data:image/jpeg;base64,AAAA' });
    const file = packSave(s, new Date(2026, 11, 5));
    expect(file.name).toBe('puder-und-pickel-tag-12-2026-12-05.json');
    expect(unpackSave(file.text)).toEqual(s);
  });

  it('takes no other files', () => {
    for (const bad of ['', 'hallo', '{}', '[]', 'null', '{"app":"anderes","save":{"day":3}}', '{"app":"puder-und-pickel"}', '{"app":"puder-und-pickel","save":"x"}']) expect(unpackSave(bad), bad).toBeNull();
  });

  it('only shows pictures that are inside the save', () => {
    const photo = (img: unknown) => ({ id: 'a', name: 'A', title: 'B', kisses: 9, day: 1, img });
    const s = normalize({ photos: [photo('https://example.com/x.jpg'), photo(5), photo('data:text/html,x'), photo('data:image/jpeg;base64,AAAA')] });
    expect(s.photos).toHaveLength(1);
    expect(s.photos[0].kisses).toBe(3);
    const pair = normalize({ photos: [{ ...photo('data:image/webp;base64,AA'), before: 'data:image/webp;base64,BB' }, { ...photo('data:image/webp;base64,AA'), before: 'https://example.com/x.jpg' }] });
    expect(pair.photos.map((p) => p.before)).toEqual(['data:image/webp;base64,BB', undefined]);
  });

  it('gives shared photos a name every app can read', () => {
    const name = (n: string) => photoFileName({ id: '', name: n, title: '', kisses: 0, day: 1, img: '' });
    expect(name('Gül')).toBe('puder-und-pickel-guel.jpg');
    expect(name('Lucía Groß')).toBe('puder-und-pickel-lucia-gross.jpg');
    expect(name('😀')).toBe('puder-und-pickel-foto.jpg');
  });

  it('buys only with enough money', () => {
    const s = { ...defaultSave(1), money: 30 };
    const glitter = PRODUCTS.find((p) => p.id === 'glitzer')!;
    expect(buy(s, 'glitzer')).toEqual({ ok: false, reason: 'money' });
    const rich = buy({ ...s, money: 100 }, 'glitzer');
    expect(rich.ok && rich.save.money).toBe(100 - glitter.price);
    expect(buy(s, 'foundation')).toEqual({ ok: false, reason: 'owned' });
  });

  it('is found when the phone has no room left', () => {
    const full = (kept: Record<string, string>): KeyValueStore => ({
      getItem: (key) => kept[key] ?? null,
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => undefined,
    });
    try {
      for (const key of [SAVE_KEY, OLD_SAVE_KEY]) {
        vi.stubGlobal('window', { localStorage: full({ [key]: JSON.stringify({ ...defaultSave(1), day: 12 }) }) });
        expect(loadSave(getStore()).day, key).toBe(12);
      }
      // nothing to lose and nowhere to write: the settings say so
      vi.stubGlobal('window', { localStorage: full({}) });
      expect(getStore()).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('takes over the progress of version 1 once, without touching it', () => {
    const store = memory();
    const v1 = {
      v: 1,
      day: 4,
      money: 55,
      owned: [...STARTER_PRODUCTS, 'glitzer'],
      dayOwned: [...STARTER_PRODUCTS],
      seedBase: 99,
      today: [{ id: 'c1', name: 'Lena', kisses: 2, earned: 40 }],
      photos: [],
      totals: { customers: 9, pimples: 41, kisses: 20, earned: 380 },
      settings: { sound: false, vibration: true },
    };
    store.setItem(OLD_SAVE_KEY, JSON.stringify(v1));
    const s = loadSave(store);
    expect(s.v).toBe(2);
    expect([s.day, s.money, s.seedBase]).toEqual([4, 55, 99]);
    expect(s.owned).toContain('glitzer');
    expect(s.today).toHaveLength(1);
    expect(s.totals.pimples).toBe(41);
    expect(s.totals.zysten).toBe(0);
    expect(s.settings.sound).toBe(false);
    expect(s.decor.wall).toBe('wand-gruen');
    writeSave(store, { ...s, money: 1 });
    expect(JSON.parse(store.data.get(OLD_SAVE_KEY)!).money).toBe(55);
    expect(loadSave(store).money).toBe(1);
    expect(store.data.has(SAVE_KEY)).toBe(true);
  });

  it('buys tools and decor, but not what comes with the salon', () => {
    const s = { ...defaultSave(1), money: 200 };
    const t = buy(s, 'pinzette');
    expect(t.ok && t.save.owned).toContain('pinzette');
    const d = buy(s, 'pflanze');
    expect(d.ok && d.save.decor.owned).toContain('pflanze');
    expect(d.ok && d.save.owned).not.toContain('pflanze');
    expect(buy(s, 'wand-gruen')).toEqual({ ok: false, reason: 'owned' });
    expect(buy(s, 'gibtsnicht')).toEqual({ ok: false, reason: 'unknown' });
    // rare products are rewards only
    expect(buy(s, 'einhorn-glitzer')).toEqual({ ok: false, reason: 'unknown' });
  });

  it('puts bought decor into the salon', () => {
    let s = { ...defaultSave(1), money: 200 };
    expect(placeDecor(s, 'wand-mint')).toBe(s); // not bought yet
    const r = buy(s, 'wand-mint');
    if (!r.ok) throw new Error(r.reason);
    s = placeDecor(r.save, 'wand-mint');
    expect(s.decor.wall).toBe('wand-mint');
    s = placeDecor(s, 'wand-gruen');
    expect(s.decor.wall).toBe('wand-gruen');
    const q = buy(s, 'neon');
    if (!q.ok) throw new Error(q.reason);
    s = placeDecor(q.save, 'neon');
    expect(s.decor.items).toEqual(['neon']);
    expect(placeDecor(s, 'neon').decor.items).toEqual([]);
  });

  it('keeps text on every table top readable', () => {
    for (const d of DECOR.filter((x) => x.slot === 'table')) expect(contrast('#2A1A24', tableTop(d.id).color), d.id).toBeGreaterThan(7);
  });

  it('drops decor you do not own', () => {
    const s = normalize({ decor: { owned: ['pflanze'], wall: 'wand-nacht', items: ['pflanze', 'neon'] } });
    expect(s.decor.wall).toBe('wand-gruen');
    expect(s.decor.items).toEqual(['pflanze']);
  });

  it('keeps at most the newest photos', () => {
    let s = defaultSave(1);
    for (let i = 0; i < MAX_PHOTOS + 5; i++) s = addPhoto(s, { id: `p${i}`, name: 'A', title: 'B', kisses: 2, day: 1, img: 'data:' });
    expect(s.photos).toHaveLength(MAX_PHOTOS);
    expect(s.photos[0].id).toBe(`p${MAX_PHOTOS + 4}`);
  });
});

describe('own faces', () => {
  const parts = FACE_GROUPS.flatMap((g) => g.parts);

  it('every choice gives a complete look', () => {
    const keys = Object.keys(designLook(newFace('a'))).sort();
    for (const p of parts)
      for (const o of p.options) {
        const face = newFace('a');
        const look = designLook({ ...face, parts: { ...face.parts, [p.id]: o.id } });
        // only a headband may be missing
        expect(Object.keys(look).filter((k) => k !== 'band').sort(), `${p.id} ${o.id}`).toEqual(keys);
        for (const [k, v] of Object.entries(look)) expect(v, k).not.toBeUndefined();
        expect(look.browColor).toMatch(/^#[0-9a-f]{6}$/i);
      }
  });

  it('has no two options with the same id', () => {
    for (const p of parts) expect(new Set(p.options.map((o) => o.id)).size, p.id).toBe(p.options.length);
    expect(new Set(parts.map((p) => p.id)).size).toBe(parts.length);
  });

  it('a scarf has its own colour, the brows keep the colour of the hair', () => {
    const face = newFace('a');
    const blond = designLook({ ...face, parts: { ...face.parts, haarfarbe: 'blond' } });
    const withScarf = designLook({ ...face, parts: { ...face.parts, haarfarbe: 'blond', frisur: 'kopftuch', tuch: 'olive' } });
    expect(withScarf.hairColor).toBe('#7D8C53');
    expect(withScarf.browColor).toBe(blond.browColor);
  });

  it('survives a save file and repairs broken faces', () => {
    const face = { ...surpriseFace(5), name: 'Mika' };
    const s = normalize({ faces: [face, face, null, 'x', { id: 'b', name: 'Ein viel zu langer Name', parts: { haut: 'lila' } }] });
    expect(s.faces).toHaveLength(2);
    expect(s.faces[0]).toEqual(face);
    expect(s.faces[1].name).toHaveLength(14);
    expect(s.faces[1].parts).toEqual(newFace('b').parts);
    expect(faceList(Array.from({ length: 40 }, (_, i) => newFace(`f${i}`)))).toHaveLength(MAX_FACES);
    expect(unpackSave(packSave({ ...defaultSave(1), faces: [face] }, new Date()).text)!.faces).toEqual([face]);
  });

  it('chance gives many different faces', () => {
    const r = makeRng(3);
    expect(new Set(Array.from({ length: 30 }, () => JSON.stringify(randomParts(r)))).size).toBe(30);
  });
});

describe('two languages', () => {
  afterEach(() => setLanguage('de'));

  it('fill in the same things, and English has nothing German in it', () => {
    const holes = (t: string) => [...new Set([...t.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort();
    for (const [german, english] of Object.entries(EN)) {
      expect(holes(english), german).toEqual(holes(german));
      expect(english.replace('puder-und-pickel', ''), german).not.toMatch(/[äöüß„]|\b(und|der|die|das|nicht|ist)\b/i);
      expect(english.trim(), german).not.toBe('');
    }
  });

  it('know one and many, and two meanings of a word', () => {
    expect(tr('Noch {n} Pickel.', { n: 1 })).toBe('Noch 1 Pickel.');
    expect(tr('Noch {n} {n|Kruste|Krusten} Zahnstein.', { n: 1 })).toBe('Noch 1 Kruste Zahnstein.');
    expect([tr('Zurück'), tr('Zurück#ein Strich')]).toEqual(['Zurück', 'Zurück']);
    setLanguage('en');
    expect(tr('Noch {n} Pickel.', { n: 1 })).toBe('1 pimple left.');
    expect(tr('Noch {n} Pickel.', { n: 3 })).toBe('3 pimples left.');
    expect([tr('Zurück'), tr('Zurück#ein Strich')]).toEqual(['Back', 'Undo']);
    expect([trAny('Erstes Date'), trAny('Mika')]).toEqual(['First date', 'Mika']);
    expect(genitive('Doris')).toBe('Doris’s');
  });

  it('reach the orders, the hints and the tasks', () => {
    setLanguage('en');
    expect(reqLabel({ kind: 'lips', family: 'rot' })).toBe('Lips: red');
    expect(reqLabel({ kind: 'browshape', shape: 'zusammen' })).toBe('Brows: unibrow');
    expect(checkReq({ kind: 'clean' }, a({ pimplesTotal: 4, pimplesLeft: 1 })).hint).toBe('1 pimple left');
    expect(checkReq({ kind: 'browshape', shape: 'bogen' }, a({})).hint).toBe('Use the stencil “High arch”');
    for (const q of QUESTS) for (const n of [1, 5]) expect(q.text(n), q.id).not.toMatch(/[{}|äöüß]/);
  });

  it('an old save stays German, a new game speaks like the phone', () => {
    expect(normalize({ v: 2, day: 4, settings: { sound: true, vibration: true } }).settings.lang).toBe('de');
    expect(loadSaveOf(defaultSave(1, 'en')).settings.lang).toBe('en');
    expect(phoneLanguage(['fr-FR', 'de-AT', 'en-US'])).toBe('de');
    expect(phoneLanguage(['en-GB', 'de-DE'])).toBe('en');
    expect(phoneLanguage(['es-ES'])).toBe('en');
    expect(phoneLanguage([])).toBe('en');
  });
});
