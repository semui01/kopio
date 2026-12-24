// Which language the app is speaking: English, unless the phone itself is set to Chinese or Japanese. Whatever you choose is remembered.
import en from './words/en.js';
import zh from './words/zh.js';
import ja from './words/ja.js';

export const PACKS = { en, zh, ja };
const TAG = { en: 'en-SG', zh: 'zh-Hans', ja: 'ja' }, KEY = 'kopio.lang';   // the tag also tells the browser which Chinese or Japanese letterforms to use
/** The words in use. Import it and read it when you need it: it changes when the language does. */
export let W = en;

/** The first of the phone's languages that the app knows. */
export function guess(list = globalThis.navigator?.languages || []) { for (const l of list) { const c = String(l).slice(0, 2).toLowerCase(); if (PACKS[c]) return c; } return 'en'; }
export function start() { let was = null; try { was = localStorage.getItem(KEY); } catch {} use(PACKS[was] ? was : guess()); }
export function speak(code) { try { localStorage.setItem(KEY, code); } catch {} use(code); }
function use(code) { W = PACKS[code] || en; document.documentElement.lang = TAG[W.code]; }
