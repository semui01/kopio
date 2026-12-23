// The kopitiam language: what is in the cup <-> what you call it. No DOM in here, so it can be tested on its own.
// Word order follows the counter: drink, milk, extras, sweetness, strength, ice, takeaway.

export const TOKENS = {
  kopi:     { en: 'Kopi',      zh: '咖啡', gloss: 'Coffee. Say nothing else and it comes with thick, sweet condensed milk.' },
  teh:      { en: 'Teh',       zh: '茶',   gloss: 'Tea. Say nothing else and it comes with thick, sweet condensed milk.' },
  yuanyang: { en: 'Yuan Yang', zh: '鸳鸯', gloss: 'Coffee and tea in one cup. Named after mandarin ducks, an odd-looking pair.' },
  o:        { en: 'O',         zh: '乌',   gloss: 'Black, from Hokkien. No milk.' },
  c:        { en: 'C',         zh: '淡奶', gloss: 'Evaporated milk instead of condensed. Many say the C is for Carnation, the old tin brand.' },
  halia:    { en: 'Halia',     zh: '姜',   gloss: 'Ginger, from Malay.' },
  guyou:    { en: 'Gu You',    zh: '牛油', gloss: 'Butter, from Hokkien. An old-timer’s order.' },
  tarik:    { en: 'Tarik',     zh: '拉',   gloss: 'Pulled, from Malay. Poured from high up until it froths.' },
  kosong:   { en: 'Kosong',    zh: '无糖', gloss: 'Zero, from Malay. No sugar.' },
  siewdai:  { en: 'Siew Dai',  zh: '少甜', gloss: 'Less sweet.' },
  gahdai:   { en: 'Gah Dai',   zh: '加甜', gloss: 'Sweeter.' },
  po:       { en: 'Po',        zh: '薄',   gloss: 'Thin, from Hokkien. Less brew, more water.' },
  gau:      { en: 'Gau',       zh: '厚',   gloss: 'Thick, from Hokkien. More brew, just a little water.' },
  dilo:     { en: 'Di Lo',     zh: '直落', gloss: 'Straight down from the pot, from Hokkien. No water at all.' },
  peng:     { en: 'Peng',      zh: '冰',   gloss: 'With ice, from Hokkien.' },
  tapau:    { en: 'Ta Pau',    zh: '打包', gloss: 'To take away.' },
};

export const BASES = ['kopi', 'teh', 'yuanyang'];
export const MILKS = ['milk', 'o', 'c'];
export const SWEETS = ['kosong', 'siewdai', 'normal', 'gahdai'];
export const BODIES = ['po', 'normal', 'gau', 'dilo'];
export const EXTRAS = ['halia', 'guyou', 'tarik'];

export const blankSpec = () => ({ base: 'kopi', milk: 'milk', sweet: 'normal', body: 'normal', halia: false, guyou: false, tarik: false, peng: false, tapau: false });

/** Condensed milk is always sweet, so "kosong" only makes sense with O or C. */
export function tidy(s) {
  const t = { ...blankSpec(), ...s };
  if (t.milk === 'milk' && t.sweet === 'kosong') t.milk = 'o';
  return t;
}

export function tokensOf(spec) {
  const s = tidy(spec), out = [s.base];
  if (s.milk !== 'milk') out.push(s.milk);
  for (const e of EXTRAS) if (s[e]) out.push(e);
  if (s.sweet !== 'normal') out.push(s.sweet);
  if (s.body !== 'normal') out.push(s.body);
  if (s.peng) out.push('peng');
  if (s.tapau) out.push('tapau');
  return out;
}
export const nameText = (spec) => tokensOf(spec).map((t) => TOKENS[t].en).join(' ');
export const sameSpec = (a, b) => tokensOf(a).join() === tokensOf(b).join();

export function* allSpecs() {
  const yn = [false, true];
  for (const base of BASES) for (const milk of MILKS) for (const sweet of SWEETS) {
    if (milk === 'milk' && sweet === 'kosong') continue;
    for (const body of BODIES) for (const halia of yn) for (const guyou of yn) for (const tarik of yn) for (const peng of yn) for (const tapau of yn)
      yield { base, milk, sweet, body, halia, guyou, tarik, peng, tapau };
  }
}
export const nameCount = () => BASES.length * (3 + 4 + 4) * BODIES.length * 8 * 4;

/** Plain-English version of an order. */
export function describe(spec) {
  const s = tidy(spec), a = [];
  a.push({ kopi: 'Coffee', teh: 'Tea', yuanyang: 'Coffee and tea' }[s.base] + { milk: ' with condensed milk', o: ', no milk', c: ' with evaporated milk' }[s.milk]);
  if (s.milk !== 'milk' || s.sweet !== 'normal') a.push({ kosong: 'no sugar', siewdai: 'less sweet', normal: 'with sugar', gahdai: 'extra sweet' }[s.sweet]);
  if (s.halia) a.push('with ginger');
  if (s.guyou) a.push('with butter');
  if (s.body !== 'normal') a.push({ po: 'weak', gau: 'strong', dilo: 'undiluted' }[s.body]);
  if (s.tarik) a.push('pulled till frothy');
  if (s.peng) a.push('iced');
  if (s.tapau) a.push('to take away');
  return a.join(', ') + '.';
}

// ------------------------------------------------------------------ what is in the cup
// Amounts: liquids are fractions of the cup's full line, condensed milk and sugar are spoons.
export const COND_VOL = 0.045;
export const blankMix = () => ({ vessel: null, kopi: 0, teh: 0, water: 0, evap: 0, cond: 0, sugar: 0, ice: 0, butter: 0, ginger: 0, pulls: 0, mixed: 0, tied: false });
export const volume = (m) => m.kopi + m.teh + m.water + m.evap + m.cond * COND_VOL;
export const strength = (m) => { const b = m.kopi + m.teh; return b + m.water > 0 ? b / (b + m.water) : 0; };
export const BANDS = { po: [0, 0.52], normal: [0.52, 0.76], gau: [0.76, 0.96], dilo: [0.96, 1.01] };
export const bodyOf = (r) => BODIES.find((b) => r >= BANDS[b][0] && r < BANDS[b][1]) || 'po';

/** Read a cup and say what it is. Null until there is some kopi or teh in it. */
export function specOf(m) {
  const brew = m.kopi + m.teh;
  if (brew < 0.03) return null;
  const share = m.teh / brew, spoons = Math.round(m.cond + m.sugar);
  const milk = m.evap >= 0.02 ? 'c' : m.cond > 0 ? 'milk' : 'o';
  return tidy({
    base: share < 0.12 ? 'kopi' : share > 0.88 ? 'teh' : 'yuanyang', milk,
    sweet: spoons <= 0 ? 'kosong' : spoons === 1 ? 'siewdai' : spoons === 2 ? 'normal' : 'gahdai',
    body: bodyOf(strength(m)),
    halia: m.ginger > 0, guyou: m.butter > 0, tarik: m.pulls >= 2, peng: m.ice >= 3, tapau: m.vessel === 'bag',
  });
}

export const SPOONS = { kosong: 0, siewdai: 1, normal: 2, gahdai: 3 };
export const BREW = { po: [0.30, 0.41, 0.49], normal: [0.55, 0.65, 0.73], gau: [0.79, 0.86, 0.93], dilo: [0.90, 1, 1] };   // low, aim, high
export const EVAP = [0.07, 0.12, 0.17];

/** A textbook cup for an order, used for shared links and tests. */
export function mixFor(spec) {
  const s = tidy(spec), m = blankMix(), n = SPOONS[s.sweet];
  m.vessel = s.tapau ? 'bag' : s.peng ? 'tall' : 'cup';
  if (s.milk === 'milk') m.cond = n; else m.sugar = n;
  if (s.milk === 'c') m.evap = EVAP[1];
  const room = 1 - m.cond * COND_VOL - m.evap, brew = room * BREW[s.body][1];
  m.water = room - brew;
  if (s.base === 'yuanyang') m.kopi = m.teh = brew / 2; else m[s.base] = brew;
  m.ice = s.peng ? 5 : 0; m.butter = s.guyou ? 1 : 0; m.ginger = s.halia ? 1 : 0; m.pulls = s.tarik ? 3 : 0; m.mixed = 1; m.tied = s.tapau;
  return m;
}

// ------------------------------------------------------------------ words in, order out
const WORDS = [
  ['yuanyang', /\b(yuan ?yang|yin ?yong|yin ?yang|kopi ?cham|cham)\b/], ['tapau', /\b(ta ?pau|da ?bao|ta ?bao|da ?pao|ta ?pao|take ?away|takeaway|to go)\b/],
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
  if (got.has('kopi') && got.has('teh')) { got.add('yuanyang'); }
  const base = got.has('yuanyang') ? 'yuanyang' : got.has('teh') ? 'teh' : got.has('kopi') ? 'kopi' : null;
  const pick = (list, none) => list.find((k) => got.has(k)) || none;
  const unknown = s.split(' ').filter((w) => w && !['a', 'one', 'the', 'and', 'with', 'please', 'lah', 'ah', 'hot', 'uncle', 'auntie', 'milk', 'sugar', 'want', 'i'].includes(w));
  if (!base) return { spec: null, unknown };
  return { spec: tidy({ base, milk: pick(['o', 'c'], 'milk'), sweet: pick(['kosong', 'siewdai', 'gahdai'], 'normal'), body: pick(['dilo', 'gau', 'po'], 'normal'),
    halia: got.has('halia'), guyou: got.has('guyou'), tarik: got.has('tarik'), peng: got.has('peng'), tapau: got.has('tapau') }), unknown };
}

/** Split words into rows of even width, so no word is left alone on the last line of the sign. */
export function evenRows(widths, rows, gap = 0) {
  const n = widths.length, sum = (a, b) => widths.slice(a, b).reduce((x, y) => x + y, 0) + gap * (b - a - 1); let best = null;
  const go = (from, left, cuts, worst) => { if (left === 1) { const w = Math.max(worst, sum(from, n)); if (!best || w < best.w - 1e-9) best = { w, cuts }; return; } for (let i = from + 1; i <= n - left + 1; i++) go(i, left - 1, [...cuts, i], Math.max(worst, sum(from, i))); };
  if (rows < 1 || rows > n) return null; go(0, rows, [], 0); return { width: best.w, cuts: best.cuts };
}

// ------------------------------------------------------------------ share links: #kopi-c-siew-dai-peng-by-mei
export const slugOf = (spec) => nameText(spec).toLowerCase().replace(/ /g, '-');
const title = (s) => s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
export function encodeLink(spec, by = '') {
  const name = String(by).trim().replace(/\s+/g, ' ').slice(0, 24); let slug = slugOf(spec);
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
  const { spec, unknown } = parse(slug);
  return spec && !unknown.length ? { spec, by } : null;
}

// ------------------------------------------------------------------ an order, clue by clue
/** Steps a stall would take. Each has a clue, a plainer hint, the tools that satisfy it and a test on the cup. */
export function stepsFor(spec) {
  const s = tidy(spec), n = SPOONS[s.sweet], out = [], condVol = s.milk === 'milk' ? n * COND_VOL : 0;
  const room = 1 - condVol - (s.milk === 'c' ? EVAP[1] : 0), drink = { kopi: 'kopi', teh: 'teh', yuanyang: 'drink' }[s.base];
  const spoons = ['', 'One spoon', 'Two spoons', 'Three spoons'][n], add = (o) => out.push(o);

  if (s.tapau) add({ id: 'vessel', tools: ['bag'], clue: 'Ta pau: the customer is walking off with it. What holds a drink and hangs from one finger?', hint: 'The plastic bag with the red string.', done: (m) => m.vessel === 'bag' });
  else if (s.peng) add({ id: 'vessel', tools: ['tall', 'mug'], clue: 'Peng is ice, and ice needs room. Which glass?', hint: 'The tall glass. The glass mug also can.', done: (m) => m.vessel === 'tall' || m.vessel === 'mug' });
  else add({ id: 'vessel', tools: ['cup', 'mug'], clue: 'Nobody said peng and nobody said ta pau. So it’s hot, and they’re sitting down. Which cup?', hint: 'The flower cup. The glass mug also can.', done: (m) => m.vessel === 'cup' || m.vessel === 'mug' });

  if (s.milk === 'milk') add({ id: 'cond', tools: ['condensed'], n, hint: `Condensed milk, the red tin with the hornbill. ${spoons}.`, done: (m) => m.cond >= n - 0.3,
    clue: { siewdai: `Siew dai: less sweet. Still the thick milk, but only one spoon.`, normal: `No O, no C. So it’s the thick, sticky milk, and it goes in first. Two spoons.`, gahdai: `Gah dai: they like it sweet. Thick milk, three spoons.` }[s.sweet] });
  else if (n > 0) add({ id: 'sugar', tools: ['sugar'], n, hint: `Sugar, the white bowl. ${spoons}.`, done: (m) => m.sugar >= n - 0.3,
    clue: (s.milk === 'o' ? 'O is black, so no milk. ' : 'C milk goes in last. Sweetness first. ') + { siewdai: 'Siew dai, so go easy: one spoon of the white stuff.', normal: 'Two spoons of the white stuff.', gahdai: 'Gah dai, so don’t be shy: three spoons of the white stuff.' }[s.sweet] });

  if (s.halia) add({ id: 'halia', tools: ['ginger'], clue: 'Halia. It has a bite, and it grows underground.', hint: 'Ginger. Drop some slices in.', done: (m) => m.ginger > 0 });

  const skip = s.sweet === 'kosong' ? (s.milk === 'o' ? 'O and kosong: no milk, no sugar. The cup stays empty. ' : 'C milk goes in last, and kosong means zero sugar. So nothing yet. ') : '';
  const how = { po: 'Po is thin, so pour less than half, then stop.', normal: 'Pour to about two-thirds. Watch the line.', gau: 'Gau is thick, so keep going, and leave just a little room.', dilo: 'Di lo is straight down, no water at all. Fill it up.' }[s.body];
  const [lo, aim, hi] = BREW[s.body].map((k) => k * room);
  const pour = (id, key, tool, k, clue, hint, before) => add({ id, key, tools: [tool], pour: true, lo: lo * k, aim: aim * k, hi: hi * k, clue, hint, done: (m) => m[key] >= lo * k, before });
  if (s.base === 'yuanyang') {
    pour('brew', 'kopi', 'kopi', 0.5, `${skip}Yuan yang is an odd couple: half dark, half red. The dark one first. ${{ po: 'Just a little.', normal: 'About a third of the cup.', gau: 'Nearly half.', dilo: 'Half the cup.' }[s.body]}`, 'Kopi, the steel pot. Stop at the line.');
    pour('brew2', 'teh', 'teh', 0.5, `Now its partner, the red one. ${{ po: 'Same amount, still thin.', normal: 'Same amount again.', gau: 'Same again. Gau, so leave only a little room.', dilo: 'Same again, right to the top.' }[s.body]}`, 'Teh, the white pot with the blue rim.');
  } else pour('brew', s.base, s.base, 1, `${skip}${s.base === 'kopi' ? 'Now the dark stuff.' : 'Now the red stuff. Take the wrong pot and everybody laughs.'} ${how}`, s.base === 'kopi' ? 'Kopi, the steel pot. Stop at the line.' : 'Teh, the white pot with the blue rim. Stop at the line.');

  if (s.body !== 'dilo') add({ id: 'water', key: 'water', tools: ['water'], pour: true, top: true, hint: 'Hot water, the green kettle. Fill to the line.', done: (m) => volume(m) >= condVol + room * 0.955,
    lo: 0, aim: condVol + room, hi: condVol + room, clue: { po: `Thin means plenty of the clear stuff. Top it up.`, normal: `Too strong like that. Top up with the clear stuff.`, gau: `Just a splash of the clear stuff. Gau, remember?` }[s.body] });
  if (s.milk === 'c') add({ id: 'evap', key: 'evap', tools: ['evap'], pour: true, lo: EVAP[0], aim: EVAP[1], hi: EVAP[2], clue: 'Now the C. The thin, pourable milk. One short pour.', hint: 'Evaporated milk, the blue tin with the otter.', done: (m) => m.evap >= EVAP[0] });
  if (s.guyou) add({ id: 'guyou', tools: ['butter'], clue: 'Gu you. It’s golden, it melts, and yes, it goes in the ' + drink + '.', hint: 'Butter. Drop one slab in.', done: (m) => m.butter > 0 });
  if (s.milk !== 'o' || n > 0) add({ id: 'stir', tools: ['spoon'], clue: s.milk === 'c' && !n ? 'The milk is just floating about. Bring it together.' : 'The sweetness is asleep at the bottom. Wake it up.', hint: 'Take a teaspoon and stir round and round.', done: (m) => m.mixed >= 0.85 });
  if (s.tarik) add({ id: 'tarik', tools: ['jug'], clue: 'Tarik means pull. Dip the big steel mug, lift it high, let it fall. Three times.', hint: 'The steel mug. Down to the cup to fill, up high to pour.', done: (m) => m.pulls >= 3 });
  if (s.peng) add({ id: 'ice', tools: ['ice'], clue: 'Still hot! They said peng.', hint: 'One scoop of ice.', done: (m) => m.ice >= 3 });
  if (s.tapau) add({ id: 'tie', tools: ['string'], clue: 'Can’t walk down the street like that. Close it up.', hint: 'Pull the red string upwards.', done: (m) => m.tied });
  add({ id: 'serve', tools: ['serve'], clue: 'Looks right. Call the customer.', hint: 'Press Serve.', done: () => false });
  return out;
}

/** Which step earns which word on the sign: pour the kopi and KOPI lights up, tie the bag and TA PAU does. */
export function litBy(spec, steps, doneCount) {
  const s = tidy(spec), at = (id) => { const i = steps.findIndex((x) => x.id === id); return i >= 0 && i < doneCount; }, brewed = at(s.base === 'yuanyang' ? 'brew2' : 'brew');
  return tokensOf(s).filter((t) => ({ c: at('evap'), siewdai: at('cond') || at('sugar'), gahdai: at('cond') || at('sugar'), po: at('water'), gau: at('water'), peng: at('ice'), tapau: at('tie'), halia: at('halia'), guyou: at('guyou'), tarik: at('tarik') })[t] ?? brewed);
}

/** What Uncle says when you reach for the wrong thing during an order. Null means go ahead. */
export function slip(spec, tool, m, step) {
  const s = tidy(spec), n = SPOONS[s.sweet], brewed = m.kopi + m.teh > 0.03, drink = s.base === 'teh' ? 'teh' : 'kopi';
  if (!step || step.tools.includes(tool) || ['toast', 'eggs', 'towel'].includes(tool)) return null;
  if (['cup', 'mug', 'tall', 'bag'].includes(tool)) {
    if (step.id !== 'vessel') return 'You already have one. Finish this first.';
    if (tool === 'bag') return 'They’re sitting right there. Give them a proper cup.';
    if (s.tapau) return 'They’re walking off with it. This one they have to return.';
    return s.peng ? 'Too small. Where will the ice go?' : 'That glass is for iced drinks. Hot one will burn their fingers.';
  }
  if (step.id === 'vessel') return 'Need something to put it in first.';
  switch (tool) {
    case 'condensed': return s.milk === 'o' ? 'O means black. The thick milk stays in the tin.' : s.milk === 'c' ? 'That’s the thick one. C is the thin one, blue tin.' : `Enough milk. Any more and it’s ${n === 1 ? 'normal sweet' : 'too sweet'}.`;
    case 'sugar': return s.sweet === 'kosong' ? 'Kosong! Zero sugar. Put it back.' : s.milk === 'milk' ? 'No need. The thick milk is sweet already.' : 'Enough sugar already.';
    case 'evap': return s.milk === 'o' ? 'O means black. No milk.' : s.milk === 'milk' ? 'That milk is for C. This one wants the thick milk.' : m.evap > 0 ? 'Enough milk already.' : 'Not yet. This milk goes in last.';
    case 'kopi': return s.base === 'teh' ? 'That’s the kopi pot. They said teh.' : brewed ? 'Enough kopi already.' : 'Wait. Something goes in before the kopi.';
    case 'teh': return s.base === 'kopi' ? 'That’s the teh pot. They said kopi.' : s.base === 'yuanyang' && !brewed ? 'Kopi first, then teh.' : brewed ? 'Enough teh already.' : 'Wait. Something goes in before the teh.';
    case 'water': return s.body === 'dilo' ? 'Di lo! No water. Not one drop.' : !brewed ? `Water comes after the ${drink}.` : 'Enough water already.';
    case 'ice': return s.peng ? 'Not yet. Ice goes in at the end.' : 'Nobody said peng. This one is hot.';
    case 'butter': return s.guyou ? (m.butter ? 'One slab is enough.' : 'Not yet. Butter goes on top.') : 'Butter is for gu you. They didn’t say gu you.';
    case 'ginger': return s.halia ? (m.ginger ? 'Enough ginger.' : 'Not yet.') : 'Ginger is for halia. They didn’t say halia.';
    case 'spoon': return !brewed ? 'Nothing to stir yet.' : s.milk === 'o' && !n ? 'Nothing inside to stir.' : m.mixed >= 0.85 ? 'Stirred already. Any more and you’ll make a hole.' : 'Not yet. Finish putting things in first.';
    case 'jug': return s.tarik ? (m.pulls >= 3 ? 'Enough pulling.' : 'Not yet. Make the drink first, then pull.') : 'They didn’t say tarik. No need to pull.';
    default: return 'Not that one.';
  }
}

/** Orders people really call out, for the menu board. */
export const POPULAR = ['kopi', 'kopi o', 'kopi c', 'kopi siew dai', 'kopi c siew dai', 'kopi o kosong', 'kopi c kosong', 'kopi gau', 'kopi peng', 'kopi c peng', 'kopi o di lo', 'kopi gu you',
  'teh', 'teh o', 'teh c', 'teh c kosong', 'teh peng', 'teh tarik', 'teh halia', 'yuan yang peng'].map((t) => parse(t).spec);

export function randomSpec(rnd = Math.random) {
  const w = (o) => { let r = rnd() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) if ((r -= o[k]) < 0) return k; return Object.keys(o)[0]; };
  const s = blankSpec(); s.base = w({ kopi: 60, teh: 30, yuanyang: 10 }); s.milk = w({ milk: 35, o: 30, c: 35 });
  s.sweet = s.milk === 'milk' ? w({ normal: 40, siewdai: 45, gahdai: 15 }) : w({ normal: 25, siewdai: 35, kosong: 32, gahdai: 8 });
  s.body = w({ normal: 55, gau: 25, po: 12, dilo: 8 }); s.peng = rnd() < 0.42; s.tapau = rnd() < 0.3;
  const x = w({ none: 76, halia: s.base === 'teh' ? 12 : 3, guyou: s.base === 'kopi' ? 8 : 0, tarik: s.milk === 'milk' && !s.peng ? 14 : 0 }); if (x !== 'none') s[x] = true;
  return tidy(s);
}
