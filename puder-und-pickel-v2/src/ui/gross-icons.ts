// The tools for the grossest places: toes, throat and belly button.

import { shadow, wrap } from './art';

const INK = '#2A1A24';
const CHERRY = '#B3123B';
const CHERRY_D = '#7C0A28';

/** a sewing needle with a red thread */
const SEWING = wrap(`${shadow(46, 26)}
  <path d="M73 27c11-12 22 0 14 9-7 8-21 6-22 16-1 9 12 11 21 6" stroke="${CHERRY_D}" stroke-width="5.400" fill="none" stroke-linecap="round"/>
  <path d="M72.500 26c11-12 22 0 14 9-7 8-21 6-22 16-1 9 12 11 21 6" stroke="#E0446C" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M14 88L65 31c5-6 12-8 15-5 3 4 0 10-6 15z" fill="#6F7580"/>
  <path d="M14 88L63 29c5-6 12-8 14-5 2 3-1 9-6 13z" fill="#E6E9ED"/>
  <path d="M17 84L60 35" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>
  <path d="M68.500 34l5.500-6.500" stroke="${INK}" stroke-width="3.800" stroke-linecap="round"/>`);

/** strong pliers with red handles */
const PLIERS = wrap(`${shadow(50, 30)}
  <path d="M45 52C35 62 27 70 26 88M55 52c10 10 18 18 19 36" stroke="${CHERRY_D}" stroke-width="13" fill="none" stroke-linecap="round"/>
  <path d="M44 51C34 61 26 69 25 86M54 51c10 10 18 18 19 35" stroke="${CHERRY}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M38 57c-6 7-10 13-12 22M59 57c6 7 10 13 12 22" stroke="rgba(255,255,255,.45)" stroke-width="2.600" fill="none" stroke-linecap="round"/>
  <path d="M49 9c-11 7-19 20-16 34l12 16 7-8-3-14z" fill="#8A939D"/><path d="M48 9c-11 7-18 20-15 33l11 15 5-7-2-14z" fill="#C6CDD4"/>
  <path d="M51 9c11 7 19 20 16 34L55 59l-7-8 3-14z" fill="#A4ADB6"/><path d="M52 9c10 7 17 20 14 33L55 57l-5-7 2-14z" fill="#EDF0F3"/>
  <circle cx="50" cy="49" r="7" fill="#6F7580"/><circle cx="49" cy="48" r="3.200" fill="#F7F9FB"/>`);

/** a bent band of steel for the tongue, on a red handle */
const SCRAPER = wrap(`${shadow(54, 28)}
  <path d="M46 46C34 48 20 38 18 24c16-4 34 4 40 18" fill="none" stroke="#6F7580" stroke-width="8.400" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M46 45C34 47 20 37 18 23c16-4 34 4 40 18" fill="none" stroke="#E6E9ED" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M21 25c10-1 20 3 27 10" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M51 45L82 81" stroke="${CHERRY_D}" stroke-width="14" stroke-linecap="round"/>
  <path d="M50 44L81 79" stroke="${CHERRY}" stroke-width="11" stroke-linecap="round"/>
  <path d="M50 41L75 70" stroke="rgba(255,255,255,.45)" stroke-width="2.800" stroke-linecap="round"/>
  <path d="M16 27c-5 2-6 8-3 11 2 3 1 6 1 9 0 4 5 4 5 0 0-3 2-4 4-6 3-3 0-6-1-9z" fill="#D9C867" stroke="#9A8530" stroke-width="1.600" stroke-linejoin="round"/>`);

export const GROSS_ICONS = { sewing: SEWING, pliers: PLIERS, scraper: SCRAPER };
