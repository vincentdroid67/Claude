// The customers of the night shift. Every season outside the window has its own.

import type { View } from '../render/window';
import type { Look, SkinTone } from '../render/face';
import type { Text } from '../i18n';

/** Who comes at what time of year. */
export const NIGHT = {
  winter: ['eishexe', 'frostzombie', 'yeti', 'schneevampir'],
  silvester: ['knallhexe', 'partyzombie', 'glitzervampir'],
  fruehling: ['mooshexe', 'blumenzombie', 'werhase'],
  sommer: ['meerhexe', 'mumie', 'sonnenvampir'],
  herbst: ['pilzhexe', 'vogelscheuche', 'werwolf'],
  halloween: ['hexe', 'zombie', 'vampir'],
} as const satisfies Record<View, readonly string[]>;

export type MonsterId = (typeof NIGHT)[View][number];

/** A wish for the make-up. With several colours it is one you own. */
export type Wanted = 'liner' | 'mascara' | 'highlight' | 'glitter' | 'gloss' | { lips: string[] } | { eyes: string[] } | { cheeks: string[] };

export interface Monster {
  names: [string, string, string, string];
  age: [number, number];
  title: Text;
  wishes: [Text, Text];
  skin: Pick<SkinTone, 'base' | 'shade' | 'lip' | 'blush'>;
  look: Pick<Look, 'hair' | 'hairColor' | 'brow' | 'browColor' | 'eyeColor' | 'top' | 'neckline'> & Partial<Look>;
  /** what is in the pimples, and the blood */
  slime: [string, string];
  /** the disgusting things that are always there */
  worst: ('riesig' | 'sieb' | 'made' | 'popel')[];
  wants: Wanted[];
}

/** What monsters say when they look in the mirror, by kisses. */
export const THANKS: Record<0 | 1 | 2 | 3, Text[]> = {
  3: ['Zum Fürchten schön! Ich komme wieder.', 'Ich erschrecke mich selbst. Perfekt!'],
  2: ['Gar nicht übel. Für einen Menschen.', 'Schön! Fast schon gruselig.'],
  1: ['Naja. Ich spuke wohl lieber im Dunkeln.', 'Hm. Früher war ich hübscher. Vor 200 Jahren.'],
  0: ['Dafür kitzle ich dich heute Nacht an den Füßen!', 'So erschrecke ich niemanden!'],
};

export const MONSTERS: Record<MonsterId, Monster> = {
  // ---------------------------------------------------------------- winter
  eishexe: {
    names: ['Frostine', 'Eisolde', 'Kristalla', 'Gletscha'],
    age: [200, 600],
    title: 'Eis-Ball',
    wishes: ['Heute ist Eis-Ball im Schloss. Ich will funkeln wie Schnee!', 'Meine Haut taut! Mach mich wieder eiskalt schön.'],
    skin: { base: '#B9D6EC', shade: '#8AAFD0', lip: '#6E86B8', blush: '#8FA9E0' },
    look: { hair: 'lang', hairColor: '#E9F1F8', brow: 'eckig', browColor: '#7D9CC0', eyeColor: '#3FA3DC', top: '#24427A', neckline: 'v', earrings: 'tropfen', earringColor: '#CFEAF8' },
    slime: ['#B5E1F4', '#2E5FB0'],
    worst: ['riesig', 'sieb'],
    wants: [{ eyes: ['blau', 'silber', 'gold'] }, 'highlight', { lips: ['beere', 'rosa'] }],
  },
  frostzombie: {
    names: ['Brrbara', 'Bibberta', 'Zitterella', 'Frieda'],
    age: [120, 140],
    title: 'Aufgetaut',
    wishes: ['Ich lag hundert Jahre im Eis. Mach mich wieder frisch!', 'In meinem Gesicht taut etwas. Es stinkt.'],
    skin: { base: '#9DBDB2', shade: '#6F948C', lip: '#5E7F92', blush: '#7FA9B4' },
    look: { hair: 'wellen', hairColor: '#3A4650', brow: 'gerade', browColor: '#2E3942', eyeColor: '#7FA9B8', top: '#4A5A5E', neckline: 'rund' },
    slime: ['#A9CF5C', '#2F5140'],
    worst: ['made', 'sieb'],
    wants: [{ cheeks: ['rosa', 'pfirsich'] }, { lips: ['rosa', 'rot'] }, 'mascara'],
  },
  yeti: {
    names: ['Yetta', 'Zottel', 'Flocke', 'Fusselina'],
    age: [150, 400],
    title: 'Erstes Foto',
    wishes: ['Alle Fotos von mir sind unscharf. Heute wird es scharf!', 'Ein Forscher will mich treffen. Ist das ein Date?'],
    skin: { base: '#8FB0D2', shade: '#6489B0', lip: '#4F6896', blush: '#6F86C2' },
    look: { hair: 'glatze', hairColor: '#EAF1F8', brow: 'buschig', browColor: '#F4F8FC', eyeColor: '#E0A93A', top: '#EAF1F8', neckline: 'rund' },
    slime: ['#F1EBD2', '#5A3F96'],
    worst: ['popel', 'riesig'],
    wants: ['mascara', { lips: ['rot', 'pink', 'rosa'] }, { eyes: ['blau', 'gold'] }],
  },
  schneevampir: {
    names: ['Bianca', 'Vladina', 'Alba', 'Nosferata'],
    age: [300, 900],
    title: 'Mitternachts-Essen',
    wishes: ['Nur du siehst mich im Spiegel. Wie schlimm ist es?', 'Heute kommt ein Graf zum Essen. Er trinkt nur Rotes.'],
    skin: { base: '#E3E4F3', shade: '#B4B5D3', lip: '#A66C8C', blush: '#C79CC4' },
    look: { hair: 'dutt', hairColor: '#C9D3E6', brow: 'bogen', browColor: '#5C6488', eyeColor: '#C62B3E', top: '#1C2C52', neckline: 'v', earrings: 'tropfen', earringColor: '#D8E6F5' },
    slime: ['#E06A76', '#7A0C1E'],
    worst: ['sieb', 'popel'],
    wants: [{ lips: ['rot', 'beere'] }, 'liner', 'mascara'],
  },

  // ---------------------------------------------------------------- New Year's Eve
  knallhexe: {
    names: ['Raketa', 'Funka', 'Böllerina', 'Zischelda'],
    age: [200, 600],
    title: 'Hexen-Feuerwerk',
    wishes: ['Um Mitternacht fliege ich mit den Raketen. Alle schauen hoch!', 'Mir ist ein Böller im Gesicht geplatzt. Sieht man das?'],
    skin: { base: '#C0A6E4', shade: '#9478C4', lip: '#8A5AA8', blush: '#B074D8' },
    look: { hair: 'locken', hairColor: '#E8622E', brow: 'bogen', browColor: '#8E3418', eyeColor: '#E9A21E', top: '#33205F', neckline: 'v', earrings: 'creolen', earringColor: '#EDBE4A' },
    slime: ['#FF92CF', '#6E2BA8'],
    worst: ['riesig', 'sieb'],
    wants: ['glitter', { eyes: ['gold', 'pink'] }, { lips: ['pink', 'rosa'] }],
  },
  partyzombie: {
    names: ['Konfetta', 'Bowlinde', 'Promilla', 'Polonesa'],
    age: [45, 60],
    title: 'Party seit 1999',
    wishes: ['Ich feiere seit 1999 durch. Sieht man mir das an?', 'Ich brauche Farbe im Gesicht. Grün zählt nicht!'],
    skin: { base: '#AFBE8C', shade: '#839460', lip: '#7C7F4A', blush: '#A3A96E' },
    look: { hair: 'bob', hairColor: '#6A4A3A', brow: 'natur', browColor: '#4A3428', eyeColor: '#8C9A46', top: '#C7347A', neckline: 'schulterfrei', earrings: 'creolen', earringColor: '#EDBE4A' },
    slime: ['#C2B443', '#5A5A1E'],
    worst: ['popel', 'made'],
    wants: [{ cheeks: ['rosa', 'koralle', 'pfirsich'] }, 'mascara', { lips: ['pink', 'rot', 'rosa'] }],
  },
  glitzervampir: {
    names: ['Glorina', 'Aurelia', 'Goldina', 'Funkula'],
    age: [300, 900],
    title: 'Mitternachts-Kuss',
    wishes: ['Um Mitternacht küsse ich jemanden. Ohne Beißen, versprochen!', 'Heute glänzt alles. Nur meine Haut glänzt falsch.'],
    skin: { base: '#E6DBD6', shade: '#BCABAC', lip: '#9E6470', blush: '#C99AA0' },
    look: { hair: 'zopf', hairColor: '#241B2A', brow: 'schmal', browColor: '#241B2A', eyeColor: '#D9A21B', top: '#1C1A1F', neckline: 'v', earrings: 'creolen', earringColor: '#EDBE4A' },
    slime: ['#F2C94E', '#8C1120'],
    worst: ['riesig', 'sieb'],
    wants: [{ lips: ['rot', 'beere'] }, { eyes: ['gold'] }, 'highlight'],
  },

  // ---------------------------------------------------------------- spring
  mooshexe: {
    names: ['Farnhild', 'Moosalinde', 'Algunde', 'Knospa'],
    age: [200, 600],
    title: 'Hexen-Picknick',
    wishes: ['Auf mir wächst Moos. Das bleibt! Aber die Pickel müssen weg.', 'Heute ist Hexen-Picknick im Wald. Es gibt Regenwurm-Salat.'],
    skin: { base: '#C2CF9C', shade: '#93A76C', lip: '#8B6E52', blush: '#B5A66C' },
    look: { hair: 'zoepfe', hairColor: '#7A5230', brow: 'buschig', browColor: '#4F6B2A', eyeColor: '#5F8A2E', top: '#5B4A32', neckline: 'rund' },
    slime: ['#8FBF45', '#4E3418'],
    worst: ['made', 'riesig'],
    wants: [{ eyes: ['gruen', 'braun'] }, { cheeks: ['rosa', 'pfirsich'] }, 'mascara'],
  },
  blumenzombie: {
    names: ['Rosalie', 'Tulpina', 'Petunia', 'Narzissa'],
    age: [80, 120],
    title: 'Aufgeblüht',
    wishes: ['Ich lag den ganzen Winter im Beet. Jetzt blühe ich!', 'In meinem Kopf wachsen Tulpen. Der Rest soll auch hübsch sein.'],
    skin: { base: '#B9CBA9', shade: '#8AA480', lip: '#8C7078', blush: '#B4948E' },
    look: { hair: 'wellen', hairColor: '#5E4430', brow: 'natur', browColor: '#4A3524', eyeColor: '#6FA05A', top: '#8A5E78', neckline: 'schulterfrei' },
    slime: ['#F4BE3A', '#3F6B2A'],
    worst: ['made', 'sieb'],
    wants: [{ lips: ['pink', 'rosa'] }, { cheeks: ['rosa', 'pfirsich'] }, { eyes: ['rose', 'lila'] }],
  },
  werhase: {
    names: ['Mümmel', 'Hoppeline', 'Klopfine', 'Löffelina'],
    age: [22, 40],
    title: 'Eier-Suche',
    wishes: ['Bei Vollmond werde ich zum Hasen. Frag nicht!', 'Ich verstecke heute Nacht Eier. Die meisten sind faul.'],
    skin: { base: '#EBCFB6', shade: '#C7A084', lip: '#B9796E', blush: '#DD9A8C' },
    look: { hair: 'glatze', hairColor: '#C99F74', brow: 'rund', browColor: '#8A6240', eyeColor: '#8A4A2E', top: '#C99F74', neckline: 'rund' },
    slime: ['#F39A3D', '#8C1120'],
    worst: ['popel', 'riesig'],
    wants: ['mascara', { lips: ['rosa', 'pink'] }, { cheeks: ['pfirsich', 'rosa'] }],
  },

  // ---------------------------------------------------------------- summer
  meerhexe: {
    names: ['Algina', 'Qualline', 'Korallia', 'Undine'],
    age: [200, 600],
    title: 'Party am Meer',
    wishes: ['Heute Nacht feiern wir am Strand. Die Krabben machen Musik.', 'In meinen Pickeln ist Sand. Und eine Muschel.'],
    skin: { base: '#93D3C8', shade: '#62A8A2', lip: '#3F7F8E', blush: '#5DB0B4' },
    look: { hair: 'wellen', hairColor: '#2C6A52', brow: 'bogen', browColor: '#1D4C42', eyeColor: '#EBA92E', top: '#2B4E6E', neckline: 'schulterfrei', earrings: 'tropfen', earringColor: '#FBF3E8' },
    slime: ['#46558C', '#17203F'],
    worst: ['sieb', 'popel'],
    wants: [{ eyes: ['blau', 'gruen', 'gold'] }, { lips: ['pink', 'orange', 'rosa'] }, 'highlight'],
  },
  mumie: {
    names: ['Kleoputzra', 'Nofreteta', 'Wickelina', 'Mullika'],
    age: [2990, 3010],
    title: 'Museums-Nacht',
    wishes: ['Ich bin 3.000 Jahre alt. Mach mich wie 2.000!', 'Unter den Binden juckt es. Seit der Pyramide!'],
    skin: { base: '#CBAA80', shade: '#9E7D55', lip: '#85593F', blush: '#B07A56' },
    look: { hair: 'glatze', hairColor: '#E7DABB', brow: 'gerade', browColor: '#3E2A1A', eyeColor: '#2F8F8A', top: '#E7DABB', neckline: 'rollkragen' },
    slime: ['#DDBF80', '#6B4420'],
    worst: ['made', 'riesig'],
    wants: ['liner', { eyes: ['gold', 'blau'] }, { lips: ['nude', 'rot'] }],
  },
  sonnenvampir: {
    names: ['Brutzella', 'Karmina', 'Grillda', 'Sonja'],
    age: [300, 900],
    title: 'Sonnenbrand',
    wishes: ['Ich war zehn Sekunden in der Sonne. ZEHN!', 'Nie wieder Strand! Ich pelle mich schon.'],
    skin: { base: '#EC9A86', shade: '#C76C5B', lip: '#A8434A', blush: '#DB6257' },
    look: { hair: 'lang', hairColor: '#241C28', brow: 'bogen', browColor: '#241C28', eyeColor: '#8E1B2C', top: '#1C1A1F', neckline: 'v', earrings: 'tropfen', earringColor: '#B3123B' },
    slime: ['#FFD9A0', '#8C1120'],
    worst: ['sieb', 'riesig'],
    wants: [{ lips: ['rot', 'orange'] }, 'liner', 'mascara'],
  },

  // ---------------------------------------------------------------- autumn
  pilzhexe: {
    names: ['Morchella', 'Fliegenpia', 'Trüffela', 'Pfifferlinde'],
    age: [200, 600],
    title: 'Pilz-Suppe',
    wishes: ['Auf meinem Kopf wächst ein Pilz. Bitte nicht pflücken!', 'Heute koche ich Pilz-Suppe. Ein Pickel ist schon drin.'],
    skin: { base: '#E0C8A6', shade: '#B89A74', lip: '#9A6A52', blush: '#C98F70' },
    look: { hair: 'zoepfe', hairColor: '#8A4A2A', brow: 'natur', browColor: '#5E3A22', eyeColor: '#6B7F2E', top: '#5C3324', neckline: 'rund', earrings: 'stecker', earringColor: '#D8382E' },
    slime: ['#B98A54', '#4A2A18'],
    worst: ['sieb', 'made'],
    wants: [{ eyes: ['braun', 'kupfer'] }, { lips: ['rot', 'nude'] }, 'mascara'],
  },
  vogelscheuche: {
    names: ['Strohanna', 'Halma', 'Rupfine', 'Ährika'],
    age: [40, 80],
    title: 'Krähen-Treffen',
    wishes: ['Die Krähen lachen über mich. Mach mich zum Fürchten schön!', 'In mir wohnt etwas. Es ist keine Maus.'],
    skin: { base: '#D8B67C', shade: '#AE8A52', lip: '#9C5A3C', blush: '#CF8152' },
    look: { hair: 'zoepfe', hairColor: '#DDBB5C', brow: 'gerade', browColor: '#6E4A1E', eyeColor: '#4A2E1A', top: '#8A3A2E', neckline: 'rund' },
    slime: ['#E8C04A', '#5A3A16'],
    worst: ['made', 'sieb'],
    wants: [{ cheeks: ['koralle', 'pfirsich', 'rosa'] }, { lips: ['orange', 'rot', 'rosa'] }, 'mascara'],
  },
  werwolf: {
    names: ['Wolfhild', 'Lupina', 'Heula', 'Jaulinde'],
    age: [25, 45],
    title: 'Vollmond-Party',
    wishes: ['Heute ist Vollmond. Der Pickel heult mehr als ich!', 'Rasieren bringt nichts. Mach den Rest schön.'],
    skin: { base: '#B4937A', shade: '#866A54', lip: '#6E4440', blush: '#9C6A5C' },
    look: { hair: 'glatze', hairColor: '#6B5140', brow: 'buschig', browColor: '#3A2A1E', eyeColor: '#F0B429', top: '#6B5140', neckline: 'rund' },
    slime: ['#D9D08A', '#6E0F1C'],
    worst: ['popel', 'riesig'],
    wants: ['mascara', { lips: ['beere', 'rot'] }, { eyes: ['braun', 'gold'] }],
  },

  // ---------------------------------------------------------------- Halloween
  hexe: {
    names: ['Warzila', 'Besinda', 'Krötilde', 'Hexana'],
    age: [200, 600],
    title: 'Hexentanz',
    wishes: ['Die Warze bleibt! Der Rest muss weg.', 'Heute tanze ich ums Feuer. Mach mich grün vor Schönheit!'],
    skin: { base: '#A6C268', shade: '#799642', lip: '#5F6B34', blush: '#8CA64E' },
    look: { hair: 'lang', hairColor: '#241B22', brow: 'eckig', browColor: '#241B22', eyeColor: '#8A4FD0', top: '#38204A', neckline: 'v', earrings: 'creolen', earringColor: '#F08A2C' },
    slime: ['#86DC45', '#5B2A86'],
    worst: ['riesig', 'sieb'],
    wants: [{ lips: ['schwarz', 'beere', 'rot'] }, { eyes: ['lila', 'dunkel'] }, 'liner'],
  },
  zombie: {
    names: ['Gammelia', 'Moderia', 'Gruselinde', 'Walpurga'],
    age: [80, 200],
    title: 'Frisch ausgegraben',
    wishes: ['Mein Ohr ist heute schon abgefallen. Sei vorsichtig!', 'Ich rieche selbst, dass da was raus muss.'],
    skin: { base: '#B7C7A2', shade: '#889A74', lip: '#77685E', blush: '#A48E7A' },
    look: { hair: 'kurz', hairColor: '#43362C', brow: 'natur', browColor: '#352A22', eyeColor: '#93A08A', top: '#5B4B54', neckline: 'rund' },
    slime: ['#C9CF5A', '#3A0A12'],
    worst: ['made', 'popel'],
    wants: [{ cheeks: ['rosa', 'koralle', 'pfirsich'] }, { lips: ['rosa', 'rot'] }, 'mascara'],
  },
  vampir: {
    names: ['Draculina', 'Carmilla', 'Blutrude', 'Transilvia'],
    age: [300, 900],
    title: 'Blind Date',
    wishes: ['Ich sehe mich im Spiegel nicht. Sag mir, wie ich aussehe!', 'Mein Date mag Knoblauch. Hilfe!'],
    skin: { base: '#E0D9E4', shade: '#B1A7BB', lip: '#9A5468', blush: '#C089A0' },
    look: { hair: 'zopf', hairColor: '#17121B', brow: 'eckig', browColor: '#17121B', eyeColor: '#C0182C', top: '#17121B', neckline: 'v', earrings: 'tropfen', earringColor: '#B3123B' },
    slime: ['#C92A40', '#4E0612'],
    worst: ['sieb', 'riesig'],
    wants: [{ lips: ['rot', 'schwarz', 'beere'] }, 'liner', 'mascara'],
  },
};
