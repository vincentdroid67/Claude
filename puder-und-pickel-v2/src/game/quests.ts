// Daily tasks: three a day, always doable with today's customers and what you own.

import { makeRng, shuffle } from './rng';
import { isSpot, type Customer } from './customer';
import { ML } from './jar';
import type { CoverId } from '../data/covers';
import type { CounterKey, Counters, Quest } from './save';
import { tr } from '../i18n';

export interface QuestDef {
  id: string;
  /** which counter of the day it watches */
  key: CounterKey;
  text: (target: number) => string;
  reward: number;
  /** target for today, or null when today it cannot be done */
  target: (ctx: QuestContext) => number | null;
  /** about something you only see at another place */
  cover?: CoverId;
}

export interface QuestContext {
  day: number;
  customers: Customer[];
  owned: readonly string[];
}

const countKind = (ctx: QuestContext, kinds: string[]) => ctx.customers.reduce((n, c) => n + c.pimples.filter((p) => kinds.includes(p.kind)).length, 0);
const covered = (cover: CoverId, n = 1): Pick<QuestDef, 'cover' | 'target'> => ({ cover, target: (c) => (c.customers.some((x) => x.cover === cover) ? n : null) });
const anyOf = (ctx: QuestContext, has: (c: Customer) => unknown, n = 1): number | null => (ctx.customers.some(has) ? n : null);
/** Those you squeeze until they burst. Everything else you pull. */
const SQUEEZED = ['pustel', 'mitesser', 'beule', 'riesig', 'zyste', 'sieb', 'made'];
const ownsAny = (ctx: QuestContext, ids: string[]) => ids.some((id) => ctx.owned.includes(id));

export const QUESTS: QuestDef[] = [
  { id: 'sauber', key: 'cleanPops', reward: 15, text: (n) => tr('Drück {n} Pickel sauber aus.', { n }), target: (c) => Math.min(8, Math.floor(c.customers.reduce((n, x) => n + x.pimples.filter(isSpot).length, 0) * 0.6)) || null },
  { id: 'mitesser', key: 'mitesser', reward: 10, text: (n) => tr('Zieh {n} Mitesser raus.', { n }), target: (c) => Math.min(3, countKind(c, ['mitesser'])) || null },
  { id: 'beule', key: 'beulen', reward: 10, text: () => tr('Knack eine dicke Beule.'), target: (c) => (countKind(c, ['beule', 'riesig']) > 0 ? 1 : null) },
  { id: 'riesig', key: 'riesig', reward: 15, text: () => tr('Knack einen Riesen-Pickel.'), target: (c) => (countKind(c, ['riesig']) > 0 ? 1 : null) },
  { id: 'zyste', key: 'zysten', reward: 15, text: () => tr('Hol eine Zyste raus.'), target: (c) => (countKind(c, ['zyste']) > 0 ? 1 : null) },
  { id: 'sieb', key: 'siebe', reward: 15, text: () => tr('Drück ein Eiter-Sieb leer.'), target: (c) => (countKind(c, ['sieb']) > 0 ? 1 : null) },
  { id: 'made', key: 'maden', reward: 15, text: () => tr('Hol eine Made lebend raus.'), target: (c) => (countKind(c, ['made']) > 0 ? 1 : null) },
  { id: 'popel', key: 'popel', reward: 10, text: () => tr('Zieh einen Popel raus. Niesen verboten!'), target: (c) => (countKind(c, ['popel']) > 0 ? 1 : null) },
  { id: 'eiter', key: 'eiter', reward: 10, text: (n) => tr('Sammle {n} ml Eiter im Glas.', { n }), target: (c) => Math.floor((c.customers.reduce((n, x) => n + x.pimples.reduce((m, p) => m + ML[p.kind], 0), 0) * 0.7) / 10) * 10 || null },
  { id: 'haare', key: 'haare', reward: 10, text: (n) => tr('Zieh {n} {n|Haar|Haare} mit der Pinzette.', { n }), target: (c) => Math.min(2, countKind(c, ['haar'])) || null },
  { id: 'kuesse', key: 'kisses', reward: 15, text: (n) => tr('Sammle {n} Küsse.', { n }), target: (c) => (c.day >= 2 ? 6 : 4) },
  { id: 'perfekt', key: 'threeKiss', reward: 15, text: () => tr('Hol einmal 3 Küsse.'), target: () => 1 },
  { id: 'rot', key: 'lipsRed', reward: 10, text: (n) => tr('Schmink {n} Kundinnen rote Lippen.', { n }), target: (c) => (c.day >= 2 ? 2 : null) },
  { id: 'glitzer', key: 'glitter', reward: 10, text: (n) => tr('Benutz Glitzer bei {n} Kundinnen.', { n }), target: (c) => (ownsAny(c, ['glitzer', 'einhorn-glitzer', 'eis-glitzer']) ? 2 : null) },
  { id: 'spiegel', key: 'cleanMirror', reward: 10, text: (n) => tr('Lass den Spiegel {n}-mal ganz sauber.', { n }), target: () => 2 },
  { id: 'sanft', key: 'noOuch', reward: 15, text: (n) => tr('Kein Aua bei {n} Kundinnen.', { n }), target: (c) => (c.day >= 2 ? 2 : null) },
  { id: 'dampf', key: 'steamed', reward: 10, text: (n) => tr('Benutz das Dampftuch bei {n} Kundinnen.', { n }), target: (c) => (ownsAny(c, ['dampf']) ? 2 : null) },
  { id: 'maske', key: 'masks', reward: 10, text: () => tr('Mach eine Gesichtsmaske.'), target: (c) => (ownsAny(c, ['maske']) ? 1 : null) },
  { id: 'streifen', key: 'strips', reward: 10, text: (n) => tr('Zieh {n} Mitesser-Streifen ab.', { n }), target: (c) => (ownsAny(c, ['streifen']) ? 2 : null) },
  { id: 'zupfen', key: 'plucked', reward: 10, text: (n) => tr('Zupf {n} Härchen an den Brauen.', { n }), target: (c) => Math.min(8, c.customers.reduce((n, x) => n + (x.strays?.length ?? 0), 0)) || null },
  { id: 'zaehne', key: 'teeth', reward: 15, text: () => tr('Mach dreckige Zähne ganz weiß.'), target: (c) => (c.customers.some((x) => x.look.smile) ? 1 : null) },
  { id: 'reste', key: 'bits', reward: 10, text: (n) => tr('Zieh {n} Essensreste zwischen den Zähnen raus.', { n }), target: (c) => (c.customers.some((x) => x.look.smile) ? 5 : null) },
  { id: 'ohr', key: 'ohren', reward: 15, text: () => tr('Putz ein dreckiges Ohr ganz sauber.'), target: (c) => (c.customers.some((x) => x.ear) ? 1 : null) },
  { id: 'schmalz', key: 'schmalz', reward: 10, text: (n) => tr('Hol {n} Klumpen Ohrenschmalz raus.', { n }), target: (c) => (c.customers.some((x) => x.ear) ? 5 : null) },
  { id: 'ruecken', key: 'ruecken', reward: 15, text: () => tr('Mach einen ekligen Rücken wieder schön.'), target: (c) => (c.customers.some((x) => x.back) ? 1 : null) },
  { id: 'wachs', key: 'wachs', reward: 10, text: (n) => tr('Reiß {n} Wachsstreifen mit einem Ruck ab.', { n }), target: (c) => (c.customers.some((x) => x.back) ? 2 : null) },
  { id: 'vulkan', key: 'vulkan', reward: 15, text: () => tr('Drück den Riesen auf dem Rücken aus.'), target: (c) => (c.customers.some((x) => x.back) ? 1 : null) },
  { id: 'fuss', key: 'fuesse', reward: 15, text: () => tr('Mach eklige Füße wieder schön.'), target: (c) => (c.customers.some((x) => x.feet) ? 1 : null) },
  { id: 'kaese', key: 'kaese', reward: 10, text: (n) => tr('Hol {n} Stück Käse zwischen den Zehen raus.', { n }), target: (c) => (c.customers.some((x) => x.feet) ? 4 : null) },
  { id: 'zeitlupe', key: 'perfekt', reward: 15, text: (n) => tr('Drück {n} Pickel ganz im Grünen aus.', { n }), target: (c) => Math.min(5, Math.floor(countKind(c, SQUEEZED) * 0.4)) || null },
  { id: 'fliegen', key: 'fliegen', reward: 10, text: (n) => tr('Klatsch {n} Fliegen auf dem Spiegel.', { n }), target: (c) => (c.day >= 2 ? 2 : null) },
  { id: 'schorf', key: 'schorf', reward: 15, text: () => tr('Zieh eine Kruste in einem Stück ab.'), target: (c) => (countKind(c, ['schorf']) > 0 ? 1 : null) },
  { id: 'blasen', key: 'blasen', reward: 15, text: (n) => tr('Zieh {n} Blasen am Fuß die Haut ab.', { n }), target: (c) => anyOf(c, (x) => x.feet === 'blisters', 3) },
  { id: 'zehennagel', key: 'zehennagel', reward: 15, text: () => tr('Zieh einen eingewachsenen Nagel raus.'), target: (c) => anyOf(c, (x) => x.feet === 'ingrown') },
  { id: 'hals', key: 'hals', reward: 15, text: () => tr('Putz einen stinkenden Hals ganz sauber.'), target: (c) => anyOf(c, (x) => x.throat) },
  { id: 'mandeln', key: 'mandeln', reward: 10, text: (n) => tr('Drück {n} Stinke-Brocken aus dem Hals.', { n }), target: (c) => anyOf(c, (x) => x.throat, 4) },
  { id: 'nabel', key: 'nabel', reward: 15, text: () => tr('Hol alles aus einem Bauchnabel raus.'), target: (c) => anyOf(c, (x) => x.navel) },
  // a face that is half hidden by a fringe still has 27 cm
  { id: 'haut', key: 'haut', reward: 15, text: (n) => tr('Zieh {n} cm verbrannte Haut ab.', { n }), ...covered('sonnenbrand', 25) },
  { id: 'stacheln', key: 'stacheln', reward: 15, text: () => tr('Zieh einer Kundin alle Stacheln raus.'), ...covered('stacheln') },
  { id: 'seepocken', key: 'seepocken', reward: 15, text: () => tr('Kratz ein Gesicht frei von Muscheln.'), ...covered('seepocken') },
  { id: 'qualle', key: 'qualle', reward: 15, text: () => tr('Befrei eine Kundin von ihrer Qualle.'), ...covered('qualle') },
  { id: 'mumie', key: 'mumie', reward: 15, text: () => tr('Wickel eine Mumie ganz aus.'), ...covered('mumie') },
  { id: 'spinnen', key: 'spinnen', reward: 15, text: () => tr('Hol alle Spinnen-Eier aus einem Gesicht.'), ...covered('spinnen') },
  { id: 'warzen', key: 'warzen', reward: 15, text: () => tr('Frier alle Warzen ein und zerklopf sie.'), ...covered('warzen') },
  { id: 'schleim', key: 'schleim', reward: 15, text: () => tr('Saug einer Kundin den Geister-Schleim ab.'), ...covered('schleim') },
  { id: 'pfusch', key: 'pfusch', reward: 15, text: () => tr('Wisch einer Kundin den Pfusch ab.'), target: (c) => (c.customers.some((x) => x.botched) ? 1 : null) },
  { id: 'geld', key: 'earned', reward: 15, text: (n) => tr('Verdien heute {n} €.', { n }), target: (c) => Math.round(Math.min(120, 50 + c.day * 7) / 10) * 10 },
  { id: 'stamm', key: 'regulars', reward: 10, text: () => tr('Schmink deine Stammkundin.'), target: (c) => (c.customers.some((x) => x.regular) ? 1 : null) },
  { id: 'fest', key: 'feasts', reward: 15, text: () => tr('Mach deinen Fest-Gast hübsch.'), target: (c) => (c.customers.some((x) => x.feast) ? 1 : null) },
  { id: 'nacht', key: 'monster', reward: 20, text: (n) => tr('Schmink {n} Monster in der Nachtschicht.', { n }), target: (c) => (c.day >= 2 ? 2 : null) },
  { id: 'schwierig', key: 'difficult', reward: 15, text: () => tr('Schaff die schwierige Kundin.'), target: (c) => (c.customers.some((x) => x.trait) ? 1 : null) },
];

export const questDef = (id: string): QuestDef | undefined => QUESTS.find((q) => q.id === id);

/** Money for all three when there is no rare present left. */
export const BONUS_MONEY = 30;

export function makeQuests(ctx: QuestContext, seedBase: number): Quest[] {
  const r = makeRng((seedBase * 53 + ctx.day * 7717) >>> 0);
  const out: Quest[] = [];
  const all = shuffle(r, QUESTS);
  // at another place the first one is always about what you only see there
  const local = all.filter((def) => def.cover && def.target(ctx)).slice(0, 1);
  for (const def of new Set([...local, ...all])) {
    const target = def.target(ctx);
    if (target === null || target <= 0) continue;
    out.push({ id: def.id, target, reward: def.reward, done: false });
    if (out.length === 3) break;
  }
  return out;
}

/** Marks tasks as done once the day's counters reach them. Returns the ones that are new. */
export function checkQuests(list: Quest[], day: Counters): { list: Quest[]; fresh: Quest[] } {
  const fresh: Quest[] = [];
  const next = list.map((q) => {
    const def = questDef(q.id);
    if (q.done || !def || day[def.key] < q.target) return q;
    const done = { ...q, done: true };
    fresh.push(done);
    return done;
  });
  return { list: next, fresh };
}
