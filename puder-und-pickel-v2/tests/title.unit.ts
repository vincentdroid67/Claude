// The title page stands there before the game itself is loaded. It has to say exactly what the game will say.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { DECOR, DEFAULT_DECOR } from '../src/data/decor';
import { EN } from '../src/data/en';
import { EN_TITLE } from '../src/data/en-title';
import { AWAY } from '../src/data/places';
import { frameLook, glance, glanceOf } from '../src/game/glance';
import { defaultSave, loadSave, type SaveData } from '../src/game/save';
import { OLD_SAVE_KEY, SAVE_KEY, type KeyValueStore } from '../src/game/store';

const storeWith = (entries: Record<string, string>): KeyValueStore => {
  const m = new Map(Object.entries(entries));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};
const keep = (save: unknown, key = SAVE_KEY) => storeWith({ [key]: JSON.stringify(save) });

const base = defaultSave(7);
const played = (patch: Partial<SaveData> = {}): SaveData => ({ ...base, day: 12, totals: { ...base.totals, customers: 30, kisses: 60 }, ...patch });
const owns = (wall: string, table: string, bulbs: string, items: string[] = []): SaveData['decor'] => ({ owned: DECOR.map((d) => d.id), wall, table, bulbs, items });

describe('a glance at the save', () => {
  it('sees the same as the game, whatever the salon looks like', () => {
    const saves: SaveData[] = [
      base,
      played(),
      played({ night: 'winter' }),
      played({ place: 'strand' }),
      played({ place: 'schloss', night: 'halloween' }),
      played({ settings: { ...base.settings, lang: 'en' } }),
      played({ decor: owns('wand-bordeaux', 'tisch-marmor', 'birnen-bunt', ['pflanze', 'goldspiegel']) }),
      { ...base, today: [{ id: 'a', name: 'Mia', kisses: 2, earned: 30 }] },
    ];
    for (const save of saves) {
      const store = keep(save);
      expect(glance(store)).toEqual(glanceOf(loadSave(store)));
    }
  });

  it('sees the same for a save of version 1, and version 2 counts first', () => {
    const old = { v: 1, day: 5, money: 80, totals: { customers: 9 } };
    expect(glance(keep(old, OLD_SAVE_KEY))).toEqual(glanceOf(loadSave(keep(old, OLD_SAVE_KEY))));
    const both = storeWith({ [OLD_SAVE_KEY]: JSON.stringify(old), [SAVE_KEY]: JSON.stringify(played()) });
    expect(glance(both).day).toBe(12);
  });

  it('survives everything that is not a save', () => {
    const broken = ['', '{', 'null', '7', '[]', '"x"', '{"day":"x","place":"mond","decor":{"wall":"tisch-rosa","items":7},"totals":null,"night":5,"today":{}}'];
    for (const text of broken) {
      const store = storeWith({ [SAVE_KEY]: text });
      const g = glance(store);
      expect(g, text).toMatchObject({ day: 1, place: 'salon', night: false, served: false, fresh: true });
      expect({ wall: g.wall, table: g.table, bulbs: g.bulbs, gold: g.gold }, text).toEqual({ ...DEFAULT_DECOR, gold: false });
      expect(frameLook(g).wall, text).toHaveLength(4);
    }
    const locked: KeyValueStore = { getItem: () => { throw new Error('blocked'); }, setItem: () => undefined, removeItem: () => undefined };
    expect(glance(locked).fresh).toBe(true);
    expect(glance(null).fresh).toBe(true);
  });

  it('a new player gets the language of the phone', () => {
    vi.stubGlobal('navigator', { languages: ['en-GB'] });
    expect(glance(null).lang).toBe('en');
    expect(glance(storeWith({})).lang).toBe('en');
    vi.stubGlobal('navigator', { languages: ['de-AT', 'en'] });
    expect(glance(null).lang).toBe('de');
  });
  afterEach(() => vi.unstubAllGlobals());
});

describe('the frame of the mirror', () => {
  const look = (patch: Partial<SaveData> = {}) => frameLook(glanceOf(played(patch)));

  it('takes the wall from the place, else from the shop, and is darker at night', () => {
    const day = look({ decor: owns('wand-mint', 'tisch-holz', 'birnen-rosa') });
    expect(day.wall).toEqual(DECOR.find((d) => d.id === 'wand-mint')!.colors);
    expect(day.table).toBe('tisch-holz');
    expect(day.bulbs).toEqual(['#FFC9D8']);
    for (const p of AWAY) {
      const there = look({ place: p.id, decor: owns('wand-mint', 'tisch-holz', 'birnen-rosa') });
      expect(there).toMatchObject({ wall: [...p.colors], table: p.table, bulbs: ['#FFC9D8'], place: p.id });
    }
    const night = look({ night: 'sommer', decor: owns('wand-mint', 'tisch-holz', 'birnen-rosa') });
    night.wall.forEach((c, i) => expect(c).not.toBe(day.wall[i]));
  });

  it('is golden only with the golden mirror', () => {
    expect(look().gold).toBe(false);
    expect(look({ decor: owns('wand-gruen', 'tisch-rosa', 'birnen-warm', ['goldspiegel']) }).gold).toBe(true);
  });
});

describe('the title page in English', () => {
  it('knows every text it shows, long before the other texts are here', () => {
    const files = Object.values(import.meta.glob<string>('../src/ui/{title,frame,front}.ts', { query: '?raw', import: 'default', eager: true })).join('\n');
    const texts = [...files.matchAll(/tr\((?:[^'()]*\? )?'([^']+)'(?: : '([^']+)')?/g)].flatMap((m) => [m[1], m[2]]).filter(Boolean);
    expect(texts.length).toBeGreaterThan(10);
    for (const t of texts) expect(Object.keys(EN_TITLE), t).toContain(t);
  });

  it('says the same as the rest of the game', () => {
    for (const [german, english] of Object.entries(EN_TITLE)) expect(EN[german as keyof typeof EN], german).toBe(english);
  });
});

describe('the fast start', () => {
  const code = import.meta.glob<string>('../src/**/*.ts', { query: '?raw', import: 'default', eager: true });
  /** everything that is loaded along with a file, at once and not later. Types weigh nothing */
  const needs = (file: string, seen = new Set<string>()): Set<string> => {
    if (seen.has(file) || !(file in code)) return seen;
    seen.add(file);
    for (const [, kind, path] of code[file].matchAll(/^(?:import|export)\s(type\s)?[^;]*?from '(\.[^']+)';/gm)) if (!kind) needs(new URL(`${path}.ts`, `file:///${file}`).pathname.slice(1).replace(/^src/, '../src'), seen);
    return seen;
  };

  it('brings nothing big along with the title page', () => {
    const files = [...needs('../src/main.ts')];
    expect(files).toContain('../src/ui/title.ts');
    expect(files.filter((f) => /\/(render|music)\/|ui\/game|data\/en\.ts/.test(f))).toEqual([]);
    expect(files.reduce((sum, f) => sum + code[f].length, 0)).toBeLessThan(90_000);
  });

  it('has everything else in the second part', () => {
    const files = [...needs('../src/play.ts')];
    for (const f of ['ui/game', 'music/player', 'render/stage']) expect(files).toContain(`../src/${f}.ts`);
    expect(files).not.toContain('../src/data/en.ts');
  });
});
