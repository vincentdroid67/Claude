// A contest on the screen: the poster on the curtain, the judges with their cards, and who has won.

import { productById } from '../data/catalog';
import { RIVALS, judgeById, type Contest, type Judge } from '../data/contests';
import type { Place } from '../data/places';
import { MAX_POINTS, PRIZES, judgeLook, ranking, type Outcome, type Vote } from '../game/contest';
import { breakable } from '../game/words';
import { quickPortrait } from '../render/stage';
import { tr, type Text } from '../i18n';
import { RIVAL_ART, cupSvg } from './contest-art';
import { euro, h } from './dom';
import { newsCard } from './paper';

const NOTHING_BEHIND = ['rgba(0,0,0,0)', 'rgba(0,0,0,0)'] as const;
const photos = new Map<Judge, string>();

/** Head and shoulders. A judge never changes: one picture of each is enough. */
function judgePhoto(judge: Judge): string {
  const known = photos.get(judge);
  if (known) return known;
  const url = quickPortrait({ look: judgeLook(judge), pimples: [] }, 240, NOTHING_BEHIND, 'bust').toDataURL('image/png');
  photos.set(judge, url);
  return url;
}

/** Her short name and what she likes: "Hanna", "reine Haut". */
const taste = (judge: Judge): string[] => tr(judge.likes).split(': ');

/** Everything around a contest has the colours of its curtain. */
function dress(el: HTMLElement, { curtain: [cloth, fringe] }: Place): HTMLElement {
  el.style.setProperty('--cloth', cloth);
  el.style.setProperty('--fringe', fringe);
  return el;
}

/** The poster: the theme, who decides, and what you can win. `won`: you have this cup already. */
export function contestPoster({ title, judges }: Contest, place: Place, won: boolean): HTMLElement {
  const prize = { price: euro(PRIZES[0]) };
  return dress(
    h(
      'article',
      { class: 'poster' },
      h('span', { class: 'tape-strip', 'aria-hidden': 'true' }),
      h('p', { class: 'poster-head' }, tr(place.bill)),
      h('h2', { class: 'poster-title' }, breakable(tr(title))),
      h('div', { class: 'poster-judges' }, ...judges.map(judgeById).map((j) => h('figure', {}, h('img', { src: judgePhoto(j), alt: '' }), h('figcaption', {}, tr(j.name))))),
      h('p', { class: 'poster-prize' }, won ? null : h('span', { html: cupSvg(place.star) }), won ? tr('1. Preis: {price}', prize) : tr('1. Preis: {price} und ein Pokal', prize)),
    ),
    place,
  );
}

/** On the table: what each judge looks for, in the words of the order. And what you still have to buy for it. */
export function tasteCard({ judges }: Contest, missing: readonly string[]): HTMLElement {
  const card = newsCard(
    tr('Das mögen die Richterinnen'),
    judges.map(judgeById).map((j) => {
      const [who, what] = taste(j);
      return [`${who}:`, what] as const;
    }),
  );
  if (missing.length) card.append(h('p', { class: 'lacking' }, h('b', {}, tr('Dir fehlt noch:')), ' ', missing.map((id) => tr(productById(id).name)).join(', ')));
  return card;
}

export interface Jury {
  /** the three judges behind their table, for the bottom of the mirror */
  bench: HTMLElement;
  /** what they say, for the table */
  sheet: HTMLElement;
  /** one of them holds up her card */
  vote: (i: number) => void;
}

const card = (points: number): HTMLElement => h('span', { class: `card${points === MAX_POINTS ? ' ten' : ''}` }, String(points));

const said = ({ judge, points, says }: Vote): HTMLElement =>
  h('p', { class: 'vote' }, h('span', {}, h('b', {}, `${tr(judge.name)}:`), ' ', tr(says)), h('b', { class: 'vote-points', role: 'img', 'aria-label': tr('{n} {n|Punkt|Punkte}', { n: points }) }, String(points)));

export function jury({ votes }: Outcome, place: Place): Jury {
  const seats = votes.map(({ judge, points }) => h('div', { class: 'judge' }, card(points), h('img', { src: judgePhoto(judge), alt: '' }), h('span', { class: 'judge-name' }, taste(judge)[0])));
  const sheet = h('div', { class: 'receipt votes', 'aria-live': 'polite' }, h('p', { class: 'receipt-head' }, tr('Das sagen die Richterinnen')));
  return {
    bench: dress(h('div', { class: 'jury', 'aria-hidden': 'true' }, ...seats), place),
    sheet,
    vote: (i) => {
      seats[i].classList.add('up');
      const line = said(votes[i]);
      sheet.append(line);
      line.scrollIntoView({ block: 'nearest' });
    },
  };
}

const HEADS: readonly [Text, Text, Text] = ['1. Platz! Du hast gewonnen!', '2. Platz! Gar nicht schlecht.', '3. Platz. Das geht besser!'];
/** What the model says about it. */
export const CHEERS: readonly [Text, Text, Text] = ['Wir haben gewonnen! Ich heule. Zum Glück hält das Make-up!', 'Zweite! Die Erste hat bestimmt geschummelt.', 'Letzte. Ich brauche jetzt ein Eis. Ein großes.'];

/** The three salons, the best one on top, and your prize. `face`: your model. */
export function scoreboard(outcome: Outcome, face: string): HTMLElement[] {
  return [
    h('p', { class: 'receipt-head' }, tr(HEADS[outcome.rank - 1])),
    h(
      'ol',
      { class: 'ranks' },
      ...ranking(outcome).map(({ who, points }) =>
        h(
          'li',
          { class: who === 'you' ? 'you' : null },
          who === 'you' ? h('img', { class: 'rank-art', src: face, alt: '' }) : h('span', { class: 'rank-art', html: RIVAL_ART[who] }),
          h('span', { class: 'rank-name' }, tr(who === 'you' ? 'Dein Salon' : RIVALS[who])),
          h('b', {}, tr('{n} {n|Punkt|Punkte}', { n: points })),
        ),
      ),
    ),
    h('p', { class: 'line sum' }, h('span', {}, tr('Preisgeld')), h('b', {}, euro(outcome.prize))),
  ];
}

const PAPERS = ['#F4C04A', '#E0508A', '#4FA3C7', '#8CC7A1', '#C2182F', '#FFFFFF'];

/** You have won: the cup comes down, and small bits of paper all around it. */
export function triumph(place: Place): HTMLElement {
  const bits = Array.from({ length: 40 }, (_, i) => {
    const bit = h('i');
    bit.style.left = `${Math.random() * 100}%`;
    bit.style.background = PAPERS[i % PAPERS.length];
    bit.style.animationDelay = `${(Math.random() * 1.1).toFixed(2)}s`;
    bit.style.setProperty('--turn', `${Math.round(Math.random() * 900 - 450)}deg`);
    bit.style.setProperty('--drift', `${Math.round(Math.random() * 60 - 30)}px`);
    return bit;
  });
  return h('div', { class: 'triumph', 'aria-hidden': 'true' }, h('span', { class: 'triumph-cup', html: cupSvg(place.star) }), ...bits);
}
