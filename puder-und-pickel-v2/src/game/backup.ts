// The whole save as a file: to keep it safe, or to carry it to another phone.

import { normalize, type SaveData } from './save';

const APP = 'puder-und-pickel';

/** Bigger than any real save (24 photos are about 3 MB). */
export const MAX_BACKUP_BYTES = 20_000_000;

const two = (n: number) => String(n).padStart(2, '0');

export function packSave(save: SaveData, now: Date): { name: string; text: string } {
  const date = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  return { name: `${APP}-tag-${save.day}-${date}.json`, text: JSON.stringify({ app: APP, saved: date, save }) };
}

/** Null when the file is not one of ours. */
export function unpackSave(text: string): SaveData | null {
  try {
    const raw = JSON.parse(text) as { app?: unknown; save?: unknown } | null;
    if (raw?.app !== APP || !raw.save || typeof raw.save !== 'object') return null;
    return normalize(raw.save);
  } catch {
    return null;
  }
}
