// Puts it together: shelves, the lit sign, DIY talk, orders with clues, serving and sharing.
import * as L from './lingo.js';
import { Art } from './art.js';
import { BITES, Stage, VESSELS } from './stage.js';
import { Sound } from './sound.js';
import { Music } from './music.js';
import { drawCard, toBlob, INKS } from './card.js';
import { concentrations, tint, css } from './liquid.js';

const $ = (id) => document.getElementById(id), el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('kopio.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('kopio.' + k, JSON.stringify(v)); } catch {} } };
const framed = (() => { try { return window.self !== window.top; } catch { return true; } })(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 900px) and (min-height: 520px)'), sideways = matchMedia('(max-height: 519px) and (orientation: landscape)');

const GROUPS = [
  { id: 'cups', tab: 'Cups', items: [['cup', 'Kopi cup'], ['mug', 'Glass mug'], ['tall', 'Tall glass'], ['bag', 'Takeaway bag']] },
  { id: 'milk', tab: 'Milk', items: [['condensed', 'Condensed milk'], ['evap', 'Evaporated milk'], ['sugar', 'Sugar']] },
  { id: 'pots', tab: 'Drinks', items: [['kopi', 'Kopi (coffee)'], ['teh', 'Teh (tea)'], ['milo', 'Milo'], ['water', 'Hot water']] },
  { id: 'extra', tab: 'Extras', items: [['ice', 'Ice'], ['butter', 'Butter'], ['ginger', 'Ginger']] },
  { id: 'finish', tab: 'Stir', items: [['spoon', 'Teaspoon'], ['jug', 'Pulling mug'], ['towel', 'Towel']] },
  { id: 'sides', tab: 'Food', items: [['toast', 'Kaya toast'], ['eggs', 'Soft eggs']] },
];
const KEEP = ['condensed', 'sugar', 'milo', 'ice', 'spoon', 'butter', 'ginger', 'towel'];   // what held it stays on the shelf when you take it: the tin, the bowl, the plate, the rail

const art = new Art(), sound = new Sound(), music = new Music(sound), items = {};
let letTools; const toolsNeeded = new Promise((r) => { letTools = r; });   // a friend's music goes ahead of the stall's tools, unless they are needed now
let mode = 'diy', order = null, table = null, wasOrder = false, spec = null, shown = [], queue = [], drag = null, idle = 0, dragged = store.get('dragged', false), started = false, serving = false, last = 0, pace = 0.016;

// ------------------------------------------------------------------ the stage and what it reports back
const stage = new Stage({ canvas: $('hand'), art, sound, hooks: {
  gate(id) {
    const m = stage.mix;
    if (mode === 'order' && order) return L.slip(order.spec, id, m, order.steps[order.i]);
    if (m.tied && !['toast', 'eggs', 'towel', 'cup', 'mug', 'tall', 'bag'].includes(id)) return 'Tied up already. Nothing else can go in.';
    if (id === 'string' && !L.specOf(m)) return 'Put a drink in first.';
    if (id === 'spoon' && L.volume(m) < 0.04) return 'Nothing to stir yet.';
    if (id === 'milo' && m.dust > 1.6) return 'Any higher and it needs a building permit.';
    if (id === 'jug' && L.volume(m) < 0.3) return 'Make a drink first, then pull it.';
    return null;
  },
  limit(id, auto) { if (mode !== 'order' || !order) return null; const s = order.steps[order.i]; return s.pour && s.tools.includes(id) ? { key: s.top ? 'total' : s.key, max: auto ? s.aim : s.hi } : null; },
  enough() { sound.slip(); say(order?.steps[order.i]?.top ? 'Stop! Full already.' : 'Stop, stop! Enough.', 'no'); },
  change: (m, what) => changed(m, what), slip(msg, id) { say(msg, 'no'); sound.slip(); navigator.vibrate?.(18); if (order && mode === 'order') { order.slips++; order.miss++; if (order.miss >= 2) hint(true); } else if (msg.startsWith('Need a cup')) glow(['cup', 'mug', 'tall', 'bag']); },
  dip(n) { say(['', 'That’s one. Two more.', 'Smells good. One more.', 'That’s the stuff.'][Math.min(3, n)]); navigator.vibrate?.(12); idle = 0; },
  brewed() { store.set('brewed', true); if (!stage.cup) prompt(); buttons(); }, placed(t) { navigator.vibrate?.(10); idle = 0; if (mode !== 'order') say({ cup: 'The classic flower cup. Now put something in.', mug: 'Glass mug, so you can see everything. Now put something in.', tall: 'Tall glass: that one is for ice. Now put something in.', bag: 'Ta pau means takeaway. Fill it, then pull the string to tie it.' }[t]); buttons(); },
  noRoom: (id) => mode !== 'order' && ['kopi', 'teh', 'water', 'evap', 'condensed', 'milo', 'ice'].includes(id) && !(id === 'milo' && stage.mix.ice >= 3),   // dry powder sits on top of the ice
  /** A full cup says so every time you try, not just once. fresh: a new try. refused: nothing went in or over (you tapped, and the pot shook its head). */
  full(what, fresh, refused) {
    if (fresh) {
      const n = chatter.over = (chatter.over || 0) + 1, thing = { kopi: 'kopi', teh: 'teh', water: 'hot water', evap: 'evaporated milk', condensed: 'condensed milk', milo: 'Milo', ice: 'ice' }[what] || 'more', sinks = ['condensed', 'milo', 'ice'].includes(what);
      chatter.full = refused ? `${n === 1 ? 'Full already' : 'Still full'}! No room for ${thing}.` : n === 1 ? 'Full already! It’s going all over the counter.' : sinks ? `Still full! The ${thing} pushed some out.` : n % 2 ? 'Aiyo, still full! The towel is on the shelf.' : `Still full! No room for ${thing}.`; sound.slip(); navigator.vibrate?.(18);
    }
    say(chatter.full, 'no'); idle = 0;
  }, home(id) { const i = items[id]; if (i) i.btn.classList.remove('gone'); }, away(id) { const i = items[id]; if (i) i.btn.classList.add('gone'); },
  slot, pulled(n, high) { if (!high) say('Higher! Lift the mug, let it fall.', 'no'); else if (mode !== 'order' || n < 3) say(n === 1 ? 'One pull. Look at the bubbles. Again.' : n === 2 ? 'Two. Now it’s properly tarik.' : 'Three pulls. Nice and frothy.'); },
  dropped(id) { if (mode !== 'order') say(id === 'toast' ? 'Kaya toast. Now it’s breakfast.' : 'Soft-boiled eggs, dark soy, white pepper. Correct.'); }, drank: (left) => drank(left), ate: (id, left) => ate(id, left), finished: () => finished(),
  spill() { if (order) order.spills++; if (!stage.flooding) say('Aiyo, spilled. The towel is on the shelf.', 'no'); },
} });
stage.calm = calm; if (store.get('brewed', false)) stage.brewed = true;

function slot(id) {
  const i = items[id]; if (!i) return null; const lost = () => { const r = i.btn.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 20, s: 6 }; }, r = i.a.getBoundingClientRect(), m = art.meta['s_' + id]; if (!m) return lost(); const box = r.width ? r : i.btn.getBoundingClientRect(), k = box.width / m.w; return { x: box.left + m.ox * k, y: box.top + m.oy * k, s: k * m.ppu };
}

// ------------------------------------------------------------------ talking
let sayT = 0;
function say(text, tone = '') { const p = $('say'); if (p.textContent === text && p.className.startsWith(tone || ' ')) { if (tone === 'no') sayT = 2.6; return; } p.textContent = text; p.className = tone; void p.offsetWidth; p.classList.add('pop'); sayT = tone === 'no' ? 2.6 : 0; }
/** What to do next when nothing else needs saying. */
function prompt() {
  if (mode === 'order' && order) { say(stage.brew ? 'Order in! First, brew. Pull the sock up and down, three times.' : order.steps[order.i].clue); return; }
  if (table) { say(table.hello); return; }
  if (stage.brew) say(stage.brew.dips ? 'Keep going. Up, down.' : 'First, brew. Pull the sock up and down, three times.'); else if (!stage.cup) say('Now take a cup. Any one you like.'); else if (spec) say(L.describe(spec)); else say('Milk first, sugar first, or straight to the pot. Up to you.');
}
const spoonsSay = (n) => ['', 'One spoon. Siew dai (less sweet) so far.', 'Two spoons. That’s normal sweetness.', 'Three spoons. Gah dai, extra sweet. Sweet tooth ah?', 'Four spoons! Even the ants will queue.'][Math.min(4, n)];
function chatter(m, what, before, after) {
  if (what === 'vessel') return; if (what === 'milo' && !after.length) { const k = Math.round(m.milo); if (k !== chatter.k) { chatter.k = k; if (k) say(['', 'One spoon of Milo.', 'Two spoons of Milo. Now it needs hot water.', 'Three spoons. Gau: strong.', 'Whole tin also can.'][Math.min(4, k)]); } return; } const n = Math.round(m.cond + m.sugar), fresh = ['tarik', 'dino', 'peng', 'guyou', 'halia', 'c', 'neslo', 'tehmilo', 'yymilo', 'milo', 'dilo', 'gau', 'po', 'yuanyang', 'gahdai', 'siewdai', 'kosong', 'o', 'tapau', 'teh', 'kopi'].find((t) => after.includes(t) && !before.includes(t));
  if (what === 'cond' || what === 'sugar') { if (n && n !== chatter.n && Math.abs(m.cond + m.sugar - n) < 0.06) { chatter.n = n; say(spoonsSay(n)); } return; }
  if (what === 'stir') { if (m.mixed >= 1 && chatter.st !== 1) { chatter.st = 1; say('Nicely mixed. Ting, ting, ting.'); } return; } if (what === 'tie') { say('Tied. Hang it on your finger and go.'); return; } if (what === 'pull') return;
  if (fresh) { const T = L.TOKENS[fresh]; say(`${T.en}: ${T.gloss}`); return; }
  const lost = before.find((t) => ['gau', 'dilo'].includes(t) && !after.includes(t)); if (lost && !after.some((t) => ['gau', 'dilo', 'po'].includes(t))) say('Normal strength now. No need to say anything for that.');
  else if (before.includes('o') && !after.includes('o') && !after.includes('c')) say('Condensed milk is in, so the O drops off.');
}

// ------------------------------------------------------------------ the sign
function light(tokens, lit = tokens) {
  const box = $('name'), key = tokens.join(), glow = lit.join(); if (light.key === key + '|' + glow) return; const same = light.toks === key; light.key = key + '|' + glow; light.toks = key; const old = new Set(shown); shown = lit.slice();
  if (!tokens.length) { box.replaceChildren(panel('Kopio', 'Singapore coffee', '新加坡咖啡', 'var(--red)')); box.setAttribute('aria-label', 'Kopio'); fit(); return; }
  box.setAttribute('aria-label', tokens.map((t) => `${L.TOKENS[t].en}, ${L.TOKENS[t].mean}`).join('; ')); if (!same) box.replaceChildren(...tokens.map((t) => { const T = L.TOKENS[t], p = panel(T.en, T.mean, T.zh, INKS[t]); p.dataset.t = t; return p; })); let fresh = 0;
  for (const p of box.querySelectorAll('.lit')) { const on = lit.includes(p.dataset.t), was = old.has(p.dataset.t); p.classList.toggle('off', !on); if (on && !was) { fresh++; if (!calm) { p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); } } } if (fresh) sound.neon(); if (!same) fit();
}
/** In an order the name is known from the start; each word lights as you earn it. */
const lightOrder = () => light(L.tokensOf(order.spec), L.litBy(order.spec, order.steps, order.i));
const panel = (en, mean, zh, ink) => { const p = el('span', { className: 'lit' }, el('b', { textContent: en }), el('small', {}, el('em', { textContent: mean }), ' ', el('i', { textContent: zh, lang: 'zh' }))); p.style.setProperty('--c', ink); p.words = [en.toUpperCase(), mean, zh]; return p; };
const pen = document.createElement('canvas').getContext('2d'), wide1 = (font, text) => { pen.font = font; return pen.measureText(text).width; };
/** Biggest lettering that fits, in as few rows as reads well. The English line never goes below a readable size. */
function fit() {
  const box = $('name'), big = wide.matches, max = big ? (innerHeight < 780 ? 36 : 48) : sideways.matches ? 22 : innerHeight < 640 ? 27 : innerWidth > 640 ? 44 : 33, low = big ? 14.5 : 12.5, W = box.parentElement.parentElement.clientWidth - (big ? 18 : 36);
  for (const x of box.querySelectorAll('.br')) x.remove(); const kids = [...box.children]; if (!kids.length) return;
  const width = (k, f, sm, zh) => Math.max(wide1(`${f}px "Bowlby One"`, k.words[0]) * 0.99, wide1(`600 ${sm}px Rubik`, k.words[1]) + (zh ? sm * 0.42 + wide1(`900 ${sm * 0.92}px "Kopio Han"`, k.words[2]) * 1.06 : 1)) + f * 0.42 + 5;
  // One or two rows of big letters if at all possible. Very long names give up the Chinese first, then size, then a third row; the English stays.
  for (const [from, to, most, k, zh] of [[max, max * 0.62, 2, 1, 1], [max * 0.62, 17, 2, 0.94, 1], [max * 0.7, 15, 2, 1, 0], [20, 14, 3, 1, 0], [18, 10, 5, 0.94, 0]]) for (let f = Math.round(from); f >= to; f--) { const sm = Math.max(low, f * 0.33) * k, w = kids.map((x) => width(x, f, sm, zh)); for (let rows = 1; rows <= most; rows++) { if (rows > 1 && f > max * 0.9) continue; const e = L.evenRows(w, rows, 5); if (!e || e.width > W) continue; box.style.setProperty('--fs', f + 'px'); box.style.setProperty('--sm', sm + 'px'); box.classList.toggle('brief', !zh); for (const c of e.cuts.reverse()) kids[c].before(el('span', { className: 'br' })); return void (signH = 0); } }
}
/** How far down the stage the sign reaches (read once each time it changes). */
let signH = 0; const signEnd = () => (signH ||= Math.max(1, $('name').getBoundingClientRect().bottom - $('stage').getBoundingClientRect().top));

// ------------------------------------------------------------------ changes in the cup
function changed(m, what) {
  if (table) return;
  const before = shown, s = L.specOf(m); spec = s; const toks = s ? L.tokensOf(s) : [];
  if (mode === 'order' && order) { if (['evap', 'kopi', 'teh', 'water', 'cond', 'sugar', 'stir', 'ice', 'pull', 'tie', 'vessel', 'butter', 'ginger', 'milo', 'dino'].includes(what)) idle = 0; } else { light(toks); if (!stage.flooding && (!sayT || what !== 'water')) chatter(m, what, before, toks); }
  if (m.mixed < 0.9) chatter.st = 0; if (what === 'vessel' && !L.volume(m)) { chatter.n = chatter.food = chatter.over = 0; } gauge(); buttons(); idle = 0;
}
function buttons() {
  if (table) { $('main').hidden = $('again').hidden = true; return; }
  const b = $('main'), m = stage.mix, st = order && mode === 'order' ? order.steps[order.i] : null; let label = '', quiet = false;
  if (stage.brew) { label = stage.brew.kind === 'teh' ? 'Brew the teh' : 'Brew the kopi'; quiet = true; } else if (!stage.cup) label = ''; else if (st) { if (st.id === 'tie') { label = 'Tie the bag'; quiet = true; } else if (st.id === 'serve') label = 'Serve'; } else if (spec && L.volume(m) > 0.3) { if (m.vessel === 'bag' && !m.tied) { label = 'Tie the bag'; quiet = true; } else label = 'Serve'; }
  b.hidden = !label; if (label) b.textContent = label; b.classList.toggle('quiet', quiet); $('again').hidden = !stage.cup && !!stage.brew;
}
function gauge() {
  const m = stage.mix, g = $('gauge'), V = stage.V; if (!V || table) { g.hidden = true; return; } g.hidden = false; const q = concentrations(m), cond = m.cond * L.COND_VOL, brew = m.kopi + m.teh, parts = [[cond, '#f0dcae'], [m.kopi, '#2b1208'], [m.teh, '#a5481a'], [m.milo * L.MILO_VOL, '#6b3f22'], [m.water, '#bcd9d6'], [m.evap, '#fff8e6']];
  $('fill').replaceChildren(...parts.filter((p) => p[0] > 0.002).map(([h, c]) => { const s = el('span'); s.style.cssText = `height:${(h / 1.12) * g.clientHeight}px;background:${c}`; return s; }));
  const marks = [], at = (f) => (f / 1.12) * 100, st = mode === 'order' && order ? order.steps[order.i] : null, aim = $('aim'); aim.hidden = true;
  if (st?.pour) { const base = L.volume(m) - (st.top ? 0 : m[st.key]), lo = st.top ? st.aim - 0.04 : base + st.lo, hi = st.top ? st.aim : base + st.hi; aim.hidden = false; aim.style.cssText = `bottom:${at(lo)}%;height:${at(hi - lo)}%`; marks.push([at(st.top ? st.aim - 0.01 : base + st.aim), 'Stop here', 't']); }
  else if (!st && m.water < 0.02 && !m.tied && !(m.milo && !brew)) { const low = cond + m.milo * L.MILO_VOL, room = 1 - low - (m.evap || 0); for (const [b, t, e] of [['po', 'Po', 'weak'], ['normal', '', 'Normal'], ['gau', 'Gau', 'strong'], ['dilo', 'Di Lo', 'no water']]) marks.push([at(low + room * L.BREW[b][1]), t, '', e]); } else marks.push([at(1), 'Full', '']);
  $('marks').replaceChildren(...marks.map(([y, t, c, e]) => { const s = el('span', { className: c }, ...(e ? [el('b', { textContent: t }), t ? ' ' + e : e] : [t])); s.style.bottom = y + '%'; return s; }));
}

// ------------------------------------------------------------------ orders and clues
function startOrder(s) { mode = 'order'; order = { spec: L.tidy(s), steps: L.stepsFor(s), i: 0, slips: 0, spills: 0, miss: 0 }; modeButtons(); fresh(); }
function fresh() {
  queue = []; chatter.n = chatter.st = chatter.over = 0; for (const i of Object.values(items)) i.btn.classList.remove('gone'); unglow(); stage.reset(); spec = null; serving = false; if (order) Object.assign(order, { i: 0, slips: 0, spills: 0, miss: 0 });
  if (!stage.brewed) { const k = order?.spec.base === 'teh' ? 'teh' : 'kopi'; stage.startBrew(k); items[k]?.btn.classList.add('gone'); } shown = []; if (mode === 'order' && order) lightOrder(); else light([]); dots(); gauge(); buttons(); prompt(); idle = 0;
}
function dots() { const on = mode === 'order' && !!order; $('chitbar').hidden = !on; if (on) $('dots').replaceChildren(...order.steps.map((_, i) => el('li', { className: i < order.i ? 'd' : i === order.i ? 'n' : '' }))); $('hint').hidden = !on; }
function advance() {
  if (mode !== 'order' || !order || stage.brew) return; const t = stage.tool; let st = order.steps[order.i]; if (!st.done(stage.mix)) return; if (st.pour && (stage.parcels.length || (t?.flowing && !t.stop))) return; if ((st.id === 'cond' || st.id === 'sugar') && (stage.parcels.length || stage.bits.length)) return; if (st.id === 'tarik' && t?.flowing) return;
  while (order.steps[order.i].done(stage.mix)) order.i++; order.miss = 0; unglow(); sound.good(); st = order.steps[order.i]; say(st.clue); lightOrder(); dots(); gauge(); buttons(); idle = 0;
}
function hint(auto = false) { if (!order) return; const st = order.steps[order.i]; if (stage.brew) { say('Drag the sock up, then let it down. Or press the green button.'); return; } if (!auto) say(st.hint); glow(st.tools); $('hint').classList.remove('nudge'); }
function glow(ids) { unglow(); for (const id of ids) items[id]?.btn.classList.add('glow'); const f = items[ids[0]]; if (f && !wide.matches) toGroup(f.group); }
const unglow = () => { for (const i of Object.values(items)) i.btn.classList.remove('glow'); };

function modeButtons() { $('m-diy').setAttribute('aria-pressed', mode === 'diy'); $('m-order').setAttribute('aria-pressed', mode === 'order'); }
$('m-diy').onclick = () => { if (mode === 'diy') { if (stage.cup) prompt(); return; } mode = 'diy'; order = null; modeButtons(); if (stage.cup) { dots(); spec = L.specOf(stage.mix); light(spec ? L.tokensOf(spec) : []); gauge(); buttons(); prompt(); } else fresh(); };
$('m-order').onclick = () => openMenu();

// ------------------------------------------------------------------ menu board
let pickSpec = L.POPULAR[4];
function showPick(s, from) {
  pickSpec = L.tidy(s); $('pick-name').textContent = L.nameText(pickSpec); $('pick-what').textContent = L.describe(pickSpec); for (const b of $('board').children) b.setAttribute('aria-pressed', L.sameSpec(b.spec, pickSpec));
  for (const b of $('build').querySelectorAll('button')) { const [k, v] = b.dataset.k.split(':'); b.setAttribute('aria-pressed', v === 'on' ? !!pickSpec[k] : pickSpec[k] === v); if (b.dataset.k === 'sweet:kosong') b.disabled = pickSpec.milk === 'milk'; if (b.dataset.k === 'body:dilo') b.disabled = pickSpec.base === 'milo'; } if (from !== 'typed') $('typed').value = '';
}
function buildMenu() {
  $('board').replaceChildren(...L.POPULAR.map((s) => { const t = L.tokensOf(s), b = el('button', { type: 'button' }, el('b', { textContent: L.nameText(s), className: { teh: 't', yuanyang: 'y', milo: 'm', neslo: 'm' }[s.base] || '' }), el('em', { textContent: L.describe(s).replace(/\.$/, '') }), el('i', { textContent: t.map((x) => L.TOKENS[x].zh).join(' '), lang: 'zh' })); b.spec = s; b.onclick = () => { showPick(s); sound.tap(); }; return b; }));
  $('build-h').textContent = `Or build any of ${L.nameCount().toLocaleString('en-SG')} names`;
  const T = L.TOKENS, word = (id) => [id, T[id].en, T[id].mean], rows = [['base', 'Drink', ['kopi', 'teh', 'yuanyang', 'milo', 'neslo'].map(word)], ['milk', 'Milk', [['milk', 'Just the name', 'condensed milk'], word('o'), word('c')]], ['sweet', 'Sugar', [word('kosong'), word('siewdai'), ['normal', 'Say nothing', 'normal sweet'], word('gahdai')]], ['body', 'Strength', [word('po'), ['normal', 'Say nothing', 'normal strength'], word('gau'), word('dilo')]], ['', 'Extras', ['peng', 'dino', 'tapau', 'tarik', 'halia', 'guyou'].map(word)]];
  $('build').replaceChildren(...rows.map(([k, head, os]) => el('div', { role: 'group', ariaLabel: head }, el('span', { textContent: head }), el('p', {}, ...os.map(([v, t, e]) => { const b = el('button', { type: 'button' }, el('b', { textContent: t }), el('small', { textContent: e })); b.dataset.k = k ? `${k}:${v}` : `${v}:on`;
    b.onclick = () => { const s = { ...pickSpec }; if (k) s[k] = v; else s[v] = !s[v]; if (k === 'milk' && v === 'milk' && s.sweet === 'kosong') s.sweet = 'siewdai'; if (k === 'base' && !['milo', 'neslo'].includes(v)) s.dino = false; if (v === 'dino' && s.dino && !['milo', 'neslo'].includes(s.base)) s.base = 'milo'; if (v === 'peng' && !s.peng) s.dino = false; if (v === 'dino' && !s.dino) s.peng = false; showPick(s); sound.tap(); }; return b; })))));
}
/** Open a sheet with the reader at its title, not on the Close button. */
function show(id) { const d = $(id); if (!d.open) d.showModal(); d.querySelector('h2').focus({ preventScroll: true }); d.scrollTop = 0; }
function openMenu() { showPick(pickSpec); show('menu'); }
$('typed').oninput = (e) => { const { spec: s, unknown } = L.parse(e.target.value); if (s) { showPick(s, 'typed'); if (unknown.length) $('pick-what').textContent = `Uncle doesn’t know “${unknown[0]}”, but heard the rest.`; } else if (e.target.value.trim()) $('pick-what').textContent = 'Start with kopi (coffee), teh (tea) or Milo.'; };
$('typed').onkeydown = (e) => { if (e.key === 'Enter' && L.parse(e.target.value).spec) { e.preventDefault(); go(); } };
const go = () => { $('menu').close(); startOrder(pickSpec); }; $('pick-go').onclick = go; $('pick-any').onclick = () => { let s; do s = L.randomSpec(); while (L.sameSpec(s, pickSpec)); $('typed').value = ''; showPick(s); go(); };
$('menu').addEventListener('close', () => modeButtons());

// ------------------------------------------------------------------ serve, sign, share
let served = null;
const base = () => { const m = document.querySelector('meta[name=kopio-url]').content; return framed && m ? m : m && location.protocol === 'file:' ? m : location.href.split('#')[0].replace(/index\.html$/, ''); };
const link = () => `${base()}#${L.encodeLink(served.spec, served.by, served.sides)}`;
function serve() {
  if (serving || !spec) return; serving = true; queue = []; stage.served = true; if (stage.tool) stage.release(); sound.bell(); say('Order up!'); buttons();
  const s = L.specOf(stage.mix), o = mode === 'order' ? order : null, sides = stage.sides.map((x) => x.id);
  setTimeout(() => { const live = stage.snapshot(); stage.takeAway(() => { clearCounter(); openCard({ spec: s, mix: live.mix, live, sides, order: o }); }); }, calm ? 40 : 420);
}
/** Everything back on the shelf, sign off, ready for the next cup. */
function clearCounter() { wasOrder = mode === 'order'; mode = 'diy'; order = null; serving = false; modeButtons(); fresh(); say('Served! The counter is clear. Take a cup for the next one.'); }
const story = (t) => `${L.TOKENS[t].gloss} ${L.TOKENS[t].more || ''}`.trim();
async function openCard({ spec: s, mix, live = null, sides = [], order: o = null, friend = null }) {
  sound.hush();
  served = { spec: s, mix, live, sides, by: friend === null ? store.get('by', '') : friend }; const mine = friend === null, name = L.nameText(s); $('card-mine').hidden = !mine; $('card-theirs').hidden = mine; $('taste').hidden = !mine; $('card-h').textContent = name; $('card-what').textContent = L.describe(s); $('by').value = served.by;
  $('card-k').textContent = mine ? (o ? (o.slips === 0 && o.spills === 0 ? 'Not one mistake. Uncle is offering you a job.' : o.slips <= 2 ? 'Can. Customer is happy.' : 'A few wrong turns, but the drink is right.') : 'Uncle says you’ve made a') : friend ? `${friend} made you a` : 'A friend made you a';
  $('card-words').replaceChildren(...L.tokensOf(s).map((t) => { const dt = el('dt', { textContent: L.TOKENS[t].en }); dt.style.color = INKS[t]; return el('div', {}, dt, el('dd', { textContent: story(t) })); }));
  if (mine) { const made = new Set(store.get('made', [])); made.add(L.slugOf(s)); store.set('made', [...made]); $('tally').textContent = made.size === 1 ? `First one done. Only ${(L.nameCount() - 1).toLocaleString('en-SG')} names to go.` : `That’s ${made.size} different names so far, out of ${L.nameCount().toLocaleString('en-SG')}.`; }
  $('holdsave').hidden = true; $('copy').textContent = 'Copy link'; links(); $('poster').removeAttribute('src'); $('poster').parentElement.classList.add('wait'); show('card'); await art.ready; await paint(); if (!art.complete) { const now = served; await art.whole; if (served === now) await paint(); }   // on a slow line the ice or the straw may still be on its way
}
let paintId = 0;
async function paint() { const id = ++paintId, cv = await drawCard({ art, spec: served.spec, mix: served.mix, live: served.live, by: served.by, sides: served.sides }); if (id !== paintId) return; try { served.blob = await toBlob(cv); if (served.url) URL.revokeObjectURL(served.url); served.url = URL.createObjectURL(served.blob); $('poster').src = served.url; } catch { $('poster').src = cv.toDataURL?.() || ''; } $('poster').alt = `Poster of a ${L.nameText(served.spec)}`; $('poster').parentElement.classList.remove('wait'); }
const foodText = (f) => f.map((x) => ({ toast: 'kaya toast', eggs: 'soft-boiled eggs' })[x]).join(' and '), lower = (t) => t.charAt(0).toLowerCase() + t.slice(1).replace(/\.$/, '');
const pitch = () => `I made you a ${L.nameText(served.spec)} (${lower(L.describe(served.spec))})${served.sides.length ? ` with ${foodText(served.sides)}` : ''}. Come and drink it:`;
function links() { const u = link(); $('wa').href = `https://wa.me/?text=${encodeURIComponent(pitch() + ' ' + u)}`; $('tg').href = `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(pitch())}`; $('share').hidden = framed || !navigator.share; $('copy').className = $('share').hidden ? 'go' : 'alt'; }
let byT; $('by').oninput = (e) => { served.by = e.target.value.trim().slice(0, 24); store.set('by', served.by); links(); $('copy').textContent = 'Copy link'; clearTimeout(byT); byT = setTimeout(paint, 350); };
async function copy() { const u = link(); try { await navigator.clipboard.writeText(u); $('copy').textContent = 'Copied'; } catch { const t = el('textarea', { value: u }); $('card').append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); $('copy').textContent = ok ? 'Copied' : 'Copy failed'; } setTimeout(() => ($('copy').textContent = 'Copy link'), 2200); }
$('copy').onclick = copy; $('share').onclick = async () => { try { await navigator.share({ title: L.nameText(served.spec), text: pitch(), url: link() }); } catch (e) { if (e.name !== 'AbortError') copy(); } };
$('save').onclick = async () => {
  if (!served.blob) return; const file = `${L.slugOf(served.spec)}.png`;
  if (framed) { try { const d = await Promise.race([window.claude?.use?.('downloads'), new Promise((r) => setTimeout(r, 1500, null))]); if (d) { await d.save({ filename: file, data: served.blob }); return; } } catch {} $('holdsave').hidden = false; $('holdsave').scrollIntoView({ block: 'nearest' }); return; }
  const f = new File([served.blob], file, { type: 'image/png' }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = el('a', { href: served.url, download: file }); document.body.append(a); a.click(); a.remove();
};
const unhash = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch {} };
let next = null; const after = (f) => { next = f; if ($('card').open) $('card').close(); else { next = null; f(); } };
$('another').onclick = () => after(() => { if (wasOrder) openMenu(); }); $('taste').onclick = () => after(() => enterTable({ spec: served.spec, mix: served.mix, food: served.sides, by: null }));
$('make-this').onclick = () => { const s = served.spec; after(() => { leaveTable(); startOrder(s); }); }; $('make-own').onclick = () => after(() => { leaveTable(); mode = 'diy'; order = null; modeButtons(); fresh(); });
$('card').addEventListener('close', () => { if (!table) unhash(); const f = next; next = null; f?.(); });

// ------------------------------------------------------------------ the customer's table: drink it, eat it
/** The few pictures a set table needs, so a friend on a slow phone can drink while the stall's tools are still on their way. */
function tablePictures(m, food) { const V = VESSELS[m.vessel], bag = m.vessel === 'bag', iced = m.ice > 2; return [...V.body, V.shade, V.shadow, m.vessel + '_full', bag && 'bag_tied', (bag || iced) && 'straw', iced && 'ice', m.dust > 0 && 'mound', m.butter > 0 && 'butterpat', m.ginger > 0 && 'gingerbits', ...food, food.length && 'sh_plate'].filter(Boolean); }
const fill = (m) => ({ ...L.blankMix(), ...m });
function enterTable({ spec: s, mix = null, food = [], by = '' }) {
  for (const d of ['menu', 'help', 'card']) if ($(d).open) $(d).close(); const mine = by === null, name = L.nameText(s), who = by || 'A friend'; mode = 'diy'; order = null; queue = []; modeButtons(); $('stall').classList.add('table'); $('ghost').hidden = true;
  mix = fill(mix || L.mixFor(s)); table = { spec: s, mix, food, by, mine, name, hello: `${mine ? `Your ${name}.` : `${who} made you a ${name}.`} Hold the cup to drink.${food.length ? ` Tap the ${food.length > 1 ? 'food' : food[0]} to eat.` : ''}`, low: 1 };
  $('t-drink').hidden = false; $('t-drink').disabled = false; $('t-toast').hidden = !food.includes('toast'); $('t-eggs').hidden = !food.includes('eggs'); for (const f of food) $('t-' + f).disabled = false; $('tray').classList.remove('done'); $('t-make').textContent = mine ? 'Make another' : by ? `Make one back for ${by}` : 'Make one back'; $('t-own').hidden = mine; $('tray').hidden = false;
  light(L.tokensOf(s)); dots(); layout(); stage.setTable(mix, food); music.go('table'); gauge(); buttons(); say(started ? table.hello : `${table.hello.split('. ')[0]}. Pouring…`); idle = 0;
}
function leaveTable() { if (!table) return; table = null; letTools(); music.go('stall'); $('stall').classList.remove('table'); $('tray').hidden = true; stage.reset(); unhash(); layout(); }
function drank(left) { if (!table) return; idle = 0; const iced = stage.mix.ice > 2; if (left > 0) { for (const [at, t] of [[0.72, iced ? 'Cold! Just what this weather needs.' : 'Careful, still hot.'], [0.38, 'Shiok! That means really, really good.']]) if (left < at && table.low >= at) { table.low = at - 0.001; say(t); } return; } $('t-drink').disabled = true; navigator.vibrate?.(12); if (!stage.finished) say(iced ? 'All gone. Only the ice is left. Now the food.' : 'Not one drop left. Now the food.'); }
function ate(id, left) { idle = 0; navigator.vibrate?.(8); if (!left) $('t-' + id).disabled = true; if (stage.finished) return; const lines = id === 'toast' ? { 4: 'Crunch! The green jam is kaya: coconut, egg and pandan.', 3: 'Cold butter, hot toast. Best.', 1: 'One more bite.', 0: 'Toast finished. Crumbs don’t count.' } : { 3: 'Soft-boiled, with dark soy sauce and white pepper.', 2: 'Some people drink it straight from the dish.', 0: 'Eggs finished.' }; if (lines[left]) say(lines[left]); }
function finished() { if (!table) return; $('tray').classList.add('done'); sound.good(); say(table.mine ? 'All gone. Shiok! Another one?' : `All gone. Shiok! Now make one back${table.by ? ` for ${table.by}` : ''}?`); layout(); }
{ const d = $('t-drink'), on = (e) => { if (e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; if (e.repeat) return; e.preventDefault(); sound.wake(); stage.startSip(); }, off = () => stage.endSip(); d.addEventListener('pointerdown', (e) => { try { d.setPointerCapture(e.pointerId); } catch {} on(e); }); for (const t of ['pointerup', 'pointercancel', 'keyup', 'blur']) d.addEventListener(t, off); d.addEventListener('keydown', on); d.addEventListener('contextmenu', (e) => e.preventDefault()); d.addEventListener('click', (e) => { if (!e.detail && !stage.sip) { on(e); setTimeout(off, 60); } }); }   // the click is for screen readers, which can't hold
for (const f of L.FOODS) $('t-' + f).onclick = () => { sound.wake(); stage.bite(f); };
$('t-make').onclick = () => { const t = table; leaveTable(); if (t.mine) { fresh(); if (wasOrder) openMenu(); } else startOrder(t.spec); }; $('t-own').onclick = () => { leaveTable(); fresh(); }; $('t-info').onclick = () => { if (table) openCard({ spec: table.spec, mix: fill(L.mixFor(table.spec)), sides: table.food, friend: table.mine ? '' : table.by }); };
function fromLink() { const d = L.decodeLink(location.hash); if (!d) return false; enterTable(d); return true; }
addEventListener('hashchange', fromLink);

// ------------------------------------------------------------------ shelves
function buildShelves() {
  const size = (n) => { const m = art.meta[n]; return m ? [m.w / m.ppu, m.h / m.ppu] : [10, 10]; };
  $('tabs').replaceChildren(...GROUPS.map((g) => { const b = el('button', { textContent: g.tab }); b.dataset.g = g.id; b.onclick = () => toGroup(g.id); return b; }));
  $('rack').replaceChildren(...GROUPS.map((g) => {
    const sec = el('section', { className: 'group', ariaLabel: g.tab }); sec.dataset.g = g.id; let sum = 0, tall = 0;
    for (const [id, name] of g.items) {
      const [w, h] = size('s_' + id), keep = KEEP.includes(id), a = el('img', { className: 'a', loading: table ? 'lazy' : 'eager', src: `assets/s_${id}.webp`, alt: '', draggable: false }), pic = el('span', { className: 'pic' }, a); let b = null; a.style.cssText = `--w:${w.toFixed(2)};--h:${h.toFixed(2)}`; a.width = Math.round(w * 10); a.height = Math.round(h * 10);
      if (keep) { b = el('img', { className: 'b', loading: table ? 'lazy' : 'eager', src: `assets/s_${id}_x.webp`, alt: '', draggable: false }); const [w2, h2] = size(`s_${id}_x`), m = art.meta['s_' + id], x = art.meta[`s_${id}_x`], low = (q) => (q.h - q.oy) / q.ppu; b.style.cssText = `--w:${w2.toFixed(3)};--h:${h2.toFixed(3)};--k:var(--kk, 1px);--dx:${(m.ox / m.ppu - x.ox / x.ppu).toFixed(3)};--dy:${(low(m) - low(x)).toFixed(3)}`; pic.append(b); }
      const btn = el('button', { className: 'item' + (keep ? ' keep' : '') }, pic, el('span', { className: 'tag', textContent: name })); btn.dataset.id = id; btn.setAttribute('aria-label', `${name}. Drag to use, or press to do one measure.`); items[id] = { btn, a, b, group: g.id }; sec.append(btn); sum += w + 1.4; tall = Math.max(tall, h);
    } requestAnimationFrame(() => sec.style.setProperty('--x', sec.offsetLeft + 'px')); sec.style.setProperty('--sum', sum.toFixed(1)); sec.style.setProperty('--tallest', tall.toFixed(1)); return sec;
  }));
  $('rack').addEventListener('scroll', markTab, { passive: true }); markTab(); matchVariants();
}
/** What stays behind is drawn at the same scale and in the same spot as before, so nothing on the shelf moves when you take something. */
function matchVariants() { for (const [id, i] of Object.entries(items)) if (i.b) { const m = art.meta['s_' + id], w = i.a.getBoundingClientRect().width; if (m && w) i.b.style.setProperty('--kk', w / (m.w / m.ppu) + 'px'); } }
function toGroup(id) { const g = $('rack').querySelector(`[data-g=${id}]`); if (g && !wide.matches) $('rack').scrollTo({ left: g.offsetLeft - 4, behavior: calm ? 'auto' : 'smooth' }); }
function markTab() { const r = $('rack'), mid = r.scrollLeft + 60, end = r.scrollLeft + r.clientWidth > r.scrollWidth - 4; let cur = GROUPS[0].id; for (const g of r.children) if (g.offsetLeft <= mid) cur = g.dataset.g; if (end) cur = GROUPS.at(-1).id; for (const b of $('tabs').children) b.setAttribute('aria-current', b.dataset.g === cur); }

// ------------------------------------------------------------------ hands
let mute = false;
$('rack').addEventListener('pointerdown', (e) => { const b = e.target.closest('.item'); if (!b || e.button > 0 || drag) return; sound.wake(); drag = { id: b.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, touch: e.pointerType !== 'mouse', el: b, on: false }; });
$('stage').addEventListener('pointerdown', (e) => { if (e.target.closest('button') || drag) return; sound.wake(); stopScript(); const w = stage.pick(e.clientX, e.clientY); if (!w || (table && !started)) return; e.preventDefault(); stage.grabStage(w, e.clientX, e.clientY); if (table) { table.held = true; $('ghost').hidden = true; } drag = { stage: w, x: e.clientX, y: e.clientY, pid: e.pointerId, on: true, moved: false }; try { $('stage').setPointerCapture(e.pointerId); } catch {} });
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pid) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (drag.stage) { if (Math.hypot(dx, dy) > 6) drag.moved = true; stage.move(e.clientX, e.clientY); return; }
  if (!drag.on) { const free = wide.matches || !drag.touch; if (free ? Math.hypot(dx, dy) < 6 : !(dy < -7 && Math.abs(dy) > Math.abs(dx) * 0.55)) return; if (drag.el.classList.contains('gone')) return; stopScript(); const s = slot(drag.id); if (!s) return; drag.on = true; mute = true; stage.grab(drag.id, s, e.clientX, e.clientY, drag.touch); try { drag.el.setPointerCapture(e.pointerId); } catch {} if (!dragged) { dragged = true; store.set('dragged', true); } $('ghost').hidden = true; document.body.style.cursor = 'grabbing'; }
  stage.move(e.clientX, e.clientY);
});
const drop = (e) => { sound.wake(); if (!drag || e.pointerId !== drag.pid) return; const d = drag; drag = null; document.body.style.cursor = ''; if (d.on) { const st = mode === 'order' && order ? order.steps[order.i] : null; if (st?.pour && st.tools.includes(d.id) && !st.done(stage.mix) && stage.mix[st.key] > 0.02) setTimeout(() => { if (order?.steps[order.i] === st && !st.done(stage.mix) && !stage.tool) say('A bit more. Up to the line.'); }, 500); stage.release(); } if (d.stage && !d.moved && e.type === 'pointerup' && (d.stage === 'sock' || d.stage === 'string')) stage.auto(d.stage); if (d.on && !d.stage) setTimeout(() => (mute = false), 60); idle = 0; };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', () => { if (drag?.on) stage.release(); drag = null; });
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.stall')) e.preventDefault(); });
$('rack').addEventListener('click', (e) => { const b = e.target.closest('.item'); if (!b || mute) return; sound.wake(); use(b.dataset.id); });
function use(id) { if (table) return; $('ghost').hidden = true; if (stage.brew && !['cup', 'mug', 'tall', 'bag', 'toast', 'eggs'].includes(id)) { if (id === stage.brew.kind) stage.auto('sock'); else say('Brew first. Pull the sock up and down.', 'no'); return; } if (stage.script || stage.tool || items[id]?.btn.classList.contains('gone')) { if (queue.length < 4) queue.push(id); return; } stage.auto(id, slot(id)); idle = 0; }
function stopScript() { if (stage.script) { stage.script = null; if (stage.brew) stage.brew.grab = null; if (stage.tool || stage.pull) stage.release(); } queue = []; }
addEventListener('visibilitychange', () => { if (document.hidden) stage.endSip(); sound.sleep(document.hidden); music.sync(); }); $('main').onclick = () => { sound.wake(); if (stage.brew) { if (!stage.script) stage.auto('sock'); return; } const t = $('main').textContent; if (t === 'Tie the bag') stage.auto('string'); else if (t === 'Serve') serve(); };
$('again').onclick = () => { sound.wake(); sound.lift(); fresh(); }; $('hint').onclick = () => hint();
// The note turns the music off or on; the speaker silences everything.
function switches() { for (const [id, what, on] of [['b-music', 'Music', music.playing], ['b-sound', 'Sound', sound.on]]) { $(id).setAttribute('aria-pressed', on); $(id).title = `${what} is ${on ? 'on' : 'off'}. Press to turn it ${on ? 'off' : 'on'}.`; } }
$('b-sound').onclick = () => { sound.toggle(); sound.wake(); music.sync(); switches(); setTimeout(() => sound.ting(0.8, 'cup'), 60); }; $('b-music').onclick = () => { music.toggle(); switches(); }; switches();
music.onstart = () => { if (store.get('heard', false)) return; store.set('heard', true); $('b-music').classList.add('hey'); setTimeout(() => $('b-music').classList.remove('hey'), 3000); };   // the first time it plays, show where to stop it
$('b-help').onclick = () => show('help'); $('words').replaceChildren(...Object.values(L.TOKENS).map((t) => el('div', {}, el('dt', {}, t.en, el('i', { textContent: t.zh, lang: 'zh' })), el('dd', { textContent: `${t.gloss} ${t.more || ''}`.trim() }))));
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag) { stage.release(); drag = null; } });

// ------------------------------------------------------------------ layout and loop
/** How tall the slip gets with these words on it: long names of friends can need a third line. */
function slipFor(text) { const p = $('say'), cs = getComputedStyle(p), box = getComputedStyle(p.parentElement), W = p.parentElement.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight); let n = 1, x = 0; pen.font = `${cs.fontWeight} ${cs.fontSize} Rubik`; const gap = pen.measureText(' ').width; for (const t of text.split(' ')) { const w = pen.measureText(t).width; if (x && x + gap + w > W) { n++; x = w; } else x += (x ? gap : 0) + w; } return parseFloat(box.paddingTop) + Math.max(2, n) * (parseFloat(cs.lineHeight) || 22) + 8; }
let room = null; const SLIP = 58, TALL = 14.6;   // a two-line slip in px; the height of a tall glass or a bag in cm, seen from here
function layout() {
  const inSlip = wide.matches || sideways.matches; if (inSlip !== !!$('hint').closest('.chitbar')) (inSlip ? $('chitbar') : $('again').parentElement).append($('hint'));   // Hint: in the slip where there's room, else beside the counter
  const root = document.documentElement.style, w = wide.matches, side = sideways.matches, flat = w || side; root.setProperty('--deck', (flat ? 0 : (table ? $('tray') : document.querySelector('.deck')).offsetHeight) + 'px'); fit(); signH = 0;
  const r = $('stage').getBoundingClientRect(), mid = r.left + r.width / 2, sign = side ? 0 : w ? (innerHeight < 780 ? 176 : 204) : innerWidth > 640 ? 200 : innerHeight < 640 ? 124 : 148;   // room kept for the sign and the slip, so the counter doesn't move for every new word
  room = { w, r, mid, side, cx: mid + (w ? 0 : Math.min(16, r.width / 24)), two: side ? 4 : innerHeight < 640 ? 108 : 122 };
  if (table) { // a clean table: the drink at the back, plates in front of it (phone) or either side (computer)
    const n = table.food.length, m = table.mix, V = VESSELS[m.vessel], tall = m.vessel === 'bag' ? 19.6 : V.tall * 0.866 + V.rim.r * 0.5 + (m.ice > 2 ? 3.4 : 0.6); room.up = flat ? 5.8 : n ? 9.8 : 5.6; room.close = Math.max(9, Math.min(flat ? 30 : 23, r.width / (flat ? (n ? 50 : 26) : 21), (r.height - (side ? 0 : signEnd() + slipFor(table.hello))) / (tall + room.up))); if (!flat) room.cx = mid + 0.6 * room.close;
    stage.foodAt = (id, k) => { const S = stage.S, left = id === 'toast' ? -1 : 1; return flat ? { x: room.cx + left * 15.6 * S, y: r.bottom - (room.up - 1.6) * S, s: S * 0.98 } : { x: k > 1 ? mid + left * Math.min(r.width * 0.245, 7 * S) : mid, y: r.bottom - 3.7 * S, s: k > 1 ? Math.min(S * 0.78, r.width / 33) : S * 0.9 }; };
  } else { room.up = w ? 5.6 : 4.15; room.close = Math.max(10.5, Math.min(w ? 25 : 27, r.width / (w ? 23 : 24.5), (r.height - sign) / (w ? 19.5 : 19))); }
  root.setProperty('--sw', r.width + 'px'); root.setProperty('--deep', table ? (flat ? 13 : table.food.length ? 15.6 : 11) : w ? 12.6 : 9.4); scaleTo(ease()); if (!table) { matchVariants(); markTab(); }
}
/** The scale things should be at now. On a phone the view eases back a little while something tall is out, so it never covers the words. */
function ease() { const q = room, tall = !table && !q.w && /^(tall|bag)$/.test(stage.cup?.type || stage.tool?.id || ''); return tall ? Math.max(9.4, Math.min(q.close, (q.r.height - Math.max(q.two, q.side ? 0 : signEnd()) - SLIP - (order && !q.side ? 10 : 0)) / (TALL + q.up))) : q.close; }
function scaleTo(S) { const q = room, r = q.r; document.documentElement.style.setProperty('--S', S.toFixed(2) + 'px'); stage.range = Math.max(2 * S, r.width / 2 - 8.5 * S); stage.layout({ W: innerWidth, H: innerHeight, dpr: Math.min(2, devicePixelRatio || 1), S, cx: q.cx, baseY: r.bottom - q.up * S }); gauge(); }
let raf; const relayout = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); }; new ResizeObserver(relayout).observe($('stage')); addEventListener('resize', relayout); wide.addEventListener('change', relayout); sideways.addEventListener('change', relayout); document.fonts?.ready.then(relayout);
function ghost() { // show a hand dragging the first thing you need
  const g = $('ghost'); if (calm || document.querySelector('dialog[open]')) { g.hidden = true; return; }
  if (table) { if (stage.table?.dry || stage.sip) return; const at = `translate(${stage.cup.x + 1.2 * stage.S}px, ${stage.baseY - 3 * stage.S}px)`; g.hidden = false; g.animate([{ transform: at + ' scale(1.25)', opacity: 0 }, { transform: at + ' scale(1.25)', opacity: 1, offset: 0.25 }, { transform: at + ' scale(.92)', opacity: 1, offset: 0.42 }, { transform: at + ' scale(.92)', opacity: 1, offset: 0.8 }, { transform: at + ' scale(1.1)', opacity: 0 }], { duration: 1900, easing: 'ease-in-out' }).onfinish = () => (g.hidden = true); return; }
  if (dragged) { g.hidden = true; return; } let a, b; if (stage.brew) { const p = stage.brewXY(); a = { x: p.x + 6 * stage.BS, y: p.y - 12 * stage.BS }; b = { x: a.x, y: a.y - 5 * stage.BS }; stage.brew.demo = 1; } else if (!stage.cup) { const r = items.cup.a.getBoundingClientRect(); if (r.right < 20 || r.left > innerWidth) return; a = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; b = { x: stage.cx, y: stage.baseY - 4 * stage.S }; } else { g.hidden = true; return; }
  g.hidden = false; const at = (p) => `translate(${p.x - 14}px, ${p.y - 4}px)`; g.animate(stage.brew ? [{ transform: at(a), opacity: 0 }, { transform: at(a), opacity: 1, offset: 0.15 }, { transform: at(b), opacity: 1, offset: 0.5 }, { transform: at(a), opacity: 1, offset: 0.85 }, { transform: at(a), opacity: 0 }] : [{ transform: at(a), opacity: 0 }, { transform: at(a), opacity: 1, offset: 0.2 }, { transform: at(b), opacity: 1, offset: 0.8 }, { transform: at(b), opacity: 0 }], { duration: 1900, easing: 'ease-in-out' }).onfinish = () => (g.hidden = true);
}
function tick(dt) {
  if (dt > 0.024) { stage.update(dt / 2); stage.update(dt / 2); } else stage.update(dt); advance(); idle += dt; if (room) { const to = ease(), d = to - stage.S; if (Math.abs(d) > 0.02) scaleTo(calm || Math.abs(d) < 0.06 ? to : stage.S + d * Math.min(1, dt * 8)); } if (sayT > 0 && (sayT -= dt) <= 0) { sayT = 0; prompt(); }
  if (queue.length && !stage.script && !stage.tool && !drag && !stage.parcels.length) { const id = queue[0]; if (!items[id].btn.classList.contains('gone')) { queue.shift(); use(id); } }
}
function frame(now) {
  requestAnimationFrame(frame); if (now - last < 11) return; const raw = (now - last) / 1000 || 0.016, dt = Math.min(0.045, raw); last = now; if (document.hidden || !started || frame.held) return;
  if (raw < 0.2) { pace = pace * 0.97 + raw * 0.03; stage.slow = pace > (stage.slow ? 0.019 : 0.024); } const open = document.querySelector('dialog[open]'); if (!open) { tick(dt); stage.render(); }
  if (!open && idle > 2.2 && (table ? !table.held : !dragged && (stage.brew || !stage.cup)) && !stage.busy() && !drag) { idle = -2.4; ghost(); } if (mode === 'diy' && !table && !open && idle > 5 && spec && !chatter.food && !stage.sides.length && !stage.busy() && !drag && !$('main').hidden && $('main').textContent === 'Serve') { chatter.food = 1; say('Looks good! Add toast or eggs if you like, or press Serve.'); }
  if (mode === 'order' && order && idle > 9 && !stage.brew) { $('hint').classList.add('nudge'); idle = 0; }
}
(async () => {
  light([]); buildMenu(); try { art.meta = await (await fetch('assets/sprites.json')).json(); } catch { say('Couldn’t open the stall. Check your connection and reload.', 'no'); return; }
  const linked = fromLink(); buildShelves(); if (!linked) layout();   // a friend's drink is announced at once; the picture follows
  const busy = (p) => { if (!started) say(table ? `${table.hello.split('. ')[0]}. Pouring… ${Math.round(p * 100)}%` : `Setting up the stall… ${Math.round(p * 100)}%`); };
  (linked ? art.load(busy, tablePictures(table.mix, table.food), table.food.flatMap((f) => Array.from({ length: BITES[f] }, (_, i) => f + (i + 1))), Promise.race([toolsNeeded, art.ready.then(() => music.prepare('table'))])) : art.load(busy)).catch(() => {}); if (!linked) art.whole.then(() => music.prepare('stall'));   // a friend gets the music before the stall's tools
  await art.ready; started = true; if (table) say(table.hello); else fresh(); layout(); for (const i of $('rack').querySelectorAll('img')) i.loading = 'eager';
})();
requestAnimationFrame(frame);
window.kopio = { light, signEnd, stage, music, L, get order() { return order; }, get spec() { return spec; }, use, startOrder, slot, items, tick, hold(on) { frame.held = on; }, serve, link, say, enterTable, get ready() { return started; }, get table() { return table; } };   // handy for tests and the curious
