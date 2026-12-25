// Automatic conjugation (spec.md "Konjugationsmodus"). Pure functions, no database.
// Regular endings + spelling rules + stem changes + a table of common irregular verbs.
// A verb that is irregular but in none of the lists comes out regular: the user can correct it in the editor.

import type { Person, Tense } from "./types";

/** yo, tú, él, nosotros, vosotros, ellos */
type Forms = readonly [string, string, string, string, string, string];
type Group = "ar" | "er" | "ir";

const PERSON_ORDER: Person[] = ["yo", "tu", "el", "nosotros", "vosotros", "ellos"];

const ENDINGS: Record<"presente" | "indefinido" | "imperfecto", Record<Group, Forms>> = {
  presente: {
    ar: ["o", "as", "a", "amos", "áis", "an"],
    er: ["o", "es", "e", "emos", "éis", "en"],
    ir: ["o", "es", "e", "imos", "ís", "en"],
  },
  indefinido: {
    ar: ["é", "aste", "ó", "amos", "asteis", "aron"],
    er: ["í", "iste", "ió", "imos", "isteis", "ieron"],
    ir: ["í", "iste", "ió", "imos", "isteis", "ieron"],
  },
  imperfecto: {
    ar: ["aba", "abas", "aba", "ábamos", "abais", "aban"],
    er: ["ía", "ías", "ía", "íamos", "íais", "ían"],
    ir: ["ía", "ías", "ía", "íamos", "íais", "ían"],
  },
};
const FUTURO: Forms = ["é", "ás", "á", "emos", "éis", "án"];
const HABER: Forms = ["he", "has", "ha", "hemos", "habéis", "han"];
const REFLEXIVE: Forms = ["me", "te", "se", "nos", "os", "se"];
const INDIRECT: Forms = ["me", "te", "le", "nos", "os", "les"];
/** The persons whose stem changes in the present (not nosotros, vosotros). */
const STRESSED = [0, 1, 2, 5];

/** Indefinido with a strong stem: tuve, tuviste, tuvo … (j-stems: dijeron, not dijieron). */
const strong = (stem: string, j = false): Forms => [
  `${stem}e`,
  `${stem}iste`,
  `${stem}o`,
  `${stem}imos`,
  `${stem}isteis`,
  `${stem}${j ? "eron" : "ieron"}`,
];

interface Irregular {
  presente?: Forms;
  indefinido?: Forms;
  imperfecto?: Forms;
  futuro?: string; // stem: tendr- → tendré
  participio?: string;
}

const IRREGULAR: Record<string, Irregular> = {
  ser: {
    presente: ["soy", "eres", "es", "somos", "sois", "son"],
    indefinido: ["fui", "fuiste", "fue", "fuimos", "fuisteis", "fueron"],
    imperfecto: ["era", "eras", "era", "éramos", "erais", "eran"],
  },
  ir: {
    presente: ["voy", "vas", "va", "vamos", "vais", "van"],
    indefinido: ["fui", "fuiste", "fue", "fuimos", "fuisteis", "fueron"],
    imperfecto: ["iba", "ibas", "iba", "íbamos", "ibais", "iban"],
  },
  estar: { presente: ["estoy", "estás", "está", "estamos", "estáis", "están"], indefinido: strong("estuv") },
  tener: { presente: ["tengo", "tienes", "tiene", "tenemos", "tenéis", "tienen"], indefinido: strong("tuv"), futuro: "tendr" },
  venir: { presente: ["vengo", "vienes", "viene", "venimos", "venís", "vienen"], indefinido: strong("vin"), futuro: "vendr" },
  hacer: {
    presente: ["hago", "haces", "hace", "hacemos", "hacéis", "hacen"],
    indefinido: ["hice", "hiciste", "hizo", "hicimos", "hicisteis", "hicieron"],
    futuro: "har",
    participio: "hecho",
  },
  poner: { presente: ["pongo", "pones", "pone", "ponemos", "ponéis", "ponen"], indefinido: strong("pus"), futuro: "pondr", participio: "puesto" },
  decir: { presente: ["digo", "dices", "dice", "decimos", "decís", "dicen"], indefinido: strong("dij", true), futuro: "dir", participio: "dicho" },
  poder: { presente: ["puedo", "puedes", "puede", "podemos", "podéis", "pueden"], indefinido: strong("pud"), futuro: "podr" },
  querer: { presente: ["quiero", "quieres", "quiere", "queremos", "queréis", "quieren"], indefinido: strong("quis"), futuro: "querr" },
  saber: { presente: ["sé", "sabes", "sabe", "sabemos", "sabéis", "saben"], indefinido: strong("sup"), futuro: "sabr" },
  salir: { presente: ["salgo", "sales", "sale", "salimos", "salís", "salen"], futuro: "saldr" },
  dar: { presente: ["doy", "das", "da", "damos", "dais", "dan"], indefinido: ["di", "diste", "dio", "dimos", "disteis", "dieron"] },
  ver: {
    presente: ["veo", "ves", "ve", "vemos", "veis", "ven"],
    indefinido: ["vi", "viste", "vio", "vimos", "visteis", "vieron"],
    imperfecto: ["veía", "veías", "veía", "veíamos", "veíais", "veían"],
    participio: "visto",
  },
  haber: { presente: HABER, indefinido: strong("hub"), futuro: "habr" },
  traer: { presente: ["traigo", "traes", "trae", "traemos", "traéis", "traen"], indefinido: strong("traj", true) },
  caer: { presente: ["caigo", "caes", "cae", "caemos", "caéis", "caen"] },
  oír: { presente: ["oigo", "oyes", "oye", "oímos", "oís", "oyen"] },
  andar: { indefinido: strong("anduv") },
  caber: { presente: ["quepo", "cabes", "cabe", "cabemos", "cabéis", "caben"], indefinido: strong("cup"), futuro: "cabr" },
  valer: { presente: ["valgo", "vales", "vale", "valemos", "valéis", "valen"], futuro: "valdr" },
  reír: {
    presente: ["río", "ríes", "ríe", "reímos", "reís", "ríen"],
    indefinido: ["reí", "reíste", "rio", "reímos", "reísteis", "rieron"],
  },
  sonreír: {
    presente: ["sonrío", "sonríes", "sonríe", "sonreímos", "sonreís", "sonríen"],
    indefinido: ["sonreí", "sonreíste", "sonrió", "sonreímos", "sonreísteis", "sonrieron"], // sonrió has two syllables: accent
  },
  huir: {
    // one-syllable forms are written without accent (RAE 2010): huis, hui
    presente: ["huyo", "huyes", "huye", "huimos", "huis", "huyen"],
    indefinido: ["hui", "huiste", "huyó", "huimos", "huisteis", "huyeron"],
  },
  freír: {
    presente: ["frío", "fríes", "fríe", "freímos", "freís", "fríen"],
    indefinido: ["freí", "freíste", "frio", "freímos", "freísteis", "frieron"],
    participio: "frito",
  },
  oler: { presente: ["huelo", "hueles", "huele", "olemos", "oléis", "huelen"] },
  cocer: { presente: ["cuezo", "cueces", "cuece", "cocemos", "cocéis", "cuecen"] },
  satisfacer: {
    presente: ["satisfago", "satisfaces", "satisface", "satisfacemos", "satisfacéis", "satisfacen"],
    indefinido: ["satisfice", "satisficiste", "satisfizo", "satisficimos", "satisficisteis", "satisficieron"],
    futuro: "satisfar",
    participio: "satisfecho",
  },
  reunir: { presente: ["reúno", "reúnes", "reúne", "reunimos", "reunís", "reúnen"] },
  prohibir: { presente: ["prohíbo", "prohíbes", "prohíbe", "prohibimos", "prohibís", "prohíben"] },
};

/** Verbs built on an irregular verb conjugate like it: mantener → mantengo, proponer → propuse. */
const COMPOUND_BASES = ["tener", "poner", "hacer", "venir", "traer", "salir", "caer", "reír"];

const E_IE = new Set([
  "pensar", "cerrar", "comenzar", "empezar", "despertar", "sentar", "recomendar", "nevar", "calentar", "confesar",
  "acertar", "sembrar", "temblar", "enterrar", "quebrar",
  "gobernar", "atravesar", "apretar", "negar", "regar", "fregar", "tropezar", "merendar", "encerrar", "manifestar",
  "entender", "perder", "defender", "encender", "atender", "tender", "extender", "ascender", "descender",
  "sentir", "preferir", "mentir", "divertir", "convertir", "sugerir", "advertir", "herir", "hervir", "consentir",
  "requerir", "invertir", "referir", "arrepentir", "presentir", "digerir",
]);
const O_UE = new Set([
  "contar", "costar", "encontrar", "mostrar", "probar", "recordar", "acordar", "soñar", "volar", "acostar", "almorzar",
  "colgar", "rogar", "sonar", "aprobar", "comprobar", "demostrar", "renovar", "tostar", "forzar", "esforzar", "apostar",
  "volver", "devolver", "envolver", "revolver", "mover", "conmover", "promover", "llover", "doler", "morder", "resolver",
  "soler", "torcer", "dormir", "morir",
]);
const E_I = new Set([
  "pedir", "servir", "repetir", "seguir", "conseguir", "perseguir", "proseguir", "vestir", "elegir", "corregir",
  "medir", "impedir", "despedir", "competir", "gemir", "rendir",
]);
const U_UE = new Set(["jugar"]);
const I_IE = new Set(["adquirir", "inquirir"]);
/** Written accent in the stressed present forms: envío, continúo. */
const ACCENT_I = new Set(["enviar", "confiar", "desconfiar", "esquiar", "variar", "ampliar", "vaciar", "enfriar", "resfriar", "espiar", "desviar"]);
const ACCENT_U = new Set(["continuar", "actuar", "evaluar", "graduar", "situar", "acentuar", "efectuar", "insinuar", "habituar"]);
/** "me gusta": these are asked with the indirect pronoun (me / te / le …) and the él form. */
const GUSTAR_LIKE = new Set(["gustar", "encantar", "interesar", "doler", "apetecer", "fascinar"]);

const PARTICIPLE_ENDINGS: [string, string][] = [
  ["scribir", "scrito"],
  ["cubrir", "cubierto"],
  ["abrir", "abierto"],
  ["volver", "vuelto"],
  ["solver", "suelto"],
  ["morir", "muerto"],
  ["romper", "roto"],
];

const replaceLast = (s: string, from: string, to: string): string | null => {
  const at = s.lastIndexOf(from);
  return at < 0 ? null : s.slice(0, at) + to + s.slice(at + from.length);
};

/** Stem for the stressed present forms: pens → piens, dorm → duerm, ped → pid. */
function stressedStem(inf: string, stem: string): string | null {
  if (E_IE.has(inf)) return replaceLast(stem, "e", "ie");
  if (O_UE.has(inf)) return replaceLast(stem, "o", "ue");
  if (E_I.has(inf)) return replaceLast(stem, "e", "i");
  if (U_UE.has(inf)) return replaceLast(stem, "u", "ue");
  if (I_IE.has(inf)) return replaceLast(stem, "i", "ie");
  if (ACCENT_I.has(inf)) return replaceLast(stem, "i", "í");
  if (ACCENT_U.has(inf)) return replaceLast(stem, "u", "ú");
  return null;
}

/** -ir verbs with a stem change also change in the indefinido (él, ellos): sintió, durmió, pidió. */
function raisedStem(inf: string, stem: string, group: Group): string | null {
  if (group !== "ir" || !(E_IE.has(inf) || O_UE.has(inf) || E_I.has(inf))) return null;
  const e = stem.lastIndexOf("e");
  const o = stem.lastIndexOf("o");
  return e > o ? replaceLast(stem, "e", "i") : replaceLast(stem, "o", "u");
}

const isVowel = (c: string | undefined) => !!c && "aeiouáéíóú".includes(c);
/** construir, incluir, huir (not seguir, delinquir) */
const isUir = (stem: string, group: Group) => group === "ir" && /[^gq]u$/.test(stem) && stem.length > 1;

function presente(inf: string, stem: string, group: Group): Forms {
  const endings = ENDINGS.presente[group];
  const changed = stressedStem(inf, stem);
  const forms = endings.map((e, i) => {
    if (isUir(stem, group) && STRESSED.includes(i)) return `${stem}y${e}`;
    return (changed && STRESSED.includes(i) ? changed : stem) + e;
  });
  // yo: spelling rules
  const base = changed ?? stem;
  if (group !== "ar") {
    if (base.endsWith("gu") && inf.endsWith("guir")) forms[0] = `${base.slice(0, -1)}o`; // sigo, distingo
    else if (base.endsWith("g")) forms[0] = `${base.slice(0, -1)}jo`; // cojo, elijo
    else if (base.endsWith("c")) forms[0] = base.slice(0, -1) + (isVowel(base.at(-2)) ? "zco" : "zo"); // conozco, venzo
  }
  return forms as unknown as Forms;
}

function indefinido(inf: string, stem: string, group: Group): Forms {
  if (group !== "ar" && inf.endsWith("ducir")) return strong(`${stem.slice(0, -1)}j`, true); // conduje
  const forms = ENDINGS.indefinido[group].map((e) => stem + e);
  if (group === "ar") {
    if (stem.endsWith("gu")) forms[0] = `${stem.slice(0, -2)}güé`; // averigüé
    else if (stem.endsWith("c")) forms[0] = `${stem.slice(0, -1)}qué`; // busqué
    else if (stem.endsWith("g")) forms[0] = `${stem}ué`; // llegué
    else if (stem.endsWith("z")) forms[0] = `${stem.slice(0, -1)}cé`; // empecé
    return forms as unknown as Forms;
  }
  if (isUir(stem, group)) {
    forms[2] = `${stem}yó`; // construyó
    forms[5] = `${stem}yeron`;
  } else if (/[aeo]$/.test(stem)) {
    return [`${stem}í`, `${stem}íste`, `${stem}yó`, `${stem}ímos`, `${stem}ísteis`, `${stem}yeron`]; // leí, leyó
  }
  const raised = raisedStem(inf, stem, group);
  if (raised) {
    forms[2] = `${raised}ió`;
    forms[5] = `${raised}ieron`;
  }
  return forms as unknown as Forms;
}

function participle(inf: string, stem: string, group: Group): string {
  for (const [end, part] of PARTICIPLE_ENDINGS) if (inf.endsWith(end)) return inf.slice(0, -end.length) + part;
  if (group === "ar") return `${stem}ado`;
  return /[aeo]$/.test(stem) ? `${stem}ído` : `${stem}ido`;
}

/** Irregular entry of this verb, also for compounds (mantener → tener with prefix "man"). */
function irregularOf(inf: string): Irregular {
  if (IRREGULAR[inf]) return IRREGULAR[inf];
  const base = COMPOUND_BASES.find((b) => inf.endsWith(b) && inf.length > b.length);
  if (!base) return {};
  const pre = inf.slice(0, -base.length);
  const add = (forms?: Forms) => forms?.map((f) => pre + f) as Forms | undefined;
  const irr = IRREGULAR[base];
  return {
    presente: add(irr.presente),
    indefinido: add(irr.indefinido),
    imperfecto: add(irr.imperfecto),
    futuro: irr.futuro && pre + irr.futuro,
    participio: irr.participio && pre + irr.participio,
  };
}

/** Conjugate one simple infinitive (no pronoun, no extra words). */
function conjugateVerb(inf: string, tense: Tense): Forms | null {
  const m = /^([a-zñáéíóúü]*)(ar|er|ir|ír)$/.exec(inf);
  if (!m) return null;
  const stem = m[1];
  const group: Group = m[2] === "ír" ? "ir" : (m[2] as Group);
  const irr = irregularOf(inf);
  switch (tense) {
    case "presente":
      return irr.presente ?? presente(inf, stem, group);
    case "indefinido":
      return irr.indefinido ?? indefinido(inf, stem, group);
    case "imperfecto":
      return irr.imperfecto ?? (ENDINGS.imperfecto[group].map((e) => stem + e) as unknown as Forms);
    case "futuro": {
      const fstem = irr.futuro ?? inf.replace(/ír$/, "ir");
      return FUTURO.map((e) => fstem + e) as unknown as Forms;
    }
    case "perfecto": {
      const part = irr.participio ?? participle(inf, stem, group);
      return HABER.map((h) => `${h} ${part}`) as unknown as Forms;
    }
  }
}

/**
 * All six forms of a verb in one tense, e.g. conjugate("tener", "presente").yo === "tengo".
 * Handles reflexive verbs ("ducharse" → me ducho), extra words ("tener que" → tengo que)
 * and gustar-type verbs ("gustar" → me gusta, te gusta …).
 * Returns null when the word is no Spanish infinitive.
 */
export function conjugate(word: string, tense: Tense): Record<Person, string> | null {
  const clean = word.replace(/\([^)]*\)/g, " ").trim().toLowerCase().replace(/\s+/g, " ");
  if (!clean || /[^a-zñáéíóúü ]/.test(clean)) return null;
  const [first, ...rest] = clean.split(" ");
  const tail = rest.length ? ` ${rest.join(" ")}` : "";
  const reflexive = /(ar|er|ir|ír)se$/.test(first);
  const inf = reflexive ? first.slice(0, -2) : first;
  const forms = conjugateVerb(inf, tense);
  if (!forms) return null;
  let out: readonly string[] = forms;
  if (GUSTAR_LIKE.has(inf) && !reflexive) out = INDIRECT.map((p) => `${p} ${forms[2]}`);
  else if (reflexive) out = forms.map((f, i) => `${REFLEXIVE[i]} ${f}`);
  return Object.fromEntries(PERSON_ORDER.map((p, i) => [p, out[i] + tail])) as Record<Person, string>;
}
