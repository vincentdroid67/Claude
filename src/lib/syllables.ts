// Spanish syllables for the coloured-syllables reading aid (spec.md "Silben farbig"). Pure function.
// Rules: one consonant goes to the next syllable (me-sa); two are split (ven-ta) unless they form
// pl, pr, bl, br, cl, cr, dr, fl, fr, gl, gr, tr (ha-blar); ch, ll, rr count as one consonant;
// weak vowels (i, u) form a diphthong with others (bue-no, ciu-dad) unless they carry an accent (dí-a);
// two strong vowels are split (po-e-ta).

type Unit = { text: string; vowel: boolean; strong: boolean };

const STRONG = "aeoáéóíú"; // í and ú with accent are strong: they split (pa-ís)
const WEAK = "iuü";
const CLUSTER_FIRST = "pbcfgkdt";

function units(word: string): Unit[] {
  const lower = word.toLowerCase();
  const out: Unit[] = [];
  for (let i = 0; i < word.length; i++) {
    const c = lower[i];
    const pair = lower.slice(i, i + 2);
    if (pair === "ch" || pair === "ll" || pair === "rr") {
      out.push({ text: word.slice(i, i + 2), vowel: false, strong: false });
      i++;
    } else if (STRONG.includes(c) || WEAK.includes(c)) {
      out.push({ text: word[i], vowel: true, strong: STRONG.includes(c) });
    } else if (c === "y") {
      // y before a vowel is a consonant (ma-yo), otherwise a weak vowel (hoy, muy)
      const next = lower[i + 1];
      const isVowel = !next || !(STRONG.includes(next) || WEAK.includes(next));
      out.push({ text: word[i], vowel: isVowel, strong: false });
    } else {
      out.push({ text: word[i], vowel: false, strong: false });
    }
  }
  return out;
}

/** Two vowels stay in one syllable unless both are strong (incl. accented í/ú). */
const joins = (a: Unit, b: Unit) => !(a.strong && b.strong);

/** Consonants between two vowel groups: how many go to the first syllable. */
function splitAt(consonants: Unit[]): number {
  const n = consonants.length;
  const cluster = (a: Unit, b: Unit) => {
    const x = a.text.toLowerCase();
    const y = b.text.toLowerCase();
    return CLUSTER_FIRST.includes(x) && (y === "r" || (y === "l" && x !== "d" && x !== "t"));
  };
  if (n <= 1) return 0;
  if (n === 2) return cluster(consonants[0], consonants[1]) ? 0 : 1;
  if (n === 3) return cluster(consonants[1], consonants[2]) ? 1 : 2;
  return 2;
}

function syllablesOfLetters(word: string): string[] {
  const u = units(word);
  // vowel groups (nuclei): start and end index in u
  const nuclei: [number, number][] = [];
  for (let i = 0; i < u.length; i++) {
    if (!u[i].vowel) continue;
    const last = nuclei.at(-1);
    if (last && last[1] === i - 1 && joins(u[i - 1], u[i]) && i - last[0] < 3) last[1] = i;
    else nuclei.push([i, i]);
  }
  if (nuclei.length <= 1) return [word];
  const cuts: number[] = []; // unit index where a new syllable starts
  for (let k = 0; k < nuclei.length - 1; k++) {
    const from = nuclei[k][1] + 1;
    const to = nuclei[k + 1][0];
    cuts.push(from + splitAt(u.slice(from, to)));
  }
  const out: string[] = [];
  let start = 0;
  for (const cut of [...cuts, u.length]) {
    out.push(u.slice(start, cut).map((x) => x.text).join(""));
    start = cut;
  }
  return out;
}

/**
 * The syllables of one Spanish word, letters as given: syllables("ventana") → ["ven", "ta", "na"].
 * Anything that is no letter (¿ ! - …) stays attached as it is.
 */
export function syllables(word: string): string[] {
  const parts = word.split(/([^\p{L}]+)/u).filter(Boolean);
  const out: string[] = [];
  let lead = ""; // ¡ ¿ before the first letters
  for (const part of parts) {
    if (/\p{L}/u.test(part)) {
      const s = syllablesOfLetters(part);
      s[0] = lead + s[0];
      lead = "";
      out.push(...s);
    } else if (out.length) out[out.length - 1] += part;
    else lead += part;
  }
  return lead ? [...out, lead] : out;
}
