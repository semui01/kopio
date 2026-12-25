// The kopitiam language: what is in the cup <-> what you call it. No DOM in here, so it can be tested on its own.
// Word order follows the counter: drink, milk, extras, sweetness, strength, ice, takeaway.

import EN from './words/en.js';

/** What you call out at the counter, the same in every language, and the Chinese that hangs next to it on a real sign. What the words mean is in js/words. */
export const TOKENS = {
  kopi: { en: 'Kopi', zh: '咖啡' },
  teh: { en: 'Teh', zh: '茶' },
  yuanyang: { en: 'Yuan Yang', zh: '鸳鸯' },
  milo: { en: 'Milo', zh: '美禄' },
  neslo: { en: 'Neslo', zh: '咖啡美禄' },
  tehmilo: { en: 'Teh Milo', zh: '茶美禄' },
  yymilo: { en: 'Yuan Yang Milo', zh: '鸳鸯美禄' },
  o: { en: 'O', zh: '乌' },
  c: { en: 'C', zh: '淡奶' },
  dino: { en: 'Dinosaur', zh: '恐龙' },
  halia: { en: 'Halia', zh: '姜' },
  guyou: { en: 'Gu You', zh: '牛油' },
  tarik: { en: 'Tarik', zh: '拉' },
  kosong: { en: 'Kosong', zh: '无糖' },
  siewdai: { en: 'Siew Dai', zh: '少甜' },
  gahdai: { en: 'Gah Dai', zh: '加甜' },
  po: { en: 'Po', zh: '薄' },
  gau: { en: 'Gau', zh: '厚' },
  dilo: { en: 'Di Lo', zh: '直落' },
  peng: { en: 'Peng', zh: '冰' },
  tapau: { en: 'Ta Pau', zh: '打包' },
};

export const BASES = ['kopi', 'teh', 'yuanyang', 'milo', 'neslo', 'tehmilo', 'yymilo'];
export const MILKS = ['milk', 'o', 'c'];
export const SWEETS = ['kosong', 'siewdai', 'normal', 'gahdai'];
export const BODIES = ['po', 'normal', 'gau', 'dilo'];
export const EXTRAS = ['halia', 'guyou', 'tarik'];
const HAS_MILO = { milo: 1, neslo: 1, tehmilo: 1, yymilo: 1 }, PLUS_MILO = { kopi: 'neslo', teh: 'tehmilo', yuanyang: 'yymilo' };
/** The pots a drink is poured from. Milo is a powder, so on its own it has none. */
const POTS = { kopi: ['kopi'], neslo: ['kopi'], teh: ['teh'], tehmilo: ['teh'], yuanyang: ['kopi', 'teh'], yymilo: ['kopi', 'teh'], milo: [] };

export const blankSpec = () => ({ base: 'kopi', milk: 'milk', sweet: 'normal', body: 'normal', halia: false, guyou: false, tarik: false, dino: false, peng: false, tapau: false });

/** Condensed milk is always sweet, so "kosong" only makes sense with O or C. */
export function tidy(s) {
  const t = { ...blankSpec(), ...s };
  if (t.milk === 'milk' && t.sweet === 'kosong') t.milk = 'o';
  if (t.dino && !HAS_MILO[t.base]) t.base = PLUS_MILO[t.base];   // a dinosaur is made of Milo, and always iced
  if (t.dino) t.peng = true;
  if (t.base === 'milo' && t.body === 'dilo') t.body = 'gau';    // powder needs water
  return t;
}

export function tokensOf(spec) {
  const s = tidy(spec), out = [s.base];
  if (s.milk !== 'milk') out.push(s.milk);
  if (s.dino) out.push('dino');
  for (const e of EXTRAS) if (s[e]) out.push(e);
  if (s.sweet !== 'normal') out.push(s.sweet);
  if (s.body !== 'normal') out.push(s.body);
  if (s.peng && !s.dino) out.push('peng');
  if (s.tapau) out.push('tapau');
  return out;
}
export const nameText = (spec) => tokensOf(spec).map((t) => TOKENS[t].en).join(' ');
export const sameSpec = (a, b) => tokensOf(a).join() === tokensOf(b).join();

export function* allSpecs() {
  const yn = [false, true];
  for (const base of BASES) for (const milk of MILKS) for (const sweet of SWEETS) {
    if (milk === 'milk' && sweet === 'kosong') continue;
    for (const body of BODIES) { if (base === 'milo' && body === 'dilo') continue;
      for (const halia of yn) for (const guyou of yn) for (const tarik of yn) for (const tapau of yn) for (const ice of HAS_MILO[base] ? ['', 'peng', 'dino'] : ['', 'peng'])
        yield { base, milk, sweet, body, halia, guyou, tarik, dino: ice === 'dino', peng: ice !== '', tapau }; }
  }
}
let counted = 0;
export const nameCount = () => { if (!counted) for (const _ of allSpecs()) counted++; return counted; };

/** The order in plain words. W: a word pack, English unless told otherwise. */
export const describe = (spec, W = EN) => W.describe(tidy(spec));

// ------------------------------------------------------------------ what is in the cup
// Amounts: liquids are fractions of the cup's full line, condensed milk and sugar are spoons.
export const COND_VOL = 0.045, MILO_VOL = 0.03;
export const blankMix = () => ({ vessel: null, kopi: 0, teh: 0, water: 0, evap: 0, cond: 0, sugar: 0, milo: 0, dust: 0, ice: 0, butter: 0, ginger: 0, pulls: 0, mixed: 0, tied: false });
export const volume = (m) => m.kopi + m.teh + m.water + m.evap + m.cond * COND_VOL + (m.milo || 0) * MILO_VOL;   // dust is dry Milo sitting on the ice
export const strength = (m) => { const b = m.kopi + m.teh; return b + m.water > 0 ? b / (b + m.water) : 0; };
export const BANDS = { po: [0, 0.52], normal: [0.52, 0.76], gau: [0.76, 0.96], dilo: [0.96, 1.01] };
export const bodyOf = (r) => BODIES.find((b) => r >= BANDS[b][0] && r < BANDS[b][1]) || 'po';

/** Read a cup and say what it is. Null until it is a drink: some kopi or teh, or Milo with water. */
export function specOf(m) {
  const brew = m.kopi + m.teh, powder = m.milo + m.dust, hasMilo = powder >= 0.5; if (brew < 0.03 && !(hasMilo && m.water + m.evap > 0.12)) return null;
  const share = brew ? m.teh / brew : 0, spoons = Math.round(m.cond + m.sugar), milk = m.evap >= 0.02 ? 'c' : m.cond > 0 ? 'milk' : 'o';
  let base = brew < 0.03 ? 'milo' : share < 0.12 ? 'kopi' : share > 0.88 ? 'teh' : 'yuanyang'; if (hasMilo && base !== 'milo') base = PLUS_MILO[base];
  return tidy({ base, milk, sweet: spoons <= 0 ? 'kosong' : spoons === 1 ? 'siewdai' : spoons === 2 ? 'normal' : 'gahdai',
    body: base === 'milo' ? (m.milo < 1.5 ? 'po' : m.milo < 2.5 ? 'normal' : 'gau') : bodyOf(strength(m)),
    halia: m.ginger > 0, guyou: m.butter > 0, tarik: m.pulls >= 2, dino: m.dust >= 0.5 && m.ice >= 3, peng: m.ice >= 3, tapau: m.vessel === 'bag' });
}

export const SPOONS = { kosong: 0, siewdai: 1, normal: 2, gahdai: 3 };
export const BREW = { po: [0.30, 0.41, 0.49], normal: [0.55, 0.65, 0.73], gau: [0.79, 0.86, 0.93], dilo: [0.90, 1, 1] };   // low, aim, high
export const EVAP = [0.07, 0.12, 0.17];
export const MILO_SPOONS = { po: 1, normal: 2, gau: 3 };
const miloFor = (s) => (s.base === 'milo' ? MILO_SPOONS[s.body] : HAS_MILO[s.base] ? 1 : 0);

/** A textbook cup for an order, used for shared links and tests. vessel: what it was made in, if not the usual one. Takeaway always comes in a bag, and only takeaway does. */
export function mixFor(spec, vessel = '') {
  const s = tidy(spec), m = blankMix(), n = SPOONS[s.sweet];
  m.vessel = s.tapau ? 'bag' : CUPS.includes(vessel) && vessel !== 'bag' ? vessel : s.peng ? 'tall' : 'cup';
  if (s.milk === 'milk') m.cond = n; else m.sugar = n;
  if (s.milk === 'c') m.evap = EVAP[1];
  m.milo = miloFor(s); m.dust = s.dino ? 1 : 0;
  const room = 1 - m.cond * COND_VOL - m.evap - m.milo * MILO_VOL, pots = POTS[s.base], brew = pots.length ? room * BREW[s.body][1] : 0;
  m.water = room - brew; for (const k of pots) m[k] = brew / pots.length;
  m.ice = s.peng ? 5 : 0; m.butter = s.guyou ? 1 : 0; m.ginger = s.halia ? 1 : 0; m.pulls = s.tarik ? 3 : 0; m.mixed = 1; m.tied = s.tapau;
  return m;
}

// ------------------------------------------------------------------ words in, order out
const WORDS = [
  ['neslo', /\b(neslo|nes ?lo)\b/], ['dino', /\b(dinosaur|dino)\b/], ['milo', /\b(milo|tak ?giu|tat ?kiu|tak ?kiu)\b/], ['yuanyang', /\b(yuan ?yang|yin ?yong|yin ?yang|kopi ?cham|cham)\b/], ['tapau', /\b(ta ?pau|da ?bao|ta ?bao|da ?pao|ta ?pao|take ?away|takeaway|to go)\b/],
  ['siewdai', /\b(siew ?dai|siu ?dai|siew ?tai|siu ?tai|xiu ?dai|less sweet|less sugar)\b/], ['gahdai', /\b(gah? ?dai|ka ?dai|ga ?tai|more sweet|more sugar)\b/],
  ['dilo', /\b(di ?lo|ti ?lo|dilo)\b/], ['guyou', /\b(gu ?you|gu ?yu|gu ?iu|butter)\b/], ['kosong', /\b(kosong|ko ?song|no sugar|zero)\b/], ['halia', /\b(halia|ginger)\b/],
  ['tarik', /\b(tarik|pulled?)\b/], ['gau', /\b(gau|gao|kau|strong|thick)\b/], ['po', /\b(po|poh|pok|weak|thin)\b/], ['peng', /\b(peng|ping|bing|iced?)\b/],
  ['kopi', /\b(kopi|coffee|copi)\b/], ['teh', /\b(teh|tea|tae)\b/], ['o', /\b(o|oh|or|black)\b/], ['c', /\b(c|si|see|evap(orated)?( milk)?)\b/],
];
// The same orders said in Chinese or Japanese. Longer words first, so 淡奶 is not taken for 淡.
const HEARD = [['拉茶|テ・?タリック|テタレ', 'teh tarik'], ['恐龙|恐竜|ダイナソー', 'dinosaur'], ['鸳鸯|鴛鴦|ユエンヤン', 'yuanyang'], ['ネスロ', 'neslo'], ['不加水|直落|お湯なし|ディロ', 'dilo'], ['淡奶|エバミルク|無糖練乳|シー', 'c'], ['不加奶|不要奶|乌|烏|黑|ブラック|ミルクなし|オー', 'o'],
  ['无糖|無糖|不要糖|不加糖|砂糖なし|コソン', 'kosong'], ['少甜|少糖|甘さひかえめ|甘さ控えめ|シウダイ', 'siewdai'], ['加甜|多糖|甘さ多め|甘め|ガーダイ', 'gahdai'], ['牛油|黄油|バター|グーユー', 'guyou'], ['姜|薑|しょうが|ショウガ|ジンジャー|ハリア', 'halia'], ['拉|泡立て|タリック', 'tarik'],
  ['打包|外带|お?持ち帰り|テイクアウト|タパオ', 'tapau'], ['薄め?|うすめ|淡|ポー', 'po'], ['濃いめ?|濃|浓|厚|ガウ', 'gau'], ['冰|冻|凍|氷|アイス|ペン', 'peng'], ['美禄|美祿|ミロ|マイロ', 'milo'], ['咖啡|珈琲|コーヒー|コピ', 'kopi'], ['紅茶|红茶|奶茶|茶|テ', 'teh']].map(([a, b]) => [new RegExp(a, 'g'), ` ${b} `]);
const POLITE = /一杯|安哥|阿姨|我要|给我|请|谢谢|炼奶|練乳|热|熱|ホット|砂糖|ミルク|ください|お願いします|ひとつ|入り|つき|[来要加的和奶糖をとのでもう]/g;
/** Understands "kopi c kosong peng", "Kopi-O gao siu dai", "teh o ice", "咖啡乌少甜冰", "アイスコーヒー、砂糖なし"... in any order. */
export function parse(text) {
  let said = String(text || ''); for (const [re, word] of HEARD) said = said.replace(re, word); const strange = said.replace(POLITE, ' ').match(/[\u3040-\u30ff\u3400-\u9fff]+/g) || [];
  let s = ' ' + said.toLowerCase().replace(/[^a-z]+/g, ' ').replace(/\b(kopi|teh)(o|c)\b/g, '$1 $2') + ' ';
  const got = new Set();
  for (const [id, re] of WORDS) { const r = new RegExp(re.source, 'g'); if (r.test(s)) { got.add(id); s = s.replace(new RegExp(re.source, 'g'), ' '); } }
  const kopi = got.has('kopi') || got.has('neslo'), teh = got.has('teh'), milo = got.has('milo') || got.has('neslo') || got.has('dino');
  let base = got.has('yuanyang') || (kopi && teh) ? 'yuanyang' : teh ? 'teh' : kopi ? 'kopi' : milo ? 'milo' : null; if (milo && base && base !== 'milo') base = PLUS_MILO[base];
  const pick = (list, none) => list.find((k) => got.has(k)) || none;
  const unknown = s.split(' ').filter((w) => w && !['a', 'one', 'the', 'and', 'with', 'please', 'lah', 'ah', 'hot', 'uncle', 'auntie', 'milk', 'sugar', 'want', 'i'].includes(w)).concat(strange);
  if (!base) return { spec: null, unknown };
  return { spec: tidy({ base, milk: pick(['o', 'c'], 'milk'), sweet: pick(['kosong', 'siewdai', 'gahdai'], 'normal'), body: pick(['dilo', 'gau', 'po'], 'normal'),
    halia: got.has('halia'), guyou: got.has('guyou'), tarik: got.has('tarik'), dino: got.has('dino'), peng: got.has('peng'), tapau: got.has('tapau') }), unknown };
}

/** Split words into rows of even width, so no word is left alone on the last line of the sign. */
export function evenRows(widths, rows, gap = 0) {
  const n = widths.length, sum = (a, b) => widths.slice(a, b).reduce((x, y) => x + y, 0) + gap * (b - a - 1); let best = null;
  const go = (from, left, cuts, worst) => { if (left === 1) { const w = Math.max(worst, sum(from, n)); if (!best || w < best.w - 1e-9) best = { w, cuts }; return; } for (let i = from + 1; i <= n - left + 1; i++) go(i, left - 1, [...cuts, i], Math.max(worst, sum(from, i))); };
  if (rows < 1 || rows > n) return null; go(0, rows, [], 0); return { width: best.w, cuts: best.cuts };
}

// ------------------------------------------------------------------ share links: #kopi-c-siew-dai-peng-with-toast-eggs-by-mei
export const FOODS = ['toast', 'eggs'], CUPS = ['cup', 'classic', 'mug', 'tall', 'bag'];   // cup: the orchid one, classic: the old-school one
export const slugOf = (spec) => nameText(spec).toLowerCase().replace(/ /g, '-');
const title = (s) => s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
/** The words on the card travel inside the link, written in small letters and digits only, so every chat app keeps the link in one piece and nobody reads them on the way. */
const LETTERS = 'abcdefghijklmnopqrstuvwxyz234567', NOTE = 100;
export const tidyNote = (text) => [...String(text ?? '').replace(/[\s\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]+/g, ' ').trim()].slice(0, NOTE).join('').trim();
function wrap(text) { let out = '', held = 0, n = 0; for (const b of new TextEncoder().encode(text)) { held = (held << 8) | b; for (n += 8; n >= 5; ) out += LETTERS[(held >> (n -= 5)) & 31]; held &= (1 << n) - 1; } return n ? out + LETTERS[(held << (5 - n)) & 31] : out; }
function unwrap(code) { const out = []; let held = 0, n = 0; for (const c of code) { const v = LETTERS.indexOf(c); if (v < 0) throw new Error(c); held = ((held << 5) | v) & 0xfff; if ((n += 5) >= 8) out.push((held >> (n -= 8)) & 255); } return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(out)); }
export function encodeLink(spec, by = '', food = [], vessel = '', note = '') {
  const name = String(by).trim().replace(/\s+/g, ' ').slice(0, 24), eat = FOODS.filter((f) => food.includes(f)), cup = mixFor(spec, vessel).vessel, slug = slugOf(spec) + (cup !== mixFor(spec).vessel ? `-in-${cup}` : '') + (eat.length ? `-with-${eat.join('-')}` : '') + (tidyNote(note) ? `-note-${wrap(tidyNote(note))}` : '');
  if (!name) return slug;
  const plain = name.toLowerCase().replace(/ /g, '-');
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plain) && title(plain) === name) return `${slug}-by-${plain}`;
  return `${slug}-byx-${[...new TextEncoder().encode(name)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}
export function decodeLink(hash) {
  let h = String(hash || '').replace(/^#/, ''); try { h = decodeURIComponent(h); } catch { return null; }
  h = h.toLowerCase(); if (!h || h.length > 1000) return null;
  let slug = h, by = ''; const x = h.match(/^(.*?)-byx-([0-9a-f]{2,200})$/), p = !x && h.match(/^(.*?)-by-([a-z0-9-]{1,40})$/);
  if (x && x[2].length % 2 === 0) { slug = x[1]; try { by = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(x[2].match(/../g).map((b) => parseInt(b, 16)))).slice(0, 24); } catch { by = ''; } }
  else if (p) { slug = p[1]; by = title(p[2]).slice(0, 24); }
  const n = slug.match(/^(.*?)-note-(.*)$/); let note = ''; if (n) { slug = n[1]; try { note = tidyNote(unwrap(n[2])); } catch {} }   // words that got damaged on the way are left out; the drink still arrives
  const w = slug.match(/^(.*)-with-(toast|eggs|toast-eggs|eggs-toast)$/), food = w ? FOODS.filter((f) => w[2].includes(f)) : []; if (w) slug = w[1];
  const c = slug.match(/^(.*)-in-(cup|classic|mug|tall)$/); if (c) slug = c[1];
  const { spec, unknown } = parse(slug);
  return spec && !unknown.length ? { spec, by, food, ...(c && { vessel: c[2] }), ...(note && { note }) } : null;
}

// ------------------------------------------------------------------ an order, clue by clue
/** Steps a stall would take. Each has the tools that satisfy it, a test on the cup, and a clue and a plainer hint from the word pack W. */
export function stepsFor(spec, W = EN) {
  const s = tidy(spec), n = SPOONS[s.sweet], mn = miloFor(s), out = [], condVol = s.milk === 'milk' ? n * COND_VOL : 0, base = condVol + mn * MILO_VOL, room = 1 - base - (s.milk === 'c' ? EVAP[1] : 0), malt = s.base === 'milo', pots = POTS[s.base], [lo, aim, hi] = BREW[s.body].map((k) => k * room);
  const add = (id, step, none = '') => { const q = { s, n, mn, malt, pots, none }; out.push({ id, ...step, clue: W.clue[id](q), hint: W.hint[id](q) }); }, none = s.sweet === 'kosong' ? s.milk : '';   // nothing to spoon in? then the first clue after the cup says why
  const pour = (id, key, k, why) => add(id, { key, tools: [key], pour: true, lo: lo * k, aim: aim * k, hi: hi * k, done: (m) => m[key] >= lo * k }, why);

  const cups = s.tapau ? ['bag'] : s.peng ? ['tall', 'mug'] : ['cup', 'classic', 'mug']; add('vessel', { tools: cups, done: (m) => cups.includes(m.vessel) });
  if (s.milk === 'milk') add('cond', { tools: ['condensed'], n, done: (m) => m.cond >= n - 0.3 }); else if (n > 0) add('sugar', { tools: ['sugar'], n, done: (m) => m.sugar >= n - 0.3 });
  if (s.halia) add('halia', { tools: ['ginger'], done: (m) => m.ginger > 0 });
  if (mn) add('milo', { tools: ['milo'], n: mn, done: (m) => m.milo >= mn - 0.3 }, none);
  if (pots.length) pour('brew', pots[0], 1 / pots.length, mn ? '' : none); if (pots.length === 2) pour('brew2', pots[1], 0.5, mn ? '' : none);
  if (malt || s.body !== 'dilo') add('water', { key: 'water', tools: ['water'], pour: true, top: true, lo: 0, aim: base + room, hi: base + room, done: (m) => volume(m) >= base + room * 0.955 });
  if (s.milk === 'c') add('evap', { key: 'evap', tools: ['evap'], pour: true, lo: EVAP[0], aim: EVAP[1], hi: EVAP[2], done: (m) => m.evap >= EVAP[0] });
  if (s.guyou) add('guyou', { tools: ['butter'], done: (m) => m.butter > 0 });
  if (s.milk !== 'o' || n > 0 || mn) add('stir', { tools: ['spoon'], done: (m) => m.mixed >= 0.85 });
  if (s.tarik) add('tarik', { tools: ['jug'], done: (m) => m.pulls >= 3 });
  if (s.peng) add('ice', { tools: ['ice'], done: (m) => m.ice >= 3 });
  if (s.dino) add('dino', { tools: ['milo'], done: (m) => m.dust >= 0.7 });
  if (s.tapau) add('tie', { tools: ['string'], done: (m) => m.tied });
  add('serve', { tools: ['serve'], done: () => false });
  return out;
}

/** Which step earns which word on the sign: pour the kopi and KOPI lights up, tie the bag and TA PAU does. */
export function litBy(spec, steps, doneCount) {
  const s = tidy(spec), at = (id) => { const i = steps.findIndex((x) => x.id === id); return i >= 0 && i < doneCount; }, brewed = at({ 0: 'water', 1: 'brew', 2: 'brew2' }[POTS[s.base].length]), strong = s.base === 'milo' ? at('milo') : at('water');
  return tokensOf(s).filter((t) => ({ c: at('evap'), siewdai: at('cond') || at('sugar'), gahdai: at('cond') || at('sugar'), po: strong, gau: strong, dino: at('dino'), peng: at('ice'), tapau: at('tie'), halia: at('halia'), guyou: at('guyou'), tarik: at('tarik') })[t] ?? brewed);
}

/** What Uncle says when you reach for the wrong thing during an order. Null means go ahead. */
export function slip(spec, tool, m, step, W = EN) {
  const s = tidy(spec), n = SPOONS[s.sweet], pots = POTS[s.base], brewed = m.kopi + m.teh > 0.03 || (s.base === 'milo' && m.water > 0.1), name = TOKENS[s.base].en, U = W.no;
  if (!step || step.tools.includes(tool) || ['toast', 'eggs', 'towel'].includes(tool)) return null;
  if (CUPS.includes(tool)) return step.id !== 'vessel' ? U.haveOne : tool === 'bag' ? U.properCup : s.tapau ? U.walkOff : s.peng ? U.tooSmall : U.hotGlass;
  if (step.id === 'vessel') return U.needVessel;
  switch (tool) {
    case 'condensed': return s.milk === 'o' ? U.oNoMilk : s.milk === 'c' ? U.thickNotC : U.enoughMilk(n);
    case 'sugar': return s.sweet === 'kosong' ? U.kosong : s.milk === 'milk' ? U.milkSweet : U.enoughSugar;
    case 'evap': return s.milk === 'o' ? U.o : s.milk === 'milk' ? U.evapForC : m.evap > 0 ? U.evapEnough : U.evapLast;
    case 'milo': return !HAS_MILO[s.base] ? U.noMilo(name) : m.milo >= miloFor(s) - 0.3 ? (s.dino && m.dust < 0.5 ? U.hillLast : U.miloEnough) : U.waitMilo;
    case 'kopi': return !pots.includes('kopi') ? U.thatsKopi(name) : m.kopi > 0.03 ? U.kopiEnough : U.waitKopi;
    case 'teh': return !pots.includes('teh') ? U.thatsTeh(name) : pots.length === 2 && m.kopi < 0.03 ? U.coffeeFirst : m.teh > 0.03 ? U.tehEnough : U.waitTeh;
    case 'water': return s.body === 'dilo' ? U.noWater : !brewed ? U.waterAfter(pots[0] || 'milo') : U.waterEnough;
    case 'ice': return s.peng ? U.iceEnd : U.notIced;
    case 'butter': return s.guyou ? (m.butter ? U.oneSlab : U.butterTop) : U.noButter;
    case 'ginger': return s.halia ? (m.ginger ? U.gingerEnough : U.notYet) : U.noGinger;
    case 'spoon': return !brewed ? U.nothingYet : s.milk === 'o' && !n && !HAS_MILO[s.base] ? U.nothingToStir : s.dino && m.ice ? U.dontStir : m.mixed >= 0.85 ? U.stirred : U.finishFirst;
    case 'jug': return s.tarik ? (m.pulls >= 3 ? U.pullEnough : U.pullLater) : U.noPull;
    default: return U.notThat;
  }
}

/** Orders people really call out, for the menu board. */
export const POPULAR = ['kopi', 'kopi o', 'kopi c', 'kopi siew dai', 'kopi c siew dai', 'kopi o kosong', 'kopi c kosong', 'kopi gau', 'kopi peng', 'kopi c peng', 'kopi o di lo', 'kopi gu you',
  'milo', 'milo peng', 'milo dinosaur', 'neslo peng', 'teh', 'teh o', 'teh c', 'teh c kosong', 'teh peng', 'teh tarik', 'teh halia', 'yuan yang peng'].map((t) => parse(t).spec);

export function randomSpec(rnd = Math.random) {
  const w = (o) => { let r = rnd() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) if ((r -= o[k]) < 0) return k; return Object.keys(o)[0]; };
  const s = blankSpec(); s.base = w({ kopi: 48, teh: 25, yuanyang: 7, milo: 15, neslo: 5 }); s.milk = w({ milk: 35, o: 30, c: 35 });
  s.sweet = s.milk === 'milk' ? w({ normal: 40, siewdai: 45, gahdai: 15 }) : w({ normal: 25, siewdai: 35, kosong: 32, gahdai: 8 });
  s.body = w({ normal: 55, gau: 25, po: 12, dilo: s.base === 'milo' ? 0 : 8 }); s.peng = rnd() < 0.42; s.dino = !!HAS_MILO[s.base] && s.peng && rnd() < 0.5; s.tapau = rnd() < 0.3;
  const x = w({ none: 76, halia: s.base === 'teh' ? 12 : 3, guyou: s.base === 'kopi' ? 8 : 0.001, tarik: s.milk === 'milk' && !s.peng ? 14 : 0.001 }); if (x !== 'none') s[x] = true;
  return tidy(s);
}
