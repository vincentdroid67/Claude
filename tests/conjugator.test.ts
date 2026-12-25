import { describe, expect, it } from "vitest";
import { conjugate, explainForm } from "../src/lib/conjugator";
import type { Tense } from "../src/lib/types";

/** The six forms as one string: "tengo tienes tiene tenemos tenéis tienen". */
const six = (verb: string, tense: Tense) => {
  const forms = conjugate(verb, tense);
  return forms ? Object.values(forms).join(" | ") : null;
};
const row = (...forms: string[]) => forms.join(" | ");

describe("conjugate: presente", () => {
  it.each([
    ["hablar", row("hablo", "hablas", "habla", "hablamos", "habláis", "hablan")],
    ["comer", row("como", "comes", "come", "comemos", "coméis", "comen")],
    ["vivir", row("vivo", "vives", "vive", "vivimos", "vivís", "viven")],
    ["ser", row("soy", "eres", "es", "somos", "sois", "son")],
    ["estar", row("estoy", "estás", "está", "estamos", "estáis", "están")],
    ["ir", row("voy", "vas", "va", "vamos", "vais", "van")],
    ["tener", row("tengo", "tienes", "tiene", "tenemos", "tenéis", "tienen")],
    ["hacer", row("hago", "haces", "hace", "hacemos", "hacéis", "hacen")],
    ["poder", row("puedo", "puedes", "puede", "podemos", "podéis", "pueden")],
    ["querer", row("quiero", "quieres", "quiere", "queremos", "queréis", "quieren")],
    ["decir", row("digo", "dices", "dice", "decimos", "decís", "dicen")],
    ["saber", row("sé", "sabes", "sabe", "sabemos", "sabéis", "saben")],
    ["dar", row("doy", "das", "da", "damos", "dais", "dan")],
    ["oír", row("oigo", "oyes", "oye", "oímos", "oís", "oyen")],
    ["conocer", row("conozco", "conoces", "conoce", "conocemos", "conocéis", "conocen")],
    ["pensar", row("pienso", "piensas", "piensa", "pensamos", "pensáis", "piensan")],
    ["preferir", row("prefiero", "prefieres", "prefiere", "preferimos", "preferís", "prefieren")],
    ["dormir", row("duermo", "duermes", "duerme", "dormimos", "dormís", "duermen")],
    ["pedir", row("pido", "pides", "pide", "pedimos", "pedís", "piden")],
    ["jugar", row("juego", "juegas", "juega", "jugamos", "jugáis", "juegan")],
    ["seguir", row("sigo", "sigues", "sigue", "seguimos", "seguís", "siguen")],
    ["elegir", row("elijo", "eliges", "elige", "elegimos", "elegís", "eligen")],
    ["construir", row("construyo", "construyes", "construye", "construimos", "construís", "construyen")],
    ["enviar", row("envío", "envías", "envía", "enviamos", "enviáis", "envían")],
    ["continuar", row("continúo", "continúas", "continúa", "continuamos", "continuáis", "continúan")],
    ["mantener", row("mantengo", "mantienes", "mantiene", "mantenemos", "mantenéis", "mantienen")],
    ["sonreír", row("sonrío", "sonríes", "sonríe", "sonreímos", "sonreís", "sonríen")],
  ])("%s", (verb, forms) => {
    expect(six(verb, "presente")).toBe(forms);
  });

  it("spelling rules in the yo form", () => {
    expect(conjugate("coger", "presente")!.yo).toBe("cojo");
    expect(conjugate("vencer", "presente")!.yo).toBe("venzo");
    expect(conjugate("conducir", "presente")!.yo).toBe("conduzco");
    expect(conjugate("entender", "presente")!.yo).toBe("entiendo");
    expect(conjugate("distinguir", "presente")!.yo).toBe("distingo");
    expect(["acertar", "sembrar", "temblar", "enterrar", "quebrar"].map((v) => conjugate(v, "presente")!.yo)).toEqual([
      "acierto", "siembro", "tiemblo", "entierro", "quiebro",
    ]);
  });

  it("reflexive verbs get me, te, se …", () => {
    expect(six("ducharse", "presente")).toBe(row("me ducho", "te duchas", "se ducha", "nos duchamos", "os ducháis", "se duchan"));
    expect(six("acostarse", "presente")).toBe(row("me acuesto", "te acuestas", "se acuesta", "nos acostamos", "os acostáis", "se acuestan"));
    expect(conjugate("irse", "presente")!.yo).toBe("me voy");
  });

  it("gustar-type verbs are asked as me gusta, te gusta …", () => {
    expect(six("gustar", "presente")).toBe(row("me gusta", "te gusta", "le gusta", "nos gusta", "os gusta", "les gusta"));
    expect(conjugate("doler", "presente")!.yo).toBe("me duele");
  });

  it("extra words stay; notes in brackets are dropped", () => {
    expect(conjugate("tener que", "presente")!.yo).toBe("tengo que");
    expect(conjugate("ir a", "presente")!.nosotros).toBe("vamos a");
    expect(conjugate("darse cuenta", "presente")!.yo).toBe("me doy cuenta");
    expect(conjugate("acordarse (de)", "presente")!.yo).toBe("me acuerdo");
    expect(conjugate("  Hablar ", "presente")!.yo).toBe("hablo");
  });

  it("no infinitive → null", () => {
    for (const word of ["mesa", "", "tengo", "ser/estar", "123"]) expect(conjugate(word, "presente")).toBeNull();
  });
});

describe("conjugate: indefinido", () => {
  it.each([
    ["hablar", row("hablé", "hablaste", "habló", "hablamos", "hablasteis", "hablaron")],
    ["comer", row("comí", "comiste", "comió", "comimos", "comisteis", "comieron")],
    ["vivir", row("viví", "viviste", "vivió", "vivimos", "vivisteis", "vivieron")],
    ["ser", row("fui", "fuiste", "fue", "fuimos", "fuisteis", "fueron")],
    ["tener", row("tuve", "tuviste", "tuvo", "tuvimos", "tuvisteis", "tuvieron")],
    ["hacer", row("hice", "hiciste", "hizo", "hicimos", "hicisteis", "hicieron")],
    ["decir", row("dije", "dijiste", "dijo", "dijimos", "dijisteis", "dijeron")],
    ["dar", row("di", "diste", "dio", "dimos", "disteis", "dieron")],
    ["leer", row("leí", "leíste", "leyó", "leímos", "leísteis", "leyeron")],
    ["oír", row("oí", "oíste", "oyó", "oímos", "oísteis", "oyeron")],
    ["dormir", row("dormí", "dormiste", "durmió", "dormimos", "dormisteis", "durmieron")],
    ["pedir", row("pedí", "pediste", "pidió", "pedimos", "pedisteis", "pidieron")],
    ["conducir", row("conduje", "condujiste", "condujo", "condujimos", "condujisteis", "condujeron")],
    ["construir", row("construí", "construiste", "construyó", "construimos", "construisteis", "construyeron")],
    ["traer", row("traje", "trajiste", "trajo", "trajimos", "trajisteis", "trajeron")],
    ["proponer", row("propuse", "propusiste", "propuso", "propusimos", "propusisteis", "propusieron")],
  ])("%s", (verb, forms) => {
    expect(six(verb, "indefinido")).toBe(forms);
  });

  it("accents: sonrió (two syllables), but hui and huis (one syllable, RAE 2010)", () => {
    expect(conjugate("sonreír", "indefinido")!.el).toBe("sonrió");
    expect(conjugate("reír", "indefinido")!.el).toBe("rio");
    expect(conjugate("huir", "indefinido")!.yo).toBe("hui");
    expect(conjugate("huir", "presente")!.vosotros).toBe("huis");
    expect(conjugate("huir", "presente")!.yo).toBe("huyo");
  });

  it("spelling rules: busqué, llegué, empecé, averigüé; sintió", () => {
    expect(conjugate("buscar", "indefinido")!.yo).toBe("busqué");
    expect(conjugate("llegar", "indefinido")!.yo).toBe("llegué");
    expect(conjugate("empezar", "indefinido")!.yo).toBe("empecé");
    expect(conjugate("averiguar", "indefinido")!.yo).toBe("averigüé");
    expect(conjugate("sentir", "indefinido")!.ellos).toBe("sintieron");
    expect(conjugate("preferir", "indefinido")!.el).toBe("prefirió");
  });
});

describe("conjugate: imperfecto, futuro, perfecto", () => {
  it("imperfecto", () => {
    expect(six("hablar", "imperfecto")).toBe(row("hablaba", "hablabas", "hablaba", "hablábamos", "hablabais", "hablaban"));
    expect(six("comer", "imperfecto")).toBe(row("comía", "comías", "comía", "comíamos", "comíais", "comían"));
    expect(six("ser", "imperfecto")).toBe(row("era", "eras", "era", "éramos", "erais", "eran"));
    expect(six("ir", "imperfecto")).toBe(row("iba", "ibas", "iba", "íbamos", "ibais", "iban"));
    expect(conjugate("ver", "imperfecto")!.yo).toBe("veía");
  });

  it("futuro, also with irregular stems", () => {
    expect(six("hablar", "futuro")).toBe(row("hablaré", "hablarás", "hablará", "hablaremos", "hablaréis", "hablarán"));
    expect(six("tener", "futuro")).toBe(row("tendré", "tendrás", "tendrá", "tendremos", "tendréis", "tendrán"));
    const yo = (v: string) => conjugate(v, "futuro")!.yo;
    expect([yo("hacer"), yo("decir"), yo("poder"), yo("salir"), yo("saber"), yo("querer"), yo("oír"), yo("mantener")]).toEqual([
      "haré", "diré", "podré", "saldré", "sabré", "querré", "oiré", "mantendré",
    ]);
  });

  it("perfecto with regular and irregular participles", () => {
    expect(six("hablar", "perfecto")).toBe(row("he hablado", "has hablado", "ha hablado", "hemos hablado", "habéis hablado", "han hablado"));
    const yo = (v: string) => conjugate(v, "perfecto")!.yo;
    expect(
      ["comer", "leer", "hacer", "escribir", "describir", "volver", "devolver", "resolver", "abrir", "descubrir", "decir", "ver", "poner", "romper", "ir", "construir"].map(yo),
    ).toEqual([
      "he comido", "he leído", "he hecho", "he escrito", "he descrito", "he vuelto", "he devuelto", "he resuelto", "he abierto",
      "he descubierto", "he dicho", "he visto", "he puesto", "he roto", "he ido", "he construido",
    ]);
    expect(conjugate("morir", "perfecto")!.el).toBe("ha muerto");
    expect(conjugate("ducharse", "perfecto")!.yo).toBe("me he duchado");
    expect(conjugate("gustar", "perfecto")!.yo).toBe("me ha gustado");
  });
});

describe("explainForm: why a form looks like that", () => {
  it.each([
    ["pensar", "presente", "yo", "pensar: e → ie. Nicht bei nosotros und vosotros."],
    ["pensar", "presente", "nosotros", "Kein e → ie bei nosotros und vosotros. Regelmäßig: pens- + o, as, a, amos, áis, an."],
    ["dormir", "presente", "ellos", "dormir: o → ue. Nicht bei nosotros und vosotros."],
    ["elegir", "presente", "yo", "elegir: e → i. Nicht bei nosotros und vosotros. yo: g wird zu j vor o (elijo)."],
    ["conocer", "presente", "yo", "yo: c wird zu zc (conozco)."],
    ["enviar", "presente", "tu", "Akzent auf dem í. Nicht bei nosotros und vosotros."],
    ["construir", "presente", "el", "i wird zu y. Nicht bei nosotros und vosotros."],
    ["hablar", "presente", "tu", "Regelmäßig: habl- + o, as, a, amos, áis, an."],
    ["tener", "presente", "yo", "Unregelmäßig im Presente: tengo, tienes, tiene, tenemos, tenéis, tienen."],
    ["mantener", "presente", "yo", "Unregelmäßig im Presente: mantengo, mantienes, mantiene, mantenemos, mantenéis, mantienen. mantener geht wie tener."],
    ["buscar", "indefinido", "yo", "yo: c wird zu qu vor e (busqué)."],
    ["empezar", "indefinido", "yo", "yo: z wird zu c vor e (empecé)."],
    ["leer", "indefinido", "el", "i wird zu y bei él und ellos (leyó)."],
    ["sentir", "indefinido", "ellos", "sentir: e → i bei él und ellos im Indefinido (sintieron)."],
    ["dormir", "indefinido", "el", "dormir: o → u bei él und ellos im Indefinido (durmió)."],
    ["traducir", "indefinido", "yo", "-ducir: Indefinido mit j und ohne Akzent (traduje)."],
    ["tener", "indefinido", "yo", "Unregelmäßig im Indefinido: tuve, tuviste, tuvo …"],
    ["comer", "indefinido", "nosotros", "Regelmäßig: com- + í, iste, ió, imos, isteis, ieron."],
    ["ser", "imperfecto", "yo", "Im Imperfecto sind nur ser, ir und ver unregelmäßig: era, eras, era …"],
    ["hablar", "imperfecto", "yo", "Regelmäßig: habl- + aba, abas, aba, ábamos, abais, aban."],
    ["tener", "futuro", "yo", "Futuro mit eigenem Stamm: tendr- + é, ás, á, emos, éis, án."],
    ["hablar", "futuro", "yo", "Regelmäßig: hablar + é, ás, á, emos, éis, án."],
    ["hacer", "perfecto", "yo", "Unregelmäßiges Partizip: hecho. Davor he, has, ha, hemos, habéis, han."],
    ["escribir", "perfecto", "yo", "Unregelmäßiges Partizip: escrito. Davor he, has, ha, hemos, habéis, han."],
    ["comer", "perfecto", "yo", "he, has, ha, hemos, habéis, han + comido."],
    ["gustar", "presente", "yo", "Wem etwas gefällt: me, te, le, nos, os, les + gusta."],
    ["ducharse", "presente", "yo", "Regelmäßig: duch- + o, as, a, amos, áis, an. Reflexiv: me, te, se, nos, os, se kommt davor."],
  ] as const)("%s, %s, %s", (verb, tense, person, why) => {
    expect(explainForm(verb, tense, person)).toBe(why);
  });

  it("no infinitive → null", () => {
    expect(explainForm("mesa", "presente", "yo")).toBeNull();
    expect(explainForm("", "presente", "yo")).toBeNull();
  });
});
