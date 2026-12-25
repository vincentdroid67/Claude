// The "Pickel-Post": a cutting from the newspaper on the mirror, and on the table what it means for you.

import { tr } from '../i18n';
import { h } from './dom';

/** Without a picture there are only lines of text. */
export function newspaper(day: number, headline: string, img?: string): HTMLElement {
  return h(
    'div',
    { class: 'paper-cut' },
    h('span', { class: 'tape-strip', 'aria-hidden': 'true' }),
    h(
      'article',
      { class: 'paper' },
      h('p', { class: 'paper-head' }, h('b', {}, tr('Pickel-Post')), h('span', {}, tr('Tag {n}', { n: day }))),
      h('h2', { class: 'paper-title' }, headline),
      h('div', { class: 'paper-body' }, img ? h('span', { class: 'paper-photo' }, h('img', { src: img, alt: '' })) : null, h('span', { class: 'paper-lines', 'aria-hidden': 'true' })),
    ),
  );
}

/** Every line begins with a few bold words. */
export function newsCard(title: string, lines: readonly (readonly [bold: string, text: string])[]): HTMLElement {
  return h('div', { class: 'quests star-news' }, h('p', { class: 'quests-head' }, h('span', {}, title)), ...lines.map(([bold, text]) => h('p', {}, h('b', {}, bold), ' ', text)));
}
