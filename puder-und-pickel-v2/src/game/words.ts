// Small helpers for words.

import { language } from '../i18n';

/** Lenas, but Doris'. In English: Lena’s, Doris’s. */
export const genitive = (name: string): string => (language() === 'en' ? `${name}’s` : /[sxzß]$/.test(name) ? `${name}'` : `${name}s`);

/** Lets long German words break where you would write a hyphen: "Vorstellungs-gespräch". */
export const breakable = (s: string): string => s.replace(/([a-zäöüß]{4,})(feier|gespräch|premiere|treffen|verleihung|auftritt|shooting|konzert|markt|spiel|fest|tag|sprossen|foto|maske|himmel|ball|knochen|kundin|mädchen|augen|band|sehen|untergang|frau)/gi, '$1\u00AD$2');
