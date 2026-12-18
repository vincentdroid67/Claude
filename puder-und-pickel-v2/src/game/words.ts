// Small helpers for German text.

/** Lenas, but Doris' */
export const genitive = (name: string): string => (/[sxzß]$/.test(name) ? `${name}'` : `${name}s`);
