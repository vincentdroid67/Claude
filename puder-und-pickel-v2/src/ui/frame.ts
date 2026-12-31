// The dressing table: the mirror with its bulbs, the glass with everything that can lie on it, and the table below.
// The title page builds it, and the game goes on with the same one. So nothing jumps when the game is ready.

import { lighten } from '../game/color';
import type { FrameLook } from '../game/glance';
import { language, tr } from '../i18n';
import { h } from './dom';
import { CREST, bulbGlow, bulbSvg, tableTop } from './frame-art';

/** So many bulbs are on each side of the mirror. */
const BULBS = { top: 6, left: 4, right: 4 };

export interface Frame {
  app: HTMLElement;
  /** the line above the mirror */
  top: HTMLElement;
  canvas: HTMLCanvasElement;
  /** everything that lies on the glass */
  glassUi: HTMLElement;
  centerBox: HTMLElement;
  noteBox: HTMLElement;
  bubbleBox: HTMLElement;
  gaugeBox: HTMLElement;
  hintBox: HTMLElement;
  toastBox: HTMLElement;
  tableEl: HTMLElement;
  tableUi: HTMLElement;
  sheet: HTMLElement;
  /** what the wall says when there is no room for the mirror */
  tooLow: HTMLElement;
}

export function buildFrame(): Frame {
  const canvas = h('canvas', { class: 'stage' });
  const centerBox = h('div', { class: 'center-box' });
  const noteBox = h('div', { class: 'note-box' });
  const bubbleBox = h('div', { class: 'bubble-box', 'aria-live': 'polite' });
  const gaugeBox = h('div', { class: 'gauge-box' });
  const hintBox = h('div', { class: 'hint-box', 'aria-live': 'polite' });
  const toastBox = h('div', { class: 'toast-box', 'aria-live': 'polite' });
  const glassUi = h('div', { class: 'glass-ui' }, centerBox, noteBox, bubbleBox, gaugeBox, hintBox, toastBox);
  const top = h('div', { class: 'topbar' });
  const tableUi = h('div', { class: 'table-ui' });
  const sheet = h('div', { class: 'sheet', hidden: true });
  const tooLow = h('span', {});

  const bulbs = (side: keyof typeof BULBS) => h('div', { class: `bulbs ${side}`, html: `<i>${bulbSvg()}</i>`.repeat(BULBS[side]) });
  const mirror = h('div', { class: 'mirror' }, bulbs('top'), bulbs('left'), bulbs('right'), h('span', { class: 'crest', html: CREST }), h('div', { class: 'glass' }, canvas, glassUi));
  const tableEl = h('div', { class: 'table' }, tableUi);
  const wallNote = h('div', { class: 'too-low' }, h('p', {}, h('span', { class: 'tape-strip', 'aria-hidden': 'true' }), tooLow));
  const app = h('div', { class: 'app' }, h('div', { class: 'wall' }, top, mirror), tableEl, wallNote, sheet);
  return { app, top, canvas, glassUi, centerBox, noteBox, bubbleBox, gaugeBox, hintBox, toastBox, tableEl, tableUi, sheet, tooLow };
}

/** Writes what is always there in the language of the player. */
export function nameFrame({ canvas, tooLow }: Frame): void {
  document.documentElement.lang = language();
  document.title = tr('Puder & Pickel 2');
  canvas.setAttribute('aria-label', tr('Spiegel'));
  tooLow.textContent = tr('Zu wenig Platz! Dreh dein Handy oder mach das Fenster größer.');
}

/** Wall, table and bulbs the way the player decorated them. */
export function paintFrame({ app, tableEl }: Frame, { wall, table, bulbs, gold, place }: FrameLook): void {
  const css = document.documentElement.style;
  css.setProperty('--wall', wall[0]);
  css.setProperty('--wall-d', wall[1]);
  css.setProperty('--room', wall[3]);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', wall[0]);
  const { color, image, size } = tableTop(table);
  Object.assign(tableEl.style, { backgroundColor: color, backgroundImage: image, backgroundSize: size });
  app.querySelectorAll<HTMLElement>('.bulbs i').forEach((el, i) => {
    const c = bulbs[i % bulbs.length];
    el.innerHTML = bulbSvg(lighten(c, 0.5));
    el.style.boxShadow = bulbGlow(c);
  });
  app.dataset.place = place;
  app.classList.toggle('gold', gold);
}
