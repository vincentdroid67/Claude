// The tools on the table for what covers a face at another place.

import type { CoverId } from '../data/covers';
import type { CoverTool } from '../render/covers/cover';
import { ICONS, shadow, wrap } from './art';

const INK = '#2A1A24';
const CHERRY = '#B3123B';
const CHERRY_D = '#7C0A28';
const BRASS = '#C3943A';

/** a big soft brush in a cloud of old dust */
const DUSTER = wrap(`${shadow(56, 26)}
  <circle cx="20" cy="30" r="9" fill="#E6D8B4"/><circle cx="32" cy="19" r="7" fill="#EFE5C8"/><circle cx="13" cy="44" r="6" fill="#EFE5C8"/><circle cx="44" cy="12" r="4.500" fill="#E6D8B4"/>
  <g transform="rotate(-42 50 50)">
    <path d="M43 60h14l3 16c0 9-4 22-10 24-6-2-10-15-10-24z" fill="${CHERRY_D}"/>
    <path d="M43 60h11l2 16c0 9-2 20-6 24-6-2-10-15-10-24z" fill="${CHERRY}"/>
    <path d="M45 68c-1 7 0 14 2 20" stroke="rgba(255,255,255,.5)" stroke-width="2.600" stroke-linecap="round" fill="none"/>
    <path d="M30 26c-6 4-8-4-4-10 5-7 14-11 24-11s19 4 24 11c4 6 2 14-4 10L58 50H42z" fill="#8F6538"/>
    <path d="M29 24c-6 4-8-4-4-10C30 7 39 4 49 4s18 3 23 9c4 6 1 13-5 10L56 48H41z" fill="#E2C39A"/>
    <path d="M34 14l10 33M42 9l5 38M51 8l-1 39M60 11L53 47" stroke="#A97B48" stroke-width="2" stroke-linecap="round"/>
    <path d="M30 13c4-4 9-6 14-6" stroke="#FBF0DA" stroke-width="3" stroke-linecap="round" fill="none"/>
    <rect x="39" y="46" width="22" height="16" rx="3" fill="#7E5716"/><rect x="39" y="46" width="18" height="15" rx="3" fill="${BRASS}"/>
    <path d="M39 51h20" stroke="#7E5716" stroke-width="2"/><rect x="42" y="47" width="4" height="13" fill="#F6DC95"/>
  </g>`);

/** a web on a stick, it looks like candy floss, but somebody sits on it */
const FLOSS = wrap(`${shadow(50, 20)}
  <path d="M46 50h9l-2 42h-5z" fill="#94683A"/><path d="M46 50h6l-1 42h-3z" fill="#E9C08A"/>
  <path d="M50 6c10-3 18 2 20 9 9 2 13 11 9 19 3 9-3 18-12 19-4 7-14 9-20 4-8 4-17 0-19-7-9-1-14-10-10-18-3-9 4-17 12-18 3-6 11-10 20-8z" fill="#A99EB8"/>
  <path d="M49 5c10-3 17 2 19 8 9 2 12 10 8 18 3 9-3 16-11 17-4 7-13 8-19 4-8 3-16 0-18-7-8-1-13-9-9-17-3-8 4-15 11-16 3-6 11-9 19-7z" fill="#F1EDF6"/>
  <path d="M24 24c14-10 36-8 48 4M22 38c16-6 36 0 46 10M34 10c-4 14 2 32 14 42M58 8c6 14 4 32-6 44M26 46c12-2 28-14 34-34" stroke="#B9AECB" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M60 24l-9-7M60 27l-11-1M61 30l-9 5M75 24l8-7M75 27l10-1M74 30l9 6" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"/>
  <circle cx="67.500" cy="27" r="9" fill="${INK}"/><circle cx="64" cy="25" r="2.800" fill="#fff"/><circle cx="71" cy="25" r="2.800" fill="#fff"/><circle cx="64.500" cy="25.500" r="1.300" fill="${INK}"/><circle cx="70.500" cy="25.500" r="1.300" fill="${INK}"/>`);

/** a can full of cold */
const ICE_SPRAY = wrap(`${shadow(60, 24)}
  <path d="M4 14l32 10-32 14z" fill="#DDF3FF"/>
  <g stroke="#5FB0E0" stroke-width="2.400" stroke-linecap="round"><path d="M12 19v12M6.500 22l11 6M17.500 22l-11 6"/></g>
  <circle cx="24" cy="24" r="2.400" fill="#5FB0E0"/><circle cx="21" cy="17" r="1.700" fill="#5FB0E0"/><circle cx="22" cy="32" r="1.900" fill="#5FB0E0"/>
  <rect x="38" y="16" width="16" height="15" rx="3" fill="#74828F"/><rect x="38" y="16" width="12" height="15" rx="3" fill="#EEF3F7"/>
  <path d="M34 40c0-7 5-11 11-11h22c6 0 11 4 11 11z" fill="#74828F"/><path d="M34 40c0-7 5-11 11-11h15c6 0 10 4 10 11z" fill="#D3DCE4"/>
  <rect x="33" y="38" width="46" height="53" rx="6" fill="#17568A"/><rect x="33" y="38" width="38" height="52" rx="6" fill="#3E97CF"/>
  <rect x="33" y="49" width="46" height="29" fill="#C2DCEC"/><rect x="33" y="49" width="39" height="29" fill="#F6FCFF"/>
  <g stroke="#3E97CF" stroke-width="3.200" stroke-linecap="round"><path d="M54 53v21M45 58.500l18 10M63 58.500l-18 10"/><path d="M50 55.500l4 3 4-3M50 71.500l4-3 4 3" stroke-width="2.200" fill="none"/></g>
  <path d="M39 43v42" stroke="#fff" stroke-width="3.400" stroke-linecap="round" opacity=".75"/>`);

/** it makes splinters out of everything that is frozen */
const HAMMER = wrap(`${shadow(56, 28)}
  <g transform="rotate(38 50 50)">
    <rect x="45.500" y="28" width="10" height="66" rx="5" fill="#6E4018"/><rect x="45.500" y="28" width="7" height="65" rx="3.500" fill="#C98E52"/>
    <rect x="43.500" y="64" width="14" height="31" rx="7" fill="${CHERRY_D}"/><rect x="43.500" y="64" width="11" height="30" rx="5.500" fill="${CHERRY}"/>
    <path d="M47 70v17" stroke="rgba(255,255,255,.5)" stroke-width="2.600" stroke-linecap="round"/>
    <path d="M20 10h14c3 0 4 3 7 3h18c3 0 4-3 7-3h14v24H66c-3 0-4-3-7-3H41c-3 0-4 3-7 3H20z" fill="#5D6771"/>
    <path d="M20 9h14c3 0 4 3 7 3h18c3 0 4-3 7-3h14v19H66c-3 0-4-3-7-3H41c-3 0-4 3-7 3H20z" fill="#C6CED6"/>
    <path d="M23 13h11c3 0 4 3 7 3h18c3 0 4-3 7-3h10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>
  <path d="M8 62l12-8 6 11-10 7zM28 78l9-3 2 9-8 3zM10 82l7-2 2 7-6 2z" fill="#5FB0E0"/>
  <path d="M8 62l12-8 1 9zM28 78l9-3-4 7zM10 82l7-2-3 5z" fill="#DDF3FF"/>`);

/** slime goes in, and stays in */
const SUCKER = wrap(`${shadow(54, 32)}
  <path d="M2 62c4-5 9-4 11 0 4-3 9 0 8 5-1 6-15 9-19 4-3-3-2-6 0-9z" fill="#3F9A22"/><path d="M3 61c4-4 8-3 10 1 4-3 8 0 7 4-2 5-14 6-17 2-2-2-1-5 0-7z" fill="#A8EC4E"/>
  <path d="M10 46c6 2 8 8 8 14" stroke="#86DD3C" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M8 40l24-14v24L8 54z" fill="#BFE0CC"/><path d="M8 40l24-14v10L8 47z" fill="#EAF8EF"/>
  <ellipse cx="8" cy="47" rx="4" ry="8.500" fill="#1F5E16" stroke="${CHERRY}" stroke-width="3.600"/>
  <rect x="30" y="24" width="8" height="28" rx="2.500" fill="${BRASS}"/><rect x="30" y="24" width="4" height="28" rx="2" fill="#F6DC95"/>
  <rect x="37" y="18" width="38" height="40" rx="9" fill="#D6EEDF"/>
  <path d="M37 38c6-3 12 2 19 0s13-2 19 1v10a9 9 0 0 1-9 9H46a9 9 0 0 1-9-9z" fill="#3F9A22"/><path d="M37 36c6-3 12 2 19 0s13-2 19 1v8a9 9 0 0 1-9 9H46a9 9 0 0 1-9-9z" fill="#96E445"/>
  <circle cx="48" cy="46" r="3" fill="#DDFB9C"/><circle cx="58" cy="50" r="2" fill="#DDFB9C"/><circle cx="66" cy="43" r="2.600" fill="#DDFB9C"/>
  <path d="M43 25v8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <rect x="37" y="18" width="38" height="40" rx="9" fill="none" stroke="#8DBBA0" stroke-width="2.500"/>
  <path d="M74 22h11a7 7 0 0 1 7 7v8c0 8-3 12-3 20l3 28a5 5 0 0 1-5 6H76a5 5 0 0 1-5-5l3-28z" fill="${CHERRY_D}"/><path d="M74 21h9a7 7 0 0 1 6 7v8c0 8-3 12-3 20l2 28a5 5 0 0 1-5 5h-8a5 5 0 0 1-5-5l4-28z" fill="${CHERRY}"/>
  <rect x="69" y="58" width="7" height="11" rx="3" fill="${INK}"/><path d="M80 28v46" stroke="rgba(255,255,255,.4)" stroke-width="3" stroke-linecap="round"/>`);

/** a roll of very old cloth, a beetle lives in it */
const CLOTH = wrap(`${shadow(46, 34)}
  <path d="M46 22c20 0 34 8 34 16s-6 10-6 18 8 14 6 24l-22 4c2-12-6-16-6-26s4-14 0-18z" fill="#A98C52"/>
  <path d="M46 20c20 0 32 7 32 15s-6 10-6 18 8 13 6 23l-20 4c2-12-6-16-6-25s4-14 0-18z" fill="#E8DAB8"/>
  <path d="M58 40c6 0 12 0 18-2M55 52c6 1 12 1 17 0M58 66c6 2 13 1 19-1" stroke="#BFA978" stroke-width="2" stroke-linecap="round" fill="none"/>
  <path d="M59 80l1 7M65 79l2 8M71 78l3 7M77 76l4 5" stroke="#CDB988" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="36" cy="52" rx="28" ry="33" fill="#8E7340"/><ellipse cx="34" cy="51" rx="27" ry="32" fill="#E8DAB8"/>
  <path d="M34 25c12 0 20 12 20 26S45 77 34 77 15 66 15 51s8-20 18-20 14 9 14 20-6 19-13 19-12-8-12-18 5-13 11-13 8 6 8 13-3 11-7 11-6-4-6-9" stroke="#A98C52" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g transform="rotate(-24 30 82)"><path d="M20 78l-5-4M20 86l-5 4M30 76l1-6M30 88l1 6M38 78l5-4M38 86l5 4" stroke="${INK}" stroke-width="2.400" stroke-linecap="round"/><ellipse cx="28" cy="82" rx="11" ry="7.500" fill="${INK}"/><circle cx="40" cy="82" r="4.500" fill="${INK}"/><path d="M18 82h19" stroke="#7C5FA6" stroke-width="1.800"/><ellipse cx="26" cy="78.500" rx="5" ry="1.600" fill="#C9B4E8"/></g>`);

/** two fingers pull something out of the slime. It looks at you */
const SLIMY = wrap(`
  <path d="M6 94c-3-14 4-24 14-25 4-9 17-10 23-3 11-4 21 3 21 13 6 5 6 12 3 15z" fill="#1F5E16"/>
  <path d="M7 91c-2-12 4-20 14-21 4-8 16-9 22-2 10-4 19 3 19 11 5 4 6 9 3 12z" fill="#86DD3C"/>
  <path d="M26 72c2-14 10-22 20-28M38 68c2-10 8-18 14-22M48 72c0-10 4-18 9-22" stroke="#3F9A22" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M26 72c2-14 10-22 20-28M38 68c2-10 8-18 14-22M48 72c0-10 4-18 9-22" stroke="#A8EC4E" stroke-width="3.600" fill="none" stroke-linecap="round"/>
  <ellipse cx="18" cy="78" rx="6" ry="2.600" transform="rotate(-30 18 78)" fill="#F1FFC4"/>
  <circle cx="52" cy="36" r="15" fill="#C9A48E"/><circle cx="51" cy="35" r="14" fill="#FFFDF6"/>
  <circle cx="48" cy="37" r="7.500" fill="#1F5C7C"/><circle cx="48" cy="37" r="6" fill="#4FA9CF"/><circle cx="48" cy="37" r="3" fill="${INK}"/><circle cx="46" cy="34.500" r="1.800" fill="#fff"/>
  <path d="M41 24l3 4M60 45l-4-2M38 32l4 1" stroke="#D9545C" stroke-width="1.800" stroke-linecap="round"/>
  <g transform="translate(76 18) rotate(-40)"><path d="M-18-8h30c7 0 11 4 11 9s-4 9-11 9h-30c-6 0-9-4-9-9s3-9 9-9z" fill="#C98E72"/><path d="M-18-9h29c6 0 10 4 10 8s-4 8-10 8h-29c-5 0-8-4-8-8s3-8 8-8z" fill="#E7B496"/><path d="M-24-1c0-4 3-6 6-6h5v12h-5c-3 0-6-2-6-6z" fill="${CHERRY}"/><ellipse cx="-18" cy="-4" rx="3.500" ry="1.200" fill="rgba(255,255,255,.6)"/></g>
  <g transform="translate(78 46) rotate(-14)"><path d="M-15-8h30c7 0 11 4 11 9s-4 9-11 9h-30c-6 0-9-4-9-9s3-9 9-9z" fill="#C98E72"/><path d="M-15-9h30c6 0 9 4 9 8s-3 8-9 8h-30c-5 0-8-4-8-8s3-8 8-8z" fill="#E7B496"/></g>`);

const ART: Record<CoverTool, string> = {
  finger: ICONS.peel,
  zange: ICONS.tweezers,
  spachtel: ICONS.scraper,
  gel: ICONS.aloe,
  essig: ICONS.vinegar,
  pinsel: DUSTER,
  stab: FLOSS,
  eis: ICE_SPRAY,
  hammer: HAMMER,
  sauger: SUCKER,
};

/** A finger does something else every time. */
const FINGER: Partial<Record<CoverId, string>> = { mumie: CLOTH, schleim: SLIMY };

export const coverArt = (id: CoverId): Record<CoverTool, string> => ({ ...ART, finger: FINGER[id] ?? ART.finger });
