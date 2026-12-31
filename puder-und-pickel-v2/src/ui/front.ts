// The title page before the game is here. It needs almost nothing of the game, so it stands there at once.
// The salon in the mirror is still dark. When the game is ready, the light goes on.

import { frameLook, glance, type Glance } from '../game/glance';
import { getStore } from '../game/store';
import { setLanguage, tr } from '../i18n';
import { button, clear, h } from './dom';
import { buildFrame, nameFrame, paintFrame, type Frame } from './frame';
import { logo, titleTable, type TitleGoal } from './title';

export interface Front {
  frame: Frame;
  /** what the title page says */
  glance: Glance;
  /** The game is ready and answers the buttons from now on. First of all the one that was tapped too early. */
  handOver(go: (goal: TitleGoal) => void): void;
  /** The game did not come. */
  failed(): void;
}

/** Keeps the place of the stars, which come with the game. So the name does not move when they do. */
const signToCome = (): HTMLElement => h('p', { class: 'sign', style: { visibility: 'hidden' } }, h('span', { class: 'star' }));

export function openFront(root: HTMLElement): Front {
  const seen = glance(getStore());
  setLanguage(seen.lang);
  const frame = buildFrame();
  const { app, centerBox, hintBox, tableUi } = frame;
  nameFrame(frame);
  paintFrame(frame, frameLook(seen));
  app.dataset.phase = 'title';
  app.classList.add('dark');

  const say = (text: string) => {
    clear(hintBox);
    hintBox.append(h('p', { class: 'tape' }, text));
  };
  let wish: TitleGoal | null = null;
  let go = (goal: TitleGoal) => {
    wish = goal;
    say(tr('Einen Moment …'));
  };
  centerBox.append(logo(seen.served ? signToCome() : null));
  tableUi.append(titleTable(seen, (goal) => go(goal)));
  root.append(app);

  return {
    frame,
    glance: seen,
    handOver(answer) {
      go = answer;
      if (wish) answer(wish);
    },
    failed() {
      const again = () => location.reload();
      say(tr('Das Laden hat nicht geklappt. Hast du Internet?'));
      clear(tableUi);
      tableUi.append(h('div', { class: 'title-table' }, button(tr('Nochmal versuchen'), again, { class: 'btn primary big' })));
      window.addEventListener('online', again, { once: true });
    },
  };
}
