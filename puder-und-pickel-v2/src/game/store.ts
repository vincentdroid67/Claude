// Where the phone keeps the save. The title page looks in here before the rest of the game is loaded.

export const SAVE_KEY = 'puder-und-pickel:v2';
/** Version 1 of the game: read once to carry its progress over, never written. */
export const OLD_SAVE_KEY = 'puder-und-pickel:v1';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The save as it lies there. One of version 1 counts as long as there is none of version 2. */
export const savedText = (store: KeyValueStore): string | null => store.getItem(SAVE_KEY) ?? store.getItem(OLD_SAVE_KEY);

// A save may be old, broken or made by hand: these take what fits and drop the rest.
export const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
export const flag = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
export const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
export const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function getStore(): KeyValueStore | null {
  try {
    const s = window.localStorage;
    // a save that is there counts, even if there is no room for anything new right now
    if (savedText(s)) return s;
    const probe = '__pp_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}
