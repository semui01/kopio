// The served drink as a poster: old milk-tin sunburst, lit-up name, tiled counter. Drawn on a canvas so it can be shared as a picture.
import { TOKENS, tokensOf, volume, evenRows } from './lingo.js';
import EN from './words/en.js';
import { Fluid, Skin, Painter, concentrations } from './liquid.js';
import { VESSELS, drawVessel } from './stage.js';

const W = 1080, H = 1350;
export const INKS = { o: '#1b5fa8', c: '#1b5fa8', kosong: '#c8202f', siewdai: '#c8202f', gahdai: '#c8202f', po: '#12705a', gau: '#12705a', dilo: '#12705a', peng: '#1b5fa8', tapau: '#b3286a', tarik: '#b3286a', halia: '#12705a', guyou: '#b3286a', dino: '#12705a', milo: '#12705a', neslo: '#12705a', tehmilo: '#12705a', yymilo: '#12705a', kopi: '#c8202f', teh: '#c8202f', yuanyang: '#c8202f' };
const THEMES = { kopi: ['#c8202f', '#b01526', '#f7d774'], teh: ['#f0b32f', '#e39d16', '#fff2c4'], yuanyang: ['#e27a9a', '#d5638a', '#fff0d8'], peng: ['#17806a', '#0f6a57', '#f7d774'], milo: ['#1c8a4c', '#14753e', '#ffe9a8'], neslo: ['#1c8a4c', '#14753e', '#ffe9a8'], tehmilo: ['#1c8a4c', '#14753e', '#ffe9a8'], yymilo: ['#1c8a4c', '#14753e', '#ffe9a8'] };

/** A finished, stirred view of a drink for the poster or a shared link. */
export function finishedView(mix, live) {
  const V = VESSELS[mix.vessel], fluid = new Fluid(), skin = new Skin(), painter = new Painter(), q = concentrations(mix); fluid.shape((z) => V.r(V.z0 + (V.brim - V.z0) * z) / V.max);
  const level = Math.min(V.brim, V.levelAt(volume(mix) + (mix.ice ? mix.ice * 0.047 : 0))), done = mix.mixed > 0.6 || (!mix.cond && !mix.evap);
  const cubes = live?.cubes?.length ? live.cubes : Array.from({ length: Math.min(5, mix.ice) }, (_, i) => ({ x: [-1.5, 1.45, -0.05, 1.2, -1.2][i], z: level - [-0.05, 0.1, -0.35, 1.9, 2.1][i], d: [-0.5, 0.35, 0.75, -0.5, 0.1][i], a: [0.2, -0.3, 0.5, 0.1, -0.2][i], i: i % 6, s: 1.04 }));
  if (live && !done) return { ...live, reuse: 0, cubes, straw: mix.ice > 2 || mix.vessel === 'bag', lift: 0, slosh: 0, ripple: 0 };
  fluid.level((level - V.z0) / (V.brim - V.z0)); fluid.fill(q.e, q.c); skin.m.fill(Math.min(1, q.e + q.c));
  const bubbles = live?.bubbles?.length > 6 ? live.bubbles : Array.from({ length: mix.ice ? 5 : 16 }, (_, i) => ({ a: 2.3 + i * 0.21 + (i % 3) * 0.06, q: 0.95 - (i % 4) * 0.045, r: 0.07 + ((i * 7) % 5) * 0.028, life: 5 }));
  const floats = live?.floats?.length ? live.floats : [...(mix.butter ? [{ kind: 'butter', x: -0.7, d: 0.1, k: 0.8, a: 0.1 }] : []), ...(mix.ginger ? [{ kind: 'ginger', x: 0.9, d: 0.3, k: 1, a: -0.1 }] : [])];
  return { type: mix.vessel, lift: 0, level, mix, fluid, skin, painter, cubes, floats, oil: live?.oil || [], froth: mix.pulls >= 2 ? Math.max(0.75, live?.froth || 0) : 0, slosh: 0, ripple: 0, bubbles, tie: mix.tied ? 1 : 0, time: 0, straw: mix.ice > 2 || mix.vessel === 'bag' };
}

function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) { c.roundRect(x, y, w, h, r); return; } c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
let dot; const softDot = () => { if (!dot) { dot = document.createElement('canvas'); dot.width = dot.height = 64; const g = dot.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(0.5, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } return dot; };

/** The font of the small line under each word. */
const small = (words, px) => (words.second ? `600 ${px}px Rubik` : `900 ${px}px ${words.heavy}`);
/** Lay the lit panels out in rows, as big as fits. */
function layoutName(c, toks, boxW, boxH, words) {
  const line = (fs) => (words.second ? Math.max(27, fs * 0.34) : Math.max(36, fs * 0.42));   // one language alone has room to be bigger
  for (let fs = 190; fs > 40; fs -= 4) {
    const padX = fs * 0.26, gap = fs * 0.09, h = fs * 1.16 + line(fs) * 1.36, parts = toks.map((t) => { const s = TOKENS[t].en.toUpperCase(); c.font = `${fs}px "Bowlby One"`; const tw = c.measureText(s).width, sm = line(fs); c.font = small(words, sm); const ew = c.measureText(words.words[t].mean).width; c.font = `900 ${sm * 0.92}px "Kopio Han"`; const zw = words.second ? c.measureText(TOKENS[t].zh).width + sm * 0.4 : 0; return { t, s, sm, ew, zw, w: Math.max(tw, ew + zw) + padX * 2 }; });
    for (let r = 1; r <= Math.min(4, toks.length); r++) { if (r * h + (r - 1) * gap > boxH) break; const e = evenRows(parts.map((p) => p.w), r, gap); if (e.width <= boxW) { const cut = [0, ...e.cuts, parts.length]; return { fs, gap, h, rows: cut.slice(1).map((b, i) => parts.slice(cut[i], b)) }; } }
  } return null;
}

export async function drawCard({ art, spec, mix, live, by = '', date = new Date(), sides = [], words = EN }) {
  await Promise.all([document.fonts.load('80px "Bowlby One"', 'KOPI'), document.fonts.load('900 40px "Kopio Han"', '咖啡'), document.fonts.load('600 30px "Rubik"', 'Aa'), document.fonts.load('700 30px "Rubik"', 'Aa'), document.fonts.load(small(words, 40), words.words.kopi.mean)]).catch(() => {});
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), th = THEMES[spec.peng && !/milo|neslo/.test(spec.base) ? 'peng' : spec.base], toks = tokensOf(spec), cy = 860;
  // sunburst
  c.fillStyle = th[0]; c.fillRect(0, 0, W, H); c.fillStyle = th[1]; for (let i = 0; i < 28; i += 2) { const a = (i / 28) * Math.PI * 2 + 0.06, b = ((i + 1) / 28) * Math.PI * 2 + 0.06; c.beginPath(); c.moveTo(W / 2, cy - 60); c.lineTo(W / 2 + Math.cos(a) * 1600, cy - 60 + Math.sin(a) * 1600); c.lineTo(W / 2 + Math.cos(b) * 1600, cy - 60 + Math.sin(b) * 1600); c.fill(); }
  c.fillStyle = th[2]; c.beginPath(); c.arc(W / 2, cy - 70, 356, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = '#fffdf4'; c.beginPath(); c.arc(W / 2, cy - 70, 334, 0, 7); c.stroke();
  // counter and tile
  const stripH = 118, top = H - stripH - 176; const ct = await art.fetchImage(art.base + 'counter.webp').catch(() => null), st = await art.fetchImage(art.base + 'strip.webp').catch(() => null); if (ct) c.drawImage(ct, 700, ct.height - 200, 1230, 200, 0, top, W, 176); else { c.fillStyle = '#e9ebe6'; c.fillRect(0, top, W, 176); } c.fillStyle = 'rgba(10,30,24,.16)'; c.fillRect(0, top, W, 5); if (st) { const w = (st.width / st.height) * stripH; for (let x = -20; x < W; x += w) c.drawImage(st, x, H - stripH, w + 1, stripH); }
  // the drink
  const V = VESSELS[mix.vessel], view = finishedView(mix, live), S = Math.min(770 / (V.half * 2), 690 / (V.tall * 0.866 + V.half * 0.5 + (mix.vessel === 'bag' ? 7 : view.straw ? 4.4 : 0)), 52), by0 = H - stripH - 74;
  for (const s of sides) art.draw(c, 'sh_plate', W / 2 + (s === 'toast' ? -1 : 1) * 388, by0 + 34, 25, { alpha: 0.7 }), art.draw(c, s, W / 2 + (s === 'toast' ? -1 : 1) * 388, by0 + 34, 25);
  drawVessel(c, art, W / 2, by0, S, view);
  if (!mix.ice && !mix.tied) { const y = by0 - V.rim.z * 0.866 * S - 8; for (const [dx, k, ph] of [[-70, 0.95, 0], [6, 1.15, 1.6], [80, 0.85, 3.1]]) for (let i = 0; i < 46; i++) { const t = i / 45, r = 26 + 34 * t; c.globalAlpha = 0.30 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.03)); c.drawImage(softDot(), W / 2 + dx + Math.sin(t * 5.2 + ph) * 26 * (0.4 + t) - r, y - t * 190 * k - r, r * 2, r * 2); } c.globalAlpha = 1; }
  // the sign
  const L = layoutName(c, toks, W - 150, 340, words); if (L) {
    const bh = L.rows.length * L.h + (L.rows.length - 1) * L.gap, bw = Math.max(...L.rows.map((r) => r.reduce((s, p) => s + p.w, 0) + (r.length - 1) * L.gap)), x0 = (W - bw) / 2, y0 = 64 + (340 - bh) / 2; c.save(); c.shadowColor = 'rgba(0,0,0,.38)'; c.shadowBlur = 34; c.shadowOffsetY = 14; c.fillStyle = '#23302b'; rr(c, x0 - 22, y0 - 22, bw + 44, bh + 44, 20); c.fill(); c.restore(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.22)'; rr(c, x0 - 20, y0 - 20, bw + 40, bh + 40, 18); c.stroke();
    L.rows.forEach((r, ri) => { const rw = r.reduce((s, p) => s + p.w, 0) + (r.length - 1) * L.gap, add = (bw - rw) / r.length; let x = x0; const y = y0 + ri * (L.h + L.gap); for (const p of r) { const w = p.w + add, g = c.createRadialGradient(x + w / 2, y + L.h * 0.45, 10, x + w / 2, y + L.h / 2, Math.max(w, L.h) * 0.75); g.addColorStop(0, '#fffef6'); g.addColorStop(0.6, '#fff6d2'); g.addColorStop(1, '#f6dc93'); c.fillStyle = g; rr(c, x, y, w, L.h, 8); c.fill(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = INKS[p.t]; c.font = `${L.fs}px "Bowlby One"`; c.fillText(p.s, x + w / 2, y + L.fs * 0.98); const by2 = y + L.fs * 1.10 + p.sm * 0.86, x2 = x + (w - p.ew - p.zw) / 2; c.textAlign = 'left'; c.font = small(words, p.sm); c.fillText(words.words[p.t].mean, x2, by2); if (words.second) { c.font = `900 ${p.sm * 0.92}px "Kopio Han"`; c.fillText(TOKENS[p.t].zh, x2 + p.ew + p.sm * 0.4, by2); } c.textAlign = 'center'; x += w + L.gap; } });
  }
  // who and where
  c.textBaseline = 'middle'; const body = `600 32px Rubik, ${words.face}`, line = words.ui.madeBy(by) + '  ·  ' + date.toLocaleDateString(words.locale, { day: 'numeric', month: 'short', year: 'numeric' }); c.font = body; const lw = c.measureText(line).width; c.font = '40px "Bowlby One"'; const kw = c.measureText('kopio').width, tw = lw + kw + 96, tx = (W - tw) / 2; c.fillStyle = '#fffdf4'; c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 10; c.shadowOffsetY = 3; rr(c, tx, H - 90, tw, 62, 31); c.fill(); c.restore(); c.textAlign = 'left'; c.fillStyle = '#c8202f'; c.fillText('kopio', tx + 32, H - 58); c.fillStyle = '#14231d'; c.font = body; c.fillText(line, tx + 64 + kw, H - 57);
  return cv;
}
export const toBlob = (cv) => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
