// The table while you build a face: tabs, three rows of choices, buttons. The mirror shows the result at once.

import { FACE_GROUPS, MAX_NAME, randomParts, type FaceDesign, type FaceOption, type FacePart } from '../game/faces';
import { isBrowType } from '../data/brows';
import { browArt } from './art';
import { button, clear, h, reveal } from './dom';
import * as sfx from '../audio';
import { tr } from '../i18n';

/** The note on the mirror with the name. At the top, so the keyboard never covers it. */
export function nameNote(face: FaceDesign): HTMLElement {
  const input = h('input', { type: 'text', maxlength: MAX_NAME, value: face.name, placeholder: tr('Name?'), 'aria-label': tr('Name'), autocomplete: 'off', enterkeyhint: 'done' });
  input.addEventListener('input', () => (face.name = input.value.trim()));
  input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
  return h('label', { class: 'order name-note' }, h('span', { class: 'tape-strip', 'aria-hidden': 'true' }), input);
}

/** Changes `face` in place and tells you about it. */
export function builderTable(face: FaceDesign, on: { change: () => void; asks: () => void; cancel: () => void; done: () => void }): HTMLElement {
  let group = FACE_GROUPS[0];
  let changed = false;
  const table = h('div', { class: 'builder-table' });

  const touch = () => {
    sfx.sfxClick();
    changed = true;
    on.change();
    render();
  };

  const option = (part: FacePart, o: FaceOption) => {
    const chosen = face.parts[part.id] === o.id;
    const brow = part.id === 'brauen' && isBrowType(o.id) ? o.id : null;
    const label = o.color
      ? h('span', { class: 'swatch', style: { background: o.color } })
      : brow
        ? [h('span', { class: 'swatch brow', html: browArt(brow) }), h('span', { class: 'shade-name' }, tr(o.name))]
        : h('span', { class: 'shade-name' }, tr(o.name));
    return button(
      label,
      () => {
        face.parts[part.id] = o.id;
        touch();
      },
      { class: `shade${o.color ? ' dot-only' : brow ? '' : ' word'}${chosen ? ' on' : ''}`, 'aria-pressed': String(chosen), 'aria-label': `${tr(part.name)}: ${tr(o.name)}` },
    );
  };

  const cancel = button(
    tr('Abbrechen'),
    () => {
      sfx.sfxClick();
      // one tap too many must not throw the face away
      if (changed && !cancel.dataset.armed) {
        cancel.dataset.armed = '1';
        cancel.textContent = tr('Wirklich weg?');
        cancel.classList.add('danger');
        on.asks();
      } else on.cancel();
    },
    { class: 'btn' },
  );
  const chance = button(
    tr('Zufall'),
    () => {
      face.parts = randomParts(Math.random);
      touch();
    },
    { class: 'btn' },
  );
  const buttons = h('div', { class: 'row' }, cancel, chance, button(tr('Fertig'), on.done, { class: 'btn primary' }));

  const render = () => {
    const scroll = new Map([...table.querySelectorAll<HTMLElement>('.shades')].map((el) => [el.dataset.part, el.scrollLeft]));
    clear(table);
    table.append(
      h(
        'div',
        { class: 'tabs', role: 'tablist' },
        ...FACE_GROUPS.map((g) =>
          button(
            tr(g.name),
            () => {
              sfx.sfxClick();
              group = g;
              render();
            },
            { class: `tab${g === group ? ' on' : ''}`, role: 'tab', 'aria-selected': String(g === group) },
          ),
        ),
      ),
      h(
        'div',
        { class: 'parts' },
        ...group.parts
          .filter((p) => !p.when || p.when(face.parts))
          .map((p) => h('div', { class: 'part' }, h('span', { class: 'part-name' }, tr(p.name)), h('div', { class: 'shades', 'data-part': p.id }, ...p.options.map((o) => option(p, o))))),
      ),
      buttons,
    );
    for (const row of table.querySelectorAll<HTMLElement>('.shades')) {
      row.scrollLeft = scroll.get(row.dataset.part) ?? 0;
      reveal(row.querySelector<HTMLElement>('.on'));
    }
  };
  render();
  return table;
}
