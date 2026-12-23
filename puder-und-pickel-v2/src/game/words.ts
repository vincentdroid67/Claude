// Small helpers for German text.

/** Lenas, but Doris' */
export const genitive = (name: string): string => (/[sxzß]$/.test(name) ? `${name}'` : `${name}s`);

/** Lets long words break where you would write a hyphen: "Vorstellungs-gespräch". */
export const breakable = (s: string): string => s.replace(/([a-zäöüß]{4,})(feier|gespräch|premiere|treffen|verleihung|auftritt|shooting|konzert|markt|spiel|fest|tag|sprossen|foto|maske|himmel|ball|knochen|kundin|mädchen|augen|band|sehen)/gi, '$1\u00AD$2');
