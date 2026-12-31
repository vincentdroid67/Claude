// Two languages. German stands in the code, in the data and in every save. English is looked up only when
// something is shown: so you can switch at any time, and the titles of old photos change along.
// The English texts are a file of their own. Until it is here only the title page speaks English.

import type { EN } from './data/en';
import { EN_TITLE } from './data/en-title';

export type Lang = 'de' | 'en';

/** A German text that also exists in English. The compiler finds the ones that do not. */
export type Text = keyof typeof EN;

/** For a new game: the first language of the phone that we speak. If there is none: English. */
export const phoneLanguage = (wanted: readonly string[] = globalThis.navigator?.languages ?? []): Lang =>
  wanted.map((l) => l.slice(0, 2).toLowerCase()).find((l): l is Lang => l === 'de' || l === 'en') ?? 'en';

type Values = Record<string, string | number>;

let lang: Lang = 'de';
let english: Readonly<Record<string, string>> = EN_TITLE;

export const language = (): Lang => lang;
export const setLanguage = (l: Lang): void => {
  lang = l;
};

/** Fetches every text in this language. German is always here. */
export async function loadTexts(l: Lang): Promise<void> {
  if (l === 'en' && english === EN_TITLE) english = (await import('./data/en')).EN;
}

/**
 * What the player reads. "{n}" is filled in, "{n|pimple|pimples}" is the word for one or for many.
 * A note after "#" only tells two meanings of a German word apart.
 */
export const tr = (text: Text, values?: Values): string => trAny(text, values);

/** The same for the titles and wishes of customers and photos: in a save they are plain strings. */
export function trAny(text: string, values: Values = {}): string {
  const found = lang === 'en' && Object.hasOwn(english, text) ? english[text] : text;
  return found
    .replace(/#.*$/, '')
    .replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, key: string, one?: string, many?: string) => String(one === undefined ? values[key] : values[key] === 1 ? one : many));
}
