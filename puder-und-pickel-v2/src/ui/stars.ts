// The stars of the salon: the sign with all five, what each of them brings, and the newspaper that writes about it.

import { DECOR } from '../data/decor';
import { STARS } from '../data/stars';
import { MAX_STARS, PAY_PER_STAR, STAR_KISSES, missingKisses, starFill } from '../game/stars';
import type { Photo } from '../game/save';
import { language, tr } from '../i18n';
import { kissSvg, starSvg } from './art';
import { button, h } from './dom';

function progress(stars: number, kisses: number): string {
  if (stars >= MAX_STARS) return tr('Alle 5 Sterne! Mehr gibt es nicht.');
  const n = missingKisses(stars + 1, kisses);
  return n ? tr('Noch {n} {n|Kuss|Küsse} bis Stern {star}.', { n, star: stars + 1 }) : tr('Stern {star} ist voll!', { star: stars + 1 });
}

/** Fills the stars on the sign. `stars`: how many you have celebrated, the next one fills with your kisses. */
export function fillSign(sign: HTMLElement, stars: number, kisses: number): void {
  sign.querySelectorAll<HTMLElement>('.star').forEach((el, i) => el.style.setProperty('--fill', String(i < stars ? 1 : i === stars ? starFill(i + 1, kisses) : 0)));
}

/** The enamel sign with five stars, like the one at a hotel. */
export function starSign(stars: number, kisses: number, tap?: () => void): HTMLElement {
  const row = Array.from({ length: MAX_STARS }, () => h('span', { class: 'star', html: starSvg() }));
  const label = `${tr('{n} von {of} Sternen', { n: stars, of: MAX_STARS })}. ${progress(stars, kisses)}`;
  const sign = tap ? button(row, tap, { class: 'sign', 'aria-label': label }) : h('p', { class: 'sign', role: 'img', 'aria-label': label }, ...row);
  fillSign(sign, stars, kisses);
  return sign;
}

/** So much more everybody pays now. The number and the sign stay on one line. */
const more = () => `${Math.round(PAY_PER_STAR * 100)}${language() === 'en' ? '' : '\u00a0'}%`;

/** What every star brings. What comes after the next one stays a secret. */
export function starSheet(stars: number, kisses: number): HTMLElement {
  return h(
    'div',
    { class: 'star-sheet' },
    h('p', { class: 'album-count' }, progress(stars, kisses)),
    h('p', { class: 'shop-note' }, tr('Küsse füllen die Sterne. Mit jedem Stern zahlen alle {n} mehr. Dafür werden sie schwieriger.', { n: more() })),
    ...STARS.map((info, i) => {
      const n = i + 1;
      const known = n <= stars + 1;
      const star = h('span', { class: 'star', html: starSvg() });
      star.style.setProperty('--fill', String(n <= stars ? 1 : known ? starFill(n, kisses) : 0));
      const big = DECOR.find((d) => d.stars === n)!;
      return h(
        'div',
        { class: `star-row${n <= stars ? ' on' : ''}` },
        star,
        h(
          'span',
          { class: 'shop-text' },
          h('b', {}, known ? tr(info.title) : tr('Noch geheim')),
          known ? h('span', { class: 'shop-shade-names' }, tr('Im Laden: {name}', { name: tr(big.name) })) : null,
        ),
        h('span', { class: 'star-need', role: 'img', 'aria-label': tr('{n} Küsse', { n: STAR_KISSES[i] }) }, String(STAR_KISSES[i]), h('span', { html: kissSvg(true) })),
      );
    }),
  );
}

/** On the mirror: the newspaper writes about your salon. */
export function starPaper(n: number, day: number, photo: Photo | undefined): HTMLElement {
  return h(
    'div',
    { class: 'paper-cut' },
    h('span', { class: 'tape-strip', 'aria-hidden': 'true' }),
    h(
      'article',
      { class: 'paper' },
      h('p', { class: 'paper-head' }, h('b', {}, tr('Pickel-Post')), h('span', {}, tr('Tag {n}', { n: day }))),
      h('h2', { class: 'paper-title' }, tr(STARS[n - 1].headline)),
      h('div', { class: 'paper-body' }, photo ? h('span', { class: 'paper-photo' }, h('img', { src: photo.img, alt: '' })) : null, h('span', { class: 'paper-lines', 'aria-hidden': 'true' })),
    ),
  );
}

/** On the table: what is new in the salon now. */
export function starNews(n: number): HTMLElement {
  const info = STARS[n - 1];
  const line = (bold: string, text: string) => h('p', {}, h('b', {}, bold), ' ', text);
  return h(
    'div',
    { class: 'quests star-news' },
    h('p', { class: 'quests-head' }, h('span', {}, tr('Neu in deinem Salon'))),
    line(`${tr(info.title)}.`, tr(info.text)),
    line(tr('Im Laden:'), tr(DECOR.find((d) => d.stars === n)!.name)),
    line(tr('Alle zahlen {n} mehr.', { n: more() }), tr('Dafür sind sie schwieriger.')),
  );
}
