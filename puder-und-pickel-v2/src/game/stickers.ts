// The sticker album: things you did at least once, or often.

import { DECOR } from '../data/decor';
import { MOTIFS } from '../data/motifs';
import { REGULARS } from '../data/regulars';
import { contestsAt } from '../data/contests';
import { JAR } from './jar';
import type { SaveData } from './save';
import type { Text } from '../i18n';

/** the ones for the other places are drawn in away-glyphs.ts */
export type AwayGlyph = 'postcard' | 'starfish' | 'peel' | 'urchin' | 'barnacle' | 'jellyfish' | 'castle' | 'pumpkin' | 'mummy' | 'spider' | 'wart' | 'ghost' | 'mic' | 'ten' | 'cup';
/** the grossest ones are drawn in gross-glyphs.ts */
export type GrossGlyph = 'burst' | 'fly' | 'scab' | 'blister' | 'toenail' | 'throat' | 'popcorn' | 'sweater' | 'ring';
export type Glyph = AwayGlyph | GrossGlyph | 'pimple' | 'giant' | 'drop' | 'hair' | 'steam' | 'kiss' | 'star' | 'heart' | 'coin' | 'calendar' | 'sparkle' | 'mirror' | 'crown' | 'clock' | 'house' | 'list' | 'book' | 'mask' | 'strip' | 'brow' | 'face' | 'rocket' | 'tooth' | 'leaf' | 'sieve' | 'maggot' | 'nose' | 'jar' | 'ear' | 'candle' | 'bug' | 'owl' | 'bat' | 'foot' | 'corn' | 'cheese' | 'plaster' | 'paper' | 'sofa' | 'pad' | 'back' | 'wax' | 'volcano' | 'needle';

export interface Sticker {
  id: string;
  name: Text;
  /** how to get it, short */
  hint: Text;
  glyph: Glyph;
  color: string;
  has: (s: SaveData) => boolean;
}

const story = (id: string, name: Text, hint: Text, color: string): Sticker => {
  const reg = REGULARS.find((r) => r.id === id)!;
  return { id: `story-${id}`, name, hint, glyph: 'book', color, has: (s) => (s.regulars[id]?.visits ?? 0) >= reg.chapters.length };
};

export const STICKERS: Sticker[] = [
  // the skin
  { id: 'erster-pickel', name: 'Erster Pickel', hint: 'Drück deinen ersten Pickel aus.', glyph: 'pimple', color: '#F4B6C2', has: (s) => s.totals.pimples >= 1 },
  { id: 'pickel-50', name: '50 Pickel', hint: 'Drück 50 Pickel aus.', glyph: 'pimple', color: '#F08AA0', has: (s) => s.totals.pimples >= 50 },
  { id: 'pickel-200', name: '200 Pickel', hint: 'Drück 200 Pickel aus.', glyph: 'pimple', color: '#D9506F', has: (s) => s.totals.pimples >= 200 },
  { id: 'mitesser', name: 'Mitesser-Jägerin', hint: 'Zieh 20 Mitesser raus.', glyph: 'drop', color: '#E6D29A', has: (s) => s.totals.mitesser >= 20 },
  { id: 'beule', name: 'Erste dicke Beule', hint: 'Knack eine dicke Beule.', glyph: 'pimple', color: '#F2C57C', has: (s) => s.totals.beulen >= 1 },
  { id: 'mega', name: 'Erster Mega-Pickel', hint: 'Knack einen Riesen-Pickel.', glyph: 'giant', color: '#F7A072', has: (s) => s.totals.riesig >= 1 },
  { id: 'zyste', name: 'Zyste besiegt', hint: 'Hol eine Zyste raus. Dafür brauchst du Dampf.', glyph: 'steam', color: '#C9A2E0', has: (s) => s.totals.zysten >= 1 },
  { id: 'haar', name: 'Haarige Sache', hint: 'Zieh ein Haar mit der Pinzette.', glyph: 'hair', color: '#D7C4B0', has: (s) => s.totals.haare >= 1 },
  { id: 'haare-10', name: 'Pinzetten-Profi', hint: 'Zieh 10 Haare.', glyph: 'hair', color: '#B9A089', has: (s) => s.totals.haare >= 10 },
  { id: 'sauber-10', name: 'Saubere Finger', hint: 'Drück 10 Pickel nacheinander sauber aus.', glyph: 'star', color: '#9FD8B5', has: (s) => s.totals.bestCleanStreak >= 10 },
  { id: 'sauber-30', name: 'Chirurgin', hint: 'Drück 30 Pickel nacheinander sauber aus.', glyph: 'star', color: '#5FB98A', has: (s) => s.totals.bestCleanStreak >= 30 },
  { id: 'dampf', name: 'Dampfbad', hint: 'Benutz das Dampftuch bei 5 Kundinnen.', glyph: 'steam', color: '#A8D5E2', has: (s) => s.totals.steamed >= 5 },
  { id: 'maske', name: 'Wellness-Tag', hint: 'Mach deine erste Gesichtsmaske.', glyph: 'mask', color: '#C7E3A5', has: (s) => s.totals.masks >= 1 },
  { id: 'streifen', name: 'Nasen-Igel', hint: 'Zieh 5 Mitesser-Streifen ab.', glyph: 'strip', color: '#A9CBFF', has: (s) => s.totals.strips >= 5 },
  { id: 'zupfen', name: 'Zupf-Profi', hint: 'Zupf 30 Härchen an den Brauen.', glyph: 'brow', color: '#D7C4B0', has: (s) => s.totals.plucked >= 30 },
  { id: 'sanft', name: 'Sanfte Hände', hint: 'Kein Aua bei 5 Kundinnen.', glyph: 'heart', color: '#F6C1D0', has: (s) => s.totals.noOuch >= 5 },
  { id: 'zahnfee', name: 'Zahnfee', hint: 'Mach dreckige Zähne ganz weiß.', glyph: 'tooth', color: '#BFE0E8', has: (s) => s.totals.teeth >= 1 },
  { id: 'zaehne-10', name: 'Strahle-Lächeln', hint: 'Mach bei 10 Kundinnen die Zähne weiß.', glyph: 'tooth', color: '#8CB4E8', has: (s) => s.totals.teeth >= 10 },
  { id: 'essensreste', name: 'Noch was vom Mittag?', hint: 'Zieh 25 Essensreste zwischen Zähnen raus.', glyph: 'leaf', color: '#E6D29A', has: (s) => s.totals.bits >= 25 },
  { id: 'sieb', name: 'Schweizer Käse', hint: 'Drück ein Eiter-Sieb leer.', glyph: 'sieve', color: '#F2C57C', has: (s) => s.totals.siebe >= 1 },
  { id: 'made', name: 'Da lebt was!', hint: 'Hol eine Made lebend aus einem Pickel.', glyph: 'maggot', color: '#A6E8C6', has: (s) => s.totals.maden >= 1 },
  { id: 'popel', name: 'Nasenbohrerin', hint: 'Zieh 5 Popel raus, ohne dass jemand niest.', glyph: 'nose', color: '#A9CBFF', has: (s) => s.totals.popel >= 5 },
  { id: 'glas', name: 'Volles Glas', hint: 'Mach ein ganzes Eiter-Glas voll.', glyph: 'jar', color: '#F4B6C2', has: (s) => s.totals.eiter >= JAR },
  { id: 'glas-10', name: 'Eiter-Königin', hint: 'Mach 10 Eiter-Gläser voll.', glyph: 'jar', color: '#C9A2E0', has: (s) => s.totals.eiter >= JAR * 10 },
  { id: 'druecken', name: 'Fass ohne Boden', hint: 'Drück in einer Runde 300 ml aus.', glyph: 'drop', color: '#F59E8B', has: (s) => s.totals.bestSqueeze >= 300 },
  { id: 'ohr', name: 'Hör mal!', hint: 'Putz ein dreckiges Ohr ganz sauber.', glyph: 'ear', color: '#A6E8C6', has: (s) => s.totals.ohren >= 1 },
  { id: 'schmalz', name: 'Kerzen-Fabrik', hint: 'Hol 30 Klumpen Ohrenschmalz raus.', glyph: 'candle', color: '#B9AFC9', has: (s) => s.totals.schmalz >= 30 },
  { id: 'kneifer', name: 'Ohrwurm', hint: 'Finde einen Ohrenkneifer.', glyph: 'bug', color: '#C7E3A5', has: (s) => s.totals.kneifer >= 1 },
  { id: 'fuss', name: 'Barfuß-Fee', hint: 'Mach eklige Füße wieder schön.', glyph: 'foot', color: '#F3B7D3', has: (s) => s.totals.fuesse >= 1 },
  { id: 'huehnerauge', name: 'Auge raus!', hint: 'Dreh 3 Hühneraugen raus.', glyph: 'corn', color: '#F59E8B', has: (s) => s.totals.huehneraugen >= 3 },
  { id: 'kaese', name: 'Käseplatte', hint: 'Hol 30 Stück Käse zwischen Zehen raus.', glyph: 'cheese', color: '#A9CBFF', has: (s) => s.totals.kaese >= 30 },
  { id: 'ruecken', name: 'Rückenwind', hint: 'Mach einen ekligen Rücken wieder schön.', glyph: 'back', color: '#A8D5E2', has: (s) => s.totals.ruecken >= 1 },
  { id: 'wachs', name: 'Ratsch!', hint: 'Reiß 10 Wachsstreifen mit einem Ruck ab.', glyph: 'wax', color: '#F4B6C2', has: (s) => s.totals.wachs >= 10 },
  { id: 'vulkan', name: 'Vulkan-Ausbruch', hint: 'Drück den Riesen auf dem Rücken aus.', glyph: 'volcano', color: '#C7E3A5', has: (s) => s.totals.vulkan >= 1 },
  { id: 'tattoos', name: 'Nadel-Künstlerin', hint: 'Stich alle 6 Tattoos.', glyph: 'needle', color: '#C9A2E0', has: (s) => s.tattoos.length >= MOTIFS.length },
  { id: 'pfusch', name: 'Abgeschminkt', hint: 'Wisch einer Kundin den Pfusch ab.', glyph: 'pad', color: '#F7A072', has: (s) => s.totals.pfusch >= 1 },
  { id: 'pfusch-10', name: 'Pfusch-Polizei', hint: 'Rette 10 verpfuschte Gesichter.', glyph: 'pad', color: '#8CB4E8', has: (s) => s.totals.pfusch >= 10 },
  // the grossest things
  { id: 'zeitlupe', name: 'In Zeitlupe', hint: 'Drück 5 Pickel ganz im Grünen aus.', glyph: 'burst', color: '#F7A072', has: (s) => s.totals.perfekt >= 5 },
  { id: 'kunstwerk', name: 'Ein Kunstwerk', hint: 'Drück 50 Pickel ganz im Grünen aus.', glyph: 'burst', color: '#C9A2E0', has: (s) => s.totals.perfekt >= 50 },
  { id: 'fliegen', name: 'Fliegenklatsche', hint: 'Klatsch 10 Fliegen auf dem Spiegel.', glyph: 'fly', color: '#F6E27F', has: (s) => s.totals.fliegen >= 10 },
  { id: 'schorf', name: 'Ein dicker Keks', hint: 'Zieh eine Kruste in einem Stück ab.', glyph: 'scab', color: '#F2D27A', has: (s) => s.totals.schorf >= 1 },
  { id: 'blasen', name: 'Wasserschaden', hint: 'Zieh 9 Blasen am Fuß die Haut ab.', glyph: 'blister', color: '#F3B7D3', has: (s) => s.totals.blasen >= 9 },
  { id: 'zehennagel', name: 'Nagelprobe', hint: 'Zieh einen eingewachsenen Nagel raus.', glyph: 'toenail', color: '#A6E8C6', has: (s) => s.totals.zehennagel >= 1 },
  { id: 'hals', name: 'Mach mal Aaah!', hint: 'Putz einen stinkenden Hals ganz sauber.', glyph: 'throat', color: '#C7E3A5', has: (s) => s.totals.hals >= 1 },
  { id: 'mandeln', name: 'Popcorn-Kino', hint: 'Drück 20 Stinke-Brocken aus Hälsen.', glyph: 'popcorn', color: '#A9CBFF', has: (s) => s.totals.mandeln >= 20 },
  { id: 'nabel', name: 'Bauchgefühl', hint: 'Hol alles aus einem Bauchnabel raus.', glyph: 'sweater', color: '#F4B6C2', has: (s) => s.totals.nabel >= 1 },
  { id: 'nabel-5', name: 'Juwelierin', hint: 'Hol 5 schwarze Steine aus Bauchnabeln.', glyph: 'ring', color: '#8CB4E8', has: (s) => s.totals.nabel >= 5 },
  // the make-up
  { id: 'erster-kuss', name: 'Erster Kuss', hint: 'Bekomm deinen ersten Kuss.', glyph: 'kiss', color: '#F7D2D9', has: (s) => s.totals.kisses >= 1 },
  { id: 'kuesse-100', name: '100 Küsse', hint: 'Sammle 100 Küsse.', glyph: 'kiss', color: '#E87A93', has: (s) => s.totals.kisses >= 100 },
  { id: 'perfekt-10', name: 'Zehnmal perfekt', hint: 'Hol 10-mal 3 Küsse.', glyph: 'star', color: '#F6E27F', has: (s) => s.totals.threeKiss >= 10 },
  { id: 'rot', name: 'Rote Lippen', hint: 'Schmink 10 Kundinnen rote Lippen.', glyph: 'kiss', color: '#E2687A', has: (s) => s.totals.lipsRed >= 10 },
  { id: 'glitzer', name: 'Glitzerfee', hint: 'Benutz Glitzer bei 10 Kundinnen.', glyph: 'sparkle', color: '#F3D58A', has: (s) => s.totals.glitter >= 10 },
  { id: 'brauen', name: 'Brauen-Künstlerin', hint: 'Gib 5 Kundinnen neue Augenbrauen.', glyph: 'brow', color: '#F3B7D3', has: (s) => s.totals.browshapes >= 5 },
  { id: 'gesicht', name: 'Das bin ich', hint: 'Bau ein eigenes Gesicht und schmink es.', glyph: 'face', color: '#A6E8C6', has: (s) => s.totals.free >= 1 },
  { id: 'frei-5', name: 'Nur zum Spaß', hint: 'Schmink 5-mal frei, ohne Auftrag.', glyph: 'face', color: '#F6E27F', has: (s) => s.totals.free >= 5 },
  { id: 'spiegel', name: 'Blitzblank', hint: 'Lass den Spiegel 10-mal ganz sauber.', glyph: 'mirror', color: '#BFE0E8', has: (s) => s.totals.cleanMirror >= 10 },
  // the salon
  { id: 'stern-1', name: 'In der Zeitung', hint: 'Hol den ersten Stern für deinen Salon.', glyph: 'paper', color: '#F6E27F', has: (s) => s.stars >= 1 },
  { id: 'stern-5', name: 'Fünf Sterne', hint: 'Hol alle 5 Sterne.', glyph: 'star', color: '#E2B85A', has: (s) => s.stars >= 5 },
  { id: 'umbau', name: 'Purer Luxus', hint: 'Kauf alle 5 Umbauten.', glyph: 'sofa', color: '#BFE0E8', has: (s) => DECOR.every((d) => !d.stars || s.decor.owned.includes(d.id)) },
  { id: 'kundinnen-25', name: '25 Kundinnen', hint: 'Schmink 25 Kundinnen.', glyph: 'heart', color: '#F4B6C2', has: (s) => s.totals.customers >= 25 },
  { id: 'kundinnen-100', name: '100 Kundinnen', hint: 'Schmink 100 Kundinnen.', glyph: 'heart', color: '#D9506F', has: (s) => s.totals.customers >= 100 },
  { id: 'geld-500', name: 'Erste 500 €', hint: 'Verdien insgesamt 500 €.', glyph: 'coin', color: '#F2D27A', has: (s) => s.totals.earned >= 500 },
  { id: 'geld-2000', name: 'Reich und schön', hint: 'Verdien insgesamt 2000 €.', glyph: 'coin', color: '#E2B85A', has: (s) => s.totals.earned >= 2000 },
  { id: 'woche', name: 'Eine Woche Salon', hint: 'Halte deinen Salon 7 Tage offen.', glyph: 'calendar', color: '#A9CBFF', has: (s) => s.day >= 8 },
  { id: 'deko', name: 'Schöner wohnen', hint: 'Stell 3 Extras in deinen Salon.', glyph: 'house', color: '#A6E8C6', has: (s) => s.decor.items.length >= 3 },
  { id: 'schwierig', name: 'Keine Angst', hint: 'Schaff 5 schwierige Kundinnen.', glyph: 'clock', color: '#F59E8B', has: (s) => s.totals.difficult >= 5 },
  { id: 'haertefall', name: 'Härter als hart', hint: 'Schaff einen Härtefall.', glyph: 'plaster', color: '#C9A2E0', has: (s) => s.totals.haerte >= 1 },
  { id: 'promi', name: 'Promi-Glanz', hint: 'Schmink einen Promi.', glyph: 'crown', color: '#F3D58A', has: (s) => s.totals.promi >= 1 },
  { id: 'aufgaben', name: 'Fleißig', hint: 'Schaff 15 Tagesaufgaben.', glyph: 'list', color: '#C7E3A5', has: (s) => s.totals.questsDone >= 15 },
  { id: 'herzen', name: 'Lieblings-Salon', hint: 'Hol 5 Herzen bei einer Stammkundin.', glyph: 'heart', color: '#E05A7A', has: (s) => Object.values(s.regulars).some((r) => r.hearts >= 5) },
  { id: 'feste', name: 'Feste feiern', hint: 'Schmink 5 Fest-Gäste.', glyph: 'rocket', color: '#8CB4E8', has: (s) => s.totals.feasts >= 5 },
  { id: 'nacht', name: 'Nachteule', hint: 'Schmink 3 Monster in der Nachtschicht.', glyph: 'owl', color: '#8C9BD9', has: (s) => s.totals.monster >= 3 },
  { id: 'monster-20', name: 'Monster-Salon', hint: 'Schmink 20 Monster.', glyph: 'bat', color: '#B9AFC9', has: (s) => s.totals.monster >= 20 },
  // the other places
  { id: 'strand', name: 'Erste Reise', hint: 'Hol deinen ersten Kuss am Strand.', glyph: 'postcard', color: '#A8D5E2', has: (s) => s.trips.strand.kisses >= 1 },
  { id: 'strand-sterne', name: 'Drei Seesterne', hint: 'Hol alle 3 Seesterne am Strand.', glyph: 'starfish', color: '#BFE0E8', has: (s) => s.trips.strand.stars >= 3 },
  { id: 'sonnenbrand', name: 'Pellkartoffel', hint: 'Zieh 2 Meter Haut ab.', glyph: 'peel', color: '#F6E27F', has: (s) => s.totals.haut >= 200 },
  { id: 'stacheln', name: 'Nadelkissen', hint: 'Zieh alle Stacheln aus einem Gesicht.', glyph: 'urchin', color: '#F3B7D3', has: (s) => s.totals.stacheln >= 1 },
  { id: 'seepocken', name: 'Klar Schiff!', hint: 'Kratz ein Gesicht frei von Muscheln.', glyph: 'barnacle', color: '#8CB4E8', has: (s) => s.totals.seepocken >= 1 },
  { id: 'qualle', name: 'Wackelpudding', hint: 'Befrei eine Kundin von ihrer Qualle.', glyph: 'jellyfish', color: '#A6E8C6', has: (s) => s.totals.qualle >= 1 },
  { id: 'schloss', name: 'Mutprobe', hint: 'Hol deinen ersten Kuss im Spukschloss.', glyph: 'castle', color: '#B9AFC9', has: (s) => s.trips.schloss.kisses >= 1 },
  { id: 'schloss-sterne', name: 'Drei Kürbisse', hint: 'Hol alle 3 Kürbisse im Spukschloss.', glyph: 'pumpkin', color: '#D9C6F0', has: (s) => s.trips.schloss.stars >= 3 },
  { id: 'mumie', name: 'Frisch ausgepackt', hint: 'Wickel eine Mumie ganz aus.', glyph: 'mummy', color: '#A8D5E2', has: (s) => s.totals.mumie >= 1 },
  { id: 'spinnen', name: 'Kammerjägerin', hint: 'Hol alle Spinnen-Eier aus einem Gesicht.', glyph: 'spider', color: '#F3B7D3', has: (s) => s.totals.spinnen >= 1 },
  { id: 'warzen', name: 'Eiskalt erwischt', hint: 'Frier alle Warzen ein und zerklopf sie.', glyph: 'wart', color: '#BFE0E8', has: (s) => s.totals.warzen >= 1 },
  { id: 'schleim', name: 'Gesundheit!', hint: 'Saug einer Kundin den Geister-Schleim ab.', glyph: 'ghost', color: '#8C9BD9', has: (s) => s.totals.schleim >= 1 },
  { id: 'wettkampf', name: 'Lampenfieber', hint: 'Mach bei einem Wettkampf mit.', glyph: 'mic', color: '#F2D27A', has: (s) => s.totals.contests >= 1 },
  { id: 'zehn', name: 'Zehn Punkte!', hint: 'Hol 10 Punkte von einer Richterin.', glyph: 'ten', color: '#F7A072', has: (s) => s.totals.tens >= 1 },
  { id: 'strand-pokal', name: 'Königin vom Strand', hint: 'Gewinn alle 3 Wettkämpfe am Strand.', glyph: 'cup', color: '#8FD3E0', has: (s) => s.trips.strand.won.length >= contestsAt('strand').length },
  { id: 'schloss-pokal', name: 'Königin der Nacht', hint: 'Gewinn alle 3 Wettkämpfe im Spukschloss.', glyph: 'cup', color: '#C9A2E0', has: (s) => s.trips.schloss.won.length >= contestsAt('schloss').length },
  // the stories
  story('lena', 'Lenas Hochzeit', 'Erleb Lenas ganze Geschichte.', '#F6C1D0'),
  story('mai', 'Mais Abschluss', 'Erleb Mais ganze Geschichte.', '#A9CBFF'),
  story('doris', 'Doris wird berühmt', "Erleb Doris' ganze Geschichte.", '#F3B7D3'),
  story('zeynep', 'Zeynep strahlt', 'Erleb Zeyneps ganze Geschichte.', '#C9E4D6'),
  story('amara', 'Amara ist ein Star', 'Erleb Amaras ganze Geschichte.', '#F2D27A'),
  story('helga', 'Helgas Gruselfilm', 'Erleb Helgas ganze Geschichte.', '#B9AFC9'),
  story('steffi', 'Steffi im Ziel', 'Erleb Steffis ganze Geschichte.', '#A6E8C6'),
  story('gundula', 'Gundula lächelt', 'Erleb Gundulas ganze Geschichte.', '#D7C4B0'),
  story('kunigunde', 'Königlich gut', 'Erleb die ganze Geschichte der Königin.', '#C9A2E0'),
  story('petra', 'Petra gibt auf', 'Bring Pfusch-Petra das Schminken bei.', '#F59E8B'),
  story('jule', 'Jule und der Dackel', 'Erleb Jules ganze Geschichte.', '#F6E27F'),
  story('karla', 'Karla sticht in See', 'Erleb Karlas ganze Geschichte.', '#8CB4E8'),
  story('ondina', 'Ondina taucht auf', 'Erleb Ondinas ganze Geschichte.', '#8FD8C8'),
  story('nofi', 'Nofi wacht auf', 'Erleb Nofis ganze Geschichte.', '#F2D27A'),
  story('hulda', 'Hulda hebt ab', 'Erleb Huldas ganze Geschichte.', '#D9C6F0'),
  story('vlada', 'Vlada sieht sich', 'Erleb Vladas ganze Geschichte.', '#F3A8B4'),
];

/** Stickers you have earned but not yet stuck in. */
export function newStickers(s: SaveData): string[] {
  return STICKERS.filter((st) => !s.stickers.includes(st.id) && st.has(s)).map((st) => st.id);
}
