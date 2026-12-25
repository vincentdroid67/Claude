import { describe, expect, it } from "vitest";
import { syllables } from "../src/lib/syllables";

describe("syllables", () => {
  it.each([
    ["mesa", "me·sa"],
    ["casa", "ca·sa"],
    ["ventana", "ven·ta·na"],
    ["perro", "pe·rro"], // rr is one consonant
    ["calle", "ca·lle"], // ll
    ["coche", "co·che"], // ch
    ["hablar", "ha·blar"], // bl stays together
    ["otro", "o·tro"],
    ["hombre", "hom·bre"],
    ["instante", "ins·tan·te"],
    ["abstracto", "abs·trac·to"],
    ["atlas", "at·las"],
    ["examen", "e·xa·men"],
    ["construir", "cons·truir"],
    ["poeta", "po·e·ta"], // two strong vowels split
    ["leer", "le·er"],
    ["aéreo", "a·é·re·o"],
    ["día", "dí·a"], // accented weak vowel splits
    ["país", "pa·ís"],
    ["reír", "re·ír"],
    ["ciudad", "ciu·dad"], // diphthongs stay together
    ["bueno", "bue·no"],
    ["agua", "a·gua"],
    ["estudiar", "es·tu·diar"],
    ["canción", "can·ción"],
    ["guitarra", "gui·ta·rra"],
    ["pequeño", "pe·que·ño"],
    ["ahora", "a·ho·ra"],
    ["prohibir", "pro·hi·bir"],
    ["mayo", "ma·yo"], // y before a vowel is a consonant
    ["hoy", "hoy"], // y at the end is a vowel
    ["muy", "muy"],
    ["Uruguay", "U·ru·guay"], // triphthong
    ["España", "Es·pa·ña"], // capital letter kept
    ["sol", "sol"],
  ])("%s → %s", (word, expected) => {
    expect(syllables(word).join("·")).toBe(expected);
  });

  it("punctuation stays attached to the syllables", () => {
    expect(syllables("¡hola!")).toEqual(["¡ho", "la!"]);
    expect(syllables("¿qué?")).toEqual(["¿qué?"]);
    expect(syllables("...")).toEqual(["..."]);
  });
});
