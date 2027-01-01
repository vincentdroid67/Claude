// The game itself: one vanity table, many states.

import { Stage, quickPortrait } from '../render/stage';
import { STEAM_NEEDED, isPulled, type Pimple, type PimpleEvent, type PimpleSim } from '../render/pimples';
import { RAINBOW, STAR } from '../render/paint';
import { drawPowderBrush } from '../render/brush';
import { TISSUE, Tissue } from '../render/tissue';
import { PAD, Pad } from '../render/botch';
import { drawInstrument } from '../render/instruments';
import { STEPS, type Step } from '../render/dental';
import { THROAT_STEPS, type ThroatStep } from '../render/throat';
import { NAVEL_STEPS, type NavelStep } from '../render/navel';
import { EAR_STEPS, type EarStep } from '../render/ear';
import { BACK_STEPS, BACK_TISSUE, type BackStep } from '../render/back';
import { motifSvg } from '../render/tattoo';
import type { FeetStep } from '../render/foot';
import type { CoverTool } from '../render/covers/cover';
import type { Critter } from '../render/maggot';
import type { PimpleKind } from '../game/customer';
import { CATEGORIES, PRODUCTS, RARE_PRODUCTS, productById, tierOf, type Category, type Kind, type Product } from '../data/catalog';
import { TOOLS, type ToolId } from '../data/tools';
import { SENSITIVE_ZONE, traitById } from '../data/traits';
import { regularById } from '../data/regulars';
import { AWAY, placeById, type Place, type PlaceId } from '../data/places';
import { COVER_TALK, coverById } from '../data/covers';
import { contestById, type Contest } from '../data/contests';
import { afterVisit, newRegularState, regularCustomer, whenSheComes, MAX_HEARTS } from '../game/regulars';
import { BONUS_MONEY, checkQuests, makeQuests, questDef } from '../game/quests';
import { STICKERS, newStickers } from '../game/stickers';
import { frameLook, glanceOf, sameTitle } from '../game/glance';
import { REGULARS } from '../data/regulars';
import { CHAIR_ZONE, CHANDELIER_TIP, COFFEE_TIP, DECOR, FISH_TIME, decorById, type Decor, type DecorSlot } from '../data/decor';
import { THANKS } from '../data/monsters';
import { LETTERS, PETRA_PAGES } from '../data/petra';
import { MOTIFS, MOTIF_INFO } from '../data/motifs';
import { isBrowType } from '../data/brows';
import { isSpot, type Customer } from '../game/customer';
import { customersToday, planned } from '../game/day';
import { checkReq, evaluate, EMPTY_ANALYSIS, type Analysis, type SkinStats, type Verdict } from '../game/evaluate';
import { JAR, JAR_PRICE, ML, jarsFilled } from '../game/jar';
import { BIG_JOBS, TREATMENTS, isTreatment, reqLabel, type Treatment } from '../game/orders';
import { viewOn } from '../game/season';
import { isPowder, powderTone } from '../game/powder';
import { squeezeFace } from '../game/squeeze';
import { nightShift } from '../game/monsters';
import { starsFor } from '../game/stars';
import { MAX_POINTS, contestNow, contestant, cupsOf, enteredToday, lacking, verdictOf, win, type Outcome } from '../game/contest';
import { celebrate, countKisses, dawn, freshPlace, isOpen, kissesHere, ladderOf, readAbout, starsHere, travel } from '../game/places';
import { duePage, lettersLit, petraLoses, petraOpen, pointsLeft, turnPage } from '../game/petra';
import { addPhoto, buy, defaultSave, getStore, loadSave, newCounters, normalize, placeDecor, writeSave, COUNTER_KEYS, SAVE_KEY, type Counters, type Photo, type SaveData } from '../game/save';
import { mix } from '../game/color';
import { breakable, genitive } from '../game/words';
import { clamp } from '../render/geom';
import type { Fly } from '../render/flies';
import { MAX_BACKUP_BYTES, packSave, unpackSave } from '../game/backup';
import { MAX_FACES, designLook, faceCustomer, newFace, surpriseFace, type FaceDesign } from '../game/faces';
import { button, clear, euro, h, reducedMotion, reveal, wait } from './dom';
import { download, pickFile } from './files';
import { photoCard, photoFileName } from './photo-card';
import { builderTable, nameNote } from './builder';
import { Treatments, type SkinTool } from './treatments';
import { Dentist, TOOL_NAMES, type Chair } from './dentist';
import { ThroatDoctor, THROAT_TOOL_NAMES } from './throat-doctor';
import { NavelDoctor, NAVEL_TOOL_NAMES } from './navel-doctor';
import { EarDoctor, EAR_TOOL_NAMES } from './ear-doctor';
import { BackDoctor, BACK_TOOL_NAMES, type BackChair } from './back-doctor';
import { FootDoctor, FEET_TOOL_NAMES, POLISH } from './foot-doctor';
import { CoverDoctor } from './cover-doctor';
import { Praise, burst, slowDown } from './show';
import { coverArt } from './cover-icons';
import { GROSS_ICONS } from './gross-icons';
import { fillSign, starNews, starPaper, starSheet, starSign, starsTitle } from './stars';
import { drive, placePicture, signpost, travelSheet } from './travel';
import { newsCard, newspaper } from './paper';
import { CHEERS, contestPoster, jury, scoreboard, tasteCard, triumph } from './contest';
import { cupSvg } from './contest-art';
import { botchNote, isPetra, neonSign } from './petra';
import { BELL, ICONS, MOON, browArt, decorArt, heartSvg, jarArt, kissSvg, polishArt, productArt, stickerArt } from './art';
import { nameFrame, paintFrame, type Frame } from './frame';
import { tableTop } from './frame-art';
import type { Front } from './front';
import { hangSign, logo, titleTable, type TitleGoal } from './title';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { language, loadTexts, setLanguage, tr, trAny, type Lang, type Text } from '../i18n';
import { tuneFor } from '../music/compose';
import { playTune, updateMusic } from '../music/player';
import { obeySwitches, switchRows } from './switches';

type Phase = 'title' | 'page' | 'book' | 'intro' | CloseUp | 'skin' | 'makeup' | 'votes' | 'result' | 'faces' | 'builder';
/** Between the skin and the make-up, one after the other. */
const STATIONS = ['teeth', 'throat', 'ear', 'back', 'navel', 'feet'] as const;
type Station = (typeof STATIONS)[number];
/** What covers a face at another place comes off before the skin. */
type CloseUp = 'cover' | Station;
type MakeupTool = 'paint' | 'eraser' | 'cloth';
type Focus = 'home' | 'face' | 'eyes' | 'lips';

const SLOTS: Text[] = ['10 Uhr', '13 Uhr', '16 Uhr'];
const NIGHT_SLOTS: Text[] = ['22 Uhr', '0 Uhr', '3 Uhr'];

const FOCUS_OF: Record<Kind, Focus> = {
  foundation: 'home',
  concealer: 'face',
  contour: 'face',
  blush: 'face',
  highlight: 'face',
  shadow: 'eyes',
  liner: 'eyes',
  mascara: 'eyes',
  brow: 'eyes',
  stencil: 'eyes',
  lipstick: 'lips',
  gloss: 'lips',
  glitter: 'face',
  gems: 'face',
  freckles: 'face',
  lashes: 'eyes',
};

const HOW_TO: Record<Kind, Text> = {
  foundation: 'Verteile sie über das ganze Gesicht.',
  concealer: 'Tupf auf rote Stellen.',
  contour: 'Unter die Wangenknochen.',
  blush: 'Auf die Wangen.',
  highlight: 'Pinsel oben über die Wangenknochen.',
  shadow: 'Auf das Augenlid.',
  liner: 'Am Wimpernrand entlang.',
  mascara: 'Über die Wimpern streichen.',
  brow: 'Über die Augenbrauen.',
  stencil: 'Wähle eine Form. Dann tippe auf jede Braue.',
  lipstick: 'Male die Lippen aus.',
  gloss: 'Über die Lippen.',
  glitter: 'Streu ihn mit dem Finger.',
  gems: 'Tippe, wo ein Stein hin soll.',
  freckles: 'Tupf über Nase und Wangen.',
  lashes: 'Tippe auf ein Auge.',
};

/** Powders: a brush follows the finger. */
const BRUSHED: Kind[] = ['contour', 'blush', 'highlight', 'shadow'];

/** What a customer pays at most, bonus included. */
const maxPay = (c: Customer) => Math.round(c.pay * (traitById(c.trait)?.payFactor ?? 1));

const RAINBOW_SWATCH = 'conic-gradient(#FF8FC7, #FFD966, #8EE3B5, #8CC8FF, #C9A2FF, #FF8FC7)';

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

/** So much closer comes the mirror when a perfect one swells up. */
const CLOSER = 1.25;

const SKIN_HINT: Record<SkinTool, Text> = {
  finger: 'Tippe auf einen Pickel.',
  pinzette: 'Tippe auf ein Haar.',
  dampf: 'Halt das Dampftuch aufs Gesicht.',
  maske: 'Streich die Creme aufs Gesicht.',
  streifen: 'Tippe auf die Nase.',
  tissue: 'Wisch über das Gesicht.',
  cloth: 'Wisch über den Spiegel.',
  pad: 'Wisch den Pfusch ab.',
};

const DENTAL_ART: Record<Step, string> = { stocher: ICONS.toothpick, kratzer: ICONS.scaler, buerste: ICONS.toothbrush, wasser: ICONS.water, licht: ICONS.lamp };

const THROAT_ART: Record<ThroatStep, string> = { staebchen: ICONS.swab, schaber: GROSS_ICONS.scraper };

const EAR_ART: Record<EarStep, string> = { haken: ICONS.earHook, staebchen: ICONS.swab };

const BACK_ART: Record<BackStep, string> = { wachs: ICONS.wax, druecken: ICONS.finger, tuch: ICONS.tissue, nadel: ICONS.needle };

const NAVEL_ART: Record<NavelStep, string> = { zange: ICONS.tweezers, staebchen: ICONS.swab, haken: ICONS.earHook };

const FEET_ART: Record<FeetStep, string> = { raspel: ICONS.grater, korken: ICONS.corkscrew, naehnadel: GROSS_ICONS.sewing, kneifzange: GROSS_ICONS.pliers, spatel: ICONS.spatula, lack: ICONS.polish };

const TO_STATION: Record<Station, Text> = { teeth: 'Weiter zu den Zähnen', throat: 'Weiter zum Hals', ear: 'Weiter zum Ohr', back: 'Weiter zum Rücken', navel: 'Weiter zum Bauchnabel', feet: 'Weiter zu den Füßen' };

const TOOL_ART: Record<ToolId, string> = { pinzette: ICONS.tweezers, dampf: ICONS.steam, maske: ICONS.mask, streifen: ICONS.strip };

/** She reminds you once before the make-up. */
const FORGOTTEN: Record<Treatment, Text> = {
  mask: 'Und meine Gesichtsmaske? Die wollte ich doch!',
  strip: 'Und meine Nase? Die ist voller Mitesser!',
  pluck: 'Und wer zupft meine Brauen?',
};

const STICKS = { pus: 'Da klebt noch Eiter! Wisch das bitte ab.', blood: 'Da ist noch Blut! Wisch das bitte ab.', rotz: 'Ich habe noch Rotz im Gesicht! Wisch das bitte ab.' } as const satisfies Record<string, Text>;

/** What is wrong with her, in a few words. */
function troubles(c: Customer): string {
  const all = [c.cover ? tr(coverById(c.cover).trouble) : '', c.botched ? tr('Pfusch im Gesicht') : '', tr('{n} Pickel', { n: c.pimples.filter(isSpot).length }), c.pimples.every(isSpot) ? '' : tr('eine Rotznase'), c.look.smile ? tr('eklige Zähne') : '', c.throat ? tr('Stinke-Atem') : '', c.ear ? tr('ein verstopftes Ohr') : '', c.back ? tr('einen Rücken voller Pickel') : '', c.navel ? tr('einen vollen Bauchnabel') : '', c.feet ? tr('Käsefüße') : ''].filter(Boolean);
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} ${tr('und')} ${all[all.length - 1]}` : all[0];
}

/** What comes one after the other: "die Haut, dann die Zähne, dann das Make-up". */
function plan(c: Customer): string {
  const steps: Text[] = [...(c.cover ? [coverById(c.cover).first] : []), ...(c.botched ? ['das Abwischen' as const] : []), 'die Haut', ...(c.look.smile ? ['die Zähne' as const] : []), ...(c.throat ? ['der Hals' as const] : []), ...(c.ear ? ['das Ohr' as const] : []), ...(c.back ? ['der Rücken' as const] : []), ...(c.navel ? ['der Bauchnabel' as const] : []), ...(c.feet ? ['die Füße' as const] : []), 'das Make-up'];
  return steps.map((s) => tr(s)).join(`, ${tr('dann')} `);
}

/** What one customer's skin gave you. `back`: those on her back, they do not count as clean or messy. */
function newStats() {
  return { popped: 0, clean: 0, messy: 0, back: 0, mitesser: 0, beulen: 0, riesig: 0, zysten: 0, haare: 0, siebe: 0, maden: 0, popel: 0, vulkan: 0, perfekt: 0, fliegen: 0, schorf: 0, ml: 0 };
}

const addCounts = <T extends Counters>(base: T, more: Partial<Counters>): T => ({ ...base, ...Object.fromEntries(COUNTER_KEYS.map((k) => [k, base[k] + (more[k] ?? 0)])) });

function popLine(p: Pimple, clean: boolean): Text {
  if (p.kind === 'popel') return clean ? pick(['Das war ALLES in meiner Nase?!', 'Ahh! Endlich wieder Luft!']) : pick(['HAAAA-TSCHI!', 'Ha… ha… HATSCHI!']);
  if (p.kind === 'schorf') return clean ? pick(['Am STÜCK! Darf ich die behalten?', 'Die ist ja so dick wie ein KEKS!']) : pick(['Endlich ab! Aber das blutet.', 'Jetzt habe ich Krusten-Krümel überall!']);
  if (!clean && p.kind === 'made') return pick(['Sie ist GEPLATZT?! In mir drin?!', 'Iiih! Nur noch Matsch!']);
  if (!clean) return p.kind === 'haar' ? pick(['Aua! Es ist abgerissen.', 'Autsch! Zu schnell!']) : pick(['Aua! Das blutet ja!', 'Autsch. Das gibt eine Narbe.']);
  switch (p.kind) {
    case 'mitesser':
      return pick(['Ihh, so lang?', 'Was war DAS denn?']);
    case 'riesig':
      return pick(['Was zum …? Die war ja riesig!', 'Ihh! Das ist ja überall!']);
    case 'zyste':
      return pick(['Ist das … Käse?', 'Wie Zahnpasta! Ihh!']);
    case 'sieb':
      return pick(['Das kam aus ALLEN Löchern!', 'Ich habe jetzt ein Sieb im Gesicht?!']);
    case 'made':
      return pick(['DIE HAT IN MIR GEWOHNT?!', 'Iiih! Sie lebt! Mach sie weg!']);
    case 'haar':
      return pick(['So lang war das Haar?', 'Autsch! Aber danke.']);
    default:
      return pick(['Uff. Danke.', 'Oh, das tat gut.', 'Ihh! Ist das von mir?']);
  }
}

/** The face as a small picture that is good enough to share. */
function photoOf(stage: Stage): string {
  const c = stage.portrait(480);
  const webp = c.toDataURL('image/webp', 0.82);
  // Safari cannot write WebP and would hand out a huge PNG
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.75);
}

/** So many pixels a long word may stick into the padding of the speech bubble. */
const TIGHT = 4;
/** How many pixels the longest word of this text is too wide. */
const missing = (e: HTMLElement): number => {
  e.style.width = 'min-content';
  const need = e.offsetWidth;
  e.style.width = '';
  return need - e.offsetWidth;
};

/** Rough outline of the head in face space: steam only works on the face. */
const onFace = (fx: number, fy: number) => Math.hypot((fx - 200) / 115, (fy - 265) / 155) < 1;

/** Lets the sounds and the music begin. */
function wakeUp(): void {
  sfx.unlockAudio();
  updateMusic();
}

export class Game {
  private save: SaveData;
  private store = getStore();
  private stage: Stage;
  private phase: Phase = 'title';
  private day: Customer[] = [];
  /** From its poster until you are back at the appointments: the curtain hangs behind the mirror. */
  private contest: Contest | null = null;
  /** who comes tonight. Empty until the night shift begins. */
  private monsters: Customer[] = [];
  private portraits = new Map<string, string>();
  private cur: Customer | null = null;
  /** her face before you start, for the before-and-after picture */
  private before = '';
  /** make-up just for fun: no order, no clock, no money. The id its photo gets. */
  private free: string | null = null;
  /** only squeezing: what this round gave before the face in the mirror, and the record from before the round */
  private squeeze: { ml: number; popped: number; faces: number; record: number } | null = null;
  /** the photo you tapped last among your own faces */
  private faceKey = '';
  /** Buttons work again from this moment on. The second tap of a double tap must not hit what lies there next. */
  private tapsFrom = 0;

  // elements
  private frame: Frame;
  private app: HTMLElement;
  private top: HTMLElement;
  private glassUi: HTMLElement;
  private tableUi: HTMLElement;
  private sheet: HTMLElement;
  private noteBox: HTMLElement;
  private bubbleBox: HTMLElement;
  private hintBox: HTMLElement;
  private gaugeBox: HTMLElement;
  private praise: Praise;
  private centerBox: HTMLElement;
  private reqEls: HTMLElement[] = [];

  // input
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch0 = 0;
  private cursor: { x: number; y: number; r: number; kind: 'soft' | 'ring' | 'brush' | 'tissue' | 'pad' | 'dental'; color?: string } | null = null;
  private tissue = new Tissue();
  private pad = new Pad();
  private lastWipe: [number, number] | null = null;

  // skin phase
  private skinTool: SkinTool = 'finger';
  private stats = newStats();
  private steaming: { x: number; y: number } | null = null;
  /** the finger that holds the hair or the booger */
  private gripId = -1;
  private puffIn = 0;
  private steamShown = -1;
  private unfocusAt = 0;
  private gaugeShown = -1;
  private warnedResidue = false;
  private warnedNose = false;
  /** how much of a booger was out when it last squelched */
  private snotOut = 0;
  private crawled = false;
  /** millilitres of all time when the jar on the table was drawn last */
  private jarShown = 0;
  /** 0..1: how far the hand is with rubbing a peephole into a dirty mirror */
  private rubbed = 1;
  private saidGlass = false;
  private saidFly = false;
  private warnedWish = false;
  private treat: Treatments | null = null;

  // close-ups: what covers the face, teeth, throat, ear, back, belly button or feet
  private coverDoctor: CoverDoctor | null = null;
  private dentist: Dentist | null = null;
  private throatDoctor: ThroatDoctor | null = null;
  private earDoctor: EarDoctor | null = null;
  private backDoctor: BackDoctor | null = null;
  private navelDoctor: NavelDoctor | null = null;
  private footDoctor: FootDoctor | null = null;
  /** she reminded you once that something is still dirty */
  private warnedDirt = false;

  // make-up phase
  private mkTool: MakeupTool = 'paint';
  private category: Category = 'haut';
  private productId: string | null = null;
  private shadeOf: Record<string, number> = {};
  private shelfShown: Category | null = null;
  private analysis: Analysis = EMPTY_ANALYSIS;
  private analysisTimer = 0;
  private zoomed = true;
  private doneReqs = new Set<number>();
  private painting = false;

  private bubbleTimer = 0;
  private shopTab: 'makeup' | 'tools' | 'decor' | 'umbau' = 'makeup';
  /** hearts of a regular after her visit, for the receipt */
  private resultHearts: number | null = null;
  /** points Petra has lost with this customer */
  private petraLost = 0;
  /** this contest has just brought a new cup */
  private newCup = false;
  /** clean pops in a row, across customers */
  private streak = 0;
  /** news after a customer: tasks done, presents, stickers */
  private news: string[] = [];
  private telling = false;
  private sheetClosed: (() => void) | null = null;
  /** who opened the sheet: for people with a keyboard or a screen reader */
  private sheetFrom: Element | null = null;
  private albumTab: 'sticker' | 'kundinnen' | 'fotos' = 'sticker';
  private toastBox: HTMLElement;
  // customers in a hurry
  private timeLeft = 0;
  private timerShown = -1;
  private late = false;

  private embedded: boolean;
  /** A new version of the game waits for a good moment. */
  private outdated = false;

  /** The title page stands there already. The game goes on with it and switches the light on. */
  constructor(front: Front, opts: { restore?: unknown; embedded?: boolean } = {}) {
    this.embedded = opts.embedded ?? false;
    this.save = loadSave(this.store);
    // Without storage (some preview frames) take the progress the host kept for us.
    const kept = (opts.restore as { save?: unknown } | undefined)?.save;
    if (kept && (!this.store || this.store.getItem(SAVE_KEY) === null)) this.save = normalize(kept);
    obeySwitches(this.save.settings);
    this.streak = this.save.totals.cleanStreak;

    this.frame = front.frame;
    const { canvas } = front.frame;
    ({ app: this.app, top: this.top, glassUi: this.glassUi, tableUi: this.tableUi, sheet: this.sheet } = front.frame);
    ({ centerBox: this.centerBox, noteBox: this.noteBox, bubbleBox: this.bubbleBox, gaugeBox: this.gaugeBox, hintBox: this.hintBox, toastBox: this.toastBox } = front.frame);

    this.praise = new Praise(this.glassUi);

    this.stage = new Stage(canvas);
    this.stage.onTick = (dt, slow) => this.tick(dt, slow);
    this.stage.overlay = (ctx) => this.drawCursor(ctx);
    this.stage.calm = reducedMotion();
    this.stage.goo.onSplat = (kind, size) => this.onSplat(kind, size);
    this.stage.goo.onSquash = (kind) => this.onSquash(kind);
    this.stage.flies.onBuzz = () => this.onFly();
    this.stage.flies.onSip = () => sfx.sfxSip();

    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e.pointerId));
    canvas.addEventListener('pointercancel', (e) => this.onUp(e.pointerId));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.app.addEventListener('click', (e) => performance.now() < this.tapsFrom && e.stopPropagation(), { capture: true });
    // sound may only start after a touch. For some phones that is only when the finger leaves the glass
    for (const touch of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(touch, wakeUp, { capture: true });
    // … or somebody tapped the title page before the game was there
    if (navigator.userActivation?.hasBeenActive) wakeUp();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        // a call came in: not every phone says that the finger is gone
        for (const id of [...this.pointers.keys()]) this.onUp(id);
        sfx.sfxSquish(0);
        sfx.restAudio();
        this.persist();
        this.renewNow();
        return;
      }
      sfx.wakeAudio();
      if (this.phase === 'title' && this.sheet.hidden) {
        // the app may have slept for days: another season, another guest
        this.applyDecor();
        this.loadDay();
      }
    });
    window.addEventListener('popstate', () => {
      if (!this.sheet.hidden) this.closeSheet(false);
    });
    document.addEventListener('keydown', (e) => e.key === 'Escape' && this.closeSheet());

    this.applyLanguage();
    this.applyDecor();
    this.loadDay();
    this.showTitle(front);
    this.app.classList.remove('dark');
    front.handOver((goal) => this.open(goal));
  }

  /** Speaks the language the player chose. */
  private applyLanguage(): void {
    setLanguage(this.save.settings.lang);
    nameFrame(this.frame);
  }

  /** Who has an appointment now: the customers of the day, or the monsters of the night. */
  private get shift(): Customer[] {
    return this.save.night ? this.monsters : this.day;
  }

  /** The colours of the wall: around the mirror (light, dark) and behind the customer (top, bottom). */
  private get wall(): string[] {
    return frameLook(glanceOf(this.save)).wall;
  }

  /** Paints the salon the way the player decorated it. On the way only the mirror comes along. */
  private applyDecor(): void {
    const d = this.save.decor;
    const { night } = this.save;
    const away = placeById(this.save.place);
    const look = frameLook(glanceOf(this.save));
    const { wall, bulbs } = look;
    paintFrame(this.frame, look);
    playTune(tuneFor(this.save));
    const { lost, read } = this.save.petra;
    // her sign hangs across the street from the first page about her until the last
    const petra = read > 0 && read < PETRA_PAGES.length ? lettersLit(lost) : undefined;
    this.stage.setRoom({
      wall: [wall[2], wall[3]],
      light: bulbs.length === 1 ? bulbs[0] : '#FFE2A0',
      items: away ? [] : d.items,
      view: night ?? viewOn(new Date()),
      night: !!night,
      petra,
      place: away?.id,
      show: this.contest && away ? { curtain: away.curtain, star: away.star } : undefined,
      cups: away ? [] : cupsOf(this.save),
    });
    this.portraits.clear();
    // the notes on the mirror show the new wall too
    if (this.phase === 'book') this.centerBox.querySelectorAll<HTMLImageElement>('.appt-face').forEach((img, i) => (img.src = this.portraitOf(this.shift[i])));
  }

  // ================================================================ save

  private persist(): void {
    writeSave(this.store, this.save);
  }

  /** Plain data that is enough to continue the game. */
  snapshot(): { save: SaveData } {
    return { save: this.save };
  }

  /** A new version of the game is here. */
  renew(): void {
    this.outdated = true;
    this.renewNow();
  }

  /** Starts it when nobody is in the middle of something: on the title, or behind the player's back between two customers. */
  private renewNow(): void {
    const free = this.phase === 'title' || (this.phase === 'book' && document.hidden);
    // what cannot be saved would be gone
    if (this.outdated && free && this.sheet.hidden && writeSave(this.store, this.save)) location.reload();
  }

  private loadDay(): void {
    const save = planned(this.save, new Date());
    if (save !== this.save) {
      this.save = save;
      this.persist();
    }
    this.day = customersToday(this.save);
    this.portraits.clear();
    // three new tasks when the day begins, made for today's customers
    if (this.save.quests.day !== this.save.day) {
      const list = makeQuests({ day: this.save.day, customers: this.day, owned: this.save.dayOwned }, this.save.seedBase);
      this.save = { ...this.save, quests: { day: this.save.day, list, bonus: false }, dayStats: newCounters() };
      this.persist();
    }
    this.loadNight();
  }

  private loadNight(): void {
    const { day: n, night, dayOwned, seedBase, dayStars } = this.save;
    this.monsters = night ? nightShift(n, night, dayOwned, seedBase, dayStars) : [];
  }

  /** After the last customer the salon can open once more: for monsters. */
  private startNight(): void {
    this.save = { ...this.save, night: placeById(this.save.place)?.night ?? viewOn(new Date()) };
    this.persist();
    this.loadNight();
    this.applyDecor();
    this.showBook();
    this.pauseTaps();
    sfx.sfxOwl();
  }

  /** Today's tasks, as a card on the table. */
  private questCard(): HTMLElement {
    const q = this.save.quests;
    return h(
      'div',
      { class: 'quests' },
      h('p', { class: 'quests-head' }, h('span', {}, tr('Aufgaben für heute')), h('span', { class: 'quests-gift' }, tr(q.bonus ? 'Geschenk abgeholt' : 'Alle 3: Geschenk'))),
      ...q.list.map((x) => {
        const def = questDef(x.id);
        if (!def) return null;
        const have = Math.min(x.target, this.save.dayStats[def.key]);
        return h(
          'p',
          { class: `quest${x.done ? ' done' : ''}` },
          h('span', { class: 'box', 'aria-hidden': 'true' }),
          h('span', { class: 'quest-text' }, def.text(x.target)),
          h('span', { class: 'quest-count' }, x.done ? `+${euro(x.reward)}` : `${have}/${x.target}`),
        );
      }),
    );
  }

  /** Small notes that slide in at the top of the mirror, one after another. */
  private async showNews(): Promise<void> {
    if (this.telling) return;
    this.telling = true;
    while (this.news.length) {
      const text = this.news.shift()!;
      clear(this.toastBox);
      this.toastBox.append(h('p', { class: 'toast' }, text));
      sfx.sfxPaper();
      await wait(2300);
    }
    clear(this.toastBox);
    this.telling = false;
  }

  private portraitOf(c: Customer): string {
    let url = this.portraits.get(c.id);
    if (!url) {
      const wall = this.wall;
      url = quickPortrait(c, 180, [wall[2], wall[3]]).toDataURL('image/jpeg', 0.85);
      this.portraits.set(c.id, url);
    }
    return url;
  }

  private doneToday(c: Customer) {
    return this.save.today.find((d) => d.id === c.id) ?? null;
  }

  // ================================================================ chrome

  private renderTop(): void {
    clear(this.top);
    if (this.phase === 'title') return;
    if (this.free || this.phase === 'faces' || this.phase === 'builder') {
      this.top.append(h('span', { class: 'plate' }, tr('Frei schminken')));
      return;
    }
    if (this.squeeze) {
      this.top.append(h('span', { class: 'plate' }, tr('Nur ausdrücken')), h('span', { class: 'plate' }, tr('Rekord: {n} ml', { n: this.save.totals.bestSqueeze })));
      return;
    }
    const timer = this.cur?.timeLimit && (this.phase === 'skin' || this.phase === 'makeup') ? h('span', { class: 'plate timer', role: 'timer' }) : null;
    this.top.append(h('span', { class: 'plate' }, tr(this.save.night ? 'Nacht {n}' : 'Tag {n}', { n: this.save.day })));
    // your money would tell who has won
    if (this.phase === 'votes') return;
    if (timer) this.top.append(timer);
    else if (this.phase === 'book' || this.phase === 'result') this.top.append(this.sign());
    this.top.append(h('span', { class: 'plate money', role: 'img', 'aria-label': tr('Geld: {n} Euro', { n: this.save.money }) }, euro(this.save.money)));
    if (timer) this.showTimer(timer);
  }

  /** The sign with the stars. A tap tells more. */
  private sign(): HTMLElement {
    return starSign(this.save, () => this.openSheet(starsTitle(this.save.place), starSheet(this.save)));
  }

  private showTimer(el = this.top.querySelector<HTMLElement>('.timer')): void {
    if (!el) return;
    const sec = Math.max(0, Math.ceil(this.timeLeft));
    el.textContent = sec > 0 ? tr('Noch {time}', { time: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` }) : tr('Zu spät');
    el.classList.toggle('hurry', sec > 0 && sec <= 20);
    el.classList.toggle('late', sec === 0);
  }

  /** Counts down while you work on a customer in a hurry. */
  private timerTick(dt: number): void {
    const c = this.cur;
    if (!c?.timeLimit || this.late || !this.sheet.hidden || (this.phase !== 'skin' && this.phase !== 'makeup')) return;
    this.timeLeft -= dt;
    const sec = Math.max(0, Math.ceil(this.timeLeft));
    if (sec !== this.timerShown) {
      this.timerShown = sec;
      this.showTimer();
      if (sec > 0 && sec <= 5) buzz(15);
    }
    if (this.timeLeft <= 0) {
      this.late = true;
      this.say(tr('Oh nein! Jetzt komme ich zu spät.'), 3.5);
      sfx.sfxBell();
      buzz(60);
    }
  }

  private setPhase(p: Phase): void {
    if (this.app.dataset.phase !== p) this.pauseTaps();
    this.phase = p;
    this.app.dataset.phase = p;
    this.noteBox.classList.toggle('away', p === 'cover');
    this.renderTop();
  }

  private pauseTaps(ms = 350): void {
    this.tapsFrom = performance.now() + ms;
  }

  /** The next screen comes in a moment. Until then nothing on the table counts. */
  private soon(ms: number, next: () => void): void {
    this.pauseTaps(ms + 350);
    window.setTimeout(next, ms);
  }

  private hint(text: string | null): void {
    clear(this.hintBox);
    if (text) this.hintBox.append(h('p', { class: 'tape' }, text));
  }

  private say(text: string, seconds = 3.2): void {
    clear(this.bubbleBox);
    window.clearTimeout(this.bubbleTimer);
    const b = h('p', { class: 'bubble' }, text);
    this.bubbleBox.append(b);
    // a long word may come closer to the edge. Hyphens only when that is not enough: whole words are easier to read
    b.classList.toggle('long', missing(b) > 0);
    if (missing(b) > TIGHT) {
      b.textContent = breakable(text);
      b.style.overflowWrap = 'break-word';
    }
    this.bubbleTimer = window.setTimeout(() => {
      b.classList.add('out');
      window.setTimeout(() => b.remove(), 300);
    }, seconds * 1000);
  }

  private quiet(): void {
    clear(this.bubbleBox);
    window.clearTimeout(this.bubbleTimer);
  }

  // ================================================================ title

  /** `front`: the title page from before the game was here. */
  private showTitle(front?: Front): void {
    this.free = null;
    this.squeeze = null;
    this.setPhase('title');
    this.stage.setCustomer(null);
    this.stage.markers = false;
    clear(this.noteBox);
    this.quiet();
    this.hint(null);
    this.gauge(null);
    const now = glanceOf(this.save);
    const sign = now.served ? this.sign() : null;
    if (front && sameTitle(front.glance, now)) {
      // everything stands there already, only the stars were missing. A finger may just be on a button
      if (sign) hangSign(this.centerBox.querySelector('.sign'), sign);
      return;
    }
    clear(this.centerBox);
    this.centerBox.append(logo(sign));
    clear(this.tableUi);
    this.tableUi.append(titleTable(now, (goal) => this.open(goal)));
    this.renewNow();
  }

  private open(goal: TitleGoal): void {
    const ways: Record<TitleGoal, () => void> = {
      book: () => this.showBook(),
      squeeze: () => this.startSqueeze(),
      faces: () => this.showFaces(),
      shop: () => this.openShop(),
      album: () => this.openAlbum(),
      settings: () => this.openSettings(),
    };
    ways[goal]();
  }

  // ================================================================ appointment book

  /** A page of the newspaper: a sign and the cutting on the mirror, on the table what it means for you. */
  private showPage(sign: HTMLElement | null, paper: HTMLElement, card: HTMLElement, buttons: HTMLElement = button(tr('Weiter'), () => this.showBook(), { class: 'btn primary big' })): void {
    this.setPhase('page');
    // several pages at once: a quick second tap must not skip one
    this.pauseTaps();
    this.stage.setCustomer(null);
    clear(this.noteBox);
    this.quiet();
    this.hint(null);
    clear(this.centerBox);
    this.centerBox.append(h('div', { class: 'star-page' }, sign, paper));
    clear(this.tableUi);
    this.tableUi.append(h('div', { class: 'book-table' }, card, buttons));
    buzz(40);
  }

  /** Something new has begun. Nobody was here yet today: then the day begins again with it. */
  private startAfresh(): void {
    if (this.save.today.length || this.save.night) return;
    this.save = { ...this.save, dayStars: this.save.stars, plan: null, quests: { ...this.save.quests, day: 0 } };
    this.loadDay();
  }

  /** A new star: the newspaper writes about it, and you see what it brings. */
  private showStar(): void {
    this.save = this.rewards(celebrate(this.save));
    this.startAfresh();
    this.persist();
    const { place, day, photos } = this.save;
    const n = starsHere(this.save);
    const sign = starSign(this.save);
    sign.children[n - 1].classList.add('new');
    this.showPage(sign, starPaper(place, n, day, photos[0]), starNews(place, n));
    sfx.sfxStar();
  }

  /** The newspaper writes about Botch-Petra across the street. */
  private showPetra(page: number): void {
    this.save = turnPage(this.save);
    this.startAfresh();
    this.persist();
    const { headline, lines } = PETRA_PAGES[page];
    const last = page === PETRA_PAGES.length - 1;
    // the first page switches her sign on, the last one shows it in your salon. In between one letter after another goes out.
    const goesOut = page > 0 && !last;
    const sign = neonSign(goesOut ? LETTERS - page : LETTERS, goesOut);
    if (!goesOut) sign.classList.add('fresh');
    const { lost } = this.save.petra;
    const goal: [string, string][] = goesOut && petraOpen(this.save.petra) ? [[tr('Noch {n} {n|Punkt|Punkte}.', { n: pointsLeft(lost) }), tr('Dann ist das Schild ganz aus.')]] : [];
    this.showPage(sign, newspaper(this.save.day, tr(headline), last ? this.save.photos[0]?.img : this.petraPhoto()), newsCard(tr(last ? 'Neu in deinem Salon' : 'Neu gegenüber'), [...lines.map(([bold, text]): [string, string] => [tr(bold), tr(text)]), ...goal]));
    this.applyDecor();
    sfx.sfxNeon(goesOut);
  }

  /** The newspaper writes about a place where the salon can go now. */
  private showPlace(to: Place): void {
    this.save = readAbout(this.save, to.id);
    this.persist();
    this.showPage(
      signpost(to),
      newspaper(this.save.day, tr(to.headline), placePicture(to.id)),
      newsCard(tr('Neuer Ort: {name}', { name: tr(to.name) }), [[tr(to.text), tr(to.news)], [tr('Dein Salon kann jetzt reisen.'), tr('Zurück geht es immer.')]]),
      h('div', { class: 'row' }, button(tr('Später'), () => this.showBook(), { class: 'btn' }), button(tr('Hinfahren'), () => this.go(to.id), { class: 'btn primary wide' })),
    );
    sfx.sfxPaper();
  }

  /** The poster for tonight, in front of the curtain. */
  private showPoster(contest: Contest): void {
    this.contest = contest;
    this.applyDecor();
    const missing = lacking(contest, this.save.owned);
    this.showPage(
      null,
      contestPoster(contest, placeById(this.save.place)!, this.save.trips[contest.place].won.includes(contest.id)),
      tasteCard(contest, missing),
      h(
        'div',
        { class: 'row' },
        button(tr('Zurück'), () => this.showBook(), { class: 'btn' }),
        // back from the shop the poster looks again whether something is missing
        missing.length ? button(tr('Laden'), () => this.openShop('makeup', () => this.showPoster(contest)), { class: 'btn' }) : null,
        button(tr('Mitmachen'), () => this.startCustomer(contestant(contest, this.save)), { class: 'btn primary wide' }),
      ),
    );
    sfx.sfxPaper();
  }

  /** Nobody is waiting: before the first customer of a day, or after the last one. */
  private get canLeave(): boolean {
    return !this.save.today.length || this.shift.every((c) => this.doneToday(c));
  }

  private openTravel(): void {
    this.openSheet(tr('Reisen'), travelSheet(this.save, this.canLeave, (to) => this.go(to)));
  }

  /** Packs up and drives off. In the evening it is a drive through the night. */
  private go(to: PlaceId): void {
    this.closeSheet();
    this.save = travel(this.save.today.length ? dawn(this.save) : this.save, to);
    this.persist();
    this.loadDay();
    // until the van has passed nothing counts
    this.setPhase('page');
    clear(this.tableUi);
    this.pauseTaps(2000);
    void drive(this.glassUi, () => {
      this.applyDecor();
      this.showBook();
    });
  }

  /** Petra the way she walks around: with her own make-up. */
  private petraPhoto(): string {
    const reg = REGULARS.find((r) => r.rival)!;
    const her = regularCustomer(reg, newRegularState(reg), 0, this.save.day, this.save.dayOwned);
    return quickPortrait({ ...her, pimples: [] }, 300, [this.wall[2], this.wall[3]], 'head').toDataURL('image/jpeg', 0.85);
  }

  private showBook(): void {
    if (this.contest) {
      this.contest = null;
      this.applyDecor();
    }
    const { place } = this.save;
    if (starsFor(kissesHere(this.save), ladderOf(place)) > starsHere(this.save)) return this.showStar();
    const page = place === 'salon' ? duePage(this.save) : null;
    if (page !== null) return this.showPetra(page);
    const next = this.canLeave ? freshPlace(this.save) : undefined;
    if (next) return this.showPlace(next);
    sfx.sfxPaper();
    this.setPhase('book');
    this.stage.setCustomer(null);
    this.cur = null;
    clear(this.noteBox);
    this.quiet();
    this.gauge(null);
    clear(this.centerBox);
    const night = !!this.save.night;
    const slots = night ? NIGHT_SLOTS : SLOTS;
    const open = this.shift.filter((c) => !this.doneToday(c));
    const notes = h('div', { class: `book${open.length ? '' : ' over'}` });
    this.shift.forEach((c, i) => {
      const done = this.doneToday(c);
      const isNext = c === open[0];
      const note = h(
        'button',
        {
          type: 'button',
          class: `appt${night ? ' night' : ''}${done ? ' done' : ''}${isNext ? ' next' : ''}`,
          style: { '--tilt': `${[-1.6, 1.2, -0.6][i]}deg` } as unknown as Partial<CSSStyleDeclaration>,
          disabled: !!done,
          'aria-label': `${tr(slots[i])}: ${c.name}, ${trAny(c.title)}`,
        },
        h('img', { class: 'appt-face', src: this.portraitOf(c), alt: '' }),
        h(
          'span',
          { class: 'appt-text' },
          h('span', { class: 'appt-time' }, tr(slots[i])),
          h('span', { class: 'appt-name' }, `${c.name}, ${c.age}`),
          h('span', { class: 'appt-title' }, trAny(c.title)),
          h('span', { class: 'appt-pay' }, done ? tr('Verdient: {price}', { price: euro(done.earned) }) : tr('Lohn bis {price}', { price: euro(maxPay(c)) })),
        ),
        c.botched && !done ? h('span', { class: 'trait-tape petra-tape' }, tr(botchNote(c)!.tape)) : null,
        c.trait && !done ? h('span', { class: 'trait-tape' }, tr(traitById(c.trait)!.label)) : null,
        c.regular && !done && !isPetra(c) ? h('span', { class: 'trait-tape regular-tape' }, tr('Stammkundin {n}/{of}', { n: c.regular.chapter + 1, of: c.regular.of })) : null,
        c.feast && !done ? h('span', { class: 'trait-tape feast-tape' }, tr('Fest-Gast')) : null,
        done ? h('span', { class: 'stamp', html: `${tr('Fertig')}<span class="stamp-kisses">${[0, 1, 2].map((k) => kissSvg(k < done.kisses)).join('')}</span>` }) : null,
      );
      if (!done) note.addEventListener('click', () => this.startCustomer(c));
      notes.append(note);
    });
    this.centerBox.append(notes);
    void this.showNews();
    // on very short phones the notes scroll: the next one has to be in sight
    const up = notes.querySelector<HTMLElement>('.next');
    if (up) notes.scrollTop = up.offsetTop + up.offsetHeight + 4 - notes.clientHeight;
    const trips = !night && AWAY.some((p) => isOpen(this.save, p.id)) ? button(tr('Reisen'), () => this.openTravel(), { class: 'btn' }) : null;

    clear(this.tableUi);
    if (open.length > 0) {
      this.hint(open.length === 3 ? tr(night ? 'Drei Monster warten. Tippe auf einen Zettel.' : 'Drei Kundinnen warten. Tippe auf einen Zettel.') : null);
      this.tableUi.append(
        h(
          'div',
          { class: 'book-table' },
          this.questCard(),
          button(tr('{name} hereinbitten', { name: open[0].name }), () => this.startCustomer(open[0]), { class: 'btn primary big' }),
          h(
            'div',
            { class: 'row' },
            button(tr('Laden'), () => this.openShop(), { class: 'btn' }),
            night ? null : button(tr('Album'), () => this.openAlbum(), { class: 'btn' }),
            trips,
            button(tr('Menü'), () => this.showTitle(), { class: 'btn' }),
            // nobody has to work at night
            night ? button(tr('Nächster Tag'), () => this.nextDay(), { class: 'btn' }) : null,
          ),
        ),
      );
    } else {
      const contest = night || enteredToday(this.save) ? undefined : contestNow(this.save);
      this.hint(contest ? tr('Heute Abend ist ein Wettkampf!') : null);
      const moon = night ? null : button([h('span', { class: 'moon', html: MOON }), tr('Nachtschicht')], () => this.startNight(), { class: 'btn big night-btn' });
      const earned = this.save.today.reduce((s, d) => s + d.earned, 0);
      const kisses = this.save.today.reduce((s, d) => s + d.kisses, 0);
      this.tableUi.append(
        h(
          'div',
          { class: 'book-table' },
          h(
            'div',
            { class: 'receipt short' },
            h('p', { class: 'receipt-head' }, night ? tr('Nachtschicht geschafft!') : tr('Feierabend! Tag {n} geschafft.', { n: this.save.day })),
            h('p', { class: 'line' }, h('span', {}, tr('Heute verdient')), h('b', {}, euro(earned))),
            h('p', { class: 'line' }, h('span', {}, tr('Küsse')), h('b', {}, tr('{n} von {of}', { n: kisses, of: this.save.today.length * 3 }))),
            h('p', { class: 'line' }, h('span', {}, tr('Eiter im Glas')), h('b', {}, `+${this.save.dayStats.eiter} ml`)),
            h('p', { class: 'line' }, h('span', {}, tr('Aufgaben')), h('b', {}, tr('{n} von {of}', { n: this.save.quests.list.filter((q) => q.done).length, of: this.save.quests.list.length }))),
          ),
          contest ? h('div', { class: 'row evening' }, button([h('span', { class: 'moon', html: cupSvg(placeById(place)!.star) }), tr('Wettkampf')], () => this.showPoster(contest), { class: 'btn big primary' }), moon) : moon,
          h(
            'div',
            { class: 'row' },
            button(tr('Laden'), () => this.openShop(), { class: 'btn' }),
            trips,
            button(tr('Nächster Tag'), () => this.nextDay(), { class: `btn wide${contest ? '' : ' primary'}` }),
          ),
        ),
      );
    }
  }

  private nextDay(): void {
    const { night } = this.save;
    this.save = dawn(this.save);
    this.persist();
    this.loadDay();
    if (night) this.applyDecor();
    this.showBook();
    this.pauseTaps();
  }

  // ================================================================ a customer arrives

  /** Somebody new in front of the mirror: everything starts from the beginning. */
  private sitDown(c: Customer): void {
    this.cur = c;
    this.stats = newStats();
    this.jarShown = this.eiter;
    this.steamShown = -1;
    this.analysis = EMPTY_ANALYSIS;
    this.productId = null;
    this.doneReqs.clear();
    this.warnedResidue = false;
    this.warnedNose = false;
    this.saidGlass = this.saidFly = false;
    this.warnedWish = false;
    this.coverDoctor = null;
    this.dentist = null;
    this.throatDoctor = null;
    this.earDoctor = null;
    this.backDoctor = null;
    this.navelDoctor = null;
    this.footDoctor = null;
    this.timeLeft = this.timeFor(c);
    this.timerShown = -1;
    this.late = false;
    this.stage.setCustomer(c);
    this.stage.startSkin();
    this.treat = new Treatments({
      stage: this.stage,
      hint: (t) => this.hint(t),
      say: (t, s) => this.say(t, s),
      popped: (p) => this.countPop(p, true),
      changed: () => this.treatmentStep(),
    });
    for (const sim of [this.stage.pimples, this.stage.back?.sim]) {
      if (!sim) continue;
      if (c.trait === 'empfindlich') {
        sim.zoneSoft = SENSITIVE_ZONE.soft;
        sim.zoneHard = SENSITIVE_ZONE.hard;
      }
      if (this.has('sessel')) {
        sim.zoneSoft -= CHAIR_ZONE.soft;
        sim.zoneHard += CHAIR_ZONE.hard;
      }
    }
    const home = this.stage.homeCam();
    if (!reducedMotion()) {
      this.stage.cam = { x: home.x, y: home.y + 320, z: 1 };
      this.stage.zoomHome(0.9);
    }
  }

  private has(decor: string): boolean {
    return this.save.decor.owned.includes(decor);
  }

  /** Seconds a customer in a hurry gives you. The fish make her wait longer. */
  private timeFor(c: Customer): number {
    return c.timeLimit ? c.timeLimit + (this.has('aquarium') ? FISH_TIME : 0) : 0;
  }

  /** She gets up. Then the next screen comes. */
  private slideOut(next: () => void): void {
    const home = this.stage.homeCam();
    if (reducedMotion()) return next();
    this.stage.zoomTo(home.x, home.y + 360, 1, 0.55);
    this.soon(560, next);
  }

  private startCustomer(c: Customer): void {
    sfx.sfxClick();
    this.sitDown(c);
    this.before = photoOf(this.stage);
    this.setPhase('intro');
    clear(this.centerBox);
    this.hint(null);
    this.renderNote(true);
    window.setTimeout(() => this.phase === 'intro' && this.cur === c && this.say(trAny(c.wish), 6), reducedMotion() ? 0 : 700);
    clear(this.tableUi);
    this.tableUi.append(
      h(
        'div',
        { class: 'intro-table' },
        h('p', { class: 'table-text' }, tr('{name} hat {list}. Erst {plan}.', { name: c.name, list: troubles(c), plan: plan(c) })),
        c.botched ? h('p', { class: 'table-text trait-text' }, h('b', {}, tr(botchNote(c)!.tape)), ' ', tr(botchNote(c)!.text)) : null,
        c.regular && !isPetra(c) ? h('p', { class: 'table-text trait-text' }, h('b', {}, tr(c.regular.chapter === 0 ? 'Neue Stammkundin!' : '{name} kommt wieder!', { name: c.name })), ' ', tr('Teil {n} von {of} ihrer Geschichte.', { n: c.regular.chapter + 1, of: c.regular.of })) : null,
        c.contest ? h('p', { class: 'table-text trait-text' }, h('b', {}, tr('Wettkampf!')), ' ', tr('Das ist dein Model. Drei Richterinnen schauen zu.')) : null,
        c.trait ? h('p', { class: 'table-text trait-text' }, h('b', {}, tr(traitById(c.trait)!.label)), ' ', tr(traitById(c.trait)!.text), c.timeLimit ? ` ${tr('Du hast {time} Minuten.', { time: `${Math.floor(this.timeFor(c) / 60)}:${String(this.timeFor(c) % 60).padStart(2, '0')}` })}` : '') : null,
        button(tr('Los geht’s'), () => (c.cover ? this.startCover() : this.startSkin()), { class: 'btn primary big' }),
      ),
    );
  }

  /** The order, as a sticky note on the mirror. */
  private renderNote(open: boolean): void {
    const c = this.cur;
    clear(this.noteBox);
    this.reqEls = [];
    if (!c) return;
    const list = h('ul', { class: 'reqs' });
    c.reqs.forEach((r, i) => {
      const li = h('li', { class: `req${this.doneReqs.has(i) ? ' done' : ''}` }, h('span', { class: 'box', 'aria-hidden': 'true' }), h('span', {}, breakable(reqLabel(r))));
      this.reqEls.push(li);
      list.append(li);
    });
    const note = h(
      'button',
      { type: 'button', class: `order${open ? '' : ' small'}`, 'aria-expanded': String(open), 'aria-label': tr('Auftrag') },
      h('span', { class: 'tape-strip', 'aria-hidden': 'true' }),
      c.trait ? h('span', { class: 'trait-tape' }, tr(traitById(c.trait)!.label)) : null,
      h('span', { class: 'order-head' }, breakable(trAny(c.title))),
      list,
      h('span', { class: 'order-count' }),
    );
    note.addEventListener('click', () => {
      const small = note.classList.toggle('small');
      note.setAttribute('aria-expanded', String(!small));
      sfx.sfxPaper();
    });
    this.noteBox.append(note);
    this.updateNoteCount();
  }

  private updateNoteCount(): void {
    const c = this.cur;
    const el = this.noteBox.querySelector('.order-count');
    if (!c || !el) return;
    el.textContent = tr('{n} von {of}', { n: this.doneReqs.size, of: c.reqs.length });
  }

  // ================================================================ skin

  private startSkin(): void {
    sfx.sfxClick();
    this.setPhase('skin');
    this.quiet();
    this.stage.markers = true;
    this.skinTool = this.stage.botch ? 'pad' : 'finger';
    this.pad.fresh();
    this.noteBox.querySelector('.order')?.classList.add('small');
    this.hint(tr(SKIN_HINT[this.skinTool]));
    this.renderSkinTable();
    this.stage.invalidate();
  }

  /** The first treatment on the order that is still to do. */
  private openTreatment(): Treatment | null {
    const i = this.cur?.reqs.findIndex((r, k) => isTreatment(r) && !this.doneReqs.has(k)) ?? -1;
    return i < 0 ? null : (this.cur!.reqs[i].kind as Treatment);
  }

  /** A treatment got one step further. */
  private treatmentStep(): void {
    const care = this.stage.care;
    const hairs = care?.strays.left || this.stage.pimples?.pimples.some((p) => p.kind === 'haar' && !p.popped);
    if ((this.skinTool === 'maske' && care?.maskDone) || (this.skinTool === 'streifen' && care?.stripDone) || (this.skinTool === 'pinzette' && !hairs)) this.skinTool = 'finger';
    this.runAnalysis();
    this.hint(this.treat?.next ?? this.nextHint());
    this.renderSkinTable();
  }

  private nextHint(): string {
    if (this.stage.goo.crawling) return tr('Die Made haut ab! Zerquetsch sie.');
    const open = this.stage.pimples?.pimples.filter((p) => !p.popped) ?? [];
    if (open.some(isSpot)) return tr(this.stats.popped ? 'Tippe auf den nächsten Pickel.' : 'Tippe auf einen Pickel.');
    if (open.length) return tr('Tippe auf die Nase.');
    if (this.squeeze) return tr('Alles leer! Die Nächste wartet schon.');
    if (this.openTreatment()) return this.todo();
    if (this.stage.pimples?.sticky) return tr('Geschafft! Jetzt noch sauber wischen.');
    return tr(this.glassNext ? 'Die Haut ist sauber. Jetzt putz den Spiegel!' : 'Alles sauber! Weiter geht es.');
  }

  /** The skin is wiped, but it still sticks to the glass in front of it. Helga likes it that way. */
  private get glassNext(): boolean {
    const { pimples, goo } = this.stage;
    return pimples?.left === 0 && !pimples.sticky && !this.squeeze && !this.lovesGoo() && goo.coverage() > 0.02;
  }

  /** The last bit of the botch job is off: now you see what is under it. */
  private botchGone(): void {
    this.cursor = null;
    this.skinTool = 'finger';
    this.runAnalysis();
    this.say(tr(this.cur && isPetra(this.cur) ? 'Huch! So sehe ich aus?' : pick(['Da bin ich wieder!', 'Endlich! Das bin ja ich!'])), 2.8);
    this.hint(this.nextHint());
    this.renderSkinTable();
    sfx.sfxPling();
    buzz([20, 40, 20]);
    this.stage.invalidate();
  }

  /** What is left to do on the skin, in one short line. */
  private todo(): string {
    const { botch } = this.stage;
    if (botch?.on) return tr('Noch {n} % Pfusch.', { n: Math.round((1 - botch.progress) * 100) });
    const open = this.stage.pimples?.pimples.filter((p) => !p.popped) ?? [];
    const left = open.filter(isSpot).length;
    const wish = this.openTreatment();
    if (left > 0) return tr(left < open.length ? 'Noch {n} Pickel und 1 Popel.' : 'Noch {n} Pickel.', { n: left });
    if (open.length) return tr('Da hängt noch ein Popel.');
    return wish ? tr('Jetzt noch: {wish}.', { wish: reqLabel({ kind: wish }) }) : tr('Alle Pickel sind weg.');
  }

  private renderSkinTable(): void {
    const sim = this.stage.pimples;
    if (!sim) return;
    clear(this.tableUi);
    const wish = this.openTreatment();
    const next = wish ? TREATMENTS[wish] : this.glassNext ? 'cloth' : null;
    const tool = (id: SkinTool, icon: string, label: Text, done = false) =>
      button([h('span', { class: 'tool-art', html: icon }), h('span', { class: 'tool-label' }, tr(label))], () => this.setSkinTool(id), {
        class: `tool${this.skinTool === id ? ' on' : ''}${next === id ? ' wanted' : ''}`,
        'aria-pressed': String(this.skinTool === id),
        disabled: done,
      });
    const left = sim.left;
    const focused = sim.active !== null || !!this.treat?.canLeave;
    const care = this.stage.care;
    // when you only squeeze, the finger is enough
    const has = (id: ToolId) => !this.squeeze && this.save.owned.includes(id);
    const extra = TOOLS.filter((t) => has(t.id)).length;
    const many = extra > 0;
    const tools = this.stage.botch?.on
      ? h('div', { class: 'tools one' }, tool('pad', ICONS.eraser, 'Wattepad'))
      : h(
          'div',
          { class: `tools${many ? ' many' : ''}${extra > 2 ? ' two-rows' : ''}` },
          tool('finger', ICONS.finger, many ? 'Drücken' : 'Ausdrücken'),
          has('pinzette') ? tool('pinzette', ICONS.tweezers, 'Pinzette') : null,
          has('dampf') ? tool('dampf', ICONS.steam, 'Dampf') : null,
          has('maske') ? tool('maske', ICONS.mask, 'Maske', care?.maskDone) : null,
          has('streifen') ? tool('streifen', ICONS.strip, 'Streifen', care?.stripDone) : null,
          tool('tissue', ICONS.tissue, many ? 'Abwischen' : 'Haut abwischen'),
          tool('cloth', ICONS.cloth, many ? 'Spiegel' : 'Spiegel putzen'),
        );
    this.tableUi.append(
      h(
        'div',
        { class: 'skin-table' },
        h('div', { class: 'skin-head' }, h('p', { class: 'table-text' }, this.todo()), this.jar()),
        tools,
        h(
          'div',
          { class: 'row' },
          focused ? button(tr('Ganzes Gesicht'), () => this.unfocus(), { class: 'btn' }) : this.squeeze ? button(tr('Aufhören'), () => this.endSqueeze(), { class: 'btn' }) : null,
          this.squeeze
            ? button(tr('Nächstes Gesicht'), () => this.nextSqueeze(), { class: `btn${left === 0 ? ' primary' : ''}` })
            : button(this.nextLabel(), () => this.leaveSkin(), { class: `btn${left === 0 && !wish ? ' primary' : ''}` }),
        ),
      ),
    );
  }

  /** What was in the jar before this face, in millilitres. */
  private get eiter(): number {
    return this.squeeze ? this.squeeze.ml : this.save.totals.eiter;
  }

  /** The jar on the table shows what came out so far. */
  private jar(): HTMLElement {
    const all = this.eiter + this.stats.ml;
    const before = (this.jarShown % JAR) / JAR;
    // for a moment you see it full, then there is a new one
    const full = jarsFilled(this.jarShown, all) > 0;
    this.jarShown = all;
    const ml = full ? JAR : all % JAR;
    return h('div', { class: 'jar', role: 'img', 'aria-label': tr('Eiter-Glas: {n} von {of} Milliliter', { n: ml, of: JAR }), html: `${jarArt(before, ml / JAR)}<span>${this.squeeze ? `${all} ml` : full ? tr('Voll!') : `${ml} ml`}</span>` });
  }

  private setSkinTool(t: SkinTool): void {
    sfx.sfxClick();
    this.skinTool = t;
    if (t === 'tissue') this.tissue.fresh();
    const active = this.stage.pimples?.active;
    if (active && !(t === 'finger' && active.kind !== 'haar') && !(t === 'pinzette' && active.kind === 'haar')) this.unfocus();
    if (t !== 'pinzette' && t !== 'cloth' && this.treat?.canLeave) this.treat.leave();
    this.hint(this.treat?.next ?? tr(t === 'pinzette' && this.stage.care?.strays.left ? 'Tippe auf die Augenbrauen.' : SKIN_HINT[t]));
    this.renderSkinTable();
  }

  private focusPimple(id: number): void {
    const sim = this.stage.pimples;
    if (!sim) return;
    const p = sim.pimples[id];
    this.treat?.leave(false);
    sim.active = p;
    sim.pressure = 0;
    sim.holding = false;
    sim.pinchTarget = null;
    this.unfocusAt = 0;
    const zoom: Record<PimpleKind, number> = { pustel: 4, mitesser: 4, beule: 3.3, riesig: 2.7, zyste: 3.5, haar: 3.6, sieb: 3, made: 3, popel: 2.9, vulkan: 2, schorf: 3.8 };
    // the hair points downwards: look a bit lower so the pulled hair stays in view
    this.stage.zoomTo(p.kind === 'popel' ? 200 : p.x, p.y + (p.kind === 'haar' ? 22 : p.kind === 'popel' ? 32 : 8), zoom[p.kind], 0.5);
    if (p.kind === 'haar') {
      this.skinTool = 'pinzette';
      this.hint(tr('Halt das Haar mit der Pinzette. Zieh langsam.'));
      this.gauge(null);
    } else if (p.kind === 'popel') {
      this.skinTool = 'finger';
      this.hint(tr('Pack den Popel. Zieh ganz langsam.'));
      this.gauge(null);
    } else if (p.kind === 'schorf') {
      this.skinTool = 'finger';
      this.hint(tr('Pack die Kruste. Zieh ganz langsam.'));
      this.gauge(null);
    } else {
      this.skinTool = 'finger';
      this.hint(tr(p.kind === 'zyste' && sim.steam < STEAM_NEEDED ? 'Die sitzt tief. Erst Dampf, dann drücken.' : p.kind === 'made' ? 'Da lebt was! Drück es raus, ohne loszulassen.' : 'Gedrückt halten. Bleib im grünen Bereich.'));
      this.gauge(0);
    }
    if (this.stage.goo.coverage(0.3, 0.75) > 0.01) this.rubbed = 0;
    buzz(12);
    sfx.sfxClick();
    this.renderSkinTable();
  }

  /** Goo in front of what you want to see: a hand rubs a peephole, round and round. */
  private rubTick(dt: number): void {
    const { w, h, goo } = this.stage;
    const R = 34;
    const at = (t: number): [number, number] => [w / 2 + Math.cos(t * 16) * t * w * 0.24, h / 2 + Math.sin(t * 16) * t * w * 0.24];
    const end = reducedMotion() ? 1 : Math.min(1, this.rubbed + dt / 0.5);
    while (this.rubbed < end) {
      const from = at(this.rubbed);
      this.rubbed = Math.min(end, this.rubbed + 0.02);
      goo.wipe(...from, ...at(this.rubbed), R);
    }
    const [x, y] = at(end);
    this.cursor = end < 1 ? { x, y, r: R, kind: 'soft' } : null;
    sfx.sfxWipe();
    this.stage.invalidate();
  }

  private unfocus(): void {
    if (this.rubbed < 1) this.cursor = null;
    this.rubbed = 1;
    const sim = this.stage.pimples;
    if (sim) {
      sim.release();
      sim.active = null;
      sim.holding = false;
      sim.pinchTarget = null;
    }
    this.unfocusAt = 0;
    sfx.sfxSquish(0);
    this.treat?.leave();
    this.stage.zoomHome(0.5);
    this.gauge(null);
    this.stage.expr = { ...this.stage.expr, eyes: 'open' };
    if (this.phase === 'skin') {
      this.hint(this.nextHint());
      this.renderSkinTable();
    }
  }

  /** What you squeeze right now: in her face, on her back, or at her toe. Nothing like that is in her throat or her belly button. */
  private get sim(): PimpleSim | null | undefined {
    const { back, feet, pimples } = this.stage;
    return this.phase === 'back' ? back?.sim : this.phase === 'feet' ? feet?.ingrown?.sim : this.phase === 'throat' || this.phase === 'navel' ? null : pimples;
  }

  /** Pressure meter: null hides it. */
  private gauge(pressure: number | null): void {
    if (pressure === null) {
      clear(this.gaugeBox);
      this.gaugeShown = -1;
      return;
    }
    const { sim } = this;
    const soft = sim?.zoneSoft ?? 0.35;
    const hard = sim?.zoneHard ?? 0.76;
    if (!this.gaugeBox.firstChild) {
      this.gaugeBox.append(
        h(
          'div',
          { class: 'gauge', role: 'meter', 'aria-label': tr('Druck'), 'aria-valuemin': '0', 'aria-valuemax': '100' },
          h('span', { class: 'zone soft', style: { width: `${soft * 100}%` } }, tr('zu sanft')),
          h('span', { class: 'zone good', style: { width: `${(hard - soft) * 100}%` } }, tr('gut')),
          h('span', { class: 'zone hard', style: { width: `${(1 - hard) * 100}%` } }, tr('zu fest')),
          h('span', { class: 'needle' }),
        ),
      );
    }
    if (Math.abs(pressure - this.gaugeShown) < 0.004) return;
    this.gaugeShown = pressure;
    const g = this.gaugeBox.firstChild as HTMLElement;
    g.setAttribute('aria-valuenow', String(Math.round(pressure * 100)));
    g.style.setProperty('--p', String(pressure));
    g.dataset.zone = pressure > hard ? 'hard' : pressure >= soft ? 'good' : 'soft';
  }

  private onPimpleEvent(ev: PimpleEvent): void {
    switch (ev.type) {
      case 'spurt':
        sfx.sfxPop(true);
        buzz(45);
        break;
      case 'ooze':
        sfx.sfxDrip();
        break;
      case 'tickle':
        sfx.sfxSniff();
        buzz([20, 60, 30]);
        this.stage.react({ eyes: 'closed', browLift: 1 }, 0.9);
        this.say(tr(pick(['Ha… haaa…', 'Das kitzelt! Ha…'])), 1.4);
        this.hint(tr('Langsamer! Sonst muss sie niesen.'));
        break;
      case 'crack':
        sfx.sfxCrackle();
        buzz(8);
        break;
      case 'tight':
        sfx.sfxCreak(1);
        buzz([20, 30, 20]);
        this.stage.react({ eyes: 'squeeze', browLift: 1 }, 0.5);
        this.hint(tr('Langsamer! Sonst reißt die Kruste.'));
        break;
      case 'back':
        this.hint(tr('Sie kriecht zurück! Drück schnell weiter.'));
        break;
      case 'deep':
        this.say(tr(pick(['Die sitzt zu tief!', 'Aua, die geht so nicht raus.'])), 1.8);
        this.hint(tr('Zu tief! Nimm zuerst das Dampftuch.'));
        break;
      case 'ouch':
        sfx.sfxOuch();
        if (ev.pimple.scab) {
          sfx.sfxRip();
          this.hint(tr('Gerissen! Zieh den Rest langsam ab.'));
        }
        buzz([70, 40, 70], 300);
        this.stage.react({ eyes: 'squeeze', browLift: 0 }, 0.7);
        this.say(tr(pick(['Autsch!', 'Aua! Nicht so fest!', 'Hey! Vorsichtig!', 'Das tut weh!'])), 1.6);
        break;
      case 'swell': {
        const { x, y } = ev.pimple;
        this.quiet();
        this.hint(null);
        this.gauge(null);
        slowDown(this.stage);
        this.stage.zoomTo(x, y, this.stage.cam.z * CLOSER, 1.2);
        break;
      }
      case 'pop': {
        const p = ev.pimple;
        const watch = burst(this.stage);
        if (ev.perfect) this.perfect(p);
        if (p.kind === 'popel') {
          if (ev.clean) sfx.sfxPop(false);
          else {
            sfx.sfxSneeze();
            this.stage.react({ eyes: 'squeeze', browLift: 0 }, 0.9);
          }
        } else if (p.kind === 'haar') sfx.sfxPluck(!ev.clean);
        else if (p.scab) {
          sfx.sfxRip();
          sfx.sfxCrumble();
        }
        else sfx.sfxPop(p.kind !== 'pustel' && p.kind !== 'mitesser');
        if (!watch) buzz(ev.clean ? [25, 30, 50] : [90, 40, 140]);
        this.countPop(p, ev.clean);
        this.say(tr(this.lovesGoo() && !ev.clean && !isPulled(p.kind) ? pick(['Jaaa! Wie im Horrorfilm!', 'Mehr! Mehr Blut!']) : watch && p.kind !== 'made' ? pick(['Das war ein KUNSTWERK!', 'Wow! Alles in EINEM Schuss!', 'Nochmal! Bitte nochmal!']) : popLine(p, ev.clean)), 2.4);
        this.gauge(null);
        if (p === this.stage.pimples?.active) this.unfocusAt = performance.now() + Math.max(1500, watch + 600);
        this.hint(this.stage.pimples?.left === 0 ? tr('Alle Pickel sind weg!') : null);
        this.renderSkinTable();
        break;
      }
    }
  }

  /** The finger was in the green the whole time. */
  private perfect(p: Pimple): void {
    this.stats.perfekt++;
    const { sim } = this;
    this.praise.show(p.kind, sim?.row ?? 0);
  }

  private countPop(p: Pimple, clean: boolean): void {
    const st = this.stats;
    st.ml += ML[p.kind];
    if (this.squeeze) this.keepRecord(ML[p.kind]);
    if (p.kind === 'popel') {
      if (clean) st.popel++;
      return;
    }
    this.streak = clean ? this.streak + 1 : 0;
    st.popped++;
    if (clean) st.clean++;
    else st.messy++;
    if (p.kind === 'mitesser') st.mitesser++;
    if (p.kind === 'beule' || p.kind === 'riesig') st.beulen++;
    if (p.kind === 'riesig') st.riesig++;
    if (p.kind === 'zyste') st.zysten++;
    if (p.kind === 'haar') st.haare++;
    if (p.kind === 'sieb') st.siebe++;
    if (p.kind === 'made' && clean) st.maden++;
    if (p.kind === 'schorf' && clean) st.schorf++;
  }

  /** A back is no work of art: its pimples fill the jar, but nobody asks how clean they came out. */
  private countBack(p: Pimple, perfect: boolean): void {
    const st = this.stats;
    // the small ones on a back go by themselves
    if (perfect && (p.kind === 'vulkan' || this.phase === 'feet')) this.perfect(p);
    st.ml += ML[p.kind];
    st.back++;
    if (p.kind === 'mitesser') st.mitesser++;
    if (p.kind === 'beule') st.beulen++;
    if (p.kind === 'vulkan') st.vulkan++;
  }

  private onSplat(kind: string, size: number): void {
    sfx.sfxSplat(size);
    if (size > 30) buzz(18, 90);
    if (!this.saidGlass && this.phase === 'skin' && kind !== 'blood') {
      this.saidGlass = true;
      const lines: Text[] = this.lovesGoo() ? ['Herrlich! Lass das ruhig dran.', 'Schön eklig!'] : ['Ihh! Der ganze Spiegel!', 'Bäh! Das klebt am Spiegel!'];
      const c = this.cur;
      window.setTimeout(() => this.phase === 'skin' && this.cur === c && this.say(tr(pick(lines)), 2.2), 900);
    }
  }

  private onSquash(kind: Critter): void {
    sfx.sfxSquash();
    buzz([30, 30, 60]);
    const lines: Text[] = kind === 'kneifer' ? ['KNACK! Oh, igitt!', 'Der war ja RIESIG!'] : ['Du hast sie ZERDRÜCKT?!', 'Iiih! Die ist geplatzt!', 'Matsch! Bäh!'];
    this.say(tr(pick(this.lovesGoo() ? ['Wundervoll! Mach das nochmal!', 'Dieses Geräusch! Herrlich!'] : lines)), 2.2);
    if (this.phase === 'skin' && !this.stage.pimples?.active) this.hint(this.nextHint());
  }

  /** They smell the dirt on the mirror. She says it once: then you know what helps. */
  private onFly(): void {
    sfx.sfxFly();
    if (this.saidFly || !this.cur) return;
    this.saidFly = true;
    this.say(tr(this.lovesGoo() ? 'Oh, Gäste! Lass sie ruhig trinken.' : pick(['Iiih, Fliegen! Wisch den Spiegel!', 'Iiih! Die trinkt ja von MIR!'])), 3);
  }

  private onSwat(fly: Fly): void {
    const { stage } = this;
    stage.goo.flatten(fly, stage.flies.size);
    stage.invalidate();
    this.stats.fliegen++;
    sfx.sfxSquash();
    buzz([30, 30, 60]);
    this.say(tr(this.lovesGoo() ? 'Die Arme! Sie war so schön satt.' : pick(['KLATSCH! Iiih, die war voll!', 'Erwischt! Bäh!'])), 2);
  }

  /** Helga: the messier, the better. */
  private lovesGoo(): boolean {
    return !!this.cur?.regular && !!regularById(this.cur.regular.id)?.likesGoo;
  }

  private leaveSkin(): void {
    const sim = this.stage.pimples;
    if (!sim) return;
    if (this.stage.botch?.on) {
      this.say(tr(pick(['So gehe ich NICHT raus!', 'Und der Pfusch? Wisch ihn erst ab!'])), 2.6);
      this.hint(tr(SKIN_HINT.pad));
      buzz(30);
      return;
    }
    const complaint = this.treat?.complaint;
    if (complaint) {
      this.say(complaint, 2.6);
      this.hint(this.treat!.next);
      buzz(30);
      return;
    }
    const wish = this.openTreatment();
    if (wish && !this.warnedWish) {
      this.warnedWish = true;
      this.say(tr(FORGOTTEN[wish]), 3.4);
      this.setSkinTool(TREATMENTS[wish]);
      buzz(30);
      return;
    }
    if (!this.warnedNose && sim.pimples.some((p) => !isSpot(p) && !p.popped)) {
      this.warnedNose = true;
      this.say(tr('Moment! Da hängt was aus meiner Nase!'), 3.4);
      this.setSkinTool('finger');
      buzz(30);
      return;
    }
    const { sticky } = sim;
    // Helga only minds when she asked for clean skin
    const minds = !this.lovesGoo() || this.cur?.reqs.some((r) => r.kind === 'clean');
    if (sticky && minds && !this.warnedResidue) {
      this.warnedResidue = true;
      this.say(tr(STICKS[sticky]), 3.4);
      this.setSkinTool('tissue');
      buzz(30);
      return;
    }
    this.handsOff();
    this.goOn();
  }

  /** What else she has, after this station. Nothing: then comes the make-up. */
  private stationAfter(at?: Station): Station | undefined {
    return STATIONS.slice(at ? STATIONS.indexOf(at) + 1 : 0).find((s) => this.stage[s]);
  }

  private nextLabel(at?: Station): string {
    const next = this.stationAfter(at);
    return tr(next ? TO_STATION[next] : 'Weiter zum Schminken');
  }

  private goOn(at?: Station): void {
    const next = this.stationAfter(at);
    if (next === 'teeth') this.startTeeth();
    else if (next === 'throat') this.startThroat();
    else if (next === 'ear') this.startEar();
    else if (next === 'back') this.startBack();
    else if (next === 'navel') this.startNavel();
    else if (next === 'feet') this.startFeet();
    else this.startMakeup();
  }

  /** The skin is done: nothing is held or squeezed any more. */
  private handsOff(): void {
    for (const ev of this.stage.pimples?.finish() ?? []) this.onPimpleEvent(ev);
    this.stage.slow.stop();
    if (this.stage.pimples?.active) this.unfocus();
    this.treat?.leave();
    // a finger may still be on the skin
    this.steaming = null;
    this.cursor = null;
    this.stage.expr = { ...this.stage.expr, eyes: 'open' };
  }

  /** For the tasks and the stickers. */
  private popCounts(): Partial<Counters> {
    const st = this.stats;
    return { pimples: st.popped + st.back, cleanPops: st.clean, mitesser: st.mitesser, beulen: st.beulen, riesig: st.riesig, zysten: st.zysten, haare: st.haare, siebe: st.siebe, maden: st.maden, popel: st.popel, vulkan: st.vulkan, perfekt: st.perfekt, fliegen: st.fliegen, schorf: st.schorf };
  }

  // ================================================================ only squeezing: no order, no money, no end

  private startSqueeze(): void {
    sfx.sfxClick();
    clear(this.centerBox);
    this.squeeze = { ml: 0, popped: 0, faces: 0, record: this.save.totals.bestSqueeze };
    this.squeezeNext();
  }

  private squeezeNext(): void {
    const c = squeezeFace(Math.floor(Math.random() * 1e9), this.squeeze!.faces);
    this.sitDown(c);
    this.startSkin();
    window.setTimeout(
      () => {
        if (this.cur !== c || this.phase !== 'skin' || this.stage.pimples?.active) return;
        const alive = c.pimples.some((p) => p.kind === 'made');
        this.say(tr(pick([alive ? 'Da drin bewegt sich was!' : 'Schau mich bitte nicht an!', 'Drück alles aus! Alles!', 'So gehe ich nicht mehr raus!', 'Es juckt überall!'])), 3);
      },
      reducedMotion() ? 0 : 900,
    );
  }

  /** More than ever before? Kept at once, the game may be closed at any moment. */
  private keepRecord(more: number): void {
    const { ml, record } = this.squeeze!;
    const now = ml + this.stats.ml;
    if (now <= this.save.totals.bestSqueeze) return;
    this.save = { ...this.save, totals: { ...this.save.totals, bestSqueeze: now } };
    this.renderTop();
    if (!record || now - more > record) return;
    this.news.push(tr('Neuer Rekord!'));
    void this.showNews();
  }

  /** This face is done. Its pimples count for the album, but not for the tasks and the jar: those pay money. */
  private leaveFace(next: () => void): void {
    sfx.sfxClick();
    this.handsOff();
    this.quiet();
    this.hint(null);
    const { stats, streak } = this;
    const round = this.squeeze!;
    round.ml += stats.ml;
    round.popped += stats.popped;
    if (stats.ml) round.faces++;
    const totals = { ...addCounts(this.save.totals, this.popCounts()), cleanStreak: streak, bestCleanStreak: Math.max(this.save.totals.bestCleanStreak, streak) };
    this.stats = newStats();
    this.save = this.rewards({ ...this.save, totals });
    this.persist();
    void this.showNews();
    this.setPhase('result');
    this.slideOut(next);
  }

  private nextSqueeze(): void {
    this.leaveFace(() => this.squeezeNext());
  }

  private endSqueeze(): void {
    this.leaveFace(() => (this.squeeze!.ml ? this.showSqueezed() : this.showTitle()));
  }

  /** How much it was: written on the mirror, and in jars on the windowsill. */
  private showSqueezed(): void {
    const { ml, popped, faces, record } = this.squeeze!;
    this.stage.setCustomer(null);
    this.cur = null;
    clear(this.centerBox);
    this.centerBox.append(
      h(
        'div',
        { class: `logo score${reducedMotion() ? '' : ' write'}` },
        h('p', { class: 'logo-text' }, h('span', {}, `${ml} ml`)),
        h('div', { class: 'jars', 'aria-hidden': 'true', html: Array.from({ length: Math.min(10, Math.ceil(ml / JAR)) }, (_, i) => jarArt(0, Math.min(1, ml / JAR - i))).join('') }),
      ),
    );
    if (ml > record) {
      this.hint(tr('Neuer Rekord!'));
      sfx.sfxPling();
    }
    clear(this.tableUi);
    const line = (what: string, n: number) => h('p', { class: 'line' }, h('span', {}, what), h('b', {}, String(n)));
    this.tableUi.append(
      h(
        'div',
        { class: 'book-table' },
        h('div', { class: 'receipt short' }, h('p', { class: 'receipt-head' }, tr('Das kam alles raus!')), line(tr('Gesichter'), faces), line(tr('Pickel'), popped)),
        h('div', { class: 'row' }, button(tr('Menü'), () => this.showTitle(), { class: 'btn' }), button(tr('Nochmal'), () => this.startSqueeze(), { class: 'btn primary' })),
      ),
    );
  }

  // ================================================================ close-ups: what covers the face, teeth, throat, ear, back, belly button and feet

  /** Who works up close right now. */
  private get closeUp(): CoverDoctor | Dentist | ThroatDoctor | EarDoctor | BackDoctor | NavelDoctor | FootDoctor | null {
    switch (this.phase) {
      case 'cover':
        return this.coverDoctor;
      case 'teeth':
        return this.dentist;
      case 'throat':
        return this.throatDoctor;
      case 'ear':
        return this.earDoctor;
      case 'back':
        return this.backDoctor;
      case 'navel':
        return this.navelDoctor;
      case 'feet':
        return this.footDoctor;
      default:
        return null;
    }
  }

  /** From the whole face to something small. `table` draws the tools for it. */
  private startCloseUp(phase: CloseUp, table: () => void): Chair {
    sfx.sfxClick();
    this.setPhase(phase);
    this.warnedDirt = false;
    this.quiet();
    this.gauge(null);
    this.stage.markers = false;
    this.stage.clearFalling();
    return {
      stage: this.stage,
      hint: (t) => this.hint(t),
      say: (t, s) => this.say(t, s),
      quiet: () => this.quiet(),
      changed: () => {
        this.runAnalysis();
        table();
        // maybe nothing moves any more, and still it looks different
        this.stage.invalidate();
      },
    };
  }

  /** The same where there is something to squeeze. */
  private startSqueezing(phase: CloseUp, table: () => void): BackChair {
    return {
      ...this.startCloseUp(phase, table),
      gauge: (p) => this.gauge(p),
      popped: (p, _clean, perfect) => this.countBack(p, perfect),
      soak: (kinds) => this.tissue.soak(kinds),
    };
  }

  private renderCloseUpTable<T extends string>(who: { tool: T | 'cloth'; wanted: T | 'cloth' | null; done: boolean; todo: string; choose(tool: T | 'cloth'): void }, steps: readonly T[], art: Record<T, string>, names: Record<T, Text>, leave: () => void, more: HTMLElement | null = null, jar: HTMLElement | null = null): void {
    clear(this.tableUi);
    const tool = (id: T | 'cloth', icon: string, label: Text) =>
      button([h('span', { class: 'tool-art', html: icon }), h('span', { class: 'tool-label' }, tr(label))], () => {
        sfx.sfxClick();
        who.choose(id);
      }, {
        class: `tool${who.tool === id ? ' on' : ''}${who.wanted === id && who.tool !== id ? ' wanted' : ''}`,
        'aria-pressed': String(who.tool === id),
        disabled: id !== 'cloth' && who.done,
      });
    this.tableUi.append(
      h(
        'div',
        { class: 'skin-table' },
        h('div', { class: 'skin-head' }, h('p', { class: 'table-text' }, who.todo), jar),
        h('div', { class: `tools${steps.length > 4 ? ' many two-rows teeth' : steps.length > 3 ? ' many fair' : ''}` }, ...steps.map((id) => tool(id, art[id], names[id])), tool('cloth', ICONS.cloth, 'Spiegel')),
        more,
        h('div', { class: 'row' }, button(this.phase === 'cover' ? tr('Weiter zu den Pickeln') : this.nextLabel(this.phase as Station), leave, { class: `btn${who.done ? ' primary' : ''}` })),
      ),
    );
  }

  private startCover(): void {
    this.coverDoctor = new CoverDoctor(this.startCloseUp('cover', () => this.renderCoverTable()), this.cur!.cover!);
    this.noteBox.querySelector('.order')?.classList.add('small');
    this.coverDoctor.begin();
    this.renderCoverTable();
  }

  private renderCoverTable(): void {
    // the order comes back when there is something to tick off
    this.noteBox.classList.toggle('away', !this.coverDoctor!.done);
    const id = this.cur!.cover!;
    const { tools } = COVER_TALK[id];
    const names = Object.fromEntries(Object.entries(tools).map(([tool, t]) => [tool, t.name])) as Record<CoverTool, Text>;
    this.renderCloseUpTable(this.coverDoctor!, this.stage.cover!.steps, coverArt(id), names, () => this.leaveCover());
  }

  private leaveCover(): void {
    const { coverDoctor } = this;
    if (!coverDoctor) return;
    if (coverDoctor.waiting) return this.stage.cover!.shown?.dismiss();
    if (!coverDoctor.done && !this.warnedDirt) {
      this.warnedDirt = true;
      this.say(tr(coverDoctor.halt), 3.2);
      coverDoctor.choose(this.stage.cover!.step!);
      buzz(30);
      return;
    }
    coverDoctor.end();
    this.startSkin();
  }

  private startTeeth(): void {
    this.dentist = new Dentist(this.startCloseUp('teeth', () => this.renderTeethTable()));
    this.dentist.begin();
    this.renderTeethTable();
  }

  private renderTeethTable(): void {
    this.renderCloseUpTable(this.dentist!, STEPS, DENTAL_ART, TOOL_NAMES, () => this.leaveTeeth());
  }

  private leaveTeeth(): void {
    const { dentist } = this;
    if (!dentist) return;
    if (dentist.waiting) return this.stage.teeth!.bowl?.dismiss();
    const complaint = dentist.complaint;
    if (complaint) {
      this.say(complaint, 2.6);
      dentist.choose('wasser');
      buzz(30);
      return;
    }
    if (!dentist.done && !this.warnedDirt) {
      this.warnedDirt = true;
      this.say(tr(this.stage.teeth!.step === 'licht' ? 'Und die gelben Zähne? So gehe ich nicht!' : 'Halt! Meine Zähne sind noch dreckig!'), 3.2);
      dentist.choose(this.stage.teeth!.step!);
      buzz(30);
      return;
    }
    dentist.end();
    this.goOn('teeth');
  }

  private startThroat(): void {
    this.throatDoctor = new ThroatDoctor(this.startSqueezing('throat', () => this.renderThroatTable()));
    this.throatDoctor.begin();
    this.renderThroatTable();
  }

  private renderThroatTable(): void {
    this.renderCloseUpTable(this.throatDoctor!, THROAT_STEPS, THROAT_ART, THROAT_TOOL_NAMES, () => this.leaveThroat());
  }

  private leaveThroat(): void {
    const { throatDoctor } = this;
    if (!throatDoctor) return;
    if (throatDoctor.waiting) return this.stage.throat!.bag?.dismiss();
    if (!throatDoctor.done && !this.warnedDirt) {
      this.warnedDirt = true;
      this.say(tr('Halt! Mein Hals stinkt noch!'), 3.2);
      throatDoctor.choose(this.stage.throat!.step!);
      buzz(30);
      return;
    }
    throatDoctor.end();
    this.goOn('throat');
  }

  private startEar(): void {
    this.earDoctor = new EarDoctor(this.startCloseUp('ear', () => this.renderEarTable()));
    this.earDoctor.begin();
    this.renderEarTable();
  }

  private renderEarTable(): void {
    this.renderCloseUpTable(this.earDoctor!, EAR_STEPS, EAR_ART, EAR_TOOL_NAMES, () => this.leaveEar());
  }

  private leaveEar(): void {
    const { earDoctor } = this;
    if (!earDoctor) return;
    if (earDoctor.waiting) return this.stage.ear!.pad?.dismiss();
    if (!earDoctor.done && !this.warnedDirt) {
      this.warnedDirt = true;
      this.say(tr('Halt! Mein Ohr ist noch dreckig!'), 3.2);
      earDoctor.choose(this.stage.ear!.step!);
      buzz(30);
      return;
    }
    earDoctor.end();
    this.goOn('ear');
  }

  private startBack(): void {
    const { tattoos } = this.save;
    this.tissue.fresh();
    this.backDoctor = new BackDoctor(
      this.startSqueezing('back', () => this.renderBackTable()),
      // one you have not done yet
      MOTIFS.find((m) => !tattoos.includes(m)) ?? MOTIFS[this.cur!.look.seed % MOTIFS.length],
    );
    this.backDoctor.begin();
    this.renderBackTable();
  }

  private renderBackTable(): void {
    const doc = this.backDoctor!;
    const row = doc.chooses
      ? h(
          'div',
          { class: 'polishes', role: 'group', 'aria-label': tr('Tattoo') },
          ...MOTIFS.map((m) =>
            button(h('span', { html: motifSvg(m, tr('Mama')) }), () => {
              sfx.sfxClick();
              doc.pickMotif(m);
            }, { class: `polish motif${doc.motif === m ? ' on' : ''}`, 'aria-label': tr(MOTIF_INFO[m].name), 'aria-pressed': String(doc.motif === m), 'aria-disabled': String(doc.inked && doc.motif !== m) }),
          ),
        )
      : null;
    this.renderCloseUpTable(doc, BACK_STEPS, BACK_ART, BACK_TOOL_NAMES, () => this.leaveBack(), row, row ? null : this.jar());
  }

  private leaveBack(): void {
    const { backDoctor } = this;
    if (!backDoctor) return;
    const back = this.stage.back!;
    if (backDoctor.waiting) return (back.pelts ?? back.core)?.dismiss();
    if (!backDoctor.done && !this.warnedDirt) {
      this.warnedDirt = true;
      this.say(tr(back.step === 'nadel' ? 'Und mein Tattoo? So gehe ich nicht!' : 'Halt! Mein Rücken ist noch nicht fertig!'), 3.2);
      backDoctor.choose(back.step!);
      buzz(30);
      return;
    }
    backDoctor.end();
    this.goOn('back');
  }

  private startNavel(): void {
    this.navelDoctor = new NavelDoctor(this.startCloseUp('navel', () => this.renderNavelTable()));
    this.navelDoctor.begin();
    this.renderNavelTable();
  }

  private renderNavelTable(): void {
    this.renderCloseUpTable(this.navelDoctor!, NAVEL_STEPS, NAVEL_ART, NAVEL_TOOL_NAMES, () => this.leaveNavel());
  }

  private leaveNavel(): void {
    const { navelDoctor } = this;
    if (!navelDoctor) return;
    if (navelDoctor.waiting) return this.stage.navel!.box?.dismiss();
    if (!navelDoctor.done && !this.warnedDirt) {
      this.warnedDirt = true;
      this.say(tr('Halt! Mein Bauchnabel ist noch voll!'), 3.2);
      navelDoctor.choose(this.stage.navel!.step!);
      buzz(30);
      return;
    }
    navelDoctor.end();
    this.goOn('navel');
  }

  private startFeet(): void {
    this.footDoctor = new FootDoctor(this.startSqueezing('feet', () => this.renderFeetTable()));
    this.footDoctor.begin();
    this.renderFeetTable();
  }

  private renderFeetTable(): void {
    const doc = this.footDoctor!;
    // the bottles stand there as soon as you need one
    const bottles = doc.tool === 'lack' && !doc.done && !doc.waiting;
    const row = bottles
      ? h(
          'div',
          { class: 'polishes', role: 'group', 'aria-label': tr('Nagellack') },
          ...POLISH.map((p, i) =>
            button(h('span', { html: polishArt(p.hex) }), () => {
              sfx.sfxClick();
              doc.pickColor(i);
            }, { class: `polish${doc.color === i ? ' on' : ''}`, 'aria-label': tr(p.name), 'aria-pressed': String(doc.color === i) }),
          ),
        )
      : null;
    // pus from a toe is as good as any other
    this.renderCloseUpTable(doc, this.stage.feet!.steps, FEET_ART, FEET_TOOL_NAMES, () => this.leaveFeet(), row, doc.tool === 'kneifzange' ? this.jar() : null);
  }

  private leaveFeet(): void {
    const { footDoctor } = this;
    if (!footDoctor) return;
    if (footDoctor.waiting) return this.stage.feet!.board?.dismiss();
    if (!footDoctor.done && !this.warnedDirt) {
      this.warnedDirt = true;
      const step = this.stage.feet!.step!;
      this.say(tr(step === 'lack' ? 'Und der Nagellack? So gehe ich nicht!' : 'Halt! Meine Füße stinken noch!'), 3.2);
      footDoctor.choose(step);
      buzz(30);
      return;
    }
    footDoctor.end();
    this.goOn('feet');
  }

  // ================================================================ make-up

  private ownedIn(cat: Category): Product[] {
    return PRODUCTS.filter((p) => p.category === cat && (this.free || this.save.owned.includes(p.id)));
  }

  private startMakeup(): void {
    sfx.sfxClick();
    this.setPhase('makeup');
    this.quiet();
    this.stage.markers = false;
    this.stage.startMakeup();
    this.stage.zoomHome(0.5);
    this.gauge(null);
    this.mkTool = 'paint';
    this.category = 'haut';
    this.productId = null;
    this.zoomed = true;
    this.noteBox.querySelector('.order')?.classList.remove('small');
    const red = this.stage.pimples?.pimples.some((p) => p.popped && p.redness >= 0.2);
    this.hint(tr(red ? 'Tipp: Rote Stellen mit dem Abdeckstift abdecken.' : 'Wähle ein Produkt auf dem Tisch.'));
    this.renderMakeupTable();
    this.scheduleAnalysis(0);
  }

  private product(): Product | null {
    return this.productId ? productById(this.productId) : null;
  }

  private renderMakeupTable(): void {
    // a long shelf or shade row stays where the finger left it
    const rows = ['.shelf', '.shades'].map((sel) => [sel, this.tableUi.querySelector(sel)?.scrollLeft ?? 0] as const);
    const sameShelf = this.shelfShown === this.category;
    this.shelfShown = this.category;
    clear(this.tableUi);
    const tabs = h(
      'div',
      { class: 'tabs', role: 'tablist' },
      ...CATEGORIES.map((c) =>
        button(tr(c.name), () => this.setCategory(c.id), {
          class: `tab${this.category === c.id ? ' on' : ''}`,
          role: 'tab',
          'aria-selected': String(this.category === c.id),
        }),
      ),
    );
    const products = this.ownedIn(this.category);
    const shelf = h('div', { class: 'shelf' });
    for (const p of products) {
      const idx = this.shadeOf[p.id] ?? 0;
      const colors = p.drawing === 'palette' || (p.drawing === 'compact' && p.shades.length > 1) ? p.shades.map((s) => s.hex) : [p.matchesSkin ? this.skinColorFor(p) : p.shades[idx].hex];
      const on = this.productId === p.id && this.mkTool === 'paint';
      shelf.append(
        button([h('span', { class: 'prod-art', html: productArt(p.drawing, colors) }), h('span', { class: 'prod-name' }, tr(p.name))], () => this.selectProduct(p.id), {
          class: `prod${on ? ' on' : ''}`,
          'aria-pressed': String(on),
        }),
      );
    }
    const missing = this.free ? 0 : PRODUCTS.filter((p) => p.category === this.category && p.price >= 0 && !this.save.owned.includes(p.id)).length;
    if (missing > 0) shelf.append(button(tr('{n} mehr im Laden', { n: missing }), () => this.openShop(), { class: 'shelf-more' }));

    const p = this.product();
    const shades = h('div', { class: 'shades' });
    if (p && this.mkTool === 'paint') {
      if (p.matchesSkin) shades.append(h('p', { class: 'shade-note' }, tr('{name}: passt sich der Haut an.', { name: tr(p.name) })));
      else
        p.shades.forEach((s, i) => {
          const on = (this.shadeOf[p.id] ?? 0) === i;
          shades.append(
            button([isBrowType(s.family) ? h('span', { class: 'swatch brow', html: browArt(s.family) }) : h('span', { class: 'swatch', style: { background: s.family === 'regenbogen' ? RAINBOW_SWATCH : s.hex } }), h('span', { class: 'shade-name' }, tr(s.name))], () => this.selectShade(p.id, i), {
              class: `shade${on ? ' on' : ''}`,
              'aria-pressed': String(on),
            }),
          );
        });
    } else if (this.mkTool === 'eraser') shades.append(h('p', { class: 'shade-note' }, tr('Wattepad: wischt Make-up weg.')));
    else if (this.mkTool === 'cloth') shades.append(h('p', { class: 'shade-note' }, tr('Lappen: putzt den Spiegel.')));
    else shades.append(h('p', { class: 'shade-note' }, tr('Tippe oben auf ein Produkt.')));

    const tool = (id: MakeupTool, icon: string, label: Text) =>
      button([h('span', { class: 'tool-art', html: icon }), h('span', { class: 'tool-label' }, tr(label))], () => this.setMakeupTool(id), {
        class: `tool small${this.mkTool === id ? ' on' : ''}`,
        'aria-pressed': String(this.mkTool === id),
      });
    const canUndo = this.stage.paint?.canUndo ?? false;
    const bell = button([h('span', { class: 'bell-art', html: BELL }), h('span', { class: 'tool-label' }, tr('Fertig'))], () => this.finish(), {
      class: 'bell',
      'aria-label': tr('Fertig: Klingel drücken'),
    });
    this.tableUi.append(
      h(
        'div',
        { class: 'makeup-table' },
        tabs,
        shelf,
        shades,
        h(
          'div',
          { class: 'tools' },
          tool('eraser', ICONS.eraser, 'Wattepad'),
          button([h('span', { class: 'tool-art', html: ICONS.undo }), h('span', { class: 'tool-label' }, tr('Zurück#ein Strich'))], () => this.undo(), {
            class: 'tool small',
            'data-undo': '1',
            disabled: !canUndo,
          }),
          button([h('span', { class: 'tool-art', html: this.zoomed ? ICONS.zoomOut : ICONS.zoom }), h('span', { class: 'tool-label' }, tr(this.zoomed ? 'Weit' : 'Nah'))], () => this.toggleZoom(), {
            class: 'tool small',
            // for these there is only one view
            disabled: !p || FOCUS_OF[p.kind] === 'home',
          }),
          tool('cloth', ICONS.cloth, 'Spiegel'),
          bell,
        ),
      ),
    );
    if (sameShelf) for (const [sel, left] of rows) this.tableUi.querySelector(sel)!.scrollLeft = left;
    for (const sel of ['.prod.on', '.shade.on']) reveal(this.tableUi.querySelector<HTMLElement>(sel));
  }

  private setCategory(c: Category): void {
    sfx.sfxClick();
    this.category = c;
    const first = this.ownedIn(c)[0];
    if (first) this.selectProduct(first.id, true);
    else this.renderMakeupTable();
  }

  private selectProduct(id: string, quietly = false): void {
    if (!quietly) sfx.sfxClick();
    this.productId = id;
    this.mkTool = 'paint';
    const p = productById(id);
    this.hint(tr(HOW_TO[p.kind]));
    if (this.zoomed) this.focusOn(FOCUS_OF[p.kind]);
    this.renderMakeupTable();
  }

  private selectShade(id: string, i: number): void {
    sfx.sfxClick();
    this.shadeOf[id] = i;
    this.productId = id;
    this.mkTool = 'paint';
    this.renderMakeupTable();
  }

  private setMakeupTool(t: MakeupTool): void {
    sfx.sfxClick();
    this.mkTool = this.mkTool === t ? 'paint' : t;
    if (this.mkTool === 'cloth') this.hint(tr('Wisch über den Spiegel.'));
    else if (this.mkTool === 'eraser') this.hint(tr('Wisch über das, was weg soll.'));
    else if (this.product()) this.hint(tr(HOW_TO[this.product()!.kind]));
    this.renderMakeupTable();
  }

  private undo(): void {
    if (this.stage.paint?.undo()) {
      sfx.sfxClick();
      this.stage.invalidate();
      this.scheduleAnalysis();
      this.renderMakeupTable();
    }
  }

  private toggleZoom(): void {
    sfx.sfxClick();
    this.zoomed = !this.zoomed;
    const p = this.product();
    if (this.zoomed && p) this.focusOn(FOCUS_OF[p.kind]);
    else this.focusOn('home');
    this.renderMakeupTable();
  }

  private focusOn(f: Focus): void {
    const g = this.stage.geo;
    if (!g) return;
    // the note would hide the eyes or lips when zoomed in
    const note = this.noteBox.querySelector('.order');
    note?.classList.toggle('small', f !== 'home');
    note?.setAttribute('aria-expanded', String(f === 'home'));
    if (f === 'home') this.stage.zoomHome(0.45);
    else if (f === 'eyes') this.stage.zoomTo(200, g.eyes[0].cy - 8, 2.05, 0.45);
    else if (f === 'lips') this.stage.zoomTo(200, g.lips.y, 2.7, 0.45);
    else this.stage.zoomTo(200, 282, 1.35, 0.45);
  }

  private skinColorFor(p: Product): string {
    const s = this.cur?.look.skin;
    if (!s) return p.shades[0].hex;
    if (p.kind === 'concealer') return mix(s.base, s.light, 0.3);
    if (p.kind === 'foundation') return s.base;
    return p.shades[0].hex;
  }

  private paintColor(p: Product): string {
    if (p.matchesSkin) return this.skinColorFor(p);
    const shade = p.shades[this.shadeOf[p.id] ?? 0];
    // the stencil has a shape, not a colour
    if (p.kind === 'stencil') return shade.family;
    if (shade.family === 'stern') return STAR + shade.hex;
    const skin = this.cur?.look.skin.base;
    if (skin && isPowder(p.kind)) return powderTone(skin, p.kind, shade);
    return shade.family === 'regenbogen' ? RAINBOW : shade.hex;
  }

  private scheduleAnalysis(delay = 160): void {
    window.clearTimeout(this.analysisTimer);
    this.analysisTimer = window.setTimeout(() => this.runAnalysis(), delay);
  }

  private analyze(c: Customer): Analysis {
    const { paint, pimples, care } = this.stage;
    const painted = paint && pimples ? paint.analyze(pimples.pimples.filter(isSpot), c.look.skin.base, c.scars) : EMPTY_ANALYSIS;
    return { ...painted, care: care?.state ?? EMPTY_ANALYSIS.care, teeth: this.stage.teeth?.state ?? 0, throat: this.stage.throat?.state ?? 0, ear: this.stage.ear?.state ?? 0, back: this.stage.back?.state ?? 0, navel: this.stage.navel?.state ?? 0, feet: this.stage.feet?.state ?? 0, botch: this.stage.botch?.progress ?? 0, cover: this.stage.cover?.state ?? 0 };
  }

  private runAnalysis(): void {
    const c = this.cur;
    if (!c) return;
    this.analysis = this.analyze(c);
    let newly = false;
    c.reqs.forEach((r, i) => {
      // before the make-up only these count
      if (!this.stage.paint && !isTreatment(r) && r.kind !== 'botch' && !BIG_JOBS.includes(r.kind)) return;
      const res = checkReq(r, this.analysis);
      const el = this.reqEls[i];
      if (res.done && !this.doneReqs.has(i)) {
        this.doneReqs.add(i);
        newly = true;
        el?.classList.add('done', 'just');
        window.setTimeout(() => el?.classList.remove('just'), 700);
      } else if (!res.done && this.doneReqs.has(i)) {
        this.doneReqs.delete(i);
        el?.classList.remove('done');
      }
    });
    if (newly) {
      sfx.sfxKiss();
      buzz(15);
    }
    this.updateNoteCount();
  }

  // ================================================================ result

  private finish(): void {
    const c = this.cur;
    const paint = this.stage.paint;
    const sim = this.stage.pimples;
    if (!c || !paint || !sim || this.phase !== 'makeup') return;
    // once is enough: she must not pay twice
    this.phase = 'result';
    this.painting = false;
    sfx.sfxBell();
    buzz(20);
    const bell = this.tableUi.querySelector('.bell');
    bell?.classList.add('ring');
    if (this.free) return this.finishFree(c, this.free);
    this.analysis = this.analyze(c);
    const skin: SkinStats = {
      total: sim.pimples.filter(isSpot).length,
      popped: this.stats.popped,
      cleanPops: this.stats.clean,
      messyPops: this.stats.messy,
      mirrorGoo: clamp(this.stage.goo.coverage() / 0.12, 0, 1),
    };
    const trait = traitById(c.trait);
    const reg = c.regular ? regularById(c.regular.id) : undefined;
    // in a hurry and too late: no bonus, no tip
    const bonus = trait && !this.late ? trait.payFactor : 1;
    // Helga does not mind the mess
    const judged = reg?.likesGoo ? { ...skin, messyPops: 0, mirrorGoo: 0 } : skin;
    const v = evaluate(c.reqs, this.analysis, judged, Math.round(c.pay * bonus), Math.floor(Math.random() * 3), trait?.strict ?? false);
    if (this.late) v.tip = 0;
    if (c.look.monster) v.line = tr(pick(THANKS[v.kisses]));
    // nobody told her
    const snotty = sim.pimples.some((p) => !isSpot(p) && (!p.popped || p.residue > 0.25));
    if (snotty) v.line = tr('Da hing die GANZE Zeit was an meiner Nase?!');
    let regulars = this.save.regulars;
    this.resultHearts = null;
    if (reg && c.regular) {
      const before = this.save.regulars[reg.id] ?? newRegularState(reg);
      // regulars tip more the more they like you
      v.tip += before.hearts;
      if (reg.likesGoo) v.tip += Math.min(8, this.stats.messy * 2 + Math.round(skin.mirrorGoo * 6));
      if (reg.lovesGlitter && this.analysis.glitter > 0) {
        v.tip += 5;
        if (v.kisses >= 1) v.line = tr('Glitzer! Meine Fans werden das lieben!');
      }
      if (c.regular.chapter === c.regular.of - 1) v.line = tr(reg.ending[v.kisses >= 2 ? 0 : 1]);
      const messy = sim.pimples.filter((p) => p.popped && p.messy && isSpot(p)).map((p) => ({ x: p.x, y: p.y, size: p.size, kind: p.kind }));
      const after = afterVisit(before, { day: this.save.day, kisses: v.kisses, messy });
      regulars = { ...regulars, [reg.id]: after };
      this.resultHearts = after.hearts;
    }
    if (snotty) v.tip = 0;
    if (this.has('kaffeebar')) v.tip += COFFEE_TIP;
    if (this.has('kronleuchter') && v.kisses === 3) v.tip += CHANDELIER_TIP;
    const contest = c.contest ? contestById(c.contest) : undefined;
    const outcome = contest && verdictOf(contest, v.results, c.seed);
    // a model does not pay you: there is only the prize
    if (outcome) Object.assign(v, { pay: outcome.prize, tip: 0, line: tr(CHEERS[outcome.rank - 1]) });
    const earned = v.pay + v.tip;
    this.stage.zoomHome(0.5);
    this.stage.expr = { eyes: v.kisses >= 2 ? 'happy' : 'open', browLift: v.kisses === 3 ? 0.6 : 0, look: [0, 0] };
    const photo: Photo = { id: `${this.save.day}-${c.id}`, name: c.name, title: c.title, kisses: v.kisses, day: this.save.day, img: photoOf(this.stage), before: this.before };
    const counted: Partial<Counters> = {
      ...this.popCounts(),
      customers: 1,
      kisses: v.kisses,
      threeKiss: v.kisses === 3 ? 1 : 0,
      earned,
      lipsRed: this.analysis.lips.family === 'rot' && this.analysis.lips.coverage >= 0.4 ? 1 : 0,
      glitter: this.analysis.glitter > 0 ? 1 : 0,
      cleanMirror: skin.mirrorGoo < 0.05 ? 1 : 0,
      noOuch: sim.pimples.length > 0 && sim.ouches === 0 ? 1 : 0,
      steamed: sim.steamed ? 1 : 0,
      regulars: reg ? 1 : 0,
      difficult: trait ? 1 : 0,
      feasts: c.feast ? 1 : 0,
      monster: c.look.monster ? 1 : 0,
      promi: c.trait === 'promi' ? 1 : 0,
      haerte: c.trait === 'haertefall' ? 1 : 0,
      browshapes: this.analysis.browTypes.every((t) => t !== c.look.brow) ? 1 : 0,
      plucked: this.treat?.plucked,
      masks: this.treat?.masks,
      strips: this.treat?.strips,
      teeth: this.stage.teeth && !this.stage.teeth.step ? 1 : 0,
      bits: this.dentist?.bits,
      hals: this.stage.throat && !this.stage.throat.step ? 1 : 0,
      mandeln: this.throatDoctor?.stones,
      ohren: this.stage.ear && !this.stage.ear.step ? 1 : 0,
      schmalz: this.earDoctor?.wax,
      kneifer: this.earDoctor?.guests,
      ruecken: this.stage.back && !this.stage.back.step ? 1 : 0,
      wachs: this.backDoctor?.rips,
      nabel: this.stage.navel && !this.stage.navel.step ? 1 : 0,
      fuesse: this.stage.feet && !this.stage.feet.step ? 1 : 0,
      huehneraugen: this.footDoctor?.corns,
      blasen: this.footDoctor?.blisters,
      zehennagel: this.footDoctor?.nails,
      kaese: this.footDoctor?.cheese,
      pfusch: c.botched ? 1 : 0,
      eiter: this.stats.ml,
      contests: contest ? 1 : 0,
      tens: outcome?.votes.filter((x) => x.points === MAX_POINTS).length,
      haut: this.stage.cover?.cm?.all,
      ...(c.cover && !this.stage.cover?.step ? { [c.cover]: 1 } : {}),
    };
    const { petra } = this.save;
    const poorer = c.botched?.petra && petraOpen(petra) ? petraLoses(petra, v.kisses) : petra;
    this.petraLost = poorer.lost - petra.lost;
    const jars = jarsFilled(this.save.totals.eiter, this.save.totals.eiter + this.stats.ml);
    if (jars) this.news.push(tr('Eiter-Glas voll! Helga kauft es: +{price}', { price: euro(jars * JAR_PRICE) }));
    let save: SaveData = {
      ...this.save,
      money: this.save.money + earned + jars * JAR_PRICE,
      today: [...this.save.today, { id: c.id, name: c.name, kisses: v.kisses, earned }],
      regulars,
      petra: poorer,
      tattoos: counted.ruecken ? MOTIFS.filter((m) => m === this.backDoctor?.motif || this.save.tattoos.includes(m)) : this.save.tattoos,
      dayStats: addCounts(this.save.dayStats, counted),
      totals: { ...addCounts(this.save.totals, counted), cleanStreak: this.streak, bestCleanStreak: Math.max(this.save.totals.bestCleanStreak, this.streak) },
    };
    if (!this.save.totals.kisses && v.kisses) this.news.push(tr('Küsse füllen die Sterne von deinem Salon!'));
    if (contest && outcome?.rank === 1) save = win(save, contest.id);
    this.newCup = save.trips !== this.save.trips;
    save = this.rewards(countKisses(save, v.kisses));
    save = addPhoto(save, photo);
    this.save = save;
    this.persist();
    // a letter goes out: you see it through the window
    if (lettersLit(poorer.lost) < lettersLit(petra.lost)) this.applyDecor();
    this.soon(450, () => void (outcome ? this.showVotes(c, v, photo, outcome) : this.showResult(c, v, photo)));
  }

  /** The judges hold up their cards, one after another. Whoever cannot wait taps on. */
  private async showVotes(c: Customer, v: Verdict, photo: Photo, outcome: Outcome): Promise<void> {
    this.setPhase('votes');
    this.hint(null);
    clear(this.noteBox);
    clear(this.centerBox);
    clear(this.tableUi);
    const { bench, sheet, vote } = jury(outcome, placeById(this.save.place)!);
    let over = false;
    const onward = (): void => {
      over = true;
      bench.classList.add('gone');
      this.stage.zoomHome(0.8);
      sfx.sfxDrum();
      this.soon(900, () => void this.showResult(c, v, photo, outcome));
    };
    this.centerBox.append(bench);
    this.tableUi.append(h('div', { class: 'result-table' }, sheet, button(tr('Wer gewinnt?'), onward, { class: 'btn primary big' })));
    this.stage.expr = { eyes: 'open', browLift: 0.4, look: [0, 0.3] };
    this.stage.stepBack(bench.offsetHeight);
    for (const [i, { points }] of outcome.votes.entries()) {
      await wait(reducedMotion() ? 0 : i ? 1500 : 1000);
      if (over) return;
      vote(i);
      sfx.sfxClap(points);
      buzz(20);
    }
  }

  /** Tasks that are done now, the present for all three, new stickers. */
  private rewards(save: SaveData): SaveData {
    const q = checkQuests(save.quests.list, save.dayStats);
    let money = save.money;
    let owned = save.owned;
    let bonus = save.quests.bonus;
    for (const f of q.fresh) {
      money += f.reward;
      this.news.push(tr('Aufgabe geschafft! +{price}', { price: euro(f.reward) }));
    }
    if (!bonus && q.list.length > 0 && q.list.every((x) => x.done)) {
      bonus = true;
      const gift = RARE_PRODUCTS.find((p) => !owned.includes(p.id));
      if (gift) {
        owned = [...owned, gift.id];
        this.news.push(tr('Alle 3 Aufgaben! Geschenk: {name}', { name: tr(gift.name) }));
      } else {
        money += BONUS_MONEY;
        this.news.push(tr('Alle 3 Aufgaben! +{price}', { price: euro(BONUS_MONEY) }));
      }
    }
    let next: SaveData = {
      ...save,
      money,
      owned,
      quests: { ...save.quests, list: q.list, bonus },
      totals: { ...save.totals, questsDone: save.totals.questsDone + q.fresh.length },
    };
    const fresh = newStickers(next);
    if (fresh.length) {
      next = { ...next, stickers: [...next.stickers, ...fresh] };
      for (const id of fresh) this.news.push(tr('Neuer Sticker: {name}', { name: tr(STICKERS.find((x) => x.id === id)!.name) }));
    }
    return next;
  }

  private async showResult(c: Customer, v: Verdict, photo: Photo, outcome?: Outcome): Promise<void> {
    this.setPhase('result');
    // the new kisses fill the star one after another
    const { place } = this.save;
    const [stars, total] = [starsHere(this.save), kissesHere(this.save)];
    const sign = this.top.querySelector<HTMLElement>('.sign')!;
    fillSign(sign, place, stars, total - v.kisses);
    this.hint(null);
    clear(this.noteBox);
    this.say(v.line, 5);
    clear(this.centerBox);
    const kisses = h('span', { class: 'polaroid-kisses' }, ...[0, 1, 2].map(() => h('span', { class: 'kiss-slot', html: kissSvg(false) })));
    const polaroid = h(
      'figure',
      { class: 'polaroid drop' },
      h('img', { src: photo.img, alt: tr('Foto von {name}', { name: c.name }) }),
      h('figcaption', {}, h('span', { class: 'polaroid-name' }, `${c.name}: ${trAny(c.title)}`), kisses),
    );
    this.centerBox.append(h('div', { class: 'result-photo' }, polaroid));
    if (outcome) {
      const won = outcome.rank === 1;
      this.stage.expr = { eyes: won ? 'happy' : 'open', browLift: won ? 0.6 : 0, look: [0, 0] };
      if (won) this.centerBox.append(triumph(placeById(this.save.place)!));
      (won ? sfx.sfxStar : sfx.sfxWomp)();
    }

    clear(this.tableUi);
    const open = this.shift.filter((d) => !this.doneToday(d));
    // the judges have said themselves what they missed
    const missed = v.results.filter((r) => !r.done && r.req.kind !== 'judge');
    const forgotten = missed.length
      ? h(
          'ul',
          { class: 'missed' },
          ...missed.slice(0, 3).map((r) => h('li', {}, h('b', {}, r.label), r.hint ? `: ${r.hint}` : '')),
        )
      : v.results.every((r) => r.done)
        ? h('p', { class: 'all-done' }, tr('Alles erledigt. Super!'))
        : null;
    const paper = outcome
      ? h('div', { class: 'receipt' }, ...scoreboard(outcome, photo.img), h('p', { class: 'story-end' }, tr(this.newCup ? 'Der Pokal steht jetzt zu Hause am Fenster.' : outcome.rank === 1 ? 'Den Pokal hast du schon. Das Geld gibt es trotzdem.' : 'Morgen kannst du es noch mal versuchen.')), forgotten)
      : this.receipt(c, v, forgotten);
    this.tableUi.append(
      h(
        'div',
        { class: 'result-table' },
        paper,
        h(
          'div',
          { class: 'row' },
          button(tr('Foto teilen'), () => this.openPhoto(photo), { class: 'btn' }),
          button(tr(!open.length ? 'Feierabend' : c.look.monster ? 'Nächstes Monster' : 'Nächste Kundin'), () => this.leaveCustomer(), { class: 'btn primary wide' }),
        ),
      ),
    );

    // stamp the kisses, one after another
    const slots = [...kisses.querySelectorAll<HTMLElement>('.kiss-slot')];
    await wait(reducedMotion() ? 0 : 700);
    // whoever goes on at once does not hear kisses from the last page
    for (let i = 0; i < v.kisses && kisses.isConnected; i++) {
      slots[i].innerHTML = kissSvg(true);
      slots[i].classList.add('stamped');
      fillSign(sign, place, stars, total - v.kisses + i + 1);
      sfx.sfxKiss();
      buzz(20);
      await wait(reducedMotion() ? 0 : 420);
    }
    if (kisses.isConnected) sfx.sfxCoins(3);
    this.renderTop();
    void this.showNews();
  }

  /** What she pays for it, and what was missing. */
  private receipt(c: Customer, v: Verdict, forgotten: HTMLElement | null): HTMLElement {
    return h(
      'div',
      { class: 'receipt' },
      h('p', { class: 'receipt-head' }, tr('Quittung')),
      h('p', { class: 'line' }, h('span', {}, tr('Auftrag erfüllt')), h('b', {}, tr('{n} %', { n: Math.round(v.score * 100) }))),
      h('p', { class: 'line' }, h('span', {}, tr('Lohn')), h('b', {}, euro(v.pay))),
      c.trait
        ? h(
            'p',
            { class: 'line bonus' },
            h('span', {}, this.late ? tr('Zu spät: kein Bonus') : tr('Bonus: {why}', { why: tr(traitById(c.trait)!.label).replace('!', '') })),
            h('b', {}, this.late ? '–' : `× ${traitById(c.trait)!.payFactor.toLocaleString(language())}`),
          )
        : null,
      h('p', { class: 'line' }, h('span', {}, tr('Trinkgeld')), h('b', {}, euro(v.tip))),
      this.resultHearts !== null
        ? h('p', { class: 'line hearts' }, h('span', {}, tr('{name} mag dich', { name: c.name })), h('span', { class: 'heart-row', role: 'img', 'aria-label': tr('{n} von {of} Herzen', { n: this.resultHearts, of: MAX_HEARTS }), html: Array.from({ length: MAX_HEARTS }, (_, i) => heartSvg(i < this.resultHearts!)).join('') }))
        : null,
      this.petraLost ? h('p', { class: 'line petra-line' }, h('span', {}, tr('Petra verliert {n} {n|Punkt|Punkte}', { n: this.petraLost })), neonSign(lettersLit(this.save.petra.lost))) : null,
      h('p', { class: 'line sum' }, h('span', {}, tr('Zusammen')), h('b', {}, euro(v.pay + v.tip))),
      forgotten,
      c.regular && c.regular.chapter === c.regular.of - 1 ? h('p', { class: 'story-end' }, tr('Das war der letzte Teil von {name} Geschichte.', { name: genitive(c.name) })) : null,
    );
  }

  // ================================================================ make-up just for fun

  /** Your faces as photos on the mirror. */
  private showFaces(): void {
    sfx.sfxPaper();
    this.free = null;
    this.cur = null;
    this.setPhase('faces');
    this.stage.setCustomer(null);
    clear(this.noteBox);
    clear(this.centerBox);
    this.quiet();
    const faces = this.save.faces;
    const chosen = faces.find((f) => f.id === this.faceKey) ?? faces[0];
    this.hint(faces.length ? null : tr('Bau dir ein Gesicht. Dich selbst oder wen du magst.'));
    this.centerBox.append(
      h(
        'div',
        { class: 'faces' },
        ...faces.map((f, i) =>
          button(
            [h('img', { src: this.facePicture(f), alt: '' }), h('span', { class: 'polaroid-name' }, f.name)],
            () => {
              this.faceKey = f.id;
              this.showFaces();
            },
            {
              class: `polaroid face${f === chosen ? ' on' : ''}`,
              style: { '--tilt': `${((i * 37) % 7) - 3}deg` } as unknown as Partial<CSSStyleDeclaration>,
              'aria-pressed': String(f === chosen),
            },
          ),
        ),
      ),
    );
    this.centerBox.querySelector('.face.on')?.scrollIntoView({ block: 'nearest' });

    const room = faces.length < MAX_FACES;
    const fresh = button(tr('Neues Gesicht'), () => this.showBuilder(newFace(`g${Date.now()}`)), { class: `btn${chosen ? '' : ' primary big'}`, disabled: !room });
    const surprise = button(tr('Überrasch mich'), () => this.startFree(surpriseFace(Math.floor(Math.random() * 1e9))), { class: 'btn' });
    const menu = button(tr('Menü'), () => this.showTitle(), { class: 'btn' });
    clear(this.tableUi);
    const table = h('div', { class: 'title-table faces-table' });
    if (chosen) {
      const remove = button(tr('Löschen'), () => {
        sfx.sfxClick();
        if (!remove.dataset.armed) {
          remove.dataset.armed = '1';
          remove.textContent = tr('Wirklich?');
          remove.classList.add('danger');
          this.pauseTaps(700);
          return;
        }
        this.save = { ...this.save, faces: faces.filter((f) => f !== chosen) };
        this.persist();
        this.showFaces();
      }, { class: 'btn' });
      const edit = button(tr('Ändern'), () => this.showBuilder({ ...chosen, parts: { ...chosen.parts } }), { class: 'btn' });
      table.append(
        button(tr('{name} schminken', { name: chosen.name }), () => this.startFree(chosen), { class: 'btn primary big' }),
        h('div', { class: 'row' }, edit, remove, fresh),
        h('div', { class: 'row' }, surprise, menu),
      );
    } else table.append(fresh, h('div', { class: 'row' }, surprise, menu));
    this.tableUi.append(table);
  }

  private facePicture(f: FaceDesign): string {
    const key = JSON.stringify(f.parts);
    let url = this.portraits.get(key);
    if (!url) {
      const wall = decorById(this.save.decor.wall)!.colors;
      url = quickPortrait(faceCustomer(f), 200, [wall[2], wall[3]], 'head').toDataURL('image/jpeg', 0.85);
      this.portraits.set(key, url);
    }
    return url;
  }

  private showBuilder(face: FaceDesign): void {
    sfx.sfxClick();
    this.setPhase('builder');
    this.hint(null);
    clear(this.centerBox);
    this.stage.setCustomer(faceCustomer(face));
    clear(this.noteBox);
    this.noteBox.append(nameNote(face));
    clear(this.tableUi);
    this.tableUi.append(
      builderTable(face, {
        change: () => this.stage.setLook(designLook(face)),
        asks: () => this.pauseTaps(700),
        cancel: () => this.showFaces(),
        done: () => {
          const old = this.save.faces;
          const free = Array.from({ length: MAX_FACES + 1 }, (_, i) => tr('Gesicht {n}', { n: i + 1 })).find((n) => !old.some((f) => f.name === n))!;
          const done = { ...face, name: face.name || free };
          this.save = { ...this.save, faces: old.some((f) => f.id === face.id) ? old.map((f) => (f.id === face.id ? done : f)) : [done, ...old] };
          this.persist();
          this.faceKey = face.id;
          this.showFaces();
        },
      }),
    );
  }

  private startFree(face: FaceDesign): void {
    const c = faceCustomer(face);
    this.free = `frei-${Date.now()}`;
    this.cur = c;
    this.stage.setCustomer(c);
    this.stage.startSkin();
    this.before = photoOf(this.stage);
    this.hint(null);
    clear(this.centerBox);
    clear(this.noteBox);
    this.startMakeup();
  }

  private finishFree(c: Customer, id: string): void {
    this.stage.zoomHome(0.5);
    this.stage.expr = { eyes: 'happy', browLift: 0.4, look: [0, 0] };
    const photo: Photo = { id, name: c.name, title: '', kisses: 0, day: this.save.day, img: photoOf(this.stage), before: this.before, free: true };
    const again = this.save.photos.some((p) => p.id === id);
    const totals = { ...this.save.totals, free: this.save.totals.free + (again ? 0 : 1) };
    this.save = addPhoto(this.rewards({ ...this.save, totals }), photo);
    this.persist();
    this.soon(450, () => {
      this.setPhase('result');
      this.hint(null);
      this.say(tr(pick(['Oh, wow!', 'Gefällt mir!', 'Mutig! Ich mag das.', 'Das ist mal was anderes!'])), 4);
      clear(this.centerBox);
      this.centerBox.append(
        h('div', { class: 'result-photo' }, h('figure', { class: 'polaroid drop' }, h('img', { src: photo.img, alt: tr('Foto von {name}', { name: c.name }) }), h('figcaption', {}, h('span', { class: 'polaroid-name' }, c.name)))),
      );
      clear(this.tableUi);
      this.tableUi.append(
        h(
          'div',
          { class: 'title-table' },
          h('p', { class: 'table-text' }, tr('Das Foto ist jetzt in deinem Album.')),
          button(tr('Foto teilen'), () => this.openPhoto(photo), { class: 'btn' }),
          h('div', { class: 'row' }, button(tr('Weiter schminken'), () => this.backToMakeup(), { class: 'btn' }), button(tr('Fertig'), () => this.showFaces(), { class: 'btn primary' })),
        ),
      );
      void this.showNews();
    });
  }

  /** After the photo: go on with the same face. */
  private backToMakeup(): void {
    sfx.sfxClick();
    this.quiet();
    clear(this.centerBox);
    this.stage.expr = { eyes: 'open', browLift: 0, look: [0, 0] };
    this.stage.invalidate();
    this.setPhase('makeup');
    // the picture was taken from far away
    const p = this.product();
    if (this.zoomed && p) this.focusOn(FOCUS_OF[p.kind]);
    this.renderMakeupTable();
  }

  private leaveCustomer(): void {
    sfx.sfxClick();
    this.quiet();
    clear(this.centerBox);
    this.slideOut(() => this.showBook());
  }

  // ================================================================ input

  private local(e: PointerEvent): { x: number; y: number } {
    const r = this.stage.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private onDown(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try {
      this.stage.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* fine */
    }
    const pt = this.local(e);
    this.pointers.set(e.pointerId, pt);
    const [fx, fy] = this.stage.toFace(pt.x, pt.y);
    this.lookAt(fx, fy);

    // who does not want to wait: time goes on as always
    if (this.stage.slow.on) return this.stage.slow.stop();

    // the maggot or the earwig on the mirror
    if (this.stage.goo.squash(pt.x, pt.y)) return this.stage.invalidate();
    const fly = this.stage.flies.swat(pt.x, pt.y);
    if (fly) return this.onSwat(fly);

    if (this.phase === 'skin') {
      const sim = this.stage.pimples;
      if (!sim) return;
      if (this.treat?.down(this.skinTool, fx, fy, e.pointerId)) return this.holdTool(pt);
      if (this.skinTool === 'finger' || this.skinTool === 'pinzette') {
        const act = sim.active;
        if (act && isPulled(act.kind)) {
          if (act.grip) return;
          if (sim.grab(fx, fy, performance.now())) {
            this.gripId = e.pointerId;
            if (act.kind === 'haar') this.stage.react({ eyes: 'squeeze', browLift: 0 }, 0.5);
            else {
              sfx.sfxSlime();
              this.hint(null); // the hand needs the room
            }
            buzz(15);
          } else this.hint(tr(act.kind === 'haar' ? 'Setz die Pinzette am Ende vom Haar an.' : act.scab ? 'Fass die Kruste an.' : 'Pack den Popel unten am Ende.'));
        } else if (act) {
          if (this.pointers.size >= 2) {
            const [a, b] = [...this.pointers.values()];
            this.pinch0 = Math.max(30, Math.hypot(a.x - b.x, a.y - b.y));
            sim.holding = false;
            sim.pinchTarget = 0;
          } else sim.holding = true;
        } else {
          const hit = sim.hit(fx, fy, 18);
          if (hit) this.focusPimple(hit.id);
          else if (!this.stage.zoomed) this.hint(tr(this.skinTool === 'pinzette' ? 'Tippe genau auf ein Haar.' : 'Tippe genau auf einen Pickel.'));
        }
      } else if (this.skinTool === 'dampf') {
        this.steaming = pt;
        this.cursor = { x: pt.x, y: pt.y, r: 30, kind: 'soft' };
      } else this.wipeAt(pt, fx, fy, true);
    } else if (this.closeUp) {
      if (this.closeUp.tool === 'cloth') return this.wipeAt(pt, fx, fy, true);
      this.closeUp.down(fx, fy, e.pointerId);
      this.holdInstrument(pt);
    } else if (this.phase === 'makeup') {
      const paint = this.stage.paint;
      if (!paint) return;
      if (this.mkTool === 'cloth') return this.wipeAt(pt, fx, fy, true);
      const p = this.product();
      if (this.mkTool === 'eraser') paint.begin('eraser', '#000000', fx, fy, e.pointerId);
      else if (p) paint.begin(p.kind, this.paintColor(p), fx, fy, e.pointerId);
      else {
        this.hint(tr('Wähle zuerst ein Produkt auf dem Tisch.'));
        return;
      }
      this.painting = true;
      this.updateCursor(pt);
      this.stage.invalidate();
    } else if (this.phase === 'intro') {
      this.say(tr(pick(['Na, fang schon an!', 'Und? Kriegst du das hin?', 'Bitte vorsichtig.'])), 1.8);
    }
  }

  private onMove(e: PointerEvent): void {
    if (!this.pointers.has(e.pointerId)) return;
    const pt = this.local(e);
    this.pointers.set(e.pointerId, pt);
    const [fx, fy] = this.stage.toFace(pt.x, pt.y);
    this.lookAt(fx, fy);
    if (this.phase === 'skin') {
      const sim = this.stage.pimples;
      if (!sim) return;
      if (this.treat?.move(fx, fy, e.pointerId)) return this.holdTool(pt);
      if (this.skinTool === 'finger' || this.skinTool === 'pinzette') {
        if (sim.active?.grip) {
          if (e.pointerId !== this.gripId) return;
          for (const ev of sim.pull(fx, fy, performance.now())) this.onPimpleEvent(ev);
          this.stage.invalidate();
        } else if (sim.active && this.pointers.size >= 2 && sim.pinchTarget !== null) {
          const [a, b] = [...this.pointers.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          sim.pinchTarget = clamp((this.pinch0 - d) / (this.pinch0 * 0.55), 0, 1);
        }
      } else if (this.skinTool === 'dampf') {
        this.steaming = pt;
        this.cursor = { x: pt.x, y: pt.y, r: 30, kind: 'soft' };
        this.stage.invalidate();
      } else this.wipeAt(pt, fx, fy, false);
    } else if (this.closeUp) {
      if (this.closeUp.tool === 'cloth') return this.wipeAt(pt, fx, fy, false);
      this.closeUp.move(fx, fy, e.pointerId);
      this.holdInstrument(pt);
    } else if (this.phase === 'makeup') {
      if (this.mkTool === 'cloth') return this.wipeAt(pt, fx, fy, false);
      if (!this.painting) return;
      this.stage.paint?.move(fx, fy, e.pointerId);
      this.updateCursor(pt);
      this.stage.invalidate();
    }
  }

  private onUp(id: number): void {
    if (!this.pointers.has(id)) return;
    this.pointers.delete(id);
    this.lastWipe = null;
    if (this.cursor) {
      this.cursor = null;
      this.stage.invalidate();
    }
    if (this.phase === 'skin') {
      const sim = this.stage.pimples;
      if (!sim) return;
      this.treat?.up(id);
      if (this.pointers.size === 0) {
        sim.holding = false;
        sim.pinchTarget = null;
        sim.release();
        this.steaming = null;
        this.stage.invalidate();
        if (sim.left === 0 && (this.skinTool === 'tissue' || this.skinTool === 'cloth')) {
          this.hint(this.nextHint());
          this.renderSkinTable();
        }
      } else if (sim.active?.grip) {
        if (id === this.gripId) sim.release();
      } else if (this.pointers.size === 1 && sim.pinchTarget !== null) {
        sim.pinchTarget = null;
        sim.holding = true;
      }
    } else if (this.closeUp) this.closeUp.up(id);
    else if (this.phase === 'makeup' && this.painting) {
      this.painting = this.pointers.size > 0;
      this.stage.paint?.end(id);
      this.scheduleAnalysis();
      const undoBtn = this.tableUi.querySelector<HTMLButtonElement>('[data-undo]');
      if (undoBtn) undoBtn.disabled = !(this.stage.paint?.canUndo ?? false);
    }
    if (this.pointers.size === 0) window.setTimeout(() => this.lookAt(null, null), 900);
  }

  /** The brush or tissue of a treatment follows the finger. */
  private holdTool(pt: { x: number; y: number }): void {
    const t = this.treat?.inHand;
    this.cursor = t ? { x: pt.x, y: pt.y, r: t.r * this.stage.scale(), kind: t.color ? 'brush' : 'soft', color: t.color } : null;
    this.stage.invalidate();
  }

  /** The same up close, there the picture has another size. */
  private holdInstrument(pt: { x: number; y: number }): void {
    const { stage } = this;
    const tool = this.closeUp?.inHand;
    const r = this.phase === 'teeth' ? stage.scale() : this.phase === 'ear' ? stage.scale() * 3.4 : stage.w / 110;
    this.cursor = !tool ? null : tool === 'tuch' ? { x: pt.x, y: pt.y, r: BACK_TISSUE * stage.scale(), kind: 'tissue' } : { x: pt.x, y: pt.y, r, kind: 'dental' };
    this.stage.invalidate();
  }

  private wipeAt(pt: { x: number; y: number }, fx: number, fy: number, first: boolean): void {
    const tool = this.phase === 'skin' ? this.skinTool : this.closeUp ? 'cloth' : this.mkTool;
    const from = first || !this.lastWipe ? [pt.x, pt.y] : this.lastWipe;
    this.lastWipe = [pt.x, pt.y];
    if (tool === 'tissue') {
      const got = this.stage.pimples?.wipe(fx, fy, TISSUE) ?? [];
      if (got.length) {
        this.tissue.soak(got);
        sfx.sfxSlime();
        buzz(8, 120);
      }
      this.cursor = { x: pt.x, y: pt.y, r: Math.max(24, TISSUE * 1.2 * this.stage.scale()), kind: 'tissue' };
    } else if (tool === 'pad') {
      this.wipeBotch(fx, fy, first);
      this.cursor = { x: pt.x, y: pt.y, r: Math.max(24, PAD * 1.15 * this.stage.scale()), kind: 'pad' };
    } else if (tool === 'cloth') {
      this.stage.goo.wipe(from[0], from[1], pt.x, pt.y, 28);
      this.stage.steam.wipe(from[0], from[1], pt.x, pt.y, 28);
      if (!first) sfx.sfxWipe();
      this.cursor = { x: pt.x, y: pt.y, r: 28, kind: 'soft' };
    }
    this.stage.invalidate();
  }

  /** The cotton pad takes off what somebody else has painted. */
  private wipeBotch(fx: number, fy: number, first: boolean): void {
    const { botch } = this.stage;
    if (!botch) return;
    const blind = botch.shut !== undefined;
    const got = botch.wipe(fx, fy, first);
    if (!got.length) return;
    this.pad.soak(got);
    sfx.sfxWipe();
    buzz(8, 120);
    if (blind && botch.shut === undefined) {
      this.say(tr('Ich sehe wieder!'), 2.2);
      this.stage.react({ eyes: 'happy', browLift: 0.6 }, 0.9);
    }
    this.tableUi.querySelector('.skin-head .table-text')?.replaceChildren(this.todo());
  }

  private updateCursor(pt: { x: number; y: number }): void {
    const p = this.product();
    const sizes: Record<Kind, number> = { foundation: 26, concealer: 7, contour: 13, blush: 18, highlight: 14, shadow: 9, liner: 2.1, mascara: 6, brow: 3.2, stencil: 14, lipstick: 6.5, gloss: 5.5, glitter: 9, gems: 4, freckles: 10, lashes: 8 };
    const r = this.mkTool === 'eraser' ? 12 : p ? sizes[p.kind] : 8;
    const brush = this.mkTool === 'paint' && !!p && BRUSHED.includes(p.kind);
    this.cursor = { x: pt.x, y: pt.y, r: Math.max(6, r * this.stage.scale()), kind: brush ? 'brush' : 'ring' };
  }

  private drawCursor(ctx: CanvasRenderingContext2D): void {
    const c = this.cursor;
    if (!c) return;
    ctx.save();
    if (c.kind === 'tissue') this.tissue.draw(ctx, c.x, c.y, c.r);
    else if (c.kind === 'pad') this.pad.draw(ctx, c.x, c.y, c.r);
    else if (c.kind === 'dental') {
      const tool = this.closeUp?.inHand;
      const dirt = this.phase === 'navel' ? this.stage.navel?.gunk : this.stage.ear?.dirt;
      if (tool && tool !== 'tuch') drawInstrument(ctx, tool, c.x, c.y, c.r, performance.now() / 1000, this.stage.cover?.onTool ?? 1 - (dirt ?? 1), POLISH[this.footDoctor?.color ?? 0].hex);
    }
    else if (c.kind === 'soft') {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.kind === 'brush') {
      const p = this.product();
      drawPowderBrush(ctx, c.x, c.y, c.r, c.color ?? (p ? this.paintColor(p) : '#F6ECDF'));
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The customer follows your finger with her eyes. */
  private lookAt(fx: number | null, fy: number | null): void {
    if (!this.stage.geo) return;
    let look: [number, number] = [0, 0];
    if (fx !== null && fy !== null && this.pointers.size > 0) {
      const dx = fx - 200;
      const dy = fy - 255;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 120) * 2.6;
      look = [(dx / d) * k, (dy / d) * k * 0.7];
    }
    const cur = this.stage.expr.look;
    if (Math.abs(cur[0] - look[0]) + Math.abs(cur[1] - look[1]) < 0.15) return;
    this.stage.expr = { ...this.stage.expr, look };
    this.stage.invalidate();
  }

  // ================================================================ frame tick

  /** slow: how much of the time went by in the mirror, while a perfect pimple bursts in slow motion */
  private tick(_dt: number, slow: number): void {
    for (const { x, y } of this.pointers.values()) this.stage.flies.shoo(x, y);
    this.timerTick(_dt);
    if (this.stage.cover) this.coverDoctor?.tick(_dt);
    // also while the make-up begins: the mouth still has to close
    if (this.stage.teeth) this.dentist?.tick(_dt);
    if (this.stage.throat) this.throatDoctor?.tick(_dt);
    if (this.stage.ear) this.earDoctor?.tick(_dt);
    if (this.stage.back) this.backDoctor?.tick(_dt, slow);
    if (this.stage.navel) this.navelDoctor?.tick(_dt);
    if (this.stage.feet) this.footDoctor?.tick(_dt, slow);
    if (this.phase === 'skin' || this.phase === 'intro') {
      const sim = this.stage.pimples;
      if (!sim) return;
      if (this.phase === 'skin') {
        if (this.rubbed < 1) this.rubTick(_dt);
        const events = sim.update(slow);
        for (const ev of events) this.onPimpleEvent(ev);
        const squeezing = sim.active !== null && !isPulled(sim.active.kind);
        const pr = squeezing ? sim.pressure : 0;
        // while it swells up, and after that, there is nothing to measure
        if (squeezing && !sim.active?.swell) this.gauge(pr);
        if (this.crawled && !this.stage.goo.crawling && !sim.active) this.hint(this.nextHint());
        this.crawled = this.stage.goo.crawling;
        const snot = sim.active?.kind === 'popel' ? sim.active.progress : 0;
        if (Math.abs(snot - this.snotOut) > 0.05) {
          if (snot > this.snotOut) {
            sfx.sfxSlime();
            buzz(8, 100);
          }
          this.snotOut = snot;
        }
        sfx.sfxSquish(squeezing && (sim.holding || sim.pinchTarget !== null) ? pr : 0);
        if (this.steaming) this.steamTick(_dt);
        this.treat?.tick(_dt);
        if (this.stage.botch?.update(_dt)) this.botchGone();
        const eyes = this.treat?.eyesShut ? 'closed' : pr > sim.zoneHard || sim.tight ? 'squeeze' : pr > 0.5 || this.steaming ? 'closed' : 'open';
        if (eyes !== this.stage.expr.eyes) {
          this.stage.expr = { ...this.stage.expr, eyes };
          this.stage.invalidate();
        }
        if (this.unfocusAt && performance.now() > this.unfocusAt && this.pointers.size === 0) this.unfocus();
        if (sim.holding && sim.active && sim.pressure > 0.02) buzz(Math.round(6 + sim.pressure * 14), 140 - sim.pressure * 60);
      }
    }
  }

  /** The hot towel: softens the skin, puffs steam and fogs the mirror. */
  private steamTick(dt: number): void {
    const sim = this.stage.pimples;
    const at = this.steaming;
    if (!sim || !at) return;
    const [fx, fy] = this.stage.toFace(at.x, at.y);
    if (!onFace(fx, fy)) return;
    const soft = sim.steamFor(dt);
    this.puffIn -= dt;
    if (this.puffIn <= 0) {
      this.puffIn = 0.07;
      this.stage.steam.puff(at.x, at.y);
      sfx.sfxSteam();
    }
    const pct = Math.min(100, Math.round(soft * 10) * 10);
    if (pct === this.steamShown) return;
    const first = this.steamShown < 100 && pct === 100;
    this.steamShown = pct;
    if (pct < 100) this.hint(tr('Die Haut wird weich: {n} %', { n: pct }));
    else if (first) {
      this.hint(tr('Die Haut ist weich. Jetzt drücken!'));
      this.say(tr('Ahh, schön warm.'), 2);
    }
  }

  // ================================================================ sheets: shop, photos, settings

  private openSheet(title: string, body: HTMLElement, onClose: (() => void) | null = null): void {
    const another = !this.sheet.hidden;
    this.sheetClosed = onClose;
    if (!another) this.sheetFrom = document.activeElement;
    clear(this.sheet);
    const panel = h(
      'div',
      { class: 'sheet-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: -1 },
      h('div', { class: 'sheet-head' }, h('h2', {}, title), button(tr('Schließen'), () => this.closeSheet(), { class: 'btn small' })),
      h('div', { class: 'sheet-body' }, body),
    );
    this.sheet.append(panel);
    this.sheet.hidden = false;
    panel.focus({ preventScroll: true });
    this.pauseTaps();
    this.sheet.onclick = (e) => {
      if (e.target === this.sheet) this.closeSheet();
    };
    // The phone's back button closes the sheet (only when we own the whole page).
    if (!this.embedded && !another) {
      try {
        history.pushState({ sheet: true }, '');
      } catch {
        /* not allowed here */
      }
    }
    sfx.sfxPaper();
  }

  private closeSheet(viaButton = true): void {
    if (this.sheet.hidden) return;
    this.sheet.hidden = true;
    this.pauseTaps();
    clear(this.sheet);
    sfx.sfxPaper();
    if (viaButton && !this.embedded) {
      try {
        if (history.state?.sheet) history.back();
      } catch {
        /* not allowed here */
      }
    }
    this.renderTop();
    if (this.phase === 'makeup') this.renderMakeupTable();
    // back to where you were. The sign at the top is a new one now
    const back = this.sheetFrom?.isConnected ? this.sheetFrom : this.top.querySelector('.sign');
    // never into a text field: the keyboard of the phone would come up
    if (back instanceof HTMLButtonElement) back.focus({ preventScroll: true });
    const done = this.sheetClosed;
    this.sheetClosed = null;
    done?.();
  }

  private openShop(tab = this.shopTab, onClose: (() => void) | null = null): void {
    this.shopTab = tab;
    const body = h('div', { class: 'shop' });
    const bought = (id: string) => {
      const res = buy(this.save, id);
      if (!res.ok) return;
      this.save = res.save;
      // new decor goes straight into the salon
      if (decorById(id)) {
        this.save = placeDecor(this.save, id);
        this.applyDecor();
      }
      this.persist();
      sfx.sfxCoins(4);
      buzz(25);
      render();
      this.pauseTaps();
      this.renderTop();
    };
    const priceTag = (id: string, price: number) => {
      const lacking = price - this.save.money;
      return lacking > 0
        ? h('span', { class: 'tag poor' }, h('b', {}, euro(price)), h('small', {}, tr('Dir fehlen {price}', { price: euro(lacking) })))
        : button([h('b', {}, euro(price)), h('small', {}, tr('Kaufen'))], () => bought(id), { class: 'tag buy' });
    };
    const row = (art: HTMLElement, text: HTMLElement, tag: HTMLElement, owned: boolean) => h('div', { class: `shop-item${owned ? ' owned' : ''}` }, art, text, tag);
    const art = (svg: string) => h('span', { class: 'prod-art', html: svg });
    const colorsOf = (p: Product) => (p.drawing === 'palette' || p.drawing === 'compact' ? p.shades.map((s) => s.hex) : [p.shades[0].hex]);
    const productText = (p: Product) =>
      h(
        'span',
        { class: 'shop-text' },
        h('span', { class: 'shop-title' }, h('b', {}, tr(p.name)), h('span', { class: `tier tier-${tierOf(p).toLowerCase()}` }, tr(tierOf(p)))),
        h('span', { class: 'shop-shades' }, ...p.shades.map((s) => h('span', { class: 'dot', style: { background: s.family === 'regenbogen' ? RAINBOW_SWATCH : s.hex }, title: tr(s.name) }))),
        h('span', { class: 'shop-shade-names' }, p.matchesSkin ? tr('Passt sich jeder Haut an.') : p.shades.map((s) => tr(s.name)).join(', ')),
      );

    const makeup = () => {
      for (const cat of CATEGORIES) {
        const items = PRODUCTS.filter((p) => p.category === cat.id && p.price > 0);
        if (!items.length) continue;
        body.append(h('h3', {}, tr(cat.name)));
        for (const p of items) {
          const owned = this.save.owned.includes(p.id);
          body.append(row(art(productArt(p.drawing, colorsOf(p))), productText(p), owned ? h('span', { class: 'tag owned' }, tr('Hast du')) : priceTag(p.id, p.price), owned));
        }
      }
      body.append(h('h3', {}, tr('Seltene Schätze')), h('p', { class: 'shop-note' }, tr('Kann man nicht kaufen. Schaff alle 3 Tagesaufgaben, dann bekommst du eins geschenkt.')));
      for (const p of RARE_PRODUCTS) {
        const owned = this.save.owned.includes(p.id);
        body.append(row(art(productArt(p.drawing, colorsOf(p))), productText(p), h('span', { class: `tag ${owned ? 'owned' : 'reward'}` }, tr(owned ? 'Hast du' : 'Geschenk')), owned));
      }
    };

    const tools = () => {
      body.append(h('p', { class: 'shop-note' }, tr('Werkzeug für die Haut. Es liegt dann beim Pickel-Drücken auf dem Tisch.')));
      for (const t of TOOLS) {
        const owned = this.save.owned.includes(t.id);
        const text = h('span', { class: 'shop-text' }, h('b', {}, tr(t.name)), h('span', { class: 'shop-shade-names' }, tr(t.text)));
        body.append(row(art(TOOL_ART[t.id]), text, owned ? h('span', { class: 'tag owned' }, tr('Hast du')) : priceTag(t.id, t.price), owned));
      }
    };

    const decorRow = (item: Decor) => {
      const d = this.save.decor;
      const { slot } = item;
      const owned = d.owned.includes(item.id);
      const inUse = slot === 'item' ? d.items.includes(item.id) : d[slot] === item.id;
      const pic =
        slot === 'table'
          ? h('span', { class: 'prod-art' }, h('span', { class: 'table-swatch', style: { backgroundColor: tableTop(item.id).color, backgroundImage: tableTop(item.id).image } }))
          : art(decorArt(item));
      const use = () => {
        this.save = placeDecor(this.save, item.id);
        this.applyDecor();
        this.persist();
        sfx.sfxClick();
        render();
      };
      let tag: HTMLElement;
      if (!owned && (item.stars ?? 0) > this.save.stars) tag = h('span', { class: 'tag poor' }, h('b', {}, euro(item.price)), h('small', {}, tr('Ab Stern {n}', { n: item.stars! })));
      else if (!owned) tag = priceTag(item.id, item.price);
      else if (slot === 'item') tag = button(tr(inUse ? 'Wegräumen' : 'Aufstellen'), use, { class: `tag buy${inUse ? ' owned' : ''}` });
      else tag = inUse ? h('span', { class: 'tag owned' }, tr('Im Salon')) : button(tr('Nehmen'), use, { class: 'tag buy' });
      return row(pic, h('span', { class: 'shop-text' }, h('b', {}, tr(item.name)), item.text ? h('span', { class: 'shop-shade-names' }, tr(item.text)) : null), tag, owned);
    };

    const decor = () => {
      const groups: [DecorSlot, Text][] = [
        ['wall', 'Wandfarbe'],
        ['table', 'Tisch'],
        ['bulbs', 'Lampen am Spiegel'],
        ['item', 'Extras im Salon'],
      ];
      for (const [slot, title] of groups) {
        body.append(h('h3', {}, tr(title)));
        body.append(...DECOR.filter((x) => x.slot === slot && !x.stars && (x.price >= 0 || this.has(x.id))).map(decorRow));
      }
    };

    const umbau = () => {
      body.append(h('p', { class: 'shop-note' }, tr('Mit jedem Stern kannst du größer umbauen. Es wirkt sofort und für immer.')));
      body.append(...DECOR.filter((x) => x.stars).map(decorRow));
    };

    const render = () => {
      clear(body);
      const tabs: [typeof this.shopTab, Text][] = [
        ['makeup', 'Make-up'],
        ['tools', 'Werkzeug'],
        ['decor', 'Deko'],
        ['umbau', 'Umbau'],
      ];
      body.append(
        h(
          'div',
          { class: 'shop-head' },
          h(
            'div',
            { class: 'tabs', role: 'tablist' },
            ...tabs.map(([id, label]) =>
              button(tr(label), () => {
                this.shopTab = id;
                sfx.sfxClick();
                render();
              }, { class: `tab${this.shopTab === id ? ' on' : ''}`, role: 'tab', 'aria-selected': String(this.shopTab === id) }),
            ),
          ),
          h('p', { class: 'shop-money' }, tr('Dein Geld: {price}', { price: euro(this.save.money) })),
        ),
      );
      if (this.shopTab === 'makeup') makeup();
      else if (this.shopTab === 'tools') tools();
      else if (this.shopTab === 'decor') decor();
      else umbau();
    };
    render();
    this.openSheet(tr('Laden'), body, onClose);
  }

  /** Before and after as one picture, to send it to somebody. */
  private openPhoto(p: Photo, back?: () => void): void {
    sfx.sfxClick();
    const body = h('div', { class: 'photo-sheet' }, h('p', { class: 'shop-note' }, tr('Moment, das Bild wird gemacht.')));
    this.openSheet(tr('Dein Foto'), body);
    const say = (text: string) => {
      body.querySelector('.backup-note')?.remove();
      body.append(h('p', { class: 'backup-note', role: 'status' }, text));
    };
    const build = async () => {
      const card = await photoCard(p, this.save.decor.table);
      const blob = await new Promise<Blob | null>((r) => card.toBlob(r, 'image/jpeg', 0.9));
      if (!blob) throw new Error('no picture');
      const file = new File([blob], photoFileName(p), { type: 'image/jpeg' });
      const canShare = !!navigator.canShare?.({ files: [file] });
      const send = () => {
        sfx.sfxClick();
        navigator.share({ files: [file] }).catch((e: unknown) => {
          // closing the phone's share window is not a mistake, and neither is a second tap while it opens
          if (!['AbortError', 'InvalidStateError'].includes((e as { name?: string })?.name ?? '')) say(tr('Teilen geht hier nicht. Speichere das Bild und schick es dann.'));
        });
      };
      const keep = () => {
        sfx.sfxClick();
        download(file.name, file);
        say(tr('Gespeichert! Das Bild liegt bei deinen Downloads.'));
      };
      clear(body);
      body.append(
        h('img', { class: 'photo-card', src: card.toDataURL('image/jpeg', 0.85), alt: tr(p.before ? 'Foto von {name}, vorher und nachher' : 'Foto von {name}, fertig geschminkt', { name: p.name }) }),
        h(
          'div',
          { class: 'row' },
          back ? button(tr('Zurück'), back, { class: 'btn' }) : null,
          button(tr('Speichern'), keep, { class: `btn${canShare ? '' : ' primary'}` }),
          canShare ? button(tr('Teilen'), send, { class: 'btn primary' }) : null,
        ),
      );
    };
    build().catch(() => {
      clear(body);
      say(tr('Das Foto lässt sich nicht öffnen.'));
    });
  }

  /** Stickers, regulars and photos. */
  private openAlbum(tab = this.albumTab): void {
    this.albumTab = tab;
    const body = h('div', { class: 'album' });
    const stickers = () => {
      const have = STICKERS.filter((st) => this.save.stickers.includes(st.id)).length;
      body.append(h('p', { class: 'album-count' }, tr('{n} von {of} Stickern', { n: have, of: STICKERS.length })));
      const grid = h('div', { class: 'sticker-grid' });
      for (const st of STICKERS) {
        const on = this.save.stickers.includes(st.id);
        grid.append(
          h(
            'figure',
            { class: `sticker${on ? ' on' : ''}` },
            h('span', { class: 'sticker-art', html: stickerArt(st.glyph, st.color, on) }),
            h('figcaption', {}, h('b', {}, tr(st.name)), on ? null : h('small', {}, tr(st.hint))),
          ),
        );
      }
      body.append(grid);
    };
    const regulars = () => {
      body.append(h('p', { class: 'album-count' }, tr('Stammkundinnen kommen wieder. Jede hat eine Geschichte.')));
      for (const reg of REGULARS) {
        const st = this.save.regulars[reg.id];
        const met = !!st && st.visits > 0;
        const done = met && st.visits >= reg.chapters.length;
        let face: HTMLElement;
        if (met) {
          const c = regularCustomer(reg, st, Math.min(st.visits, reg.chapters.length - 1), this.save.day, this.save.owned);
          const wall = decorById(this.save.decor.wall)!.colors;
          face = h('img', { class: 'reg-face', src: quickPortrait({ ...c, pimples: [], botched: undefined }, 120, [wall[2], wall[3]]).toDataURL('image/jpeg', 0.85), alt: '' });
        } else face = h('span', { class: 'reg-face unknown', 'aria-hidden': 'true' }, '?');
        body.append(
          h(
            'div',
            { class: `reg${met ? '' : ' locked'}` },
            face,
            h(
              'div',
              { class: 'reg-text' },
              h('b', {}, met ? `${reg.name}, ${reg.age}` : tr('Noch nicht da')),
              h('span', {}, met ? tr(reg.about) : whenSheComes(reg, this.save)),
              met
                ? h(
                    'span',
                    { class: 'reg-progress' },
                    done ? tr('Geschichte fertig') : tr('{n} von {of} Teilen erlebt', { n: st.visits, of: reg.chapters.length }),
                    h('span', { class: 'heart-row', role: 'img', 'aria-label': tr('{n} von {of} Herzen', { n: st.hearts, of: MAX_HEARTS }), html: Array.from({ length: MAX_HEARTS }, (_, i) => heartSvg(i < st.hearts)).join('') }),
                  )
                : null,
            ),
          ),
        );
      }
    };
    const photos = () => {
      const list = this.save.photos;
      const t = this.save.totals;
      body.append(h('p', { class: 'album-count' }, tr('{customers} {customers|Kundin|Kundinnen}, {pimples} Pickel, {kisses} {kisses|Kuss|Küsse}, {price} verdient.', { customers: t.customers, pimples: t.pimples, kisses: t.kisses, price: euro(t.earned) })));
      const gallery = h('div', { class: 'gallery' });
      if (!list.length) gallery.append(h('p', { class: 'empty' }, tr('Noch keine Fotos. Nach jeder Kundin kommt hier ein Foto rein.')));
      list.forEach((p, i) =>
        gallery.append(
          h(
            'figure',
            { class: 'polaroid', style: { '--tilt': `${((i * 37) % 7) - 3}deg` } as unknown as Partial<CSSStyleDeclaration> },
            button(h('img', { src: p.img, alt: '', loading: 'lazy' }), () => this.openPhoto(p, () => this.openAlbum('fotos')), { class: 'photo-open', 'aria-label': tr('Foto von {name} ansehen', { name: p.name }) }),
            h('figcaption', {}, h('span', { class: 'polaroid-name' }, p.title ? `${p.name}: ${trAny(p.title)}` : p.name), p.free ? null : h('span', { class: 'polaroid-kisses', html: [0, 1, 2].map((k) => kissSvg(k < p.kisses)).join('') })),
          ),
        ),
      );
      body.append(gallery);
    };
    const render = () => {
      clear(body);
      const tabs: ['sticker' | 'kundinnen' | 'fotos', Text][] = [
        ['sticker', 'Sticker'],
        ['kundinnen', 'Kundinnen'],
        ['fotos', 'Fotos'],
      ];
      body.append(
        h(
          'div',
          { class: 'shop-head' },
          h(
            'div',
            { class: 'tabs', role: 'tablist' },
            ...tabs.map(([id, label]) =>
              button(tr(label), () => {
                this.albumTab = id;
                sfx.sfxClick();
                render();
              }, { class: `tab${this.albumTab === id ? ' on' : ''}`, role: 'tab', 'aria-selected': String(this.albumTab === id) }),
            ),
          ),
        ),
      );
      if (this.albumTab === 'sticker') stickers();
      else if (this.albumTab === 'kundinnen') regulars();
      else photos();
    };
    render();
    this.openSheet(tr('Album'), body);
  }

  /** Save everything to a file, or go on from one. */
  private backupBox(): HTMLElement {
    const box = h('div', { class: 'backup' });
    const show = (...extra: (HTMLElement | null)[]) => {
      clear(box);
      box.append(
        h('h3', {}, tr('Spielstand')),
        h('p', { class: 'note-small' }, tr('Sichere alles in einer Datei. Damit geht es auch auf einem neuen Handy weiter.')),
        h('div', { class: 'row' }, button(tr('In Datei sichern'), keep, { class: 'btn' }), button(tr('Aus Datei holen'), () => pickFile((f) => void read(f)), { class: 'btn' })),
        ...extra.filter((x) => x !== null),
      );
    };
    const note = (text: string) => h('p', { class: 'backup-note', role: 'status' }, text);
    const keep = () => {
      sfx.sfxClick();
      const file = packSave(this.save, new Date());
      download(file.name, new Blob([file.text], { type: 'application/json' }));
      // asks the browser not to clear the game when the phone is full
      void navigator.storage?.persist?.().catch(() => undefined);
      show(note(tr('Gesichert! Die Datei liegt bei deinen Downloads: {file}', { file: file.name })));
    };
    const read = async (file: File) => {
      const save = file.size <= MAX_BACKUP_BYTES ? unpackSave(await file.text().catch(() => '')) : null;
      if (!save) {
        show(note(tr('Das ist kein Spielstand. Nimm die Datei, die mit „puder-und-pickel“ anfängt.')));
        return;
      }
      show(
        note(tr('In der Datei: Tag {fileDay} und {fileMoney}. Jetzt hast du: Tag {day} und {money}. Der jetzige Stand geht dann weg.', { fileDay: save.day, fileMoney: euro(save.money), day: this.save.day, money: euro(this.save.money) })),
        h('div', { class: 'row' }, button(tr('Abbrechen'), () => show(), { class: 'btn' }), button(tr('Diesen Stand nehmen'), () => void this.takeSave(save, 'Spielstand geladen: Tag {n}'), { class: 'btn primary' })),
      );
    };
    show();
    return box;
  }

  /** Goes on with another save, as if the game had just been opened. */
  private async takeSave(save: SaveData, news: Text): Promise<void> {
    // without its texts it goes on in German. Losing the save would be worse
    await loadTexts(save.settings.lang).catch(() => undefined);
    this.save = save;
    this.persist();
    obeySwitches(save.settings);
    this.streak = save.totals.cleanStreak;
    this.applyLanguage();
    this.applyDecor();
    this.loadDay();
    this.closeSheet();
    this.showTitle();
    this.news = [tr(news, { n: save.day })];
    void this.showNews();
  }

  /** Another language: everything on the screen is written again. */
  private async speak(lang: Lang): Promise<void> {
    if (lang === language()) return;
    try {
      await loadTexts(lang);
    } catch {
      this.openSettings('Das Laden hat nicht geklappt. Hast du Internet?');
      return;
    }
    this.save = { ...this.save, settings: { ...this.save.settings, lang } };
    this.persist();
    this.applyLanguage();
    this.showTitle();
    this.openSettings();
  }

  private openSettings(trouble?: Text): void {
    const speaks = (lang: Lang, name: string) =>
      button(name, () => void this.speak(lang), { class: `tab${language() === lang ? ' on' : ''}`, role: 'radio', 'aria-checked': String(language() === lang), lang });
    const reset = button(tr('Spiel neu starten'), () => {
      if (reset.dataset.armed) {
        void this.takeSave(defaultSave(undefined, language()), 'Alles neu. Viel Spaß!');
      } else {
        reset.dataset.armed = '1';
        reset.textContent = tr('Wirklich? Alles wird gelöscht.');
        reset.classList.add('danger');
        this.pauseTaps(700);
      }
    }, { class: 'btn' });
    const body = h(
      'div',
      { class: 'settings' },
      h('div', { class: 'setting', role: 'radiogroup', 'aria-label': tr('Sprache') }, h('span', {}, tr('Sprache')), h('div', { class: 'tabs' }, speaks('de', 'Deutsch'), speaks('en', 'English'))),
      trouble ? h('p', { class: 'note-small', role: 'status' }, tr(trouble)) : null,
      ...switchRows(this.save.settings, (settings) => {
        this.save = { ...this.save, settings };
        this.persist();
      }),
      this.backupBox(),
      h('div', { class: 'reset' }, reset),
      this.store ? null : h('p', { class: 'note-small' }, tr('Hier kann das Spiel nicht speichern. Dein Fortschritt geht beim Schließen verloren.')),
      h('p', { class: 'note-small' }, tr('Schriften: Shantell Sans und Atkinson Hyperlegible Next (SIL Open Font License).')),
    );
    this.openSheet(tr('Einstellungen'), body);
  }
}
