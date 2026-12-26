// The stars of the salon: the sign with all of them, what each one brings, and the newspaper that writes about it.
// Every place has its own ladder: five stars at home, three starfish at the beach.

import { contestsAt } from '../data/contests';
import { DECOR } from '../data/decor';
import { AWAY, placeById, type PlaceId } from '../data/places';
import { SHAPES, type StarShape } from '../data/star-shapes';
import { STARS, type StarInfo } from '../data/stars';
import { kissesHere, ladderOf, starsHere } from '../game/places';
import type { Photo, SaveData } from '../game/save';
import { PAY_PER_STAR, missingKisses, starFill } from '../game/stars';
import { language, tr, type Text } from '../i18n';
import { kissSvg } from './art';
import { button, h } from './dom';
import { newsCard, newspaper } from './paper';

const BRASS = '#E2B85A';

/** A star of the salon: the empty one, and on top of it the golden one that shows as far as --fill says. */
function starSvg(shape: StarShape): string {
  const { path, fill, edge, detail } = SHAPES[shape];
  const star = (cls: string, look: string, more = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}" ${look} stroke-linejoin="round"/>${more}</svg>`;
  return star('star-empty', `fill="rgba(255,240,205,.1)" stroke="${BRASS}" stroke-opacity=".65" stroke-width="1.3"`) + star('star-gold', `fill="${fill}" stroke="${edge}" stroke-width="1.3"`, detail);
}

type Here = Pick<SaveData, 'place' | 'trips' | 'totals' | 'stars'>;

interface Ladder {
  shape: StarShape;
  /** one, many */
  names: readonly [Text, Text];
  infos: readonly StarInfo[];
  kisses: readonly number[];
}

function ladder(place: PlaceId): Ladder {
  const away = placeById(place);
  return { shape: away?.star ?? 'stern', names: away?.starName ?? ['Stern', 'Sterne'], infos: away?.stars ?? STARS, kisses: ladderOf(place) };
}

/** Inside a sentence: English ones are small there. */
const inside = (name: Text): string => (language() === 'en' ? tr(name).toLowerCase() : tr(name));

function progress(place: PlaceId, stars: number, kisses: number): string {
  const { names, kisses: steps } = ladder(place);
  if (stars >= steps.length) return tr('Alle {n} {stars}! Mehr gibt es nicht.', { n: steps.length, stars: inside(names[1]) });
  const n = missingKisses(stars + 1, kisses, steps);
  return n ? tr('Noch {n} {n|Kuss|Küsse} bis {star} {nr}.', { n, star: inside(names[0]), nr: stars + 1 }) : tr('{star} {nr} ist voll!', { star: tr(names[0]), nr: stars + 1 });
}

/** Fills the stars on the sign. `stars`: how many you have celebrated, the next one fills with your kisses. */
export function fillSign(sign: HTMLElement, place: PlaceId, stars: number, kisses: number): void {
  const steps = ladderOf(place);
  sign.querySelectorAll<HTMLElement>('.star').forEach((el, i) => el.style.setProperty('--fill', String(i < stars ? 1 : i === stars ? starFill(i + 1, kisses, steps) : 0)));
}

/** The enamel sign with all the stars of this place, like the one at a hotel. */
export function starSign(save: Here, tap?: () => void): HTMLElement {
  const { shape, names, kisses: steps } = ladder(save.place);
  const [stars, kisses] = [starsHere(save), kissesHere(save)];
  const row = steps.map(() => h('span', { class: 'star', html: starSvg(shape) }));
  const label = `${tr('{stars}: {n} von {of}', { stars: tr(names[1]), n: stars, of: steps.length })}. ${progress(save.place, stars, kisses)}`;
  const sign = tap ? button(row, tap, { class: 'sign', 'aria-label': label }) : h('p', { class: 'sign', role: 'img', 'aria-label': label }, ...row);
  fillSign(sign, save.place, stars, kisses);
  return sign;
}

/** So much more everybody pays now. The number and the sign stay on one line. */
const more = (): string => `${Math.round(PAY_PER_STAR * 100)}${language() === 'en' ? '' : '\u00a0'}%`;

/** The place that opens with this star at home. */
const openedBy = (star: number): Text | undefined => AWAY.find((p) => 'stars' in p.opens && p.opens.stars === star)?.name;

/** Below the title of a star: what is in the shop now and where you can go, or which contest is on. */
function gifts({ place, trips }: Here, n: number): string[] {
  if (place === 'salon') {
    const to = openedBy(n);
    return [tr('Im Laden: {name}', { name: tr(DECOR.find((d) => d.stars === n)!.name) }), ...(to ? [tr('Neuer Ort: {name}', { name: tr(to) })] : [])];
  }
  const contest = contestsAt(place)[n - 1];
  return [tr('Wettkampf: {name}', { name: tr(contest.title) }), ...(trips[place].won.includes(contest.id) ? [tr('Gewonnen!')] : [])];
}

export const starsTitle = (place: PlaceId): string => tr(ladder(place).names[1]);

/** What every star brings. What comes after the next one stays a secret. */
export function starSheet(save: Here): HTMLElement {
  const { shape, names, infos, kisses: steps } = ladder(save.place);
  const [stars, kisses] = [starsHere(save), kissesHere(save)];
  return h(
    'div',
    { class: 'star-sheet' },
    h('p', { class: 'album-count' }, progress(save.place, stars, kisses)),
    h(
      'p',
      { class: 'shop-note' },
      save.place === 'salon'
        ? tr('Küsse füllen die Sterne. Mit jedem Stern zahlen alle {n} mehr. Dafür werden sie schwieriger.', { n: more() })
        : tr('Küsse füllen die {stars}. Jeder bringt einen neuen Wettkampf.', { stars: inside(names[1]) }),
    ),
    ...infos.map((info, i) => {
      const n = i + 1;
      const known = n <= stars + 1;
      const star = h('span', { class: 'star', html: starSvg(shape) });
      star.style.setProperty('--fill', String(n <= stars ? 1 : known ? starFill(n, kisses, steps) : 0));
      return h(
        'div',
        { class: `star-row${n <= stars ? ' on' : ''}` },
        star,
        h('span', { class: 'shop-text' }, h('b', {}, known ? tr(info.title) : tr('Noch geheim')), ...(known ? gifts(save, n) : []).map((line) => h('span', { class: 'shop-shade-names' }, line))),
        h('span', { class: 'star-need', role: 'img', 'aria-label': tr('{n} Küsse', { n: steps[i] }) }, String(steps[i]), h('span', { html: kissSvg(true) })),
      );
    }),
  );
}

/** On the mirror: the newspaper writes about your salon. */
export const starPaper = (place: PlaceId, n: number, day: number, photo: Photo | undefined): HTMLElement => newspaper(day, tr(ladder(place).infos[n - 1].headline), photo?.img);

/** On the table: what is new now. */
export function starNews(place: PlaceId, n: number): HTMLElement {
  const info = ladder(place).infos[n - 1];
  const first: [string, string] = [`${tr(info.title)}.`, tr(info.text)];
  if (place !== 'salon') return newsCard(tr('Neu hier'), [first, [`${tr('Wettkampf:')} ${tr(contestsAt(place)[n - 1].title)}.`, tr('Am Abend, wenn alle fertig sind.')]]);
  const to = openedBy(n);
  return newsCard(tr('Neu in deinem Salon'), [
    first,
    [tr('Im Laden:'), tr(DECOR.find((d) => d.stars === n)!.name)],
    [tr('Alle zahlen {n} mehr.', { n: more() }), tr('Dafür sind sie schwieriger.')],
    ...(to ? [[`${tr('Neuer Ort: {name}', { name: tr(to) })}.`, tr('Dein Salon kann jetzt reisen.')] as [string, string]] : []),
  ]);
}
