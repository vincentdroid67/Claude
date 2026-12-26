// On the road: a postcard for each place, the signpost above the newspaper, and the salon on wheels that drives past.

import { AWAY, placeById, type AwayId, type Place, type PlaceId } from '../data/places';
import { isOpen } from '../game/places';
import type { SaveData } from '../game/save';
import { viewOn } from '../game/season';
import { tr } from '../i18n';
import { Surf, drawShore } from '../render/beach';
import { STREET_END, drawStreet } from '../render/window';
import { sfxDrive } from '../audio';
import { button, h, reducedMotion, wait } from './dom';
import { starSign } from './stars';

const VIEWS: Record<AwayId, (ctx: CanvasRenderingContext2D, w: number, h: number) => void> = {
  strand: (ctx, w, h) => {
    drawShore(ctx, w, h);
    new Surf(w, h, false).draw(ctx);
  },
};

/** What a place looks like, as a photo. At home: the street in front of the salon. */
export function placePicture(id: PlaceId, w = 420, h = 250): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  if (id === 'salon') drawStreet(ctx, w, h / STREET_END, viewOn(new Date()));
  else VIEWS[id](ctx, w, h);
  return c.toDataURL('image/jpeg', 0.85);
}

/** Boards on a post, above the newspaper. */
export const signpost = (place: Place): HTMLElement => h('p', { class: 'signpost' }, h('span', {}, tr(place.name)));

function postcard(id: PlaceId, save: SaveData, ready: boolean, go: (to: PlaceId) => void): HTMLElement {
  const place = placeById(id);
  const open = isOpen(save, id);
  const here = save.place === id;
  const name = tr(place?.name ?? 'Zu Hause');
  return h(
    'article',
    { class: `postcard${here ? ' here' : ''}${open ? '' : ' locked'}` },
    h('div', { class: 'postcard-front' }, h('img', { src: placePicture(id), alt: '', width: 420, height: 250 }), h('h3', {}, name)),
    h(
      'div',
      { class: 'postcard-back' },
      h('p', {}, tr(place?.text ?? 'Dein Salon in der Stadt.')),
      open ? starSign({ ...save, place: id }) : null,
      here
        ? h('p', { class: 'postcard-note' }, tr('Hier bist du gerade.'))
        : open
          ? button(tr('Hinfahren'), () => go(id), { class: 'btn primary', disabled: !ready, 'aria-label': tr('Hinfahren: {name}', { name }) })
          : h('p', { class: 'postcard-note' }, tr(place!.need)),
    ),
  );
}

/** All places. `ready`: nobody is waiting, so the salon can leave now. */
export function travelSheet(save: SaveData, ready: boolean, go: (to: PlaceId) => void): HTMLElement {
  const evening = save.today.length > 0;
  return h(
    'div',
    { class: 'travel' },
    h('p', { class: 'shop-note' }, tr(!ready ? 'Erst sind alle Kundinnen dran. Dann kannst du reisen.' : evening ? 'Dein Salon fährt über Nacht. Morgen früh bist du da.' : 'Dein Salon fährt mit. Zurück geht es immer.')),
    ...(['salon', ...AWAY.map((p) => p.id)] as PlaceId[]).map((id) => postcard(id, save, ready, go)),
  );
}

const WHEEL = (x: number) =>
  `<g class="wheel" style="transform-origin:${x}px 82px"><circle cx="${x}" cy="82" r="13" fill="#2A1A24"/><circle cx="${x}" cy="82" r="6.500" fill="#E9C46A"/><path d="M${x} 71v22M${x - 11} 82h22" stroke="#6E4A1E" stroke-width="2"/></g>`;

/** A pink van with the golden mirror on its roof. It drives to the right. */
const VAN = `<svg viewBox="0 0 176 100" aria-hidden="true" focusable="false">
  <ellipse cx="88" cy="95" rx="80" ry="4" fill="rgba(40,20,20,.28)"/>
  <g transform="rotate(-3 70 20)"><rect x="42" y="4" width="54" height="20" rx="10" fill="#C99438" stroke="#7A5418" stroke-width="2"/><rect x="48" y="8" width="42" height="12" rx="6" fill="#CFEAF2"/><path d="M56 19l8-10M68 19l8-10" stroke="#fff" stroke-width="2.500"/></g>
  <rect x="102" y="9" width="26" height="15" rx="2.500" fill="#8A5A34" stroke="#4E3018" stroke-width="2"/><path d="M110 9V5h10v4" fill="none" stroke="#4E3018" stroke-width="2.500"/>
  <path d="M8 80V38c0-9 6-15 15-15h104c15 0 26 9 32 23l8 8c3 2 4 5 4 9v17z" fill="#D9487A" stroke="#8E1B48" stroke-width="2.500" stroke-linejoin="round"/>
  <path d="M9 62h161v17H9z" fill="#FBEFE0"/><path d="M9 62h161" stroke="#8E1B48" stroke-width="2"/>
  <path d="M130 31h1c10 0 17 6 21 17h-22z" fill="#CFEAF2" stroke="#8E1B48" stroke-width="2.500" stroke-linejoin="round"/>
  <rect x="24" y="37" width="62" height="19" rx="2" fill="#CFEAF2" stroke="#8E1B48" stroke-width="2.500"/>
  <path d="M20 29h70l5 12H15z" fill="#fff" stroke="#8E1B48" stroke-width="2" stroke-linejoin="round"/><path d="M20 29h10l-3 12H15zM41 29h11v12H40zM63 29h10l4 12H64z" fill="#C2182F"/>
  <rect x="100" y="36" width="20" height="43" rx="2.500" fill="none" stroke="#8E1B48" stroke-width="2"/><circle cx="105" cy="59" r="1.800" fill="#8E1B48"/>
  <circle cx="165" cy="68" r="4.500" fill="#FFE59A" stroke="#8E1B48" stroke-width="2"/>
  <path d="M8 76H1" stroke="#6F6A70" stroke-width="5" stroke-linecap="round"/>
  ${WHEEL(40)}${WHEEL(138)}
</svg>`;

/** So long the van needs from one side to the other. In the middle its dust hides everything. */
const DRIVE_MS = 1900;

/** The salon drives past. `arrive` changes what is behind it. */
export async function drive(box: HTMLElement, arrive: () => void): Promise<void> {
  if (reducedMotion()) return arrive();
  const trip = h('div', { class: 'trip', 'aria-hidden': 'true' }, h('span', { class: 'dust' }), h('span', { class: 'van', html: VAN }));
  trip.style.setProperty('--drive', `${DRIVE_MS}ms`);
  box.append(trip);
  sfxDrive();
  await wait(DRIVE_MS / 2);
  arrive();
  await wait(DRIVE_MS / 2);
  trip.remove();
}
