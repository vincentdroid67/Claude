// Checks a finished look against the order. Pure functions: easy to test.

import { BIG_JOBS, reqLabel, type Req } from './orders';
import { browInfo, type BrowType } from '../data/brows';
import type { JudgeId } from '../data/contests';
import { tr, type Text } from '../i18n';

/** What was done to the skin before the make-up. */
export interface CareState {
  mask: boolean;
  strip: boolean;
  /** hairs around the brows: all of them, and still there */
  strays: number;
  straysLeft: number;
}

export interface Analysis {
  lips: { coverage: number; family: string | null };
  gloss: number;
  eyes: { coverage: [number, number]; family: string | null };
  liner: { band: [number, number]; wing: [number, number] };
  mascara: [number, number];
  /** eyes with false lashes: 0, 1 or 2 */
  lashes: number;
  cheeks: { coverage: [number, number]; family: string | null };
  foundation: { coverage: number; deltaE: number | null };
  contour: number;
  highlight: number;
  brows: [number, number];
  browTypes: [BrowType, BrowType];
  glitter: number;
  gems: number;
  freckles: number;
  pimplesLeft: number;
  marksVisible: number;
  pimplesTotal: number;
  care: CareState;
  /** dirty 0 .. 1 clean and white */
  teeth: number;
  /** stinks 0 .. 0.6 no more stones .. 1 with a clean tongue */
  throat: number;
  /** blocked 0 .. 1 clean */
  ear: number;
  /** a disaster 0 .. 0.75 clean .. 1 with a tattoo */
  back: number;
  /** full 0 .. 0.6 only the black stone is left .. 1 empty */
  navel: number;
  /** disgusting 0 .. 0.8 clean .. 1 with nail polish */
  feet: number;
  /** a botched face: all still there 0 .. 1 wiped off */
  botch: number;
  /** what lies on the face at another place: untouched 0 .. 1 gone */
  cover: number;
}

export interface SkinStats {
  total: number;
  popped: number;
  cleanPops: number;
  messyPops: number;
  mirrorGoo: number; // 0 clean .. 1 covered
}

export interface ReqResult {
  req: Req;
  label: string;
  done: boolean;
  score: number; // 0..1
  hint: string | null;
}

export const EMPTY_ANALYSIS: Analysis = {
  lips: { coverage: 0, family: null },
  gloss: 0,
  eyes: { coverage: [0, 0], family: null },
  liner: { band: [0, 0], wing: [0, 0] },
  mascara: [0, 0],
  lashes: 0,
  cheeks: { coverage: [0, 0], family: null },
  foundation: { coverage: 0, deltaE: null },
  contour: 0,
  highlight: 0,
  brows: [0, 0],
  browTypes: ['natur', 'natur'],
  glitter: 0,
  gems: 0,
  freckles: 0,
  pimplesLeft: 0,
  marksVisible: 0,
  pimplesTotal: 0,
  care: { mask: false, strip: false, strays: 0, straysLeft: 0 },
  teeth: 0,
  throat: 0,
  ear: 0,
  back: 0,
  navel: 0,
  feet: 0,
  botch: 0,
  cover: 0,
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const min2 = (p: [number, number]) => Math.min(p[0], p[1]);

const LOUD_LIPS = ['rot', 'schwarz', 'beere', 'orange', 'pink', 'lila', 'gold'];
const LOUD_EYES = ['dunkel', 'lila', 'blau', 'gruen', 'pink', 'silber'];

export function checkReq(req: Req, a: Analysis): ReqResult {
  const label = reqLabel(req);
  const res = (score: number, hint: Text | null, values: Record<string, string | number> = {}): ReqResult => {
    const s = clamp01(score);
    return { req, label, done: s >= 0.999, score: s, hint: s >= 0.999 || !hint ? null : tr(hint, values) };
  };
  switch (req.kind) {
    case 'clean': {
      const total = Math.max(1, a.pimplesTotal);
      if (a.pimplesLeft > 0) return res(1 - (a.pimplesLeft + a.marksVisible * 0.5) / total, 'Noch {n} Pickel', { n: a.pimplesLeft });
      if (a.marksVisible > 0) return res(1 - (a.marksVisible * 0.5) / total, 'Rote Stellen abdecken');
      return res(1, null);
    }
    case 'even': {
      const cov = clamp01(a.foundation.coverage / 0.55);
      const dE = a.foundation.deltaE;
      if (cov < 1) return res(cov * 0.8, 'Mehr Foundation auftragen');
      if (dE !== null && dE > 14) return res(0.5, 'Falscher Farbton');
      return res(1, null);
    }
    case 'lips': {
      const cov = clamp01(a.lips.coverage / 0.7);
      const right = a.lips.family === req.family;
      if (a.lips.coverage < 0.05) return res(0, 'Lippen ausmalen');
      if (!right) return res(cov * 0.4, 'Andere Farbe nehmen');
      return res(cov, 'Lippen ganz ausmalen');
    }
    case 'gloss':
      return res(a.gloss / 0.4, 'Lipgloss auftragen');
    case 'eyes': {
      const cov = clamp01(min2(a.eyes.coverage) / 0.45);
      const right = a.eyes.family === req.family;
      if (Math.max(...a.eyes.coverage) < 0.05) return res(0, 'Lidschatten auftragen');
      if (!right) return res(cov * 0.4, 'Andere Farbe nehmen');
      if (min2(a.eyes.coverage) < 0.45 && Math.max(...a.eyes.coverage) >= 0.45) return res(cov, 'Beide Augen gleich schminken');
      return res(cov, 'Mehr Lidschatten');
    }
    case 'liner': {
      const band = clamp01(min2(a.liner.band) / 0.5);
      if (!req.wing) return res(band, Math.max(...a.liner.band) >= 0.5 ? 'Beide Augen' : 'Strich am Wimpernrand ziehen');
      const wing = clamp01(min2(a.liner.wing) / 0.35);
      if (band < 1) return res(band * 0.6 + wing * 0.4, 'Strich am Wimpernrand ziehen');
      return res(0.6 + wing * 0.4, 'Schwung nach außen ziehen');
    }
    case 'mascara':
      return res(min2(a.mascara) / 0.6, Math.max(...a.mascara) >= 0.6 ? 'Beide Augen tuschen' : 'Wimpern tuschen');
    case 'lashes':
      return res(a.lashes / 2, a.lashes === 1 ? 'Beide Augen' : 'Wimpern aufkleben');
    case 'cheeks': {
      const cov = clamp01(min2(a.cheeks.coverage) / 0.35);
      if (Math.max(...a.cheeks.coverage) < 0.05) return res(0, 'Rouge auftragen');
      if (a.cheeks.family !== req.family) return res(cov * 0.4, 'Andere Farbe nehmen');
      return res(cov, 'Beide Wangen');
    }
    case 'contour':
      return res(a.contour / 0.03, 'Unter den Wangenknochen schattieren');
    case 'highlight':
      return res(a.highlight / 0.02, 'Wangenknochen betonen');
    case 'glitter':
      return res(a.glitter / 8, 'Mehr Glitzer');
    case 'gems':
      return res(a.gems / 3, a.gems === 0 ? 'Steinchen aufkleben' : 'Mehr Steinchen');
    case 'freckles':
      return res(a.freckles / 12, 'Mehr Sommersprossen');
    case 'brows':
      return res(min2(a.brows) / 0.4, 'Brauen nachziehen');
    case 'browshape': {
      const right = a.browTypes.filter((t) => t === req.shape).length;
      return res(right / 2, right === 1 ? 'Beide Augenbrauen' : 'Schablone „{name}“ nehmen', { name: tr(browInfo(req.shape).name) });
    }
    case 'mask':
      return res(a.care.mask ? 1 : 0, 'Vergessen');
    case 'strip':
      return res(a.care.strip ? 1 : 0, 'Vergessen');
    case 'pluck': {
      const { strays, straysLeft } = a.care;
      return res(1 - straysLeft / Math.max(1, strays), straysLeft === strays ? 'Vergessen' : 'Noch {n} Härchen', { n: straysLeft });
    }
    case 'teeth':
      return res(a.teeth, a.teeth === 0 ? 'Vergessen' : a.teeth < 0.7 ? 'Noch nicht sauber' : 'Noch zu gelb');
    case 'throat':
      return res(a.throat, a.throat === 0 ? 'Vergessen' : a.throat < 0.6 ? 'Da stecken noch Brocken' : 'Zunge abschaben');
    case 'ear':
      return res(a.ear, a.ear === 0 ? 'Vergessen' : 'Noch nicht sauber');
    case 'back':
      return res(a.back, a.back === 0 ? 'Vergessen' : a.back < 0.75 ? 'Noch nicht sauber' : 'Tattoo stechen');
    case 'navel':
      return res(a.navel, a.navel === 0 ? 'Vergessen' : a.navel < 0.6 ? 'Noch nicht sauber' : 'Da steckt noch ein Stein');
    case 'feet':
      return res(a.feet, a.feet === 0 ? 'Vergessen' : a.feet < 0.8 ? 'Noch nicht sauber' : 'Nägel lackieren');
    case 'botch':
      return res(a.botch, 'Mit dem Wattepad abreiben');
    case 'cover':
      return res(a.cover, a.cover === 0 ? 'Vergessen' : 'Da ist noch was im Gesicht');
    case 'judge':
      return res(TASTES[req.judge](a), null);
    case 'subtle': {
      const problems: Text[] = [];
      if (a.lips.coverage > 0.2 && a.lips.family && LOUD_LIPS.includes(a.lips.family)) problems.push('Lippen zu kräftig');
      if (Math.max(...a.eyes.coverage) > 0.2 && a.eyes.family && LOUD_EYES.includes(a.eyes.family)) problems.push('Augen zu kräftig');
      if (a.glitter > 0 || a.gems > 0) problems.push('Kein Glitzer');
      if (a.lashes > 0) problems.push('Keine falschen Wimpern');
      if (Math.max(...a.cheeks.coverage) > 0.95) problems.push('Weniger Rouge');
      if (Math.max(...a.liner.wing) > 0.35) problems.push('Kein Schwung');
      return res(1 - problems.length * 0.5, problems[0] ?? null);
    }
  }
}

/** Nobody would call these a colour. */
const PALE = ['nude', 'braun', 'dunkel', 'schwarz', 'silber'];
const DARK = ['dunkel', 'schwarz', 'beere', 'lila', 'braun'];
const share = (list: boolean[]): number => list.filter(Boolean).length / list.length;

/** What the judges at a contest look for: nothing of it 0 .. 1 all of it. */
const TASTES: Record<JudgeId, (a: Analysis) => number> = {
  hanna: (a) => 0.7 * checkReq({ kind: 'clean' }, a).score + 0.3 * checkReq({ kind: 'even' }, a).score,
  lola: (a) => 0.6 * clamp01(a.lips.coverage / 0.7) + 0.4 * clamp01(a.gloss / 0.4),
  // two things that sparkle are enough
  gitti: (a) => (clamp01(a.glitter / 8) + clamp01(a.gems / 3) + clamp01(a.highlight / 0.02)) / 2,
  bella: (a) => share([a.lips, { ...a.eyes, coverage: min2(a.eyes.coverage) }, { ...a.cheeks, coverage: min2(a.cheeks.coverage) }].map(({ coverage, family }) => coverage > 0.2 && !!family && !PALE.includes(family))),
  agathe: (a) => (clamp01(min2(a.eyes.coverage) / 0.45) + clamp01(min2(a.liner.band) / 0.5) + Math.max(clamp01(min2(a.mascara) / 0.6), a.lashes / 2)) / 3,
  // she needs at least two things to compare
  zoe: (a) => {
    const pairs = [a.eyes.coverage, a.liner.band, a.mascara, a.cheeks.coverage, a.brows].filter((p) => Math.max(...p) > 0.1);
    return pairs.reduce((sum, p) => sum + clamp01(min2(p) / Math.max(...p) / 0.8), 0) / Math.max(2, pairs.length);
  },
  gudrun: (a) => checkReq({ kind: 'contour' }, a).score,
  dora: (a) => share([a.lips, { ...a.eyes, coverage: min2(a.eyes.coverage) }].map(({ coverage, family }) => coverage > 0.2 && !!family && DARK.includes(family))),
  berta: (a) => checkReq({ kind: 'brows' }, a).score,
};

export interface Verdict {
  results: ReqResult[];
  score: number;
  kisses: 0 | 1 | 2 | 3;
  pay: number;
  tip: number;
  line: string;
}

/** Picky customers and stars want more for the same kisses. */
export function kissesFor(score: number, strict = false): 0 | 1 | 2 | 3 {
  if (score >= (strict ? 0.95 : 0.9)) return 3;
  if (score >= (strict ? 0.8 : 0.7)) return 2;
  if (score >= (strict ? 0.55 : 0.45)) return 1;
  return 0;
}

const LINES: Record<0 | 1 | 2 | 3, Text[]> = {
  3: ['Wow! Das bin ja ich, nur besser!', 'Perfekt! Ich komme wieder.', 'Genau so wollte ich das!'],
  2: ['Schön! Fast genau so, wie ich wollte.', 'Gefällt mir. Danke!'],
  1: ['Naja. Ein paar Sachen fehlen.', 'Hm. So hatte ich mir das nicht vorgestellt.'],
  0: ['Das war nicht mein Auftrag!', 'So gehe ich nicht vor die Tür.'],
};

export function evaluate(reqs: Req[], a: Analysis, skin: SkinStats, basePay: number, pickLine = 0, strict = false): Verdict {
  const results = reqs.map((r) => checkReq(r, a));
  const weights = results.map((r) => (r.req.kind === 'clean' || BIG_JOBS.includes(r.req.kind) ? 1.5 : 1));
  const total = weights.reduce((s, w) => s + w, 0) || 1;
  const score = results.reduce((s, r, i) => s + r.score * weights[i], 0) / total;
  const kisses = kissesFor(score, strict);
  const pay = Math.round(basePay * (0.3 + 0.7 * score));
  const popQuality = skin.total > 0 ? skin.cleanPops / skin.total : 1;
  const tip = Math.max(0, Math.round(kisses * 3 + popQuality * 4 - skin.mirrorGoo * 4 - skin.messyPops));
  const lines = LINES[kisses];
  return { results, score, kisses, pay, tip, line: tr(lines[pickLine % lines.length]) };
}
