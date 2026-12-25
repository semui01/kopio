// The three word packs: same shape, nothing missing, nothing left in English, and every clue explains the lingo it uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/lingo.js';
import { PACKS, guess } from '../js/speak.js';

const { en, zh, ja } = PACKS, others = [zh, ja];
const TOOLS = ['cup', 'classic', 'mug', 'tall', 'bag', 'condensed', 'sugar', 'milo', 'evap', 'kopi', 'teh', 'water', 'ice', 'butter', 'ginger', 'spoon', 'jug'];
/** Latin words that belong in every language: the lingo itself, and a few names. */
const KEPT = new Set([...Object.values(L.TOKENS).flatMap((t) => t.en.toLowerCase().split(' ')), 'tak', 'giu', 'nescaf', 'nescafé', 'carnation', 'shiok', 'ok', 'mei']);
const leftover = (text) => (String(text).match(/[A-Za-zé]{2,}/g) || []).filter((w) => !KEPT.has(w.toLowerCase()));

test('every pack has the same shape', () => {
  const walk = (a, b, at) => {
    if (typeof a !== 'object') { assert.equal(typeof b, typeof a, at); if (typeof a === 'string' && a) assert.ok(b, at + ' is empty'); return; }
    if (Array.isArray(a)) assert.equal(b.length, a.length, at); for (const k of Object.keys(a)) { if (k === 'more' && !b[k]) continue; assert.ok(b[k] !== undefined, `${at}.${k} is missing`); walk(a[k], b[k], `${at}.${k}`); }
    for (const k of Object.keys(b)) assert.ok(k in a || k === 'read' || k === 'stop', `${at}.${k} is not in the English pack`);
  };
  for (const W of others) { walk(en, W, W.code); for (const k in en.words) assert.equal(!!W.words[k].more, !!en.words[k].more, `${W.code} ${k} tells the same stories`); }
  for (const k in ja.words) assert.match(ja.words[k].read, /^[ァ-ヶー・]+$/, `${k} has a reading`);
});

test('every clue and hint, for every order, in every language', () => {
  const teach = {
    en: { peng: /iced|ice /i, tapau: /takeaway/i, siewdai: /less sweet/i, gahdai: /extra sweet/i, kosong: /no sugar/i, gau: /strong/i, po: /weak/i, dilo: /no water/i, tarik: /pulled/i, o: /no milk/i },
    zh: { peng: /加冰|冰/, tapau: /打包/, siewdai: /少甜/, gahdai: /加甜/, kosong: /无糖/, gau: /浓/, po: /淡/, dilo: /不加水/, tarik: /拉/, o: /不加奶/ },
    ja: { peng: /アイス/, tapau: /持ち帰り/, siewdai: /甘さひかえめ/, gahdai: /甘さ多め/, kosong: /砂糖なし/, gau: /濃いめ/, po: /薄め/, dilo: /お湯なし/, tarik: /引っぱる/, o: /ミルクなし/ },
  };
  for (const W of Object.values(PACKS)) { const seen = new Set(); for (const s of L.allSpecs()) {
    const steps = L.stepsFor(s, W), all = steps.map((x) => x.clue).join(' '); for (const t of L.tokensOf(s)) if (teach[W.code][t]) assert.match(all, teach[W.code][t], `${W.code}: ${L.nameText(s)} explains ${t}`);
    for (const x of steps) for (const text of [x.clue, x.hint]) { if (seen.has(text)) continue; seen.add(text); assert.ok(text.length > 3 && !/undefined|null|NaN|  /.test(text), `${W.code} ${x.id}: ${text}`); if (W !== en) assert.deepEqual(leftover(text), [], text); }
    const d = L.describe(s, W); assert.ok(d.endsWith(W === en ? '.' : '。') && !/undefined/.test(d), d); if (W !== en) assert.deepEqual(leftover(d), [], d);
  } }
});

test('lines corrected by a native speaker stay word for word', () => {
  const note = (W, t) => W.say.word(L.TOKENS[t].en, W.words[t]), card = (W, t) => L.describe(L.parse(t).spec, W);
  assert.equal(note(ja, 'gau'), '「ガウ」は福建語で「濃い」という意味。お湯は少なめ。');
  assert.equal(note(ja, 'yymilo'), '「ユエンヤン・マイロ」。コーヒーと紅茶にミロまで入れちゃった。なかなか大胆だね。');
  assert.equal(card(ja, 'yuan yang milo gau'), '練乳入りのコーヒーと紅茶にミロを加えた、濃厚な一杯。');
});

test('Uncle has a reply for every wrong tool, in every language', () => {
  for (const W of Object.values(PACKS)) for (const s of L.POPULAR) { const m = L.blankMix(); for (const st of L.stepsFor(s, W)) for (const t of TOOLS) { const r = L.slip(s, t, m, st, W); if (st.tools.includes(t)) assert.equal(r, null); else { assert.ok(typeof r === 'string' && r.length > 3 && !/undefined/.test(r), `${W.code} ${t}: ${r}`); if (W !== en) assert.deepEqual(leftover(r), [], r); } } }
});

test('nothing on the slip, the buttons or the sheets is left in English', () => {
  const args = { noMilo: ['Kopi'], thatsKopi: ['Teh'], thatsTeh: ['Kopi'], waterAfter: ['kopi'], enoughMilk: [1], word: ['Kopi', { read: 'コピ', gloss: '…' }], noRoom: ['…', true], pushed: ['…'], yours: ['Kopi'], from: ['Mei', 'Kopi'], allGone: ['Mei'], itemHelp: ['…'], makeBack: ['Mei'], build: ['12,144'], unknown: ['…'], friendMade: ['Mei'], firstDone: ['1'], tally: ['1', '2'], message: ['Kopi', '…。', '…'], poster: ['Kopi'], madeBy: ['Mei'], card: ['Mei'], cardBy: ['Mei'], cardHelp: ['Mei'] };
  for (const W of others) for (const part of ['say', 'ui', 'no', 'words']) { const walk = (v, k) => { if (typeof v === 'function') { walk(v(...(args[k] || [true])), k); if (k === 'makeBack' || k === 'madeBy' || k === 'from' || k === 'allGone' || k === 'friendMade' || k.startsWith('card')) walk(v('', 'Kopi'), k); } else if (typeof v === 'object') for (const x in v) walk(v[x], x); else if (typeof v !== 'boolean') assert.deepEqual(leftover(v), [], `${W.code} ${part}.${k}: ${v}`); }; for (const k in W[part]) walk(W[part][k], k); }
});

test('no sentence is fixed in the program instead of the packs', async () => {
  const { readFile } = await import('node:fs/promises'); for (const f of ['app', 'stage', 'card']) assert.deepEqual((await readFile(new URL(`../js/${f}.js`, import.meta.url), 'utf8')).match(/\bsay\(['"`][^$'"`]{4,}|textContent[:=] ?['"`][A-Z][a-z]+ [^'"`]+/g) || [], [], f);
});

test('orders typed in Chinese and Japanese are understood', () => {
  const say = (t) => L.nameText(L.parse(t).spec), all = { '咖啡乌 少甜 冰': 'Kopi O Siew Dai Peng', '咖啡乌少甜冰': 'Kopi O Siew Dai Peng', '一杯咖啡，加淡奶，无糖': 'Kopi C Kosong', '拉茶打包': 'Teh Tarik Ta Pau', '美禄恐龙': 'Milo Dinosaur', '鸳鸯冰': 'Yuan Yang Peng', '茶乌 加甜 浓': 'Teh O Gah Dai Gau', '咖啡 淡 打包': 'Kopi Po Ta Pau', '咖啡牛油': 'Kopi Gu You', '姜茶': 'Teh Halia',
    'アイスコーヒー': 'Kopi Peng', 'アイスコーヒー、砂糖なし、ミルクなし': 'Kopi O Kosong Peng', '紅茶 エバミルク 甘さひかえめ': 'Teh C Siew Dai', 'テ・タリック 持ち帰り': 'Teh Tarik Ta Pau', 'コピ 濃いめ': 'Kopi Gau', 'アイスのミロをひとつください': 'Milo Peng', 'しょうが紅茶': 'Teh Halia' };
  for (const [t, want] of Object.entries(all)) { assert.equal(say(t), want, t); assert.deepEqual(L.parse(t).unknown, [], t); }
  assert.deepEqual(L.parse('咖啡 珍珠').unknown, ['珍珠']); assert.equal(L.parse('拿铁').spec, null);
});

test('the phone’s own language is used if the app speaks it', () => {
  assert.equal(guess(['en-SG', 'zh-Hans-SG']), 'en'); assert.equal(guess(['zh-CN']), 'zh'); assert.equal(guess(['zh-TW', 'en']), 'zh'); assert.equal(guess(['ja-JP', 'en-US']), 'ja'); assert.equal(guess(['ms-MY', 'ja']), 'ja'); assert.equal(guess(['fr-FR']), 'en'); assert.equal(guess([]), 'en');
});
