// Puts it together: shelves, the lit sign, DIY talk, orders with clues, serving and sharing.
import * as L from './lingo.js';
import { PACKS, W, speak, start } from './speak.js';
import { Art } from './art.js';
import { BITES, Stage, VESSELS } from './stage.js';
import { Sound } from './sound.js';
import { Music } from './music.js';
import { drawCard, toBlob, INKS } from './card.js';
import { concentrations, tint, css } from './liquid.js';

const $ = (id) => document.getElementById(id), el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('kopio.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('kopio.' + k, JSON.stringify(v)); } catch {} } };
const framed = (() => { try { return window.self !== window.top; } catch { return true; } })(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 900px) and (min-height: 520px)'), sideways = matchMedia('(max-height: 519px) and (orientation: landscape)');

const GROUPS = [['cups', L.CUPS], ['milk', ['condensed', 'evap', 'sugar']], ['pots', ['kopi', 'teh', 'milo', 'water']], ['extra', ['ice', 'butter', 'ginger']], ['finish', ['spoon', 'jug', 'towel']], ['sides', ['toast', 'eggs']]];
const KEEP = ['condensed', 'sugar', 'milo', 'ice', 'spoon', 'butter', 'ginger', 'towel'];   // what held it stays on the shelf when you take it: the tin, the bowl, the plate, the rail

const art = new Art(), sound = new Sound(), music = new Music(sound), items = {};
let letTools; const toolsNeeded = new Promise((r) => { letTools = r; });   // a friend's music goes ahead of the stall's tools, unless they are needed now
let mode = 'diy', order = null, table = null, wasOrder = false, spec = null, shown = [], queue = [], drag = null, idle = 0, dragged = store.get('dragged', false), started = false, serving = false, last = 0, pace = 0.016;

// ------------------------------------------------------------------ the stage and what it reports back
const stage = new Stage({ canvas: $('hand'), art, sound, hooks: {
  gate(id) {
    const m = stage.mix;
    if (mode === 'order' && order) return L.slip(order.spec, id, m, order.steps[order.i], W);
    if (m.tied && !['toast', 'eggs', 'towel', ...L.CUPS].includes(id)) return W.say.isTied;
    if (id === 'string' && !L.specOf(m)) return W.say.drinkFirst;
    if (id === 'spoon' && L.volume(m) < 0.04) return W.no.nothingYet;
    if (id === 'milo' && m.dust > 1.6) return W.say.permit;
    if (id === 'jug' && L.volume(m) < 0.3) return W.say.pullLater;
    return null;
  },
  limit(id, auto) { if (mode !== 'order' || !order) return null; const s = order.steps[order.i]; return s.pour && s.tools.includes(id) ? { key: s.top ? 'total' : s.key, max: auto ? s.aim : s.hi } : null; },
  enough() { sound.slip(); say(order?.steps[order.i]?.top ? W.say.stopFull : W.say.stop, 'no'); },
  change: (m, what) => changed(m, what), slip(msg, id) { say(msg, 'no'); sound.slip(); navigator.vibrate?.(18); if (order && mode === 'order') { order.slips++; order.miss++; if (order.miss >= 2) hint(true); } },
  noCup() { say(W.say.needCup, 'no'); sound.slip(); navigator.vibrate?.(18); glow(L.CUPS); },
  dip(n) { say(W.say.dips[Math.min(3, n)]); navigator.vibrate?.(12); idle = 0; },
  brewed() { store.set('brewed', true); if (!stage.cup) prompt(); buttons(); }, placed(t) { navigator.vibrate?.(10); idle = 0; if (mode !== 'order') say(W.say.placed[t]); buttons(); },
  noRoom: (id) => mode !== 'order' && ['kopi', 'teh', 'water', 'evap', 'condensed', 'milo', 'ice'].includes(id) && !(id === 'milo' && stage.mix.ice >= 3),   // dry powder sits on top of the ice
  /** A full cup says so every time you try, not just once. fresh: a new try. refused: nothing went in or over (you tapped, and the pot shook its head). */
  full(what, fresh, refused) {
    if (fresh) {
      const n = chatter.over = (chatter.over || 0) + 1, thing = W.say.things[what] || W.say.things.more, sinks = ['condensed', 'milo', 'ice'].includes(what);
      chatter.full = refused ? W.say.noRoom(thing, n > 1) : n === 1 ? W.say.full : sinks ? W.say.pushed(thing) : n % 2 ? W.say.stillFull : W.say.noRoom(thing, true); sound.slip(); navigator.vibrate?.(18);
    }
    say(chatter.full, 'no'); idle = 0;
  }, home(id) { const i = items[id]; if (i) i.btn.classList.remove('gone'); }, away(id) { const i = items[id]; if (i) i.btn.classList.add('gone'); },
  slot, pulled(n, high) { if (!high) say(W.say.higher, 'no'); else if (mode !== 'order' || n < 3) say(W.say.pulls[Math.min(3, n)]); },
  dropped(id) { if (mode !== 'order') say(W.say.food[id]); }, drank: (left) => drank(left), ate: (id, left) => ate(id, left), finished: () => finished(),
  spill() { if (order) order.spills++; if (!stage.flooding) say(W.say.spilled, 'no'); },
} });
stage.calm = calm; if (store.get('brewed', false)) stage.brewed = true;

function slot(id) {
  const i = items[id]; if (!i) return null; const lost = () => { const r = i.btn.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 20, s: 6 }; }, r = i.a.getBoundingClientRect(), m = art.meta['s_' + id]; if (!m) return lost(); const box = r.width ? r : i.btn.getBoundingClientRect(), k = box.width / m.w; return { x: box.left + m.ox * k, y: box.top + m.oy * k, s: k * m.ppu };
}

// ------------------------------------------------------------------ talking
let sayT = 0;
function say(text, tone = '') { const p = $('say'); if (p.textContent === text && p.className.startsWith(tone || ' ')) { if (tone === 'no') sayT = 2.6; return; } p.textContent = text; const i = table ? text.indexOf(table.name) : -1; if (i >= 0) p.replaceChildren(text.slice(0, i), el('b', { textContent: table.name }), text.slice(i + table.name.length)); hug(); p.className = tone; void p.offsetWidth; p.classList.add('pop'); sayT = tone === 'no' ? 2.6 : 0; }
/** At a friend's table there is no sign, only the slip, and the paper is no bigger than its words, so it hides as little of the window as it can. */
function hug() { const p = $('say'); p.style.width = ''; if (!table) return; const g = document.createRange(); g.selectNodeContents(p); p.style.width = Math.ceil(g.getBoundingClientRect().width) + 1 + 'px'; }
/** What to do next when nothing else needs saying. */
function prompt() {
  if (mode === 'order' && order) { say(stage.brew ? W.say.orderBrew : order.steps[order.i].clue); return; }
  if (table) { say(stage.finished ? gone() : hello()); return; }
  if (stage.brew) say(stage.brew.dips ? W.say.keepGoing : W.say.firstBrew); else if (!stage.cup) say(W.say.takeCup); else if (spec) say(L.describe(spec, W)); else say(W.say.upToYou);
}
function chatter(m, what, before, after) {
  if (what === 'vessel') return; if (what === 'milo' && !after.length) { const k = Math.round(m.milo); if (k !== chatter.k) { chatter.k = k; if (k) say(W.say.milo[Math.min(4, k)]); } return; } const n = Math.round(m.cond + m.sugar), fresh = ['tarik', 'dino', 'peng', 'guyou', 'halia', 'c', 'neslo', 'tehmilo', 'yymilo', 'milo', 'dilo', 'gau', 'po', 'yuanyang', 'gahdai', 'siewdai', 'kosong', 'o', 'tapau', 'teh', 'kopi'].find((t) => after.includes(t) && !before.includes(t));
  if (what === 'cond' || what === 'sugar') { if (n && n !== chatter.n && Math.abs(m.cond + m.sugar - n) < 0.06) { chatter.n = n; say(W.say.spoons[Math.min(4, n)]); } return; }
  if (what === 'stir') { if (m.mixed >= 1 && chatter.st !== 1) { chatter.st = 1; say(W.say.mixed); } return; } if (what === 'tie') { say(W.say.tied); return; } if (what === 'pull') return;
  if (fresh) { say(W.say.word(L.TOKENS[fresh].en, W.words[fresh])); return; }
  const lost = before.find((t) => ['gau', 'dilo'].includes(t) && !after.includes(t)); if (lost && !after.some((t) => ['gau', 'dilo', 'po'].includes(t))) say(W.say.normalNow);
  else if (before.includes('o') && !after.includes('o') && !after.includes('c')) say(W.say.oDrops);
}

// ------------------------------------------------------------------ the sign
function light(tokens, lit = tokens) {
  const box = $('name'), key = tokens.join(), glow = lit.join(); if (light.key === key + '|' + glow) return; const same = light.toks === key; light.key = key + '|' + glow; light.toks = key; const old = new Set(shown); shown = lit.slice();
  if (!tokens.length) { box.replaceChildren(panel('Kopio', W.idle, '新加坡咖啡', 'var(--red)')); box.setAttribute('aria-label', 'Kopio'); fit(); return; }
  box.setAttribute('aria-label', tokens.map((t) => `${L.TOKENS[t].en}, ${W.words[t].mean}`).join('; ')); if (!same) box.replaceChildren(...tokens.map((t) => { const T = L.TOKENS[t], p = panel(T.en, W.words[t].mean, T.zh, INKS[t]); p.dataset.t = t; return p; })); let fresh = 0;
  for (const p of box.querySelectorAll('.lit')) { const on = lit.includes(p.dataset.t), was = old.has(p.dataset.t); p.classList.toggle('off', !on); if (on && !was) { fresh++; if (!calm) { p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); } } } if (fresh) sound.neon(); if (!same) fit();
}
/** In an order the name is known from the start; each word lights as you earn it. */
const lightOrder = () => light(L.tokensOf(order.spec), L.litBy(order.spec, order.steps, order.i));
const panel = (en, mean, zh, ink) => { const p = el('span', { className: 'lit' }, el('b', { textContent: en }), el('small', {}, el('em', { textContent: mean }), ...(W.second ? [' ', el('i', { textContent: zh, lang: 'zh-Hans' })] : []))); p.style.setProperty('--c', ink); p.words = [en.toUpperCase(), mean, W.second ? zh : '']; return p; };
const pen = document.createElement('canvas').getContext('2d'), wide1 = (font, text) => { pen.font = font; return pen.measureText(text).width; };
/** Biggest lettering that fits, in as few rows as reads well. The English line never goes below a readable size. */
function fit() {
  const box = $('name'), big = wide.matches, max = big ? (innerHeight < 780 ? 36 : 48) : sideways.matches ? 22 : innerHeight < 640 ? 27 : innerWidth > 640 ? 44 : 33, small = `${W.second ? 600 : 900} $px ${W.heavy}`, low = (big ? 14.5 : 12.5) + (W.second ? 0 : 1.5), room = box.parentElement.parentElement.clientWidth - (big ? 18 : 36);
  for (const x of box.querySelectorAll('.br')) x.remove(); const kids = [...box.children]; if (!kids.length) return;
  const width = (k, f, sm, zh) => Math.max(wide1(`${f}px "Bowlby One"`, k.words[0]) * 0.99, wide1(small.replace('$', sm), k.words[1]) + (zh && k.words[2] ? sm * 0.42 + wide1(`900 ${sm * 0.92}px "Kopio Han"`, k.words[2]) * 1.06 : 1)) + f * 0.42 + 5;
  // One or two rows of big letters if at all possible. Very long names give up the Chinese first, then size, then a third row; the English stays.
  for (const [from, to, most, k, zh] of [[max, max * 0.62, 2, 1, 1], [max * 0.62, 17, 2, 0.94, 1], [max * 0.7, 15, 2, 1, 0], [20, 14, 3, 1, 0], [18, 10, 5, 0.94, 0]]) for (let f = Math.round(from); f >= to; f--) { const sm = Math.max(low, f * 0.33) * k, w = kids.map((x) => width(x, f, sm, zh)); for (let rows = 1; rows <= most; rows++) { if (rows > 1 && f > max * 0.9) continue; const e = L.evenRows(w, rows, 5); if (!e || e.width > room) continue; box.style.setProperty('--fs', f + 'px'); box.style.setProperty('--sm', sm + 'px'); box.classList.toggle('brief', !zh); for (const c of e.cuts.reverse()) kids[c].before(el('span', { className: 'br' })); return void (signH = 0); } }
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
  const b = $('main'), m = stage.mix, st = order && mode === 'order' ? order.steps[order.i] : null; let does = '', quiet = false;
  if (stage.brew) { does = 'brew'; quiet = true; } else if (!stage.cup) does = ''; else if (st) { if (st.id === 'tie') { does = 'tie'; quiet = true; } else if (st.id === 'serve') does = 'serve'; } else if (spec && L.volume(m) > 0.3) { if (m.vessel === 'bag' && !m.tied) { does = 'tie'; quiet = true; } else does = 'serve'; }
  b.hidden = !does; b.dataset.does = does; if (does) b.textContent = does === 'brew' ? W.ui.brew[stage.brew.kind] : W.ui[does]; b.classList.toggle('quiet', quiet); $('again').hidden = !stage.cup && !!stage.brew;
}
function gauge() {
  const m = stage.mix, g = $('gauge'), V = stage.V; if (!V || table) { g.hidden = true; return; } g.hidden = false; const q = concentrations(m), cond = m.cond * L.COND_VOL, brew = m.kopi + m.teh, parts = [[cond, '#f0dcae'], [m.kopi, '#2b1208'], [m.teh, '#a5481a'], [m.milo * L.MILO_VOL, '#6b3f22'], [m.water, '#bcd9d6'], [m.evap, '#fff8e6']];
  $('fill').replaceChildren(...parts.filter((p) => p[0] > 0.002).map(([h, c]) => { const s = el('span'); s.style.cssText = `height:${(h / 1.12) * g.clientHeight}px;background:${c}`; return s; }));
  const marks = [], at = (f) => (f / 1.12) * 100, st = mode === 'order' && order ? order.steps[order.i] : null, aim = $('aim'); aim.hidden = true;
  if (st?.pour) { const base = L.volume(m) - (st.top ? 0 : m[st.key]), lo = st.top ? st.aim - 0.04 : base + st.lo, hi = st.top ? st.aim : base + st.hi; aim.hidden = false; aim.style.cssText = `bottom:${at(lo)}%;height:${at(hi - lo)}%`; marks.push([at(st.top ? st.aim - 0.01 : base + st.aim), W.ui.stopHere, 't']); }
  else if (!st && m.water < 0.02 && !m.tied && !(m.milo && !brew)) { const low = cond + m.milo * L.MILO_VOL, room = 1 - low - (m.evap || 0); for (const b of ['po', 'normal', 'gau', 'dilo']) marks.push([at(low + room * L.BREW[b][1]), L.TOKENS[b]?.en || '', '', W.ui.marks[b]]); } else marks.push([at(1), W.ui.fullMark, '']);
  $('marks').replaceChildren(...marks.map(([y, t, c, e]) => { const s = el('span', { className: c }, ...(e ? [el('b', { textContent: t }), t ? ' ' + e : e] : [t])); s.style.bottom = y + '%'; return s; }));
}

// ------------------------------------------------------------------ orders and clues
function startOrder(s) { mode = 'order'; order = { spec: L.tidy(s), steps: L.stepsFor(s, W), i: 0, slips: 0, spills: 0, miss: 0 }; modeButtons(); fresh(); }
function fresh() {
  queue = []; chatter.n = chatter.st = chatter.over = 0; for (const i of Object.values(items)) i.btn.classList.remove('gone'); unglow(); stage.reset(); spec = null; serving = false; if (order) Object.assign(order, { i: 0, slips: 0, spills: 0, miss: 0 });
  if (!stage.brewed) { const k = order?.spec.base === 'teh' ? 'teh' : 'kopi'; stage.startBrew(k); items[k]?.btn.classList.add('gone'); } shown = []; if (mode === 'order' && order) lightOrder(); else light([]); dots(); gauge(); buttons(); prompt(); idle = 0;
}
function dots() { const on = mode === 'order' && !!order; $('chitbar').hidden = !on; if (on) $('dots').replaceChildren(...order.steps.map((_, i) => el('li', { className: i < order.i ? 'd' : i === order.i ? 'n' : '' }))); $('hint').hidden = !on; if (room) relayout(); }
function advance() {
  if (mode !== 'order' || !order || stage.brew) return; const t = stage.tool; let st = order.steps[order.i]; if (!st.done(stage.mix)) return; if (st.pour && (stage.parcels.length || (t?.flowing && !t.stop))) return; if ((st.id === 'cond' || st.id === 'sugar') && (stage.parcels.length || stage.bits.length)) return; if (st.id === 'tarik' && t?.flowing) return;
  while (order.steps[order.i].done(stage.mix)) order.i++; order.miss = 0; unglow(); sound.good(); st = order.steps[order.i]; say(st.clue); lightOrder(); dots(); gauge(); buttons(); idle = 0;
}
function hint(auto = false) { if (!order) return; const st = order.steps[order.i]; if (stage.brew) { say(W.say.hintBrew); return; } if (!auto) say(st.hint); glow(st.tools); $('hint').classList.remove('nudge'); }
function glow(ids) { unglow(); for (const id of ids) items[id]?.btn.classList.add('glow'); const f = items[ids[0]]; if (f && !wide.matches) toGroup(f.group); }
const unglow = () => { for (const i of Object.values(items)) i.btn.classList.remove('glow'); };

function modeButtons() { $('m-diy').setAttribute('aria-pressed', mode === 'diy'); $('m-order').setAttribute('aria-pressed', mode === 'order'); }
$('m-diy').onclick = () => { if (mode === 'diy') { if (stage.cup) prompt(); return; } mode = 'diy'; order = null; modeButtons(); if (stage.cup) { dots(); spec = L.specOf(stage.mix); light(spec ? L.tokensOf(spec) : []); gauge(); buttons(); prompt(); } else fresh(); };
$('m-order').onclick = () => openMenu();

// ------------------------------------------------------------------ menu board
let pickSpec = L.POPULAR[4];
function showPick(s, from) {
  pickSpec = L.tidy(s); $('pick-name').textContent = L.nameText(pickSpec); $('pick-what').textContent = L.describe(pickSpec, W); for (const b of $('board').children) b.setAttribute('aria-pressed', L.sameSpec(b.spec, pickSpec));
  for (const b of $('build').querySelectorAll('button')) { const [k, v] = b.dataset.k.split(':'); b.setAttribute('aria-pressed', v === 'on' ? !!pickSpec[k] : pickSpec[k] === v); if (b.dataset.k === 'sweet:kosong') b.disabled = pickSpec.milk === 'milk'; if (b.dataset.k === 'body:dilo') b.disabled = pickSpec.base === 'milo'; } if (from !== 'typed') $('typed').value = '';
}
function buildMenu() {
  $('board').replaceChildren(...L.POPULAR.map((s) => { const t = L.tokensOf(s), b = el('button', { type: 'button' }, el('b', { textContent: L.nameText(s), className: { teh: 't', yuanyang: 'y', milo: 'm', neslo: 'm' }[s.base] || '' }), el('em', { textContent: L.describe(s, W).replace(/[.。]$/, '') }), ...(W.second ? [el('i', { textContent: t.map((x) => L.TOKENS[x].zh).join(' '), lang: 'zh-Hans' })] : [])); b.spec = s; b.onclick = () => { showPick(s); sound.tap(); }; return b; }));
  $('build-h').textContent = W.ui.build(number(L.nameCount()));
  const word = (id) => [id, L.TOKENS[id].en, W.words[id].mean], U = W.ui, rows = [['base', U.rows.base, ['kopi', 'teh', 'yuanyang', 'milo', 'neslo'].map(word)], ['milk', U.rows.milk, [['milk', ...U.justName], word('o'), word('c')]], ['sweet', U.rows.sweet, [word('kosong'), word('siewdai'), ['normal', ...U.normalSweet], word('gahdai')]], ['body', U.rows.body, [word('po'), ['normal', ...U.normalBody], word('gau'), word('dilo')]], ['', U.rows.extra, ['peng', 'dino', 'tapau', 'tarik', 'halia', 'guyou'].map(word)]];
  $('build').replaceChildren(...rows.map(([k, head, os]) => el('div', { role: 'group', ariaLabel: head }, el('span', { textContent: head }), el('p', {}, ...os.map(([v, t, e]) => { const b = el('button', { type: 'button' }, el('b', { textContent: t }), el('small', { textContent: e })); b.dataset.k = k ? `${k}:${v}` : `${v}:on`;
    b.onclick = () => { const s = { ...pickSpec }; if (k) s[k] = v; else s[v] = !s[v]; if (k === 'milk' && v === 'milk' && s.sweet === 'kosong') s.sweet = 'siewdai'; if (k === 'base' && !['milo', 'neslo'].includes(v)) s.dino = false; if (v === 'dino' && s.dino && !['milo', 'neslo'].includes(s.base)) s.base = 'milo'; if (v === 'peng' && !s.peng) s.dino = false; if (v === 'dino' && !s.dino) s.peng = false; showPick(s); sound.tap(); }; return b; })))));
}
/** Open a sheet with the reader at its title, not on the Close button. */
function show(id) { const d = $(id); if (!d.open) d.showModal(); d.querySelector('h2').focus({ preventScroll: true }); d.scrollTop = 0; }
function openMenu() { showPick(pickSpec); show('menu'); }
$('typed').oninput = (e) => { const { spec: s, unknown } = L.parse(e.target.value); if (s) { showPick(s, 'typed'); if (unknown.length) $('pick-what').textContent = W.ui.unknown(unknown[0]); } else if (e.target.value.trim()) $('pick-what').textContent = W.ui.startWith; };
$('typed').onkeydown = (e) => { if (e.key === 'Enter' && L.parse(e.target.value).spec) { e.preventDefault(); go(); } };
const go = () => { $('menu').close(); startOrder(pickSpec); }; $('pick-go').onclick = go; $('pick-any').onclick = () => { let s; do s = L.randomSpec(); while (L.sameSpec(s, pickSpec)); $('typed').value = ''; showPick(s); go(); };
$('menu').addEventListener('close', () => modeButtons());

// ------------------------------------------------------------------ serve, sign, share
let served = null;
const base = () => { const m = document.querySelector('meta[name=kopio-url]').content; return framed && m ? m : m && location.protocol === 'file:' ? m : location.href.split('#')[0].replace(/index\.html$/, ''); };
const link = () => `${base()}#${L.encodeLink(served.spec, served.by, served.sides, served.mix.vessel, served.note)}`;
function serve() {
  if (serving || !spec) return; serving = true; queue = []; stage.served = true; if (stage.tool) stage.release(); sound.bell(); say(W.say.orderUp); buttons();
  const s = L.specOf(stage.mix), o = mode === 'order' ? order : null, sides = stage.sides.map((x) => x.id);
  setTimeout(() => { const live = stage.snapshot(); stage.takeAway(() => { clearCounter(); openCard({ spec: s, mix: live.mix, live, sides, order: o }); }); }, calm ? 40 : 420);
}
/** Everything back on the shelf, sign off, ready for the next cup. */
function clearCounter() { wasOrder = mode === 'order'; mode = 'diy'; order = null; serving = false; modeButtons(); fresh(); say(W.say.served); }
const number = (n) => n.toLocaleString(W.locale), story = (t) => `${W.words[t].read ? W.say.word('', W.words[t]) : W.words[t].gloss}${W.second ? ' ' : ''}${W.words[t].more || ''}`.trim();
async function openCard({ spec: s, mix, live = null, sides = [], order: o = null, friend = null, own = false }) {
  sound.hush();
  served = { spec: s, mix, live, sides, by: friend === null ? store.get('by', '') : friend, note: '' }; const mine = friend === null, name = L.nameText(s); $('card-mine').hidden = !mine; $('card-theirs').hidden = mine; $('taste').hidden = !mine; $('card-h').textContent = name; $('card-what').textContent = L.describe(s, W); $('by').value = served.by; $('ink').value = '';
  $('card-k').textContent = mine ? (o ? (o.slips === 0 && o.spills === 0 ? W.ui.perfect : o.slips <= 2 ? W.ui.fine : W.ui.wobbly) : W.ui.youMade) : own ? W.ui.youMade : W.ui.friendMade(friend);
  $('card-words').replaceChildren(...L.tokensOf(s).map((t) => { const dt = el('dt', { textContent: L.TOKENS[t].en }); dt.style.color = INKS[t]; return el('div', {}, dt, el('dd', { textContent: story(t) })); }));
  if (mine) { const made = new Set(store.get('made', [])); made.add(L.slugOf(s)); store.set('made', [...made]); $('tally').textContent = made.size === 1 ? W.ui.firstDone(number(L.nameCount() - 1)) : W.ui.tally(number(made.size), number(L.nameCount())); }
  $('holdsave').hidden = true; $('copy').textContent = W.ui.copy; links(); $('poster').removeAttribute('src'); $('poster').parentElement.classList.add('wait'); show('card'); await art.ready; await paint(); if (!art.complete) { const now = served; await art.whole; if (served === now) await paint(); }   // on a slow line the ice or the straw may still be on its way
}
let paintId = 0;
async function paint() { const id = ++paintId, cv = await drawCard({ art, spec: served.spec, mix: served.mix, live: served.live, by: served.by, sides: served.sides, words: W }); if (id !== paintId) return; try { served.blob = await toBlob(cv); if (served.url) URL.revokeObjectURL(served.url); served.url = URL.createObjectURL(served.blob); $('poster').src = served.url; } catch { $('poster').src = cv.toDataURL?.() || ''; } $('poster').alt = W.ui.poster(L.nameText(served.spec)); $('poster').parentElement.classList.remove('wait'); }
const pitch = () => W.ui.message(L.nameText(served.spec), L.describe(served.spec, W), served.sides.map((f) => W.ui.foods[f]).join(W.ui.and));
function links() { const u = link(); $('wa').href = `https://wa.me/?text=${encodeURIComponent(pitch() + ' ' + u)}`; $('tg').href = `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(pitch())}`; $('share').hidden = framed || !navigator.share; $('copy').className = $('share').hidden ? 'go' : 'alt'; }
let byT; $('by').oninput = (e) => { served.by = e.target.value.trim().slice(0, 24); store.set('by', served.by); links(); $('copy').textContent = W.ui.copy; clearTimeout(byT); byT = setTimeout(paint, 350); };
$('ink').oninput = (e) => { served.note = L.tidyNote(e.target.value); links(); $('copy').textContent = W.ui.copy; };   // the picture keeps quiet about it: the words are for whoever opens the card
async function copy() { const u = link(); try { await navigator.clipboard.writeText(u); $('copy').textContent = W.ui.copied; } catch { const t = el('textarea', { value: u }); $('card').append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); $('copy').textContent = ok ? W.ui.copied : W.ui.copyFailed; } setTimeout(() => ($('copy').textContent = W.ui.copy), 2200); }
$('copy').onclick = copy; $('share').onclick = async () => { try { await navigator.share({ title: L.nameText(served.spec), text: pitch(), url: link() }); } catch (e) { if (e.name !== 'AbortError') copy(); } };
$('save').onclick = async () => {
  if (!served.blob) return; const file = `${L.slugOf(served.spec)}.png`;
  if (framed) { try { const d = await Promise.race([window.claude?.use?.('downloads'), new Promise((r) => setTimeout(r, 1500, null))]); if (d) { await d.save({ filename: file, data: served.blob }); return; } } catch {} $('holdsave').hidden = false; $('holdsave').scrollIntoView({ block: 'nearest' }); return; }
  const f = new File([served.blob], file, { type: 'image/png' }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = el('a', { href: served.url, download: file }); document.body.append(a); a.click(); a.remove();
};
const unhash = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch {} };
let next = null; const after = (f) => { next = f; if ($('card').open) $('card').close(); else { next = null; f(); } };
$('another').onclick = () => after(() => { if (wasOrder) openMenu(); }); $('taste').onclick = () => after(() => enterTable({ spec: served.spec, mix: served.mix, food: served.sides, by: null, note: served.note, signed: served.by }));
$('make-this').onclick = () => { const s = served.spec; after(() => { leaveTable(); startOrder(s); }); }; $('make-own').onclick = () => after(() => { leaveTable(); mode = 'diy'; order = null; modeButtons(); fresh(); });
$('card').addEventListener('close', () => { if (!table) unhash(); const f = next; next = null; f?.(); });

// ------------------------------------------------------------------ the customer's table: drink it, eat it
/** The few pictures a set table needs, so a friend on a slow phone can drink while the stall's tools are still on their way. */
function tablePictures(m, food) { const V = VESSELS[m.vessel], bag = m.vessel === 'bag', iced = m.ice > 2; return [...V.body, V.shade, V.shadow, m.vessel + '_full', bag && 'bag_tied', (bag || iced) && 'straw', iced && 'ice', m.dust > 0 && 'mound', m.butter > 0 && 'butterpat', m.ginger > 0 && 'gingerbits', ...food, food.length && 'sh_plate'].filter(Boolean); }
const fill = (m) => ({ ...L.blankMix(), ...m });
function enterTable({ spec: s, mix = null, food = [], by = '', vessel = '', note = '', signed = '' }) {
  for (const d of ['menu', 'help', 'card', 'letter']) if ($(d).open) $(d).close(); const mine = by === null, name = L.nameText(s); mode = 'diy'; order = null; queue = []; modeButtons(); $('stall').classList.add('table'); $('ghost').hidden = true;
  mix = fill(mix || L.mixFor(s, vessel)); table = { spec: s, mix, food, by, mine, name, low: 1, card: mine && !note ? null : { by: mine ? signed : by, text: note, read: false, hops: 0, next: 0 } };   // at your own table the card only stands there if you wrote on it, to see what your friend will see
  $('t-drink').hidden = false; $('t-drink').disabled = false; $('t-toast').hidden = !food.includes('toast'); $('t-eggs').hidden = !food.includes('eggs'); for (const f of food) $('t-' + f).disabled = false; $('tray').classList.remove('done'); tray(); $('t-own').hidden = mine; $('tray').hidden = false;
  light(L.tokensOf(s)); dots(); layout(); stage.setTable(mix, food); music.go('table'); $('say').setAttribute('aria-live', 'polite'); settleView(false); openWindow(); standCard(); gauge(); buttons(); say(started ? hello() : `${whose()} ${W.say.pouring}`); idle = 0;
}
const whose = () => (table.mine ? W.say.yours(table.name) : W.say.from(table.by, table.name)), join = (...a) => a.filter(Boolean).join(W.second ? ' ' : '');
const hello = () => join(whose(), W.say.holdCup, table.food.length ? W.say.tapFood[table.food.length > 1 ? 'both' : table.food[0]] : '');
function tray() { $('t-make').textContent = table.mine ? W.ui.another : W.ui.makeBack(table.by); }
function leaveTable() { if (!table) return; if ($('letter').open) $('letter').close(); $('note').hidden = true; table = null; letTools(); music.go('stall'); $('stall').classList.remove('table'); $('say').removeAttribute('aria-live'); hug(); settleView(); $('tray').hidden = true; stage.reset(); unhash(); layout(); }
function drank(left) { if (!table) return; idle = 0; const iced = stage.mix.ice > 2; if (left > 0) { for (const [at, t] of [[0.72, iced ? W.say.cold : W.say.hot], [0.38, W.say.shiok]]) if (left < at && table.low >= at) { table.low = at - 0.001; say(t); } return; } $('t-drink').disabled = true; navigator.vibrate?.(12); if (!stage.finished) say(iced ? W.say.onlyIce : W.say.dry); }
function ate(id, left) { idle = 0; navigator.vibrate?.(8); if (!left) $('t-' + id).disabled = true; if (stage.finished) return; const lines = W.say[id]; if (lines[left]) say(lines[left]); }
function finished() { if (!table) return; $('tray').classList.add('done'); sound.good(); say(gone()); layout(); }
const gone = () => (table.mine ? W.say.allGoneMine : W.say.allGone(table.by));
{ const d = $('t-drink'), on = (e) => { if (e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; if (e.repeat) return; e.preventDefault(); sound.wake(); stage.startSip(); }, off = () => stage.endSip(); d.addEventListener('pointerdown', (e) => { try { d.setPointerCapture(e.pointerId); } catch {} on(e); }); for (const t of ['pointerup', 'pointercancel', 'keyup', 'blur']) d.addEventListener(t, off); d.addEventListener('keydown', on); d.addEventListener('contextmenu', (e) => e.preventDefault()); d.addEventListener('click', (e) => { if (!e.detail && !stage.sip) { on(e); setTimeout(off, 60); } }); }   // the click is for screen readers, which can't hold
for (const f of L.FOODS) $('t-' + f).onclick = () => { sound.wake(); stage.bite(f); };
$('t-make').onclick = () => { const t = table; leaveTable(); if (t.mine) { fresh(); if (wasOrder) openMenu(); } else startOrder(t.spec); }; $('t-own').onclick = () => { leaveTable(); fresh(); }; $('t-info').onclick = () => { if (table) openCard({ spec: table.spec, mix: fill(L.mixFor(table.spec, table.mix.vessel)), sides: table.food, friend: table.mine ? '' : table.by, own: table.mine }); };

// ------------------------------------------------------------------ the friend's card: pick it up, it opens in your hand, put it back
let held = null, opened = 0; const note = $('note'), letter = $('letter'), INK = 'assets/s_note.webp';
/** Who it is from, on the outside and on the inside, in the language in use. */
function inscribe() { const c = table?.card; if (!c) return; for (const i of ['note-by', 'front-by', 'letter-by']) $(i).textContent = W.ui.cardBy(c.by); note.setAttribute('aria-label', W.ui.cardHelp(c.by)); const p = $('letter-text'), t = c.text || W.ui.cardBlank; p.textContent = t; p.lang = !c.text ? '' : /[\u3040-\u30ff]/.test(t) ? 'ja' : /[\u3400-\u9fff]/.test(t) && W.code !== 'ja' ? 'zh-Hans' : ''; if (!p.lang) p.removeAttribute('lang'); }
/** The drink never waits for the card: it is stood on the table once its picture is in. */
async function standCard() { note.hidden = true; const t = table; if (!t.card) return; inscribe(); const i = new Image(); i.src = INK; await Promise.all([art.ready, i.decode().catch(() => {})]); if (table !== t) return; t.card.next = performance.now() + 1500; note.hidden = false; }
const nudge = (x, y, k) => { note.style.setProperty('--mx', x + 'px'); note.style.setProperty('--my', y + 'px'); note.style.setProperty('--mk', k); };
/** A small hop, so you see there is something to pick up. */
const hop = () => { if (!calm && !held) note.animate([{ transform: 'none' }, { transform: 'translateY(-11%) rotate(-3deg)', offset: 0.28 }, { transform: 'none', offset: 0.52 }, { transform: 'translateY(-4%) rotate(1.5deg)', offset: 0.72 }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' }); };
note.addEventListener('pointerdown', (e) => { if (e.button > 0 || held || drag || letter.open || !started) return; sound.wake(); sound.paper(0.6); held = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { note.setPointerCapture(e.pointerId); } catch {} note.classList.add('held'); nudge(0, -6, 1.06); $('ghost').hidden = true; idle = 0; });
note.addEventListener('pointermove', (e) => { if (held?.id !== e.pointerId) return; const x = e.clientX - held.x, y = e.clientY - held.y; nudge(x, y - 6, 1.06 + Math.min(0.6, Math.hypot(x, y) / 320)); });
const letGo = (e) => { if (held?.id !== e.pointerId) return; held = null; note.classList.remove('held'); if (e.type === 'pointerup') readCard(); else nudge(0, 0, 1); }; note.addEventListener('pointerup', letGo); note.addEventListener('pointercancel', letGo);
note.addEventListener('click', (e) => { if (!letter.open && (!e.detail || performance.now() - opened > 500)) readCard(); });   // keyboards and screen readers, which don't pick things up
/** The words as large as they go on the page. */
function fitNote() { const p = $('letter-text'), box = p.parentElement; for (let f = 31; f >= 13; f -= 1) { p.style.fontSize = f + 'px'; if (p.scrollHeight <= p.clientHeight + 1 && p.scrollWidth <= p.clientWidth + 1) break; } return box; }
/** From where the card is to where you read it. */
function reach() { const a = note.firstElementChild.getBoundingClientRect(), f = $('fold'), b = f.getBoundingClientRect(); return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width}) rotate(6.6deg)`; }
function readCard() {
  const c = table?.card; if (!c || letter.open) return; stage.endSip(); sound.wake(); inscribe(); letter.showModal(); opened = performance.now(); fitNote(); $('letter-text').focus({ preventScroll: true }); const from = reach(); note.classList.add('away'); c.read = true; idle = 0; sound.paper(); navigator.vibrate?.(8);
  if (calm) return; $('fold').animate([{ transform: from }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.2, .75, .25, 1)' }); $('flap').animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(0deg)', offset: 0.36, easing: 'cubic-bezier(.45, .05, .3, 1)' }, { transform: getComputedStyle($('flap')).getPropertyValue('--open') ? `rotateX(${getComputedStyle($('flap')).getPropertyValue('--open')})` : 'rotateX(164deg)' }], { duration: 1050 }); setTimeout(() => letter.open && sound.paper(0.7), 420);
}
let folding = false;
async function putBack() {
  if (!letter.open || folding) return; folding = true; nudge(0, 0, 1); sound.paper(0.5);
  if (!calm) { const o = getComputedStyle($('flap')).getPropertyValue('--open') || '164deg', A = [$('flap').animate([{ transform: `rotateX(${o})` }, { transform: 'rotateX(0deg)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }), $('fold').animate([{ transform: 'none' }, { transform: reach() }], { duration: 330, delay: 190, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'both' })]; await Promise.all(A.map((a) => a.finished)).catch(() => {}); if (letter.open) letter.close(); A.forEach((a) => a.cancel()); } else letter.close();
  folding = false;
}
$('put-back').onclick = putBack; letter.addEventListener('cancel', (e) => { e.preventDefault(); putBack(); }); letter.addEventListener('close', () => { note.classList.remove('away', 'held'); nudge(0, 0, 1); opened = performance.now(); sound.tap(0.8); idle = 0; if (table && started) { note.focus({ preventScroll: true }); prompt(); } });
letter.addEventListener('click', (e) => { if (performance.now() - opened > 450 && !e.target.closest('.fold, button')) putBack(); });   // the tap that picked it up may still be on its way
function fromLink() { const d = L.decodeLink(location.hash); if (!d) return false; enterTable(d); return true; }
addEventListener('hashchange', fromLink);

// ------------------------------------------------------------------ shelves
function buildShelves() {
  const size = (n) => { const m = art.meta[n]; return m ? [m.w / m.ppu, m.h / m.ppu] : [10, 10]; };
  $('tabs').replaceChildren(...GROUPS.map(([id]) => { const b = el('button', { textContent: W.ui.tabs[id] }); b.dataset.g = id; b.onclick = () => toGroup(id); return b; }));
  $('rack').replaceChildren(...GROUPS.map(([group, ids]) => {
    const sec = el('section', { className: 'group' }); sec.dataset.g = group; let sum = 0, tall = 0;
    for (const id of ids) {
      const [w, h] = size('s_' + id), keep = KEEP.includes(id), a = el('img', { className: 'a', loading: table ? 'lazy' : 'eager', src: `assets/s_${id}.webp`, alt: '', draggable: false }), pic = el('span', { className: 'pic' }, a); let b = null; a.style.cssText = `--w:${w.toFixed(2)};--h:${h.toFixed(2)}`; a.width = Math.round(w * 10); a.height = Math.round(h * 10);
      if (keep) { b = el('img', { className: 'b', loading: table ? 'lazy' : 'eager', src: `assets/s_${id}_x.webp`, alt: '', draggable: false }); const [w2, h2] = size(`s_${id}_x`), m = art.meta['s_' + id], x = art.meta[`s_${id}_x`], low = (q) => (q.h - q.oy) / q.ppu; b.style.cssText = `--w:${w2.toFixed(3)};--h:${h2.toFixed(3)};--k:var(--kk, 1px);--dx:${(m.ox / m.ppu - x.ox / x.ppu).toFixed(3)};--dy:${(low(m) - low(x)).toFixed(3)}`; pic.append(b); }
      const btn = el('button', { className: 'item' + (keep ? ' keep' : '') }, pic, el('span', { className: 'tag' })); btn.dataset.id = id; items[id] = { btn, a, b, group }; if (id === 'classic') { sec.append(el('div', { className: 'pair' }, items.cup.btn, btn)); sum += w - 8.8; } else { sec.append(btn); sum += w + 1.4; } tall = Math.max(tall, h);   // 8.8 cm: how far the two china cups overlap, see .pair
    } requestAnimationFrame(() => sec.style.setProperty('--x', sec.offsetLeft + 'px')); sec.style.setProperty('--sum', sum.toFixed(1)); sec.style.setProperty('--tallest', tall.toFixed(1)); return sec;
  }));
  $('rack').addEventListener('scroll', markTab, { passive: true }); labels(); markTab(); matchVariants();
}
/** Names on the shelves, in the language in use. */
function labels() { for (const b of $('tabs').children) b.textContent = W.ui.tabs[b.dataset.g]; for (const g of $('rack').children) { g.setAttribute('aria-label', W.ui.tabs[g.dataset.g]); g.style.setProperty('--x', g.offsetLeft + 'px'); } for (const [id, i] of Object.entries(items)) { i.btn.querySelector('.tag').textContent = W.ui.items[id]; i.btn.setAttribute('aria-label', W.ui.itemHelp(W.ui.items[id].replace(/\u200b/g, ''))); } tags(); }
/** On a narrow shelf the name tags first get a little smaller, then break onto two lines, so they never run into each other. */
function tags() {
  for (const g of $('rack').children) {
    const ids = [...g.querySelectorAll('.item')].map((b) => b.dataset.id).filter((id) => id !== 'classic'), broad = (id) => (items[id].btn.closest('.pair') || items[id].a).offsetWidth; g.classList.remove('two'); g.style.removeProperty('--tag'); if (!wide.matches) continue;
    const most = innerHeight <= 700 ? 13 : 14, room = g.clientWidth - 5 * ids.length, need = (f) => ids.reduce((s, id) => s + Math.max(broad(id), wide1(`500 ${f}px Rubik, ${W.face}`, W.ui.items[id].replace(/\u200b/g, '')) + 2 * (f - 5)), 0);
    let f = most; while (f > 12 && need(f) > room) f -= 0.5; g.style.setProperty('--tag', f + 'px'); g.classList.toggle('two', need(f) > room);
  }
}
/** What stays behind is drawn at the same scale and in the same spot as before, so nothing on the shelf moves when you take something. */
function matchVariants() { for (const [id, i] of Object.entries(items)) if (i.b) { const m = art.meta['s_' + id], w = i.a.getBoundingClientRect().width; if (m && w) i.b.style.setProperty('--kk', w / (m.w / m.ppu) + 'px'); } }
function toGroup(id) { const g = $('rack').querySelector(`[data-g=${id}]`); if (g && !wide.matches) $('rack').scrollTo({ left: g.offsetLeft - 4, behavior: calm ? 'auto' : 'smooth' }); }
function markTab() { const r = $('rack'), mid = r.scrollLeft + 60, end = r.scrollLeft + r.clientWidth > r.scrollWidth - 4; let cur = GROUPS[0][0]; for (const g of r.children) if (g.offsetLeft <= mid) cur = g.dataset.g; if (end) cur = GROUPS.at(-1)[0]; for (const b of $('tabs').children) b.setAttribute('aria-current', b.dataset.g === cur); }

// ------------------------------------------------------------------ hands
let mute = false;
/** What your finger is on. The two china cups overlap: the one in front where you can see it, otherwise the one behind. */
function itemAt(e) {
  const b = e.target.closest('.item'); if (!b?.parentElement.classList.contains('pair') || !(e.clientX || e.clientY)) return b;
  const on = (id) => { const { a, btn } = items[id], m = art.meta['s_' + id], r = a.getBoundingClientRect(), k = r.width / m.w, u = ((e.clientX - r.left) / k - m.ox) / m.ppu, v = (m.oy - (e.clientY - r.top) / k) / m.ppu; return !btn.classList.contains('gone') && (Math.hypot(u / 7.6, (v - 1) / 4) < 1 || (u > -4.5 && u < 6.5 && v > 0 && v < 9.8)); };
  return on('classic') ? items.classic.btn : on('cup') ? items.cup.btn : b;
}
$('rack').addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = itemAt(e); for (const id of ['cup', 'classic']) items[id].btn.classList.toggle('up', items[id].btn === b); }); $('rack').addEventListener('pointerleave', () => { for (const id of ['cup', 'classic']) items[id].btn.classList.remove('up'); });
$('rack').addEventListener('pointerdown', (e) => { const b = itemAt(e); if (!b || e.button > 0 || drag) return; sound.wake(); drag = { id: b.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, touch: e.pointerType !== 'mouse', el: b, on: false }; });
$('stage').addEventListener('pointerdown', (e) => { if (e.target.closest('button') || drag) return; sound.wake(); stopScript(); const w = stage.pick(e.clientX, e.clientY); if (!w || (table && !started)) return; e.preventDefault(); stage.grabStage(w, e.clientX, e.clientY); if (table) { table.held = true; $('ghost').hidden = true; } drag = { stage: w, x: e.clientX, y: e.clientY, pid: e.pointerId, on: true, moved: false }; try { $('stage').setPointerCapture(e.pointerId); } catch {} });
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pid) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (drag.stage) { if (Math.hypot(dx, dy) > 6) drag.moved = true; stage.move(e.clientX, e.clientY); return; }
  if (!drag.on) { const free = wide.matches || !drag.touch; if (free ? Math.hypot(dx, dy) < 6 : !(dy < -7 && Math.abs(dy) > Math.abs(dx) * 0.55)) return; if (drag.el.classList.contains('gone')) return; stopScript(); const s = slot(drag.id); if (!s) return; drag.on = true; mute = true; stage.grab(drag.id, s, e.clientX, e.clientY, drag.touch); try { drag.el.setPointerCapture(e.pointerId); } catch {} if (!dragged) { dragged = true; store.set('dragged', true); } $('ghost').hidden = true; document.body.style.cursor = 'grabbing'; }
  stage.move(e.clientX, e.clientY);
});
const drop = (e) => { sound.wake(); if (!drag || e.pointerId !== drag.pid) return; const d = drag; drag = null; document.body.style.cursor = ''; if (d.on) { const st = mode === 'order' && order ? order.steps[order.i] : null; if (st?.pour && st.tools.includes(d.id) && !st.done(stage.mix) && stage.mix[st.key] > 0.02) setTimeout(() => { if (order?.steps[order.i] === st && !st.done(stage.mix) && !stage.tool) say(W.say.bitMore); }, 500); stage.release(); } if (d.stage && !d.moved && e.type === 'pointerup' && (d.stage === 'sock' || d.stage === 'string')) stage.auto(d.stage); if (d.on && !d.stage) setTimeout(() => (mute = false), 60); idle = 0; };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', () => { if (drag?.on) stage.release(); drag = null; });
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.stall, .note')) e.preventDefault(); });
$('rack').addEventListener('click', (e) => { const b = itemAt(e); if (!b || mute) return; sound.wake(); use(b.dataset.id); });
function use(id) { if (table) return; $('ghost').hidden = true; if (stage.brew && ![...L.CUPS, 'toast', 'eggs'].includes(id)) { if (id === stage.brew.kind) stage.auto('sock'); else say(W.say.brewFirst, 'no'); return; } if (stage.script || stage.tool || items[id]?.btn.classList.contains('gone')) { if (queue.length < 4) queue.push(id); return; } stage.auto(id, slot(id)); idle = 0; }
function stopScript() { if (stage.script) { stage.script = null; if (stage.brew) stage.brew.grab = null; if (stage.tool || stage.pull) stage.release(); } queue = []; }
addEventListener('visibilitychange', () => { if (document.hidden) stage.endSip(); sound.sleep(document.hidden); music.sync(); }); $('main').onclick = () => { sound.wake(); if (stage.brew) { if (!stage.script) stage.auto('sock'); return; } const t = $('main').dataset.does; if (t === 'tie') stage.auto('string'); else if (t === 'serve') serve(); };
$('again').onclick = () => { sound.wake(); sound.lift(); fresh(); }; $('hint').onclick = () => hint();
// ------------------------------------------------------------------ the view: a tiled wall, or what lies beyond it
/** At the stall the wall goes up and you see your customers. At a friend's table the shutters open on the street. Each place remembers its own; a guest starts with the window open. */
const VIEWS = { stall: { key: 'open', first: false, pic: 'assets/hall.webp', top: '#29705e', name: 'view', said: 'lifted', move: 'shutter' }, table: { key: 'street', first: true, pic: 'assets/window.webp', top: '#43624c', name: 'viewTable', said: 'seated', move: 'leaves' } };
const view = Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, store.get(v.key, v.first)])), here = () => (table ? 'table' : 'stall'), isOpen = () => $('stall').classList.contains('open'), pause = (ms) => new Promise((r) => setTimeout(r, ms));
let turn = 0, turning = false; function showView(open = view[here()]) { $('stall').classList.toggle('open', open); edge(); switches(); }
/** You have come to the other place: whatever was still moving stops, and it looks the way you left it. */
function settleView(open) { turn++; turning = false; $('stall').classList.remove('lifting', 'falling'); showView(open); }
/** The browser's own bar takes the colour of the top of the page. Most browsers read the tag; the newest Safari ignores it and looks at the background instead. */
const edge = () => { const c = isOpen() ? VIEWS[here()].top : ''; document.querySelector('meta[name=theme-color]').content = c || '#a5c9b6'; document.body.style.backgroundColor = $('stall').style.backgroundColor = c; };
const seenPics = {}, fetchPic = (w) => (seenPics[w] ||= (async () => { const i = new Image(); i.src = VIEWS[w].pic; await i.decode(); return true; })().catch(() => { delete seenPics[w]; return false; }));   // a picture is only fetched when somebody is going to see it
/** Opens or closes the view of the place you are in. told: with words and sound, because you asked for it. */
async function turnView(open, told = true) {
  const w = here(), s = $('stall').classList, me = ++turn, gone = () => turn !== me; turning = true;
  if (open) { await Promise.race([fetchPic(w), pause(4000)]); if (gone()) return; showView(true); } else if (!isOpen()) { showView(false); turning = false; return; }
  if (told && started) { say(W.say[open ? VIEWS[w].said : 'shut']); sayT = 2.6; } if (!calm) { if (told) sound[VIEWS[w].move](open); s.add(open ? 'lifting' : 'falling'); await pause(open ? (table ? 900 : 740) : table ? 660 : 600); if (gone()) return; s.remove('lifting', 'falling'); } if (!open) showView(false); turning = false;
}
$('b-view').onclick = () => { if (turning) return; sound.wake(); const w = here(); view[w] = !view[w]; store.set(VIEWS[w].key, view[w]); switches(); turnView(view[w]); };
/** A guest's window opens by itself, once the drink is on the table: nobody waits for the street to be able to drink. */
async function openWindow() { const t = table; await art.ready; if (table !== t || !view.table || isOpen() || !(await fetchPic('table')) || table !== t) return; await turnView(true, false); }

// ------------------------------------------------------------------ keyboard or finger
/** The ring around a button shows where the keyboard is, so it is only there for people who use one. Each browser has its own idea of when to draw it, so the page decides: a key brings it, a touch takes it away. */
{ const keys = document.documentElement.classList; addEventListener('keydown', (e) => { if (e.key === 'Tab' || !e.target.matches?.('input, textarea')) keys.add('keys'); }, true); addEventListener('pointerdown', () => keys.remove('keys'), true); }

// ------------------------------------------------------------------ languages
/** Write everything on screen in the language in use. The cup, the order and the table stay exactly as they are. */
function translate() {
  const U = W.ui; for (const e of document.querySelectorAll('[data-t]')) e.textContent = U[e.dataset.t]; for (const e of document.querySelectorAll('[data-a]')) e.setAttribute('aria-label', U[e.dataset.a]); for (const e of document.querySelectorAll('[data-p]')) e.placeholder = U[e.dataset.p]; $('copy').textContent = U.copy;
  $('how').replaceChildren(...U.how.map(([b, t]) => el('li', {}, el('b', { textContent: b }), W.second ? ' ' : '', t)));
  $('words').replaceChildren(...Object.entries(L.TOKENS).map(([k, t]) => el('div', {}, el('dt', {}, t.en, el('i', W.words[k].read ? { textContent: W.words[k].read } : { textContent: t.zh, lang: 'zh-Hans' })), el('dd', { textContent: `${W.words[k].gloss}${W.second ? ' ' : ''}${W.words[k].more || ''}`.trim() }))));
  for (const box of [$('tongues'), $('tongues-help')]) box.replaceChildren(...Object.values(PACKS).map((P) => { const b = el('button', { type: 'button', textContent: P.name, lang: P.code === 'zh' ? 'zh-Hans' : P.code, onclick: () => { if (W !== P) { speak(P.code); translate(); sound.wake(); sound.tap(); } tongues(false); } }); b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', W === P); return b; }));
  inscribe(); if (letter.open) fitNote(); buildMenu(); showPick(pickSpec); switches(); if (order) order.steps = L.stepsFor(order.spec, W); light.key = light.toks = null; if (mode === 'order' && order) lightOrder(); else light(table ? L.tokensOf(table.spec) : spec ? L.tokensOf(spec) : []);
  if (items.cup) labels(); if (table) tray(); buttons(); if (room) gauge(); if (started) { sayT = 0; prompt(); relayout(); } document.fonts?.load(`900 16px ${W.heavy}`, W.idle).then(relayout, () => {});
}
/** The little menu under the A文 button. */
function tongues(open = $('tongues').hidden) { const m = $('tongues'), b = $('b-lang'), had = !m.hidden; m.hidden = !open; b.setAttribute('aria-expanded', open); if (!open) { if (had && m.contains(document.activeElement)) b.focus(); return; } const r = b.getBoundingClientRect(); m.style.top = r.bottom + 8 + 'px'; m.style.right = Math.max(8, innerWidth - r.right - 60) + 'px'; m.querySelector('[aria-checked=true]').focus({ preventScroll: true }); }
$('b-lang').onclick = () => { sound.wake(); tongues(); }; addEventListener('pointerdown', (e) => { if (!$('tongues').hidden && !e.target.closest('#tongues, #b-lang')) tongues(false); }, true); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('tongues').hidden) { e.stopPropagation(); tongues(false); } });

// The note turns the music off or on; the speaker silences everything.
function switches() { for (const [id, what, on] of [['b-music', 'music', music.playing], ['b-sound', 'sound', sound.on], ['b-view', VIEWS[here()].name, view[here()]]]) { $(id).setAttribute('aria-pressed', on); $(id).title = W.ui[what](on); } }
$('b-sound').onclick = () => { sound.toggle(); sound.wake(); music.sync(); switches(); setTimeout(() => sound.ting(0.8, 'cup'), 60); }; $('b-music').onclick = () => { music.toggle(); switches(); }; switches();
music.onstart = () => { if (store.get('heard', false)) return; store.set('heard', true); $('b-music').classList.add('hey'); setTimeout(() => $('b-music').classList.remove('hey'), 3000); };   // the first time it plays, show where to stop it
$('b-help').onclick = () => show('help'); 
for (const d of document.querySelectorAll('dialog.sheet')) d.addEventListener('click', (e) => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag) { stage.release(); drag = null; } });

// ------------------------------------------------------------------ layout and loop
/** How tall the slip gets with these words on it: long names of friends can need a third line. */
function slipFor(text, most = 0) { const p = $('say'), cs = getComputedStyle(p), box = getComputedStyle(p.parentElement), wide = (most || p.parentElement.clientWidth) - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight); let n = 1, x = 0; pen.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; for (const t of text.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+\s*|\s+/g) || []) { const w = pen.measureText(t.trimEnd()).width; if (x && x + w > wide) { n++; x = 0; } x += pen.measureText(t).width; } return parseFloat(box.paddingTop) + (most ? parseFloat(box.paddingBottom) : 8) + Math.max(most ? 1 : 2, n) * (parseFloat(cs.lineHeight) || 22); }
let room = null; const SLIP = 58, TALL = 14.6;   // a two-line slip in px; the height of a tall glass or a bag in cm, seen from here
function layout() {
  const paper = $('say').parentElement; if (!!table !== !!paper.closest('.lip')) (table ? $('lip') : document.querySelector('.top')).append(paper);   // at a friend's table the talking is done at the front of the table, not up in the window
  const inBar = wide.matches || !!table; if (inBar !== !!$('b-view').closest('.icons')) { if (inBar) $('b-lang').before($('b-view')); else $('again').after($('b-view')); }   // on a phone the bar only has room for it at a friend's table
  const inSlip = wide.matches ? innerHeight >= 800 : sideways.matches; if (inSlip !== !!$('hint').closest('.chitbar')) (inSlip ? $('chitbar') : $('again').parentElement).append($('hint'));   // Hint: in the slip where there's room, else beside the counter
  const root = document.documentElement.style, w = wide.matches, side = sideways.matches, flat = w || side; root.setProperty('--deck', (flat ? 0 : (table ? $('tray') : document.querySelector('.deck')).offsetHeight) + 'px'); fit(); signH = 0;
  const r = $('stage').getBoundingClientRect(), mid = r.left + r.width / 2, sign = side ? 0 : w ? (innerHeight < 780 ? 176 : 204) : innerWidth > 640 ? 200 : innerHeight < 640 ? 124 : 148;   // room kept for the sign and the slip, so the counter doesn't move for every new word
  room = { w, r, mid, side, cx: mid + (w ? 0 : Math.min(16, r.width / 24)), two: side ? 4 : w ? (innerHeight < 780 ? 150 : 180) : innerHeight < 640 ? 108 : 122, slip: (w ? slipFor('') : SLIP) + (order && !side ? ($('hint').closest('.chitbar') ? 40 : 10) : 0) };
  if (table) { // a clean table. At the front, right above the buttons, lies the slip with Uncle's words; behind it the drink, with a plate at either side (computer) or both in front of it (phone); at the back the friend's card
    const n = table.food.length, m = table.mix, V = VESSELS[m.vessel], china = V.body.length > 1, tall = m.vessel === 'bag' ? 19.6 : V.tall * 0.866 + V.rim.r * 0.5 + (m.ice > 2 ? 3.4 : 1.1), card = !!table.card, share = w ? 0.29 : side ? 0.42 : 0.42, foot = china ? 1.5 : 1.7, over = $('lip').getBoundingClientRect().bottom - r.bottom;
    // S follows from how much of the page the table may take (share) once the slip has its place. The window gets the rest: that is what makes it a window seat
    let S = flat ? 26 : 18, words = 0, front = 0; for (let i = 0; i < 4; i++) { words = Math.round(!flat ? innerWidth - 20 : n ? Math.max(side ? 300 : 340, 20 * S) : Math.min(640, innerWidth - 60)); front = Math.max(...[hello(), gone()].map((t) => slipFor(t, words))) - over + 3; S = Math.max(9, Math.min(flat ? 30 : 23, r.width / (flat ? (n ? 51 : 30) : card ? 22.4 : 20.5), (share * r.bottom - front) / (foot + 3.6 + (flat || !n ? 0 : 6.8)))); }
    const plate = Math.min(S * 0.78, r.width / 33), low = front + 2.1 * plate, base = flat || !n ? front + foot * S : low + 5.2 * S; S = Math.min(S, (r.height - 6 - base) / tall); room.close = S; room.up = base / S; const reach = room.up + 3.6; if (!flat) room.cx = mid + (card ? 2 : 0.6) * S; root.setProperty('--words', words + 'px');
    stage.foodAt = (id, k) => { const S = stage.S, left = id === 'toast' ? -1 : 1, out = Math.min(Math.max(17.2, words / 2 / S + 7.4), r.width / 2 / S - 8.4), edge = reach - 56 + Math.sqrt(56 ** 2 - out ** 2); return flat ? { x: room.cx + left * out * S, y: r.bottom - Math.max(2.9, Math.min(room.up - 1.9, edge - 2.7)) * S, s: S * 0.98 } : { x: k > 1 ? mid + left * Math.min(r.width * 0.245, 7 * S) : mid, y: r.bottom - (k > 1 ? low : front + 2.1 * S * 0.9), s: k > 1 ? plate : S * 0.9 }; };
    if (card) { const at = flat ? (table.food.includes('toast') ? -8.7 : -11) : -9.3, k = flat ? 1 : 0.94; for (const [q, v] of [['--nx', room.cx + at * S + 'px'], ['--ny', r.bottom - (room.up + (flat ? 1.9 : 2.1)) * S + 'px'], ['--ns', S * k + 'px']]) root.setProperty(q, v); }
    // the picture: px is how many pixels on screen one of its pixels takes, seat how far down it the table begins. A broad screen shows all of its width. A tall one shows all of its height, the part of the street around the
    // coloured houses, and a shutter at either edge (--edgew wide)
    const back = Math.round(r.bottom - reach * room.close), W = innerWidth, px = flat ? Math.max(W / 1632, back / 800) : Math.max(W / 1040, back / 765), seat = flat ? Math.min(800, Math.max(side ? 700 : 735, back / px)) : Math.min(765, back / px), post = flat ? 0 : Math.round(Math.min(W * 0.115, 122 * px)), half = (W / 2 - post) / px, mid2 = Math.max(279 + half, Math.min(1381 - half, 925));
    for (const [k, v] of [['--px', px], ['--wx', (flat ? (W - 1632 * px) / 2 : W / 2 - mid2 * px) + 'px'], ['--wy', back - seat * px + 'px'], ['--back', back + 'px'], ['--far', Math.ceil(r.bottom - back) + 'px'], ['--post', post + 'px'], ['--hinge', (flat ? (W - 1632 * px) / 2 + 155 * px : 0) + 'px']]) root.setProperty(k, v); root.setProperty('--deep', reach);
  } else { room.up = w ? 5.6 : 4.15; room.close = Math.max(10.5, Math.min(w ? 25 : 27, r.width / (w ? 23 : 24.5), (r.height - sign) / (w ? 19.5 : 19))); }
  root.setProperty('--sw', r.width + 'px'); if (!table) root.setProperty('--deep', w ? 12.6 : 9.4); scaleTo(ease()); hug(); if (!table) { if (items.cup) tags(); matchVariants(); markTab(); }
}
/** The scale things should be at now. On phones and small laptops the view eases back a little while something tall is out, so it never covers the words. */
function ease() { const q = room, tall = !table && /^(tall|bag)$/.test(stage.cup?.type || stage.tool?.id || ''); return tall ? Math.max(9.4, Math.min(q.close, (q.r.height - Math.max(q.two, q.side ? 0 : signEnd()) - q.slip) / (TALL + q.up))) : q.close; }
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
  if (raw < 0.2) { pace = pace * 0.97 + raw * 0.03; const slow = pace > (stage.slow ? 0.019 : 0.024); if (slow !== !!stage.slow) $('stall').classList.toggle('slow', slow); stage.slow = slow; } const open = document.querySelector('dialog[open]'); if (!open || open === letter) { tick(dt); stage.render(); }   // the drink goes on steaming while you read
  if (!open && idle > 2.2 && (table ? !table.held && table.low === 1 && !stage.table.dry : !dragged && (stage.brew || !stage.cup)) && !stage.busy() && !drag) { idle = -2.4; ghost(); } if (mode === 'diy' && !table && !open && idle > 5 && spec && !chatter.food && !stage.sides.length && !stage.busy() && !drag && !$('main').hidden && $('main').dataset.does === 'serve') { chatter.food = 1; say(W.say.addFood); }
  const c = table?.card; if (c && !c.read && !open && !held && !note.hidden) { if (c.hops < 4 && now > c.next) { c.hops++; c.next = now + 6500; hop(); } if (c.text && !c.told && !table.mine && idle > 5 && (table.held || table.low < 1 || stage.table.dry) && !stage.sip) { c.told = true; say(W.say.card(c.by)); } }
  if (mode === 'order' && order && idle > 9 && !stage.brew) { $('hint').classList.add('nudge'); idle = 0; }
}
(async () => {
  start(); showView(); translate(); try { art.meta = await (await fetch('assets/sprites.json')).json(); } catch { say(W.say.cantOpen, 'no'); return; }
  const linked = fromLink(); buildShelves(); if (!linked) layout();   // a friend's drink is announced at once; the picture follows
  const busy = (p) => { if (!started) say(`${table ? `${whose()} ${W.say.pouring}` : W.say.setting} ${Math.round(p * 100)}%`); };
  (linked ? art.load(busy, tablePictures(table.mix, table.food), table.food.flatMap((f) => Array.from({ length: BITES[f] }, (_, i) => f + (i + 1))), Promise.race([toolsNeeded, art.ready.then(() => music.prepare('table'))])) : art.load(busy)).catch(() => {}); if (!linked) art.whole.then(() => music.prepare('stall'));   // a friend gets the music before the stall's tools
  await art.ready; started = true; if (table) say(hello()); else fresh(); layout(); for (const i of $('rack').querySelectorAll('img')) i.loading = 'eager';
})();
requestAnimationFrame(frame);
window.kopio = { light, signEnd, stage, music, view, L, speak: (c) => { speak(c); translate(); }, get W() { return W; }, get order() { return order; }, get spec() { return spec; }, use, startOrder, slot, items, tick, hold(on) { frame.held = on; }, serve, link, say, enterTable, get ready() { return started; }, get table() { return table; } };   // handy for tests and the curious
