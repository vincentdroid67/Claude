// The advent calendar: the front of the salon as a paper house. Every door you open turns on a light.

import { GIFTS, type Gift } from '../game/season';
import { productById } from '../data/catalog';
import { decorById } from '../data/decor';
import { decorArt, kissSvg, productArt } from './art';
import { button, euro, h } from './dom';
import { tr } from '../i18n';

/** Row by row. 24 is the front door and takes two rows. */
const ORDER = [7, 18, 3, 12, 21, 14, 1, 22, 9, 16, 5, 20, 11, 2, 17, 10, 15, 24, 6, 13, 19, 8, 23, 4];

/** Snow lies on it and hangs over the edge. */
const EDGE = 'q-14.0 18 -28.0 0q-10.0 8 -20.0 0q-15.0 22 -30.0 0q-12.0 10 -24.0 0q-17.0 20 -34.0 0q-11.0 8 -22.0 0q-15.0 24 -30.0 0q-13.0 10 -26.0 0q-16.0 18 -32.0 0q-11.0 8 -22.0 0q-14.0 20 -28.0 0q-13.0 10 -26.0 0q-15.0 18 -30.0 0';
const ROOF = `<svg viewBox="0 0 360 96" aria-hidden="true" focusable="false">
  <rect x="264" y="12" width="26" height="40" fill="#8E4A3C"/><path d="M264 20h26M264 28h26M273 12v8M281 20v8" stroke="#6F362B" stroke-width="1.5"/>
  <path d="M259 14q3-10 18-10t18 10q-18 4-36 0z" fill="#F4F8FD"/>
  <path d="M4 80L64 28h232l60 52${EDGE}z" fill="#B9C9E2" transform="translate(0 4)"/>
  <path d="M4 80L64 28h232l60 52${EDGE}z" fill="#F4F8FD"/>
  <circle cx="180" cy="55" r="17" fill="#8C6420"/><circle cx="180" cy="55" r="14" fill="#FFE2A0"/>
</svg>`;

/** The small calendar that hangs on the mirror. */
export function calendarTag(today: number, waiting: number, open: () => void): HTMLElement {
  const label = waiting ? tr('Adventskalender: {n} Türchen {n|wartet|warten}', { n: waiting }) : tr('Adventskalender');
  return button(
    [
      h('span', { class: 'tape-strip', 'aria-hidden': 'true' }),
      h('span', {
        class: 'tag-house',
        html: `<svg viewBox="0 0 76 84" aria-hidden="true" focusable="false">
          <rect x="9" y="30" width="58" height="51" fill="#E8C4B6"/>
          <path d="M2 34L22 10h32l20 24z" fill="#C9D7EC"/><path d="M2 32L22 7h32l20 25q-5 6-11 1t-12 2-13-1-13 2-13-2-10-1z" fill="#F4F8FD"/>
          <rect x="21" y="42" width="34" height="32" rx="1.500" fill="${waiting ? '#FFE2A0' : '#7A4B3E'}"/>
          <rect x="24" y="44" width="28" height="28" fill="#2F5F59"/>
          <text x="38" y="65" text-anchor="middle" fill="#FFF4E2">${today}</text>
        </svg>`,
      }),
    ],
    open,
    { class: `advent-tag${waiting ? ' ready' : ''}`, 'aria-label': label },
  );
}

function giftPicture(gift: Gift): HTMLElement {
  if (!gift.item) return h('span', { class: 'gift money' }, euro(gift.money));
  const decor = decorById(gift.item);
  if (decor) return h('span', { class: 'gift', html: decorArt(decor) });
  const p = productById(gift.item);
  return h('span', { class: 'gift', html: productArt(p.drawing, p.shades.map((s) => s.hex)) });
}

const giftName = (item: string): string => tr(decorById(item)?.name ?? productById(item).name);

function giftText(gift: Gift, got: 'item' | 'money'): string {
  const price = euro(gift.money);
  if (!gift.item) return tr('{price} für dich.', { price });
  const name = giftName(gift.item);
  if (got === 'money') return tr('{name} hast du schon. Dafür gibt es {price}.', { name, price });
  return tr(decorById(gift.item) ? '{name}! Ist schon im Salon.' : '{name}! Liegt jetzt bei deinem Make-up.', { name });
}

/** `open` gives you what was behind the door, or null when it stays shut. */
export function calendar(today: number, opened: readonly number[], open: (door: number) => { gift: Gift; got: 'item' | 'money' } | null): HTMLElement {
  const isOpen = new Set(opened);
  const note = h('p', { class: 'advent-note', role: 'status' });
  const idle = () => tr(isOpen.size >= today ? (today < 24 ? 'Morgen geht das nächste Türchen auf.' : 'Alle Türchen sind offen. Frohe Weihnachten!') : 'Brennt Licht? Dann mach das Türchen auf.');

  const doors = ORDER.map((n) => {
    const gift = GIFTS[n - 1];
    const label = () => tr(isOpen.has(n) ? 'Türchen {n}: offen' : n <= today ? 'Türchen {n}: du kannst es aufmachen' : 'Türchen {n}: noch zu', { n });
    const el: HTMLButtonElement = button(
      [giftPicture(gift), h('span', { class: 'flap' }, String(n))],
      () => {
        if (isOpen.has(n)) note.textContent = tr('Türchen {n}: {gift}', { n, gift: gift.item ? giftName(gift.item) : euro(gift.money) });
        else if (n > today) {
          note.textContent = tr('Türchen {n} geht erst am {n}. Dezember auf.', { n });
          el.classList.remove('stuck');
          void el.offsetWidth; // start the wobble again
          el.classList.add('stuck');
        } else {
          const res = open(n);
          if (!res) return;
          isOpen.add(n);
          el.classList.replace('ready', 'open');
          el.setAttribute('aria-label', label());
          note.textContent = tr('Türchen {n}: {gift}', { n, gift: giftText(res.gift, res.got) });
        }
      },
      { class: `door${isOpen.has(n) ? ' open' : n <= today ? ' ready' : ''}`, 'aria-label': label() },
    );
    if (n === 24) el.classList.add('front-door');
    return el;
  });
  note.textContent = idle();
  return h(
    'div',
    { class: 'advent' },
    h('div', { class: 'advent-street' }, h('span', { class: 'advent-roof', html: ROOF }, h('span', { class: 'advent-sign', html: kissSvg(true) })), h('div', { class: 'advent-front' }, ...doors)),
    note,
  );
}
