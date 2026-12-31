// The switches in the settings: music, sounds, vibration.

import { setSoundEnabled, sfxClick } from '../audio';
import type { SaveData } from '../game/save';
import { buzz, setVibrationEnabled } from '../haptics';
import { tr, type Text } from '../i18n';
import { setMusicEnabled } from '../music/player';
import { button, h } from './dom';

type Settings = SaveData['settings'];

/** `proof`: what you hear or feel at once when it goes on. The music needs none, it just starts. */
const SWITCHES: { id: 'music' | 'sound' | 'vibration'; label: Text; proof?: () => void }[] = [
  { id: 'music', label: 'Musik' },
  { id: 'sound', label: 'Geräusche', proof: sfxClick },
  { id: 'vibration', label: 'Vibration', proof: () => buzz(30) },
];

/** Does what the settings say. */
export function obeySwitches({ music, sound, vibration }: Settings): void {
  setMusicEnabled(music);
  setSoundEnabled(sound);
  setVibrationEnabled(vibration);
}

export function switchRows(settings: Settings, change: (now: Settings) => void): HTMLElement[] {
  let now = settings;
  return SWITCHES.map(({ id, label, proof }) => {
    const knob = h('span', { class: 'switch', 'aria-hidden': 'true' });
    const row = button([h('span', {}, tr(label)), knob], () => {
      now = { ...now, [id]: !now[id] };
      show();
      obeySwitches(now);
      proof?.();
      change(now);
    }, { class: 'setting', role: 'switch' });
    const show = () => {
      knob.classList.toggle('on', now[id]);
      row.setAttribute('aria-checked', String(now[id]));
    };
    show();
    return row;
  });
}
