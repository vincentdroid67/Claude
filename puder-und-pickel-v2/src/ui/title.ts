// What stands on the title page: the name of the game, written on the mirror in lipstick, and the buttons on the table.

import type { Glance } from '../game/glance';
import { tr } from '../i18n';
import { button, h, reducedMotion } from './dom';

/** Where a button of the title page leads. */
export type TitleGoal = 'book' | 'squeeze' | 'faces' | 'shop' | 'album' | 'settings';

/** `sign`: the stars of the salon, below the name. */
export const logo = (sign: HTMLElement | null): HTMLElement =>
  h(
    'div',
    { class: `logo${reducedMotion() ? '' : ' write'}` },
    h('h1', { class: 'logo-text' }, h('span', {}, tr('Puder')), h('span', { class: 'amp' }, '&'), h('span', {}, tr('Pickel'))),
    h('p', { class: 'logo-sub' }, tr('Salon für harte Fälle')),
    sign,
  );

/** The stars come with the game. They take the place that was kept for them, and appear together with the name. */
export function hangSign(place: Element | null, sign: HTMLElement): void {
  const at = place?.getAnimations()[0]?.currentTime ?? null;
  place?.replaceWith(sign);
  if (at !== null) sign.getAnimations().forEach((a) => (a.currentTime = at));
}

export function titleTable({ fresh, night, day }: Pick<Glance, 'fresh' | 'night' | 'day'>, go: (goal: TitleGoal) => void): HTMLElement {
  return h(
    'div',
    { class: 'title-table' },
    button(fresh ? tr('Salon öffnen') : tr(night ? 'Weiter mit Nacht {n}' : 'Weiter mit Tag {n}', { n: day }), () => go('book'), { class: 'btn primary big' }),
    h('div', { class: 'row' }, button(tr('Nur ausdrücken'), () => go('squeeze'), { class: 'btn' }), button(tr('Frei schminken'), () => go('faces'), { class: 'btn' })),
    h('div', { class: 'row' }, button(tr('Laden'), () => go('shop'), { class: 'btn' }), button(tr('Album'), () => go('album'), { class: 'btn' }), button(tr('Einstellungen'), () => go('settings'), { class: 'btn' })),
  );
}
