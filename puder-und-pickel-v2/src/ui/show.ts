// The big show: a pimple squeezed perfectly swells up, time nearly stands still, and then it bursts.

import type { Stage } from '../render/stage';
import type { PimpleKind } from '../game/customer';
import { SMALL_ROW, isSmall, untilShow } from '../game/perfect';
import { clear, h } from './dom';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { tr } from '../i18n';

/** So long it swells, and so long you watch what flies around, in seconds of your time. */
const [SWELLS, FLIES] = [1.35, 1.5];
/** The word stays that long, in milliseconds. */
const STAYS = 1700;

/** It swells up: time slows down. */
export function slowDown(stage: Stage): void {
  stage.slow.start(SWELLS + FLIES);
  sfx.sfxSwell(SWELLS);
  buzz([40, 420, 60, 380, 90, 240, 120]);
}

/** Now it goes off. Returns how long you watch, in milliseconds. */
export function burst(stage: Stage): number {
  if (!stage.slow.on) return 0;
  stage.slow.start(FLIES);
  sfx.sfxBurst();
  buzz([160, 50, 60, 90, 40]);
  return FLIES * 1000;
}

const drop = (full: boolean): string =>
  `<svg viewBox="0 0 24 30" aria-hidden="true" focusable="false"><path d="M12 2c5 8 9 12 9 17a9 9 0 0 1-18 0c0-5 4-9 9-17z" fill="${full ? '#E4D27E' : 'rgba(255,255,255,.55)'}" stroke="#2A1A24" stroke-width="2.4" stroke-linejoin="round"/>${full ? '<path d="M7.5 19a5 5 0 0 0 3 5" stroke="#FBF3CF" stroke-width="2.6" fill="none" stroke-linecap="round"/>' : ''}</svg>`;

/** One word on the glass. Below it, for the small ones: how many are missing for the next big show. */
export class Praise {
  private box = h('div', { class: 'praise-box', 'aria-live': 'polite' });
  private timer = 0;

  constructor(glass: HTMLElement) {
    glass.append(this.box);
  }

  /** row: perfect small ones in a row, with this one */
  show(kind: PimpleKind, row: number): void {
    const missing = untilShow(kind, row);
    const got = SMALL_ROW - missing;
    this.clear();
    this.box.append(h('p', { class: `perfect${missing ? '' : ' big'}` }, tr('Perfekt!')));
    if (isSmall(kind)) this.box.append(h('p', { class: 'perfect-row', role: 'img', 'aria-label': tr('{n} von {of}', { n: got, of: SMALL_ROW }), html: Array.from({ length: SMALL_ROW }, (_, i) => drop(i < got)).join('') }));
    this.timer = window.setTimeout(() => this.clear(), STAYS);
  }

  clear(): void {
    window.clearTimeout(this.timer);
    clear(this.box);
  }
}
