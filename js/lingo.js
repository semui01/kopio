// The kopitiam language: what is in the cup <-> what you call it. No DOM in here, so it can be tested on its own.
// Word order follows the counter: drink, milk, extras, sweetness, strength, ice, takeaway.

/** en: the word on the sign. mean: what it means, in as few English words as possible. gloss: one short sentence. more: the story, told only on the card. */
export const TOKENS = {
  kopi:     { en: 'Kopi',      mean: 'coffee',           zh: '咖啡', gloss: 'Coffee, with sweet condensed milk unless you say otherwise.' },
  teh:      { en: 'Teh',       mean: 'tea',              zh: '茶',   gloss: 'Tea, with sweet condensed milk unless you say otherwise.' },
  yuanyang: { en: 'Yuan Yang', mean: 'coffee and tea',   zh: '鸳鸯', gloss: 'Coffee and tea in one cup.', more: 'Named after mandarin ducks, an odd-looking pair.' },
  milo:     { en: 'Milo',      mean: 'chocolate malt',   zh: '美禄', gloss: 'Chocolate malt drink.', more: 'Old-timers call it Tak Giu, “kick ball”, after the footballer on the tin.' },
  neslo:    { en: 'Neslo',     mean: 'coffee and Milo',  zh: '咖啡美禄', gloss: 'Coffee and Milo in one cup.', more: 'Half Nescafé, half Milo, hence the name.' },
  tehmilo:  { en: 'Teh Milo',  mean: 'tea and Milo',     zh: '茶美禄', gloss: 'Tea and Milo in one cup.' },
  yymilo:   { en: 'Yuan Yang Milo', mean: 'coffee, tea and Milo', zh: '鸳鸯美禄', gloss: 'Coffee, tea and Milo, all in one cup. Brave.' },
  o:        { en: 'O',         mean: 'no milk',          zh: '乌',   gloss: 'Black, from Hokkien. No milk.' },
  c:        { en: 'C',         mean: 'evaporated milk',  zh: '淡奶', gloss: 'Evaporated milk, the thin one that pours.', more: 'Many say the C is for Carnation, the old tin brand.' },
  dino:     { en: 'Dinosaur',  mean: 'iced, powder on top', zh: '恐龙', gloss: 'Iced, with a hill of dry Milo powder on top.' },
  halia:    { en: 'Halia',     mean: 'ginger',           zh: '姜',   gloss: 'Ginger, from Malay.' },
  guyou:    { en: 'Gu You',    mean: 'butter',           zh: '牛油', gloss: 'Butter, from Hokkien. An old-timer’s order.' },
  tarik:    { en: 'Tarik',     mean: 'pulled, frothy',   zh: '拉',   gloss: 'Pulled, from Malay. Poured from high up until it froths.' },
  kosong:   { en: 'Kosong',    mean: 'no sugar',         zh: '无糖', gloss: 'Zero, from Malay. No sugar.' },
  siewdai:  { en: 'Siew Dai',  mean: 'less sweet',       zh: '少甜', gloss: 'Less sweet.' },
  gahdai:   { en: 'Gah Dai',   mean: 'extra sweet',      zh: '加甜', gloss: 'Sweeter.' },
  po:       { en: 'Po',        mean: 'weak',             zh: '薄',   gloss: 'Thin, from Hokkien. More water.' },
  gau:      { en: 'Gau',       mean: 'strong',           zh: '厚',   gloss: 'Thick, from Hokkien. Less water.' },
  dilo:     { en: 'Di Lo',     mean: 'no water added',   zh: '直落', gloss: 'Straight down from the pot, from Hokkien. No water at all.' },
  peng:     { en: 'Peng',      mean: 'iced',             zh: '冰',   gloss: 'With ice, from Hokkien.' },
  tapau:    { en: 'Ta Pau',    mean: 'takeaway',         zh: '打包', gloss: 'To take away.' },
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

/** Plain-English version of an order. */
export function describe(spec) {
  const s = tidy(spec), a = [];
  a.push({ kopi: 'Coffee', teh: 'Tea', yuanyang: 'Coffee and tea', milo: 'Chocolate malt', neslo: 'Coffee and chocolate malt', tehmilo: 'Tea and chocolate malt', yymilo: 'Coffee, tea and chocolate malt' }[s.base] + { milk: ' with condensed milk', o: ', no milk', c: ' with evaporated milk' }[s.milk]);
  if (s.milk !== 'milk' || s.sweet !== 'normal') a.push({ kosong: 'no sugar', siewdai: 'less sweet', normal: 'with sugar', gahdai: 'extra sweet' }[s.sweet]);
  if (s.halia) a.push('with ginger');
  if (s.guyou) a.push('with butter');
  if (s.body !== 'normal') a.push({ po: 'weak', gau: 'strong', dilo: 'undiluted' }[s.body]);
  if (s.tarik) a.push('pulled till frothy');
  if (s.dino) a.push('iced, with extra powder on top'); else if (s.peng) a.push('iced');
  if (s.tapau) a.push('to take away');
  return a.join(', ') + '.';
}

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

/** A textbook cup for an order, used for shared links and tests. */
export function mixFor(spec) {
  const s = tidy(spec), m = blankMix(), n = SPOONS[s.sweet];
  m.vessel = s.tapau ? 'bag' : s.peng ? 'tall' : 'cup';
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
/** Understands "kopi c kosong peng", "Kopi-O gao siu dai", "teh o ice"... in any order. */
export function parse(text) {
  let s = ' ' + String(text || '').toLowerCase().replace(/[^a-z]+/g, ' ').replace(/\b(kopi|teh)(o|c)\b/g, '$1 $2') + ' ';
  const got = new Set();
  for (const [id, re] of WORDS) { const r = new RegExp(re.source, 'g'); if (r.test(s)) { got.add(id); s = s.replace(new RegExp(re.source, 'g'), ' '); } }
  const kopi = got.has('kopi') || got.has('neslo'), teh = got.has('teh'), milo = got.has('milo') || got.has('neslo') || got.has('dino');
  let base = got.has('yuanyang') || (kopi && teh) ? 'yuanyang' : teh ? 'teh' : kopi ? 'kopi' : milo ? 'milo' : null; if (milo && base && base !== 'milo') base = PLUS_MILO[base];
  const pick = (list, none) => list.find((k) => got.has(k)) || none;
  const unknown = s.split(' ').filter((w) => w && !['a', 'one', 'the', 'and', 'with', 'please', 'lah', 'ah', 'hot', 'uncle', 'auntie', 'milk', 'sugar', 'want', 'i'].includes(w));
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
export const FOODS = ['toast', 'eggs'];
export const slugOf = (spec) => nameText(spec).toLowerCase().replace(/ /g, '-');
const title = (s) => s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
export function encodeLink(spec, by = '', food = []) {
  const name = String(by).trim().replace(/\s+/g, ' ').slice(0, 24), eat = FOODS.filter((f) => food.includes(f)), slug = slugOf(spec) + (eat.length ? `-with-${eat.join('-')}` : '');
  if (!name) return slug;
  const plain = name.toLowerCase().replace(/ /g, '-');
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plain) && title(plain) === name) return `${slug}-by-${plain}`;
  return `${slug}-byx-${[...new TextEncoder().encode(name)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}
export function decodeLink(hash) {
  let h = String(hash || '').replace(/^#/, ''); try { h = decodeURIComponent(h); } catch { return null; }
  h = h.toLowerCase(); if (!h || h.length > 200) return null;
  let slug = h, by = ''; const x = h.match(/^(.*?)-byx-([0-9a-f]{2,200})$/), p = !x && h.match(/^(.*?)-by-([a-z0-9-]{1,40})$/);
  if (x && x[2].length % 2 === 0) { slug = x[1]; try { by = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(x[2].match(/../g).map((b) => parseInt(b, 16)))).slice(0, 24); } catch { by = ''; } }
  else if (p) { slug = p[1]; by = title(p[2]).slice(0, 24); }
  const w = slug.match(/^(.*)-with-(toast|eggs|toast-eggs|eggs-toast)$/), food = w ? FOODS.filter((f) => w[2].includes(f)) : []; if (w) slug = w[1];
  const { spec, unknown } = parse(slug);
  return spec && !unknown.length ? { spec, by, food } : null;
}

// ------------------------------------------------------------------ an order, clue by clue
/** Steps a stall would take. Each has a clue, a plainer hint, the tools that satisfy it and a test on the cup.
    Every clue says what the word means, so nobody needs to know the lingo (or read Chinese) to play. */
export function stepsFor(spec) {
  const s = tidy(spec), n = SPOONS[s.sweet], mn = miloFor(s), out = [], condVol = s.milk === 'milk' ? n * COND_VOL : 0, base = condVol + mn * MILO_VOL;
  const room = 1 - base - (s.milk === 'c' ? EVAP[1] : 0), malt = s.base === 'milo', drink = malt ? 'Milo' : { kopi: 'kopi', neslo: 'cup', teh: 'teh', tehmilo: 'cup' }[s.base] || 'cup';
  const count = ['', 'One spoon', 'Two spoons', 'Three spoons'], spoons = count[n], add = (o) => out.push(o), [lo, aim, hi] = BREW[s.body].map((k) => k * room), pots = POTS[s.base];

  if (s.tapau) add({ id: 'vessel', tools: ['bag'], clue: 'Ta pau means takeaway. What holds a drink and hangs from one finger?', hint: 'The plastic bag with the red string.', done: (m) => m.vessel === 'bag' });
  else if (s.peng) add({ id: 'vessel', tools: ['tall', 'mug'], clue: s.dino ? 'A Dinosaur is iced and very tall. Which glass?' : 'Peng means iced, and ice needs room. Which glass?', hint: 'The tall glass. The glass mug also can.', done: (m) => m.vessel === 'tall' || m.vessel === 'mug' });
  else add({ id: 'vessel', tools: ['cup', 'mug'], clue: 'Not iced (peng), not takeaway (ta pau). So it’s hot. Which cup?', hint: 'The flower cup. The glass mug also can.', done: (m) => m.vessel === 'cup' || m.vessel === 'mug' });

  if (s.milk === 'milk') add({ id: 'cond', tools: ['condensed'], n, hint: `Condensed milk, the red tin with the hornbill. ${spoons}.`, done: (m) => m.cond >= n - 0.3,
    clue: { siewdai: 'Siew dai means less sweet. One spoon of the thick, sticky milk.', normal: 'No O, no C? Then it’s the thick, sweet, sticky milk. Two spoons.', gahdai: 'Gah dai means extra sweet. Three spoons of the thick, sticky milk.' }[s.sweet] });
  else if (n > 0) add({ id: 'sugar', tools: ['sugar'], n, hint: `Sugar, the white bowl. ${spoons}.`, done: (m) => m.sugar >= n - 0.3,
    clue: (s.milk === 'o' ? 'O means no milk. ' : 'C milk goes in last. ') + { siewdai: 'Siew dai: less sweet. One spoon of the white stuff.', normal: 'Sweetness first: two spoons of the white stuff.', gahdai: 'Gah dai: extra sweet. Three spoons of the white stuff.' }[s.sweet] });

  if (s.halia) add({ id: 'halia', tools: ['ginger'], clue: 'Halia: it has a bite, and it grows underground.', hint: 'Ginger. Drop some slices in.', done: (m) => m.ginger > 0 });

  // Nothing to spoon in? The next clue says why, and then has less room for the rest.
  let skip = s.sweet === 'kosong' ? (s.milk === 'o' ? 'O: no milk. Kosong: no sugar. ' : 'Kosong means no sugar. ') : '';
  const two = pots.length === 2, strong = (skip ? { po: 'Po: weak, ', gau: 'Gau: strong, ', dilo: 'Di lo: no water, ' } : { po: 'Po means weak: ', gau: 'Gau means strong: ', dilo: 'Di lo means no water: ' })[s.body] || '';
  if (mn) { const intro = { neslo: 'Neslo is coffee and Milo in one cup. ', tehmilo: 'Tea and Milo in one cup. ', yymilo: 'Coffee, tea and Milo in one cup. ' }[s.base];
    add({ id: 'milo', tools: ['milo'], n: mn, hint: `Milo, the green tin with the football cat. ${count[mn]}.`, done: (m) => m.milo >= mn - 0.3,
      clue: malt ? (skip ? `${skip}Brown powder. ` : 'The brown powder every school kid loves. ') + (strong ? strong + count[mn].toLowerCase() : count[mn]) + '.' : skip ? `${skip}First, one spoon of the brown powder.` : `${intro}First, one spoon of brown powder.` }); skip = ''; }
  const how = strong ? strong + { po: 'less than half.', gau: 'leave a little room.', dilo: 'right to the top.' }[s.body] : skip ? 'Stop at the line.' : 'Stop at the line, about two-thirds.';
  const pour = (id, key, k, clue, hint) => add({ id, key, tools: [key], pour: true, lo: lo * k, aim: aim * k, hi: hi * k, clue, hint, done: (m) => m[key] >= lo * k });
  if (two) {
    pour('brew', 'kopi', 0.5, skip ? `${skip}Coffee half first: the dark one, to the line.` : s.base === 'yuanyang' ? 'Yuan yang: half coffee, half tea. The dark one first, to the line.' : 'Now the coffee: the dark one, up to the line.', 'Kopi, the steel pot. Stop at the line.');
    pour('brew2', 'teh', 0.5, `Now the tea half, the red one. ${strong ? strong + { po: 'only as much again.', gau: 'leave a little room.', dilo: 'right to the top.' }[s.body] : 'Same amount again.'}`, 'Teh, the white pot with the blue rim.');
  } else if (pots.length) pour('brew', pots[0], 1, `${skip}${pots[0] === 'kopi' ? (s.base === 'neslo' ? 'Now the coffee, the dark stuff.' : 'Now the dark stuff.') : s.base === 'tehmilo' ? 'Now the tea, the red stuff.' : 'Now the red stuff.'} ${how}`, pots[0] === 'kopi' ? 'Kopi, the steel pot. Stop at the line.' : 'Teh, the white pot with the blue rim. Stop at the line.');

  if (malt || s.body !== 'dilo') add({ id: 'water', key: 'water', tools: ['water'], pour: true, top: true, hint: 'Hot water, the green kettle. Fill to the line.', done: (m) => volume(m) >= base + room * 0.955, lo: 0, aim: base + room, hi: base + room,
    clue: malt ? 'Now something hot and clear to wake the powder up. Fill to the line.' : { po: 'Weak means plenty of the clear, hot stuff. Top it up.', normal: 'Too strong like that. Top up with the clear, hot stuff.', gau: 'Strong, remember? So just a splash of the clear, hot stuff.' }[s.body] });
  if (s.milk === 'c') add({ id: 'evap', key: 'evap', tools: ['evap'], pour: true, lo: EVAP[0], aim: EVAP[1], hi: EVAP[2], clue: 'Now the C: evaporated milk, the thin one that pours. One short pour.', hint: 'Evaporated milk, the blue tin with the otter.', done: (m) => m.evap >= EVAP[0] });
  if (s.guyou) add({ id: 'guyou', tools: ['butter'], clue: `Gu you: it’s golden, it melts, and yes, it goes in the ${drink}.`, hint: 'Butter. Drop one slab in.', done: (m) => m.butter > 0 });
  if (s.milk !== 'o' || n > 0 || mn) add({ id: 'stir', tools: ['spoon'], clue: mn ? 'Powder everywhere. Bring it together.' : s.milk === 'c' && !n ? 'The milk is just floating about. Bring it together.' : 'The sweetness is asleep at the bottom. Wake it up.', hint: 'Take a teaspoon and stir round and round.', done: (m) => m.mixed >= 0.85 });
  if (s.tarik) add({ id: 'tarik', tools: ['jug'], clue: 'Tarik means pulled. Fill the steel mug, lift it high, pour. Three times.', hint: 'The steel mug. Down to the cup to fill, up high to pour.', done: (m) => m.pulls >= 3 });
  if (s.peng) add({ id: 'ice', tools: ['ice'], clue: s.dino ? 'Dinosaurs live in the ice age. One big scoop.' : 'Still hot! Peng means iced.', hint: 'One scoop of ice.', done: (m) => m.ice >= 3 });
  if (s.dino) add({ id: 'dino', tools: ['milo'], clue: 'Now the Dinosaur: one more spoon of powder, on top of the ice. Don’t stir!', hint: 'Milo again, the green tin. One spoon on top.', done: (m) => m.dust >= 0.7 });
  if (s.tapau) add({ id: 'tie', tools: ['string'], clue: 'Can’t walk down the street like that. Close it up.', hint: 'Pull the red string upwards.', done: (m) => m.tied });
  add({ id: 'serve', tools: ['serve'], clue: 'Looks right. Add toast or eggs if you like, then call the customer.', hint: 'Press Serve.', done: () => false });
  return out;
}

/** Which step earns which word on the sign: pour the kopi and KOPI lights up, tie the bag and TA PAU does. */
export function litBy(spec, steps, doneCount) {
  const s = tidy(spec), at = (id) => { const i = steps.findIndex((x) => x.id === id); return i >= 0 && i < doneCount; }, brewed = at({ 0: 'water', 1: 'brew', 2: 'brew2' }[POTS[s.base].length]), strong = s.base === 'milo' ? at('milo') : at('water');
  return tokensOf(s).filter((t) => ({ c: at('evap'), siewdai: at('cond') || at('sugar'), gahdai: at('cond') || at('sugar'), po: strong, gau: strong, dino: at('dino'), peng: at('ice'), tapau: at('tie'), halia: at('halia'), guyou: at('guyou'), tarik: at('tarik') })[t] ?? brewed);
}

/** What Uncle says when you reach for the wrong thing during an order. Null means go ahead. */
export function slip(spec, tool, m, step) {
  const s = tidy(spec), n = SPOONS[s.sweet], pots = POTS[s.base], brewed = m.kopi + m.teh > 0.03 || (s.base === 'milo' && m.water > 0.1), name = TOKENS[s.base].en, first = { teh: 'teh', milo: 'powder' }[pots.length === 1 ? pots[0] : pots.length ? 'kopi' : 'milo'] || 'kopi';
  if (!step || step.tools.includes(tool) || ['toast', 'eggs', 'towel'].includes(tool)) return null;
  if (['cup', 'mug', 'tall', 'bag'].includes(tool)) {
    if (step.id !== 'vessel') return 'You already have one. Finish this first.';
    if (tool === 'bag') return 'They’re sitting right there. Give them a proper cup.';
    if (s.tapau) return 'They’re walking off with it. This one they have to return.';
    return s.peng ? 'Too small. Where will the ice go?' : 'That glass is for iced drinks. Hot one will burn their fingers.';
  }
  if (step.id === 'vessel') return 'Need something to put it in first.';
  switch (tool) {
    case 'condensed': return s.milk === 'o' ? 'O means no milk. The thick milk stays in the tin.' : s.milk === 'c' ? 'That’s the thick one. C is the thin one, blue tin.' : `Enough milk. Any more and it’s ${n === 1 ? 'normal sweet' : 'too sweet'}.`;
    case 'sugar': return s.sweet === 'kosong' ? 'Kosong means no sugar! Put it back.' : s.milk === 'milk' ? 'No need. The thick milk is sweet already.' : 'Enough sugar already.';
    case 'evap': return s.milk === 'o' ? 'O means no milk.' : s.milk === 'milk' ? 'That milk is for C. This one wants the thick milk.' : m.evap > 0 ? 'Enough milk already.' : 'Not yet. This milk goes in last.';
    case 'milo': return !HAS_MILO[s.base] ? `No Milo in this one. They said ${name}.` : m.milo >= miloFor(s) - 0.3 ? (s.dino && m.dust < 0.5 ? 'Not yet. The powder hill goes on last.' : 'Enough Milo already.') : 'Wait. Something goes in before the Milo.';
    case 'kopi': return !pots.includes('kopi') ? `That’s kopi, coffee. They said ${name}.` : m.kopi > 0.03 ? 'Enough kopi already.' : 'Wait. Something goes in before the kopi.';
    case 'teh': return !pots.includes('teh') ? `That’s teh, tea. They said ${name}.` : pots.length === 2 && m.kopi < 0.03 ? 'Coffee first, then tea.' : m.teh > 0.03 ? 'Enough teh already.' : 'Wait. Something goes in before the teh.';
    case 'water': return s.body === 'dilo' ? 'Di lo means no water! Not one drop.' : !brewed ? `Water comes after the ${first}.` : 'Enough water already.';
    case 'ice': return s.peng ? 'Not yet. Ice goes in at the end.' : 'Nobody said peng (iced). This one is hot.';
    case 'butter': return s.guyou ? (m.butter ? 'One slab is enough.' : 'Not yet. Butter goes on top.') : 'Butter is only for gu you. They didn’t say that.';
    case 'ginger': return s.halia ? (m.ginger ? 'Enough ginger.' : 'Not yet.') : 'Ginger is only for halia. They didn’t say that.';
    case 'spoon': return !brewed ? 'Nothing to stir yet.' : s.milk === 'o' && !n && !HAS_MILO[s.base] ? 'Nothing inside to stir.' : s.dino && m.ice ? 'Don’t stir a Dinosaur. The hill will sink.' : m.mixed >= 0.85 ? 'Stirred already. Any more and you’ll make a hole.' : 'Not yet. Finish putting things in first.';
    case 'jug': return s.tarik ? (m.pulls >= 3 ? 'Enough pulling.' : 'Not yet. Make the drink first, then pull.') : 'They didn’t say tarik (pulled). No need.';
    default: return 'Not that one.';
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
