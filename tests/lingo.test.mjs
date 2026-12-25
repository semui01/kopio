import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/lingo.js';
import EN from '../js/words/en.js';

const say = (t) => L.nameText(L.parse(t).spec);

test('every possible order round-trips: cup -> name, link -> name, typed -> name', () => {
  let n = 0; const seen = new Set();
  for (const s of L.allSpecs()) {
    n++; const name = L.nameText(s); seen.add(name);
    assert.equal(L.nameText(L.specOf(L.mixFor(s))), name, 'a textbook cup reads back as its own name');
    assert.deepEqual(L.decodeLink('#' + L.encodeLink(s)).spec, L.tidy(s), name);
    assert.equal(say(name), name);
  }
  assert.equal(n, L.nameCount()); assert.equal(seen.size, n, 'no two recipes share a name');
});

test('following the clues always makes the drink that was ordered', () => {
  for (const s of L.allSpecs()) {
    const m = L.blankMix(), steps = L.stepsFor(s);
    for (const st of steps) {
      assert.ok(st.clue && st.hint && st.tools.length, st.id);
      assert.ok(!st.done(m) || st.id === 'serve', `${L.nameText(s)}: ${st.id} is not already done`);
      for (const t of st.tools) assert.equal(L.slip(s, t, m, st), null, 'the right tool is never refused');
      if (st.id === 'vessel') m.vessel = st.tools[0];
      if (st.id === 'cond') m.cond = st.n;
      if (st.id === 'sugar') m.sugar = st.n;
      if (st.id === 'milo') m.milo = st.n;
      if (st.id === 'dino') m.dust = 1;
      if (st.id === 'halia') m.ginger = 1;
      if (st.id === 'guyou') m.butter = 1;
      if (st.pour && st.top) m.water = st.aim - L.volume(m); else if (st.pour) m[st.key] = st.aim;
      if (st.id === 'stir') m.mixed = 1;
      if (st.id === 'tarik') m.pulls = 3;
      if (st.id === 'ice') m.ice = 5;
      if (st.id === 'tie') m.tied = true;
      if (st.id !== 'serve') assert.ok(st.done(m), `${L.nameText(s)}: ${st.id} completes`);
    }
    assert.equal(L.nameText(L.specOf(m)), L.nameText(s));
    assert.ok(L.volume(m) <= 1.001, 'nothing overflows');
  }
});

test('sloppy pours inside the allowed range still make the right strength', () => {
  for (const s of L.allSpecs()) for (const k of ['lo', 'hi']) {
    const m = L.blankMix();
    for (const st of L.stepsFor(s)) {
      if (st.id === 'cond') m.cond = st.n; if (st.id === 'sugar') m.sugar = st.n; if (st.id === 'milo') m.milo = st.n;
      if (st.pour && st.top) m.water = st.aim - L.volume(m); else if (st.pour) m[st.key] = st[k];
    }
    assert.equal(L.specOf(m).body, s.body, `${L.nameText(s)} at ${k}`);
  }
});

test('water walks the name from di lo to gau to plain to po', () => {
  const m = { ...L.blankMix(), vessel: 'cup', kopi: 0.4 }, seen = [];
  for (let w = 0; w <= 0.6; w += 0.01) { m.water = w; const b = L.specOf(m).body; if (seen.at(-1) !== b) seen.push(b); }
  assert.deepEqual(seen, ['dilo', 'gau', 'normal', 'po']);
});

test('spellings people actually use', () => {
  assert.equal(say('Kopi-O gao siu dai'), 'Kopi O Siew Dai Gau');
  assert.equal(say('kopi c ga dai da bao'), 'Kopi C Gah Dai Ta Pau');
  assert.equal(say('tehc kosong ice'), 'Teh C Kosong Peng');
  assert.equal(say('uncle, one teh o peng please'), 'Teh O Peng');
  assert.equal(say('kopi poh'), 'Kopi Po');
  assert.equal(say('kopi kosong'), 'Kopi O Kosong', 'condensed milk cannot be sugarless');
  assert.equal(say('kopi teh peng'), 'Yuan Yang Peng');
  assert.equal(say('milo dino'), 'Milo Dinosaur'); assert.equal(say('tak giu peng'), 'Milo Peng'); assert.equal(say('kopi milo peng'), 'Neslo Peng'); assert.equal(say('neslo'), 'Neslo'); assert.equal(say('milo kosong'), 'Milo O Kosong'); assert.equal(say('dinosaur'), 'Milo Dinosaur'); assert.equal(say('milo di lo'), 'Milo Gau');
  assert.equal(L.parse('latte').spec, null);
  assert.deepEqual(L.parse('kopi latte').unknown, ['latte']);
});

test('links carry a name, in any script, and shrug off junk', () => {
  const s = L.parse('kopi c siew dai peng').spec;
  assert.equal(L.encodeLink(s, 'Mei Ling'), 'kopi-c-siew-dai-peng-by-mei-ling');
  for (const by of ['Mei Ling', 'JJ', '小明', 'Zoë', 'O’Brien', 'by by', 'Ah Beng 88']) {
    const h = L.encodeLink(s, by); assert.match(h, /^[a-z0-9-]+$/); assert.deepEqual(L.decodeLink('#' + h), { spec: s, by, food: [] });
  }
  for (const bad of ['', '#', '#settings', '#latte', '#kopi-latte', '#' + 'a'.repeat(400), '#%E0%A4%A']) assert.equal(L.decodeLink(bad), null, bad);
});

test('wrong tools get a reply for every order and step', () => {
  const tools = ['cup', 'mug', 'tall', 'bag', 'condensed', 'sugar', 'milo', 'evap', 'kopi', 'teh', 'water', 'ice', 'butter', 'ginger', 'spoon', 'jug'];
  for (const s of L.POPULAR) { const m = L.blankMix(); for (const st of L.stepsFor(s)) for (const t of tools) { const r = L.slip(s, t, m, st); assert.ok(st.tools.includes(t) ? r === null : typeof r === 'string' && r.length > 5); } }
});

test('random orders are valid and descriptions read as sentences', () => {
  for (let i = 0; i < 500; i++) { const s = L.randomSpec(); assert.equal(say(L.nameText(s)), L.nameText(s)); assert.match(L.describe(s), /^[A-Z].*\.$/); }
  assert.equal(L.describe(L.parse('kopi c siew dai gau peng ta pau').spec), 'Coffee with evaporated milk, less sweet, strong, iced, to take away.');
});

test('the sign lights up word by word and is fully lit by the time you serve', () => {
  for (const s of L.allSpecs()) {
    const st = L.stepsFor(s), all = L.tokensOf(s); let prev = 0; assert.deepEqual(L.litBy(s, st, 0), []);
    for (let i = 1; i < st.length; i++) { const n = L.litBy(s, st, i).length; assert.ok(n >= prev); prev = n; }
    assert.deepEqual(L.litBy(s, st, st.length - 1), all, L.nameText(s));
  }
});

test('sign rows come out even', () => {
  assert.deepEqual(L.evenRows([4, 1, 7, 4], 2), { width: 11, cuts: [2] });
  assert.deepEqual(L.evenRows([5], 1), { width: 5, cuts: [] });
  assert.equal(L.evenRows([1, 2], 3), null);
  assert.equal(L.evenRows([3, 3, 3], 3, 1).width, 3);
});

test('every word has English, and clues never assume you know the lingo', () => {
  for (const [k, t] of Object.entries(EN.words)) { assert.ok(t.mean && /^[a-zA-Z, ]+$/.test(t.mean), k); assert.ok(t.gloss.endsWith('.'), k); }
  const teach = { peng: /iced|ice /i, tapau: /takeaway/i, siewdai: /less sweet/i, gahdai: /extra sweet/i, kosong: /no sugar/i, gau: /strong/i, po: /weak/i, dilo: /no water/i, tarik: /pulled/i };
  for (const s of L.allSpecs()) { const all = L.stepsFor(s).map((x) => x.clue).join(' '); for (const k in teach) { const said = L.tokensOf(s).includes(k); if (said) assert.match(all, teach[k], `${L.nameText(s)} explains ${k}`); } if (s.milk === 'o') assert.match(all, /no milk/i, L.nameText(s)); }
});

test('food travels in the link, and old links still open', () => {
  const s = L.parse('kopi').spec; assert.equal(L.encodeLink(s, 'Mei', ['eggs', 'toast']), 'kopi-with-toast-eggs-by-mei'); assert.deepEqual(L.decodeLink('#kopi-with-toast-eggs-by-mei'), { spec: s, by: 'Mei', food: ['toast', 'eggs'] });
  assert.deepEqual(L.decodeLink('#kopi-with-eggs'), { spec: s, by: '', food: ['eggs'] }); assert.deepEqual(L.decodeLink('#kopi-by-mei').food, []); assert.equal(L.decodeLink('#kopi-with-laksa'), null);
  for (const by of ['With Love', 'Toast', '小明']) assert.deepEqual(L.decodeLink('#' + L.encodeLink(s, by, ['toast'])), { spec: s, by, food: ['toast'] });
});

test('powder on ice is a dinosaur; powder in the cup is just Milo', () => {
  const m = { ...L.blankMix(), vessel: 'tall', cond: 2, milo: 2, water: 0.8 }; assert.equal(L.nameText(L.specOf(m)), 'Milo'); assert.equal(L.nameText(L.specOf({ ...m, ice: 5 })), 'Milo Peng');
  assert.equal(L.nameText(L.specOf({ ...m, ice: 5, dust: 1 })), 'Milo Dinosaur'); assert.equal(L.specOf({ ...L.blankMix(), milo: 2 }), null, 'dry powder is not a drink'); assert.equal(L.nameText(L.specOf({ ...m, water: 0.3, kopi: 0.5 })), 'Neslo');
});

test('the link remembers what the drink was made in', () => {
  const s = (t) => L.parse(t).spec, trip = (t, v) => { const h = L.encodeLink(s(t), 'Mei', ['toast'], v), d = L.decodeLink('#' + h); assert.deepEqual(d.spec, L.tidy(s(t)), h); assert.equal(d.by, 'Mei'); assert.deepEqual(d.food, ['toast']); return [h, L.mixFor(d.spec, d.vessel).vessel]; };
  assert.deepEqual(trip('kopi', 'classic'), ['kopi-in-classic-with-toast-by-mei', 'classic']); assert.deepEqual(trip('kopi', 'mug'), ['kopi-in-mug-with-toast-by-mei', 'mug']); assert.deepEqual(trip('kopi peng', 'mug'), ['kopi-peng-in-mug-with-toast-by-mei', 'mug']);
  for (const [t, v] of [['kopi', 'cup'], ['kopi peng', 'tall'], ['kopi ta pau', 'bag'], ['kopi', ''], ['kopi', 'bucket'], ['kopi', 'bag'], ['kopi ta pau', 'classic']]) assert.equal(trip(t, v)[0], L.encodeLink(s(t), 'Mei', ['toast']), `${t} in ${v || 'nothing'}: the usual one goes without saying`);
  assert.equal(L.decodeLink('#kopi-in-bucket'), null); for (const v of L.CUPS) for (const by of ['In Classic', 'Mug']) assert.equal(L.decodeLink('#' + L.encodeLink(s('teh'), by, [], v)).by, by);
  for (const c of ['cup', 'classic', 'mug']) assert.ok(L.stepsFor(s('teh'))[0].tools.includes(c)); assert.match(L.slip(s('teh peng'), 'classic', L.blankMix(), L.stepsFor(s('teh peng'))[0]), /ice/i);
});

test('the words on the card travel inside the link', () => {
  const s = L.parse('kopi c siew dai peng').spec, send = (note, by = 'Mei') => L.encodeLink(s, by, ['toast'], 'mug', note);
  for (const by of ['Mei', '', '小明', 'Note Me', 'With Note']) for (const note of ['Happy birthday!', 'a', '辛苦了，喝杯咖啡休息一下。', 'おつかれさま！また行こうね。', 'Miss you ☕🎂 — 50% off? #1 & "only" <b>today</b>', 'x'.repeat(100), '好'.repeat(100), '🎂'.repeat(100)]) {
    const h = send(note, by), d = L.decodeLink('#' + h); assert.match(h, /^[a-z0-9-]*[a-z0-9]$/, 'nothing a chat app could trip over'); assert.deepEqual(d, { spec: s, by, food: ['toast'], vessel: 'mug', note }); assert.deepEqual(L.decodeLink('#' + h.toUpperCase()), d, 'capitals don’t matter');
  }
  assert.equal(send(''), send('  \n ')); assert.ok(!/note/.test(send(''))); assert.equal(L.decodeLink('#' + send('')).note, undefined, 'links without words stay as they were'); assert.equal(L.decodeLink('#' + send('one\n two\t three ')).note, 'one two three'); assert.equal([...L.decodeLink('#' + send('🎂'.repeat(140))).note].length, 100, 'a card has room for a hundred'); assert.equal(L.tidyNote('\u202eevil\u0007'), 'evil', 'nothing invisible that turns the words around');
  for (const bad of ['0189', 'zz', '', 'a', '%F0%9F']) { const d = L.decodeLink(`#kopi-with-toast-note-${bad}-by-mei`); if (bad.includes('%')) continue; assert.equal(d?.by, 'Mei', bad); assert.deepEqual(d.food, ['toast']); assert.equal(d.note, undefined, `“${bad}” is damaged: the drink still arrives`); }
});
