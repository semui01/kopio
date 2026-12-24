// The counter. Everything here can be picked up, tipped, spooned, stirred, dropped or spilled.
// Units: centimetres in the real world, S = screen pixels per centimetre, seen by a camera looking down 30 degrees.
import { blankMix, volume, COND_VOL } from './lingo.js';
import { Fluid, Skin, Painter, concentrations, averageTint, tint, STREAM, css } from './liquid.js';

const CE = 0.8660254, SE = 0.5, G = 981, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), near = (r, dt) => 1 - Math.exp(-r * dt), rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const lin = (t) => (z) => { if (z <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (z <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (z - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };

// r(z): outline of the drink. Through thick glass a drink looks as wide as the glass itself, so glasses use the outer wall.
export const VESSELS = {
  cup: { z0: 1.36, full: 5.85, brim: 6.75, r: lin([[1.34, 1.2], [1.54, 2.2], [2.22, 3.0], [3.47, 3.46], [5.02, 3.72], [7.08, 4.04]]), rim: { r: 4.04, z: 7.1 }, opaque: true, squash: 1, body: ['saucer', 'kopicup'], shadow: 'sh_cup', half: 7.4, tall: 7.1 },
  classic: { z0: 1.42, full: 6.6, brim: 7.55, r: lin([[1.40, 1.2], [1.74, 2.2], [2.37, 2.86], [3.22, 3.20], [4.82, 3.43], [6.62, 3.57], [7.9, 3.64]]), rim: { r: 3.64, z: 7.92 }, opaque: true, squash: 1, body: ['saucer_classic', 'cup_classic'], shadow: 'sh_classic', half: 7.45, tall: 8.05 },
  mug: { z0: 1.15, full: 7.5, brim: 9.1, r: lin([[1.0, 3.5], [1.4, 3.72], [2.1, 3.79], [9.5, 3.82]]), rim: { r: 3.47, z: 9.45 }, squash: 1, body: ['mug'], shadow: 'sh_mug', half: 4.2, tall: 9.5 },
  tall: { z0: 1.35, full: 10.5, brim: 14.1, r: lin([[1.2, 2.86], [1.6, 3.06], [2.4, 3.2], [14.6, 3.73]]), rim: { r: 3.52, z: 14.6 }, squash: 1, body: ['tall'], shadow: 'sh_tall', half: 3.8, tall: 14.7 },
  bag: { z0: 0.06, full: 7.2, brim: 9.7, r: lin([[0, 2.4], [0.25, 3.3], [0.9, 4.08], [2.4, 4.66], [4.6, 4.82], [6.8, 4.68], [8.6, 4.38], [10.2, 4.1], [14.6, 4.0]]), rim: { r: 4.0, z: 14.4 }, squash: 0.8, body: ['bag_open'], shade: 'bag_shade', shadow: 'sh_bag', half: 4.8, tall: 14.8 },
};
for (const v of Object.values(VESSELS)) { // height for a given amount of liquid
  const n = 160, top = v.brim + 0.6, cum = [0]; for (let i = 1; i <= n; i++) { const z = lerp(v.z0, top, (i - 0.5) / n); cum.push(cum[i - 1] + v.r(z) ** 2); }
  const fi = ((v.full - v.z0) / (top - v.z0)) * n, unit = lerp(cum[Math.floor(fi)], cum[Math.ceil(fi)], fi % 1);
  v.levelAt = (f) => { const t = f * unit; let i = 0; while (i < n && cum[i + 1] < t) i++; return i >= n ? top : lerp(v.z0, top, (i + (t - cum[i]) / (cum[i + 1] - cum[i])) / n); }; v.max = Math.max(...Array.from({ length: 30 }, (_, i) => v.r(lerp(v.z0, v.brim, i / 29))));
  let lo = 0, hi = 4; for (let i = 0; i < 40; i++) { const q = (lo + hi) / 2; if (v.levelAt(q) < v.brim + 0.15) lo = q; else hi = q; } v.hold = lo;   // the most it takes before anything runs over
}
const ICE_VOL = 0.047;

// mouse / touch: where your hand holds the tool, in cm from its business end (x right, y down).
export const TOOLS = {
  kopi: { kind: 'pour', fam: 'kopi', key: 'kopi', start: 13, pour: 40, rate: 0.235, width: 0.62, vx: 24, vy: 8, mouse: [16, 4], touch: [8.5, 6.5] },
  teh: { kind: 'pour', fam: 'teh', key: 'teh', start: 13, pour: 40, rate: 0.235, width: 0.62, vx: 24, vy: 8, mouse: [15.5, 3.5], touch: [8.5, 5.5] },
  water: { kind: 'pour', fam: 'water', key: 'water', start: 12, pour: 36, rate: 0.225, width: 0.62, vx: 22, vy: 8, mouse: [9.8, -3.8], touch: [8.5, 2] },
  evap: { kind: 'pour', fam: 'evap', key: 'evap', start: 42, pour: 74, rate: 0.082, width: 0.36, vx: 15, vy: 4, mouse: [4.4, 4.4], touch: [4.6, 5.2] },
  jug: { kind: 'jug', fam: 'jug', key: 'back', start: 30, pour: 68, rate: 0.85, width: 0.85, vx: 20, vy: 6, mouse: [10.5, 3.2], touch: [5.6, 4.6] },
  condensed: { kind: 'dose', fam: 'spoon', full: 'spoonmilk', what: 'cond', tip: 60, time: 0.95, mouse: [11, -0.8], touch: [8.2, 1.2], from: [1.0, 11.5, 56] },
  sugar: { kind: 'dose', fam: 'spoon', full: 'spoonsugar', what: 'sugar', tip: 52, time: 0.55, mouse: [11, -0.8], touch: [8.2, 1.2], from: [1.6, 9.5, 48] },
  milo: { kind: 'dose', fam: 'spoon', full: 'spoonmalt', what: 'milo', tip: 54, time: 0.65, mouse: [11, -0.8], touch: [8.2, 1.2], from: [1.0, 13.4, 56] },
  ice: { kind: 'scoop', fam: 'scoop', tip: 44, mouse: [11.5, -1.6], touch: [8.8, 0.6], from: [-2.4, 7.0, 38] },
  spoon: { kind: 'stir', fam: 'spoon', mouse: [5.2, -9.4], touch: [4.2, -6.2], from: [0, 2.4, 78] },
  butter: { kind: 'drop', sprite: 'butterpat', mouse: [0, 0.4], touch: [0, 3.0], from: [-4.3, 1.2, 0] },
  ginger: { kind: 'drop', sprite: 'gingerbits', mouse: [0, 0.4], touch: [0, 3.0], from: [-2, 0.9, 0] },
  towel: { kind: 'wipe', sprite: 'towelhand', mouse: [0, 0], touch: [0, 1.2], from: [0, -8, 0] },
  cup: { kind: 'vessel', mouse: [0, -3.4], touch: [0, -1.6] }, classic: { kind: 'vessel', mouse: [0, -3.8], touch: [0, -1.8] }, mug: { kind: 'vessel', mouse: [0, -4], touch: [0, -2] }, tall: { kind: 'vessel', mouse: [0, -6], touch: [0, -3] }, bag: { kind: 'vessel', mouse: [0, -6], touch: [0, -3] },
  toast: { kind: 'side', sprite: 'toast', mouse: [0, -2], touch: [0, 0.6] }, eggs: { kind: 'side', sprite: 'eggs', mouse: [0, -1.5], touch: [0, 0.6] },
};
/** How many bites until it is gone. Each bite has its own picture. */
export const BITES = { toast: 5, eggs: 4 };
const SCOOP_CUBES = [[-5.3, 1.2], [-4.6, -0.55], [-3.3, 1.35], [-2.0, -0.5], [-1.1, 1.0]], SCOOP_TIP = [-6.2, -1.4];

const blob = (rgb, stops) => { let c; return () => { if (!c) { c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [o, a] of stops) r.addColorStop(o, `rgba(${rgb},${a})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } return c; }; };
const dusk = blob('12,34,26', [[0, 0.85], [0.45, 0.5], [1, 0]]), puff = (() => { let c; return () => { if (!c) { c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } return c; }; })();

// ------------------------------------------------------------------ drawing a filled vessel (shared with the served card)
function silhouette(ctx, V, x, y, S, zb, zt, skew = 0) {
  const n = 16, py = (z) => y - z * CE * S, rt = V.r(zt) * S, k = rt * skew; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const z = lerp(zt, zb, i / n), px = x - V.r(z) * S; i ? ctx.lineTo(px, py(z)) : ctx.moveTo(px, py(z) - k); }
  ctx.ellipse(x, py(zb), V.r(zb) * S, V.r(zb) * SE * V.squash * S, 0, Math.PI, 0, true);
  for (let i = 1; i <= n; i++) { const z = lerp(zb, zt, i / n); ctx.lineTo(x + V.r(z) * S, py(z) + (i === n ? k : 0)); }
  ctx.ellipse(x, py(zt), rt, rt * SE * V.squash, Math.atan(skew), 0, Math.PI, true); ctx.closePath();
}

export function drawVessel(ctx, art, x, y, S, st, { inside = null, shadow = 1 } = {}) {
  const V = VESSELS[st.type], py = (z) => y - z * CE * S, lift = st.lift || 0, m = st.mix, q = concentrations(m), milk = q.e + q.c;
  const clear = clamp(1 - milk * 22 - q.ml * 14), wet = st.level > V.z0 + 0.03 && volume(m) > 0.004, tie = st.tie || 0;
  if (shadow) art.draw(ctx, V.shadow, x + lift * S * 0.35, y + lift * S * CE, S * (1 + lift * 0.012), { alpha: shadow * (V.opaque ? 0.85 : 0.5) / (1 + lift * 0.28) });
  if (V.opaque && (lift > 0.02 || st.tip) && st.home !== undefined) art.draw(ctx, V.body[0], x, st.home, S);   // a cup of china leaves its saucer on the table
  if (st.tip) { ctx.save(); ctx.translate(x, y - 3.4 * S); ctx.rotate(st.tip); ctx.translate(-x, -(y - 3.4 * S)); }
  if (V.opaque) for (const n of V.body) if (n !== V.body[0] || !(st.home !== undefined && (lift > 0.02 || st.tip))) art.draw(ctx, n, x, y, S);
  ctx.save();
  if (V.opaque) { ctx.beginPath(); ctx.ellipse(x, py(V.rim.z), V.rim.r * S, V.rim.r * SE * S, 0, 0, TAU); ctx.clip(); } else { silhouette(ctx, V, x, y, S, V.z0, Math.max(V.rim.z, st.level + 0.01)); ctx.clip(); }
  if (wet) {
    const r = V.r(st.level), yl = py(st.level), rx = r * S, ry = r * SE * V.squash * S, skew = Math.tan(clamp((st.slosh || 0) - (st.tip || 0), -0.3, 0.3)), op = clamp(milk * 9 + q.ml * 1.3);
    st.fluid.height = V.brim - V.z0;
    if (!V.opaque) {
      ctx.save(); silhouette(ctx, V, x, y, S, V.z0, st.level, skew); ctx.clip();
      const tot = st.painter.paintBody(st.fluid, { k: q.k, t: q.t, ml: q.ml, level: st.level - V.z0, depth: (st.level - V.z0) * CE + 1.1, radius: V.max, rTop: r, squash: V.squash, froth: (st.froth || 0) * 0.9, clear, reuse: st.reuse === 1 || st.reuse === 3 });
      ctx.save(); ctx.translate(x, yl); ctx.transform(1, skew, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(st.painter.body, -V.max * S, 0, 2 * V.max * S, tot * S); ctx.restore();
      if (art.has(st.type + '_full')) { ctx.globalCompositeOperation = 'screen'; art.draw(ctx, st.type + '_full', x, y, S); ctx.globalCompositeOperation = 'source-over'; }
      if (V.shade) { ctx.globalCompositeOperation = 'multiply'; art.draw(ctx, V.shade, x, y, S, { alpha: 0.78 }); ctx.globalCompositeOperation = 'source-over'; }
      for (const c of st.cubes || []) if (c.z - 1.15 < st.level) { ctx.save(); ctx.beginPath(); ctx.rect(x - rx * 1.3, yl + c.d * ry * 0.5, rx * 2.6, S * 30); ctx.clip(); art.draw(ctx, 'ice', x + c.x * S, py(c.z) + c.d * ry * 0.5, S * c.s, { frame: art.meta.ice?.frames[c.i], rot: c.a, alpha: lerp(0.66, 0.30, op) }); ctx.restore(); }
      if (st.straw) straw(ctx, art, V, x, y, S, 0.16 * (1 - op), yl, true);
      ctx.restore();
    }
    st.painter.paintTop(st.skin, { k: q.k, t: q.t, ml: q.ml, condShare: milk > 0 ? q.c / milk : 0, froth: st.froth || 0, ripple: st.ripple || 0, rippleT: st.time || 0, clear, tilt: st.slosh || 0, reuse: st.reuse === 2 || st.reuse === 3 });
    ctx.save(); ctx.translate(x, yl); ctx.transform(1, skew, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(st.painter.top, -rx, -ry, rx * 2, ry * 2);
    ctx.lineWidth = Math.max(1, S * 0.07); ctx.strokeStyle = `rgba(255,236,205,${0.22 + 0.2 * op})`; ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.985, ry * 0.975, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    if (V.opaque) { const g = ctx.createRadialGradient(rx * 0.18, ry * 0.4, ry * 0.4, 0, 0, rx); g.addColorStop(0, 'rgba(20,8,2,0)'); g.addColorStop(0.72, 'rgba(20,8,2,0)'); g.addColorStop(1, 'rgba(20,8,2,.34)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill(); }
    for (const b of st.bubbles || []) { const bx = Math.cos(b.a) * b.q * rx * 0.95, by = Math.sin(b.a) * b.q * ry * 0.93, br = b.r * S, al = clamp(b.life) * 0.8; ctx.fillStyle = `rgba(255,240,214,${0.16 * al})`; ctx.strokeStyle = `rgba(255,238,210,${0.62 * al})`; ctx.lineWidth = Math.max(0.6, S * 0.03); ctx.beginPath(); ctx.ellipse(bx, by, br, br * 0.72, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = `rgba(255,255,255,${0.8 * al})`; ctx.fillRect(bx - br * 0.45, by - br * 0.4, Math.max(1, br * 0.35), Math.max(1, br * 0.25)); }
    ctx.restore();
    if (m.milo > 0 && m.mixed < 0.8) for (let i = 0; i < 9; i++) { const a = i * 2.4 + (st.time || 0) * 0.05, q2 = 0.25 + 0.68 * ((i * 0.37) % 1), k = (0.16 + 0.13 * ((i * 0.61) % 1)) * S * Math.min(1.2, Math.sqrt(m.milo / 2)); art.draw(ctx, 'mound', x + Math.cos(a) * q2 * rx * 0.88, yl + Math.sin(a) * q2 * ry * 0.85, k * r / 3.6, { alpha: clamp(1.15 - m.mixed / 0.8), sy: 0.7 }); }   // powder floats until you stir it in
    if (inside) inside(ctx);
    if (st.straw && !st.tie) straw(ctx, art, V, x, y, S, 1, yl, false);
    for (const c of [...(st.cubes || [])].sort((a, b) => a.d - b.d)) if (c.z + 1.15 > st.level) { ctx.save(); const wy = yl + c.d * ry * 0.5; ctx.beginPath(); ctx.rect(x - rx * 1.3, y - S * 60, rx * 2.6, wy - (y - S * 60)); ctx.clip(); art.draw(ctx, 'ice', x + c.x * S, py(c.z) + c.d * ry * 0.5, S * c.s, { frame: art.meta.ice?.frames[c.i], rot: c.a }); ctx.restore(); }
    if (m.dust > 0.05) { const up = (st.cubes || []).length ? 0.75 : 0.05, k = Math.min(1.12, Math.sqrt(m.dust)) * S * (r * 0.93) / 2.75; art.draw(ctx, 'mound', x, py(st.level + up) + ry * 0.30, k, { sy: 0.7 + 0.45 * Math.min(1, m.dust) }); }   // the Dinosaur's hill
    for (const f of st.floats || []) if (f.k > 0.02) {
      const fx = x + f.x * S, fy = yl + f.d * ry * 0.6, s = S * f.k; ctx.save(); ctx.beginPath(); ctx.rect(fx - 4 * S, fy - 5 * S, 8 * S, 5 * S + 0.12 * S); ctx.clip();
      art.draw(ctx, f.kind === 'butter' ? 'butterpat' : 'gingerbits', fx, fy + (f.kind === 'butter' ? 0.55 : 1.05) * s, s * (f.kind === 'butter' ? 0.72 : 0.78), { rot: f.a }); ctx.restore();
      if (f.kind === 'butter') { ctx.strokeStyle = `rgba(255,206,92,${0.42 * f.k})`; ctx.lineWidth = S * 0.12; ctx.beginPath(); ctx.ellipse(fx, fy + 0.1 * S, 1.45 * s, 0.62 * s, 0, 0, TAU); ctx.stroke(); }
    }
    for (const o of st.oil || []) { ctx.fillStyle = `rgba(255,210,96,${0.34 * o.k})`; ctx.strokeStyle = `rgba(255,236,170,${0.5 * o.k})`; ctx.lineWidth = Math.max(0.6, S * 0.03); ctx.beginPath(); ctx.ellipse(x + o.x * rx * 0.85, yl + o.d * ry * 0.85, o.r * S, o.r * S * 0.5, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  } else {
    if (m.milo > 0) art.draw(ctx, 'mound', x, py(V.z0 + 0.05), S * 0.78 * Math.sqrt(Math.min(4, m.milo) / 2) * Math.min(1, V.r(V.z0 + 0.6) / 3), {});
    if (m.sugar > 0 || (m.ginger && !wet)) { const b = V.z0 + 0.1; if (!V.opaque && m.sugar > 0) { ctx.fillStyle = 'rgba(250,248,240,.95)'; ctx.beginPath(); ctx.ellipse(x, py(b), 1.25 * S * Math.sqrt(m.sugar), 0.5 * S * Math.sqrt(m.sugar), 0, 0, TAU); ctx.fill(); } }
    for (const f of st.floats || []) art.draw(ctx, f.kind === 'butter' ? 'butterpat' : 'gingerbits', x + f.x * S, py(V.z0 + 0.4), S * 0.75, { rot: f.a });
    for (const c of st.cubes || []) art.draw(ctx, 'ice', x + c.x * S, py(c.z) + c.d * S * 0.6, S * c.s, { frame: art.meta.ice?.frames[c.i], rot: c.a });
    if (inside) inside(ctx);
  }
  if (st.stain > st.level + 0.3) { const r = V.r(st.stain) * S, yy = py(st.stain); ctx.strokeStyle = 'rgba(112,66,34,.34)'; ctx.lineWidth = Math.max(1, S * 0.10); ctx.beginPath(); ctx.ellipse(x, yy, r * 0.985, r * SE * V.squash * 0.985, 0, Math.PI, TAU); ctx.stroke(); }   // tide mark left by what you drank
  ctx.restore();
  if (!V.opaque) {
    if (st.type === 'bag') { const o = 1 - clamp((tie - 0.35) / 0.4), c = clamp((tie - 0.3) / 0.4); if (o > 0) art.draw(ctx, 'bag_open', x, y, S, { alpha: o }); if (c > 0) { if (st.straw) straw(ctx, art, V, x, y, S, c, 0, false); art.draw(ctx, 'bag_tied', x, y, S, { alpha: c }); } }
    else {
      if (wet) { // the thick base picks up the colour of the drink; the empty-glass layer only shows where there is no drink
        const col = averageTint(m), g = ctx.createLinearGradient(0, py(V.z0), 0, py(-0.2)); g.addColorStop(0, css(col, 0.80)); g.addColorStop(1, css(col, 0.26)); ctx.save(); silhouette(ctx, V, x, y, S, 0.12, V.z0 + 0.12); ctx.clip(); silhouette(ctx, V, x, y, S, V.z0, st.level); ctx.rect(x + 40 * S, y - 60 * S, -80 * S, 90 * S); ctx.clip('evenodd'); ctx.fillStyle = g; ctx.fillRect(x - 9 * S, py(V.z0 + 3), 18 * S, 12 * S); ctx.restore();
        ctx.save(); silhouette(ctx, V, x, y, S, V.z0 + 0.05, st.level, Math.tan(st.slosh || 0)); ctx.rect(x + 40 * S, y - 60 * S, -80 * S, 90 * S); ctx.clip('evenodd'); art.draw(ctx, V.body[0], x, y, S); ctx.restore();
        ctx.save(); silhouette(ctx, V, x, y, S, V.z0, st.level); ctx.clip(); art.draw(ctx, V.body[0], x, y, S, { alpha: 0.16 }); ctx.restore();
      } else art.draw(ctx, V.body[0], x, y, S);
    }
  }
  if (st.tip) ctx.restore();
}
function straw(ctx, art, V, x, y, S, alpha, waterY, under) {
  ctx.save(); if (V === VESSELS.bag) { art.draw(ctx, 'straw', x + 0.9 * S, y - 9.6 * CE * S, S * 0.62, { rot: 0.24, alpha }); ctx.restore(); return; }
  ctx.beginPath(); if (under) ctx.rect(x - 20 * S, waterY, 40 * S, 40 * S); else ctx.rect(x - 20 * S, y - 60 * S, 40 * S, waterY + 0.25 * S - (y - 60 * S)); ctx.clip(); art.draw(ctx, 'straw', x - 0.9 * S, y - (V.z0 + 0.4) * CE * S, S * 0.98, { rot: 0.15, alpha }); ctx.restore();
}

// ------------------------------------------------------------------ the stage
export class Stage {
  constructor({ canvas, art, sound, hooks }) {
    Object.assign(this, { canvas, art, sound, hooks, S: 16, cx: 200, baseY: 400, W: 0, H: 0, dpr: 1, time: 0, ptr: { x: 0, y: 0 }, calm: false }); this.ctx = canvas.getContext('2d');
    this.fluid = new Fluid(); this.skin = new Skin(); this.painter = new Painter(); this.brewed = false; this.reset();
  }
  reset() {
    Object.assign(this, { mix: blankMix(), cup: null, level: 0, froth: 0, cubes: [], floats: [], oil: [], parcels: [], bits: [], spills: [], bubbles: [], steam: [], tool: null, homing: [], script: null, tie: 0, pull: null, carry: null, ripple: 0, blend: 0, held: 0, sides: [], still: 0, pulls: 0, dirty: true, served: false, table: null, sip: null, chew: null, leaving: null, stain: 0, flood: -9, floodSaid: -9, floodOf: '', added: '', mark: null });
    this.sound?.hush();
    this.fluid.reset(); this.skin.reset(); this.painter.bodyDone = 0; this.painter.topDone = false;
  }
  /** Where the counter is and how big things are (S = px per cm). Whatever is on the counter moves and scales with it. */
  layout(o) {
    const k = o.S / (this.S || o.S), fx = this.cx ?? o.cx, fy = this.baseY ?? o.baseY, at = (p) => { p.x = o.cx + (p.x - fx) * k; p.y = o.baseY + (p.y - fy) * k; if (p.floor) p.floor = o.baseY + (p.floor - fy) * k; }; Object.assign(this, o);
    const c = this.canvas, w = Math.round(o.W * o.dpr), h = Math.round(o.H * o.dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    if (this.cup) this.cup.x = o.cx + (this.cup.x - fx) * k; for (const a of [this.spills, this.bits, this.parcels, this.steam]) a.forEach(at); if (this.table) this.setFood(); else this.sides.forEach(at);
  }
  get V() { return this.cup ? VESSELS[this.cup.type] : null; }
  cupY() { return this.baseY - (this.cup?.lift || 0) * this.S; }
  mouth() { const V = this.V; return { x: this.cup.x, y: this.cupY() - V.rim.z * CE * this.S, r: V.rim.r * this.S }; }
  surfY() { return this.cupY() - Math.max(this.level, this.V.z0) * CE * this.S; }
  iceVol() { return this.cubes.length * ICE_VOL * clamp(volume(this.mix) / 0.25); }
  /** 0 paint everything, 1 keep the body, 2 keep the surface, 3 keep both. Slow phones alternate; a drink at rest is left alone. */
  reuse() { if (this.still > 9.5 && this.ripple < 0.01 && Math.abs(this.cup.slosh) < 0.002 && !this.tool?.dip) return 3; return this.slow ? 1 + ((this.frames = (this.frames || 0) + 1) & 1) : 0; }
  /** A frozen, independent copy of the drink, so the counter can be wiped while the poster keeps the picture. */
  snapshot() { const v = this.view(), each = (a) => a.map((x) => ({ ...x })); return { ...v, mix: { ...this.mix }, fluid: this.fluid.copy(), skin: this.skin.copy(), painter: new Painter(), cubes: each(this.cubes), floats: each(this.floats), oil: each(this.oil), bubbles: each(this.bubbles), lift: 0, slosh: 0, tip: 0, reuse: 0, ripple: 0 }; }
  view() { return { type: this.cup.type, lift: this.cup.lift, level: this.level, mix: this.mix, fluid: this.fluid, skin: this.skin, painter: this.painter, cubes: this.cubes, floats: this.floats, oil: this.oil, froth: this.froth, slosh: this.cup.slosh, ripple: this.ripple, bubbles: this.bubbles, tie: this.tie, time: this.time, tip: this.cup.tip || 0, stain: this.stain, home: this.table ? this.baseY : undefined, reuse: this.reuse(), straw: this.served && (this.mix.ice > 2 || this.cup.type === 'bag') }; }
  touchMix(what) { this.dirty = what || true; this.still = 0; }
  // ---- the customer's side: a clean table, a drink to finish and food to eat
  setTable(mix, food = []) {
    this.reset(); const V = VESSELS[mix.vessel]; this.brew = null; this.mix = { ...mix }; this.served = true; this.tie = mix.tied ? 1 : 0; this.table = { full: volume(mix), food, eaten: false }; this.cup = { type: mix.vessel, x: this.cx, lift: 0, v: 0, slosh: 0, sv: 0, tip: 0 };
    this.fluid.shape((z) => V.r(lerp(V.z0, V.brim, z)) / V.max); const q = concentrations(mix); this.level = V.levelAt(volume(mix) + mix.ice * ICE_VOL); this.fluid.level((this.level - V.z0) / (V.brim - V.z0)); this.fluid.fill(q.e, q.c); this.skin.m.fill(Math.min(1, q.e + q.c)); this.stain = this.level;
    for (let i = 0; i < Math.min(5, mix.ice); i++) this.cubes.push({ x: [-1.5, 1.45, -0.05, 1.2, -1.2][i], z: this.level - [-0.05, 0.1, -0.35, 1.9, 2.1][i], d: [-0.5, 0.35, 0.75, -0.5, 0.1][i], vx: 0, vz: 0, a: [0.2, -0.3, 0.5, 0.1, -0.2][i], va: 0, i: i % 6, s: 1.04 });
    if (mix.butter) this.floats.push({ kind: 'butter', x: -0.7, d: 0.1, k: 0.8, a: 0.1 }); if (mix.ginger) this.floats.push({ kind: 'ginger', x: 0.9, d: 0.3, k: 1, a: -0.1 }); this.froth = mix.pulls >= 2 ? 0.85 : 0; if (!mix.ice) for (let i = 0; i < 14; i++) this.foam(0.6, 0.3); this.setFood();
  }
  setFood() { this.sides = this.table.food.map((id) => { const old = this.sides.find((s) => s.id === id), at = this.foodAt?.(id, this.table.food.length) || { x: this.cx, y: this.baseY, s: this.S }; return { id, drop: 0, n: old?.n || 0, nudge: 0, ...at }; }); }
  get finished() { return !!this.table && this.table.dry && this.sides.every((s) => s.n >= BITES[s.id]); }
  /** One sip for a click; keeps going while you hold. */
  startSip() { if (!this.table || this.table.dry) return false; this.sip = { t: this.sip?.t && this.sip.t < 0.2 ? this.sip.t : 0, hold: true, next: 0 }; return true; }
  endSip() { if (this.sip) this.sip.hold = false; }
  bite(id) {
    const f = this.sides.find((s) => s.id === id); if (!f || f.n >= BITES[id]) return false; f.n++; f.nudge = 1; const S = f.s; if (id === 'toast') { this.sound?.crunch(1); for (let i = 0; i < 12; i++) this.bits.push({ type: 'crumb', x: f.x + rnd(0, 4) * S, y: f.y - rnd(2, 4.6) * S, vx: rnd(-14, 22) * S, vy: -rnd(8, 46) * S, in: 2, floor: f.y + rnd(0.2, 2.4) * S, r: rnd(0.07, 0.2), col: rnd() < 0.5 ? '#c98a45' : '#f1dcae' }); } else this.sound?.squish();
    this.hooks.ate(id, BITES[id] - f.n); if (this.finished) this.hooks.finished(); return true;
  }
  stepTable(dt) {
    const T = this.table, c = this.cup, straw = this.mix.ice > 2 || c.type === 'bag', on = this.sip && (this.sip.hold || this.sip.t < 0.55) && !T.dry; for (const f of this.sides) f.nudge *= Math.exp(-dt * 9);
    if (on) {
      const sp = this.sip; sp.t += dt; if ((sp.next -= dt) <= 0) { sp.next = 0.42; this.sound?.sip(straw ? 0.8 : 1); } const m = this.mix, v = volume(m), f = Math.max(0, (v - T.full * 0.34 * dt) / Math.max(v, 1e-6)); for (const k of ['kopi', 'teh', 'water', 'evap', 'cond', 'sugar', 'milo', 'dust']) m[k] *= f; this.froth *= 0.25 + 0.75 * f; this.still = 0; this.ripple = Math.max(this.ripple, 0.3); this.bubbles = this.bubbles.filter(() => rnd() > dt * 0.6);
      if (volume(m) < T.full * 0.03) { for (const k of ['kopi', 'teh', 'water', 'evap', 'cond', 'sugar', 'milo', 'dust']) m[k] = 0; T.dry = true; this.sip = null; this.froth = 0; this.bubbles = []; if (straw) this.sound?.gurgle(); else this.sound?.clink(0.7, c.type); this.hooks.drank(0); if (this.finished) this.hooks.finished(); } else this.hooks.drank(volume(m) / T.full);
    } else if (this.sip) this.sip = null;
    const up = on && !straw ? 1 : 0; c.lift += (up * 2.6 - c.lift) * near(up ? 9 : 11, dt); c.tip = (c.tip || 0) + ((up ? -0.17 : 0) - (c.tip || 0)) * near(9, dt); if (Math.abs(c.tip) < 0.002) c.tip = 0; if (on && straw) c.x = this.cx + Math.sin(this.time * 22) * 0.05 * this.S; else c.x += (this.cx - c.x) * near(10, dt);
    if (this.chew && (this.chew.t += dt) > 0.55) { this.chew.t = 0; if (!this.bite(this.chew.id)) this.chew = null; }
  }
  /** Served: the cup and plates slide off to the customer, then the counter is yours again. */
  takeAway(done) { if (this.tool) this.release(); this.script = null; this.leaving = { t: 0, done }; }
  stepLeaving(dt) { const L = this.leaving, v = (L.t += dt) * L.t * 150 * this.S; if (this.cup) this.cup.x += v * dt * 6; for (const s of this.sides) s.x += v * dt * 6; if (L.t > 0.52) { this.leaving = null; L.done(); } }

  busy() { return !!(this.tool || this.script || this.parcels.length || this.bits.length || this.carry || this.pull); }

  // ---- brewing: the sock sits in the pot until you have dunked it
  startBrew(kind = 'kopi') { this.brew = { kind, y: 0, v: 0, want: 0, dips: 0, up: false, dark: 0, leave: 0, grab: null, drip: 0, wob: 0 }; }
  get BS() { return this.S * 0.84; }   // the pot stands a little further back, so the sock has room to rise
  brewXY() { return { x: this.cx + 0.9 * this.S, y: this.baseY + 0.4 * this.S }; }
  finishBrew() { const b = this.brew; if (!b) return; const p = this.brewXY(), f = this.art.frame(b.kind, 0); this.brew = null; this.brewed = true; if (f) this.homing.push({ id: b.kind, P: { x: p.x + ((f.tx - f.ox) / f.ppu) * this.BS, y: p.y + ((f.ty - f.oy) / f.ppu) * this.BS }, th: 0, s: this.BS, t: 0, load: 1 }); else this.hooks.home(b.kind); this.hooks.brewed(b.kind); }

  // ---- picking things up
  /** What is under the finger on the counter itself? */
  pick(x, y) {
    if (this.table) { for (const f of [...this.sides].reverse()) if (f.n < BITES[f.id] && Math.abs(x - f.x) < 8.4 * f.s && y < f.y + 4.4 * f.s && y > f.y - 7.5 * f.s) return 'bite:' + f.id; const V = this.V; return !this.table.dry && Math.abs(x - this.cup.x) < (V.half + 2) * this.S && y < this.baseY + 4.6 * this.S && y > this.baseY - (V.tall * CE + 5) * this.S ? 'sip' : null; }
    const S = this.S; if (this.brew && !this.brew.leave) { const p = this.brewXY(), B = this.BS; if (Math.abs(x - p.x) < 13 * B && y < p.y + 3 * B && y > p.y - 34 * B) return 'sock'; }
    if (this.cup) {
      const m = this.mouth(), V = this.V; if (this.cup.type === 'bag' && !this.mix.tied && volume(this.mix) > 0.2 && Math.abs(x - m.x) < 6.5 * S && y < m.y + 5 * S && y > m.y - 7 * S) return 'string';
      if (Math.abs(x - this.cup.x) < (V.half + 1.6) * S && y < this.cupY() + 4.6 * S && y > m.y - 3 * S) return 'vessel';
    }
    for (const s of this.sides) if (Math.abs(x - s.x) < 7 * S && Math.abs(y - s.y + 1.5 * S) < 5 * S) return 'side:' + s.id; return null;
  }
  grabStage(what, x, y) {
    this.ptr = { x, y }; if (what === 'sip') return this.startSip(); if (what.startsWith('bite:')) { this.chew = { id: what.slice(5), t: 0 }; return this.bite(this.chew.id); } if (what === 'sock') { this.brew.grab = { y, y0: this.brew.y }; return true; }
    if (what === 'string') { this.pull = { y }; return true; }
    if (what === 'vessel') { this.carry = { dx: this.cup.x - x, y, l0: this.cup.lift }; this.sound?.tap(); return true; }
    if (what.startsWith('side:')) { const i = this.sides.findIndex((s) => s.id === what.slice(5)), s = this.sides[i]; this.sides.splice(i, 1); this.tool = this.makeTool(s.id, { x: s.x, y: s.y, s: this.S }, x, y, false); return true; } return false;
  }
  makeTool(id, slot, x, y, touch) {
    const d = TOOLS[id], S = slot.s; let P = { x: slot.x, y: slot.y }, th = 0; const f = d.fam && this.art.frame(d.fam, 0);
    if (d.from) { P = { x: slot.x + d.from[0] * S, y: slot.y - d.from[1] * CE * S }; th = d.from[2]; } else if (f) P = { x: slot.x + ((f.tx - f.ox) / f.ppu) * S, y: slot.y + ((f.ty - f.oy) / f.ppu) * S };
    return { id, d, P, V: { x: 0, y: 0 }, off0: { x: P.x - x, y: P.y - y }, k: 0, th, s0: S, load: 1, cubes: 5, touch, sway: 0, sv: 0, ax: 0, seg: Math.random(), age: 0, shake: 0, high: 0 };
  }
  grab(id, slot, x, y, touch) { if (this.tool) this.release(); this.script = null; this.ptr = { x, y }; this.tool = this.makeTool(id, slot, x, y, touch); this.hooks.away(id); this.sound?.pick(TOOLS[id].kind, id); }
  move(x, y) { this.ptr = { x, y }; }
  release() {
    this.sound?.hush(); if (this.table) { this.endSip(); this.chew = null; return; }
    if (this.brew?.grab) { this.brew.grab = null; return; }
    if (this.pull) { this.pull = null; if (!this.mix.tied) this.sound?.tap(); return; }
    if (this.carry) { this.carry = null; if (this.cup) this.cup.v = 0; return; }
    const t = this.tool; if (!t) return; this.tool = null; const S = this.S, k = t.d.kind;
    if (k === 'vessel' && this.onStage(t.P)) { const no = this.hooks.gate(t.id); if (no) { this.hooks.slip(no, t.id); this.goHome(t); return; } this.place(t.id, t.P); return; }
    if (k === 'side' && this.onStage(t.P)) { const side = t.P.x < this.cx ? -1 : 1; this.sides = this.sides.filter((s) => { if (Math.sign(s.x - this.cx) === side) { this.goHome(this.makeTool(s.id, { x: s.x, y: s.y, s: S }, s.x, s.y, false)); return false; } return true; }); this.sides.push({ id: t.id, x: clamp(t.P.x, this.cx - this.range, this.cx + this.range), y: this.baseY + clamp((t.P.y - this.baseY) / S, -3.2, 2.6) * S, drop: Math.max(0, (this.baseY - t.P.y) / S) }); this.sound?.clink(0.7); this.hooks.dropped(t.id); return; }
    if (k === 'drop' && this.cup) { const m = this.mouth(); if (Math.abs(t.P.x - m.x) < m.r * 1.45 && t.P.y < m.y + 3.5 * S && t.P.y > m.y - 26 * S) { const no = this.hooks.gate(t.id); if (no) this.hooks.slip(no, t.id); else { this.bits.push({ type: t.id, x: lerp(t.P.x, m.x, 0.7), y: Math.min(t.P.y, m.y - 1.2 * S), vx: 0, vy: 20 * S, a: t.sway, va: rnd(-2, 2), in: 0, life: 9 }); this.homing.push({ id: t.id, silent: true, t: 0.7, P: t.P, th: 0, s: S, load: 0 }); return; } } }
    this.goHome(t);
  }
  onStage(P) { return Math.abs(P.x - this.cx) < this.range + 5 * this.S && P.y > this.baseY - 24 * this.S && P.y < this.baseY + 9 * this.S; }
  goHome(t) { this.homing.push({ id: t.id, P: { ...t.P }, th: t.th, s: lerp(t.s0, this.S, ease(t.k)), t: 0, load: t.load, cubes: t.cubes }); }
  place(type, P) {
    if (this.brew) this.finishBrew(); const old = this.cup, lift = Math.max(0, (this.baseY - P.y) / this.S), x = clamp(P.x, this.cx - this.range, this.cx + this.range);
    if (old) this.homing.push({ id: old.type, P: { x: old.x, y: this.cupY() }, th: 0, s: this.S, t: 0, load: 1 });
    this.cup = { type, x, lift: Math.max(lift, 0.8), v: 0, slosh: 0, sv: 0, home: this.cx }; this.mix.vessel = type; this.mix.tied = false; this.tie = 0; this.pull = null; this.held = 0; this.fluid.shape((z01) => { const V = VESSELS[type]; return V.r(lerp(V.z0, V.brim, z01)) / V.max; }); if (volume(this.mix) > 0) { this.level = VESSELS[type].z0; } this.touchMix('vessel'); this.hooks.placed(type);
  }

  // ---- letting the counter do it for you (tap or keyboard): the same physics, with a steady hand
  auto(id, slot) { if (this.tool || this.script) return false; if (id === 'sock') { if (!this.brew) return false; this.script = this.dunk(); this.script.next(); return true; } if (id === 'string') { this.script = this.tieUp(); this.script.next(); return true; } const d = TOOLS[id]; if (!d) return false; const x = slot.x, y = slot.y - 3 * slot.s; this.grab(id, slot, x, y, false); this.script = this.hand(id, d); this.script.next(); return true; }
  *dunk() { const S = this.BS, p = this.brewXY(); for (let i = this.brew.dips; i < 3; i++) { this.grabStage('sock', p.x, p.y); for (let t = 0; t < 1.0; ) { t += yield; if (!this.brew) return; this.ptr = { x: p.x, y: p.y - Math.sin(Math.min(1, t) * Math.PI) * 8.6 * S * CE }; } if (this.brew) this.brew.grab = null; yield; } }
  *tieUp() { const m = this.mouth(); this.grabStage('string', m.x, m.y); for (let t = 0; t < 1.1 && !this.mix.tied; ) { t += yield; this.ptr = { x: m.x, y: m.y - ease(Math.min(1, t)) * 8.5 * this.S }; } this.release(); }
  *hand(id, d) {
    const S = this.S, self = this, to = (P) => ({ x: P.x + d.mouse[0] * S, y: P.y + d.mouse[1] * S });
    const go = function* (P, T, arc = 0) { const a = { ...self.ptr }, b = to(P); for (let t = 0; t < T; ) { t += yield; const e = ease(Math.min(1, t / T)); self.ptr = { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) - Math.sin(e * Math.PI) * arc * S }; if (self.tool?.id !== id) return; } };
    if (d.kind === 'vessel') { yield* go({ x: this.cx, y: this.baseY - 1.2 * S }, 0.6, 4); this.release(); return; }
    if (d.kind === 'side') { const s = id === 'toast' ? -1 : 1; yield* go({ x: this.cx + s * this.range * 0.92, y: this.baseY - 1.5 * S }, 0.6, 3); this.release(); return; }
    if (d.kind === 'wipe') { const sp = this.spills[0], x = sp ? sp.x : this.cx, y = sp ? sp.y : this.baseY + 2 * S; yield* go({ x, y }, 0.4); for (let t = 0; t < 1.3; ) { t += yield; this.ptr = to({ x: x + Math.sin(t * 9) * 6 * S, y: y + Math.cos(t * 5) * S }); } this.release(); return; }
    if (!this.cup) { yield* go({ x: this.cx, y: this.baseY - 14 * S }, 0.4); const no = this.hooks.gate(id); if (no) this.hooks.slip(no, id); else this.hooks.noCup(id); this.release(); return; }
    const m = this.mouth(), over = { x: m.x + 2.6 * S, y: m.y - 3.6 * S };
    if (d.kind === 'pour') { const have = this.mix[d.key]; yield* go(over, 0.5, 2); for (let t = 0; t < 7; ) { t += yield; if (!this.tool || this.tool.refused || this.tool.stop) break; const cap = this.hooks.limit(id, true), v = cap ? (cap.key === 'total' ? volume(this.mix) : this.mix[cap.key]) : 0; if (cap ? v >= cap.max - 0.018 : this.mix[d.key] - have > (d.key === 'evap' ? 0.1 : 0.185)) break; if (this.level >= this.V.brim - 0.1) break; } this.release(); return; }
    if (d.kind === 'dose' || d.kind === 'scoop') { yield* go({ x: m.x + 1.4 * S, y: m.y - 3.2 * S }, 0.5, 2); for (let t = 0; t < 2.6; ) { t += yield; if (!this.tool || this.tool.refused || (d.kind === 'dose' ? this.tool.load <= 0 : this.tool.cubes <= 0)) break; } for (let t = 0; t < 0.12; ) t += yield; this.release(); return; }
    if (d.kind === 'drop') { yield* go({ x: m.x, y: m.y - 3.4 * S }, 0.5, 2); this.release(); return; }
    if (d.kind === 'stir') { const sy = this.surfY(), r = m.r * 0.62; yield* go({ x: m.x + r, y: sy }, 0.5, 5); for (let t = 0; t < 3.4; ) { t += yield; if (!this.tool || this.tool.refused) break; this.ptr = to({ x: m.x + Math.cos(t * 9) * r, y: sy + Math.sin(t * 9) * r * 0.45 }); if (this.mix.mixed >= 1 && t > 1.2) break; } yield* go({ x: m.x + r, y: m.y - 9 * S }, 0.25); this.release(); return; }
    if (d.kind === 'jug') { for (let i = 0; i < 3; i++) { yield* go({ x: m.x + 2.4 * S, y: m.y - 0.8 * S }, 0.32); for (let t = 0; t < 0.6; ) { t += yield; if (!this.tool || this.tool.refused) { this.release(); return; } } yield* go({ x: m.x + 2.4 * S, y: m.y - 13 * S }, 0.42); for (let t = 0; t < 1.5; ) { t += yield; if (this.held <= 0.01) break; } } this.release(); }
  }

  // ---- one tick
  update(dt) {
    this.time += dt; if (this.script) { const r = this.script.next(dt); if (r.done) this.script = null; }
    if (this.brew) this.stepBrew(dt); if (this.table) this.stepTable(dt); else if (this.cup) this.stepCup(dt); if (this.tool) this.stepTool(this.tool, dt); this.stepStream(dt); this.stepBits(dt); this.stepDrink(dt); this.stepHoming(dt); this.stepAir(dt); if (this.leaving) this.stepLeaving(dt);
    if (this.dirty) { const w = this.dirty; this.dirty = false; this.hooks.change(this.mix, w); }
  }
  stepBrew(dt) {
    const b = this.brew, S = this.BS; if (b.leave) { b.leave += dt; b.y += dt * (18 + b.leave * 60); if (b.leave > 0.75) this.finishBrew(); return; }
    if (b.demo > 0) b.demo -= dt / 1.9; const goal = b.grab ? clamp(b.grab.y0 + (b.grab.y - this.ptr.y) / (S * CE), 0, 9.6) : b.demo > 0 ? 5 * Math.sin(Math.PI * clamp((0.85 - b.demo) / 0.7)) : 0, v0 = b.y; b.y += (goal - b.y) * near(b.grab ? 22 : 9, dt); b.v = (b.y - v0) / Math.max(dt, 1e-3); b.wob = lerp(b.wob, clamp(b.v * 0.0012, -0.05, 0.05), near(8, dt)); b.dark += (clamp(b.dips / 3) - b.dark) * near(2.5, dt);
    if (b.y > 5.4) b.up = true; if (b.up && b.y < 1.4) { b.up = false; b.dips++; this.sound?.dunk(b.dips); this.hooks.dip(b.dips); for (let i = 0; i < 5; i++) this.puffAt(this.brewXY().x + rnd(-3, 3) * S, this.baseY - 12 * S * CE, 1.3); }
    if (b.y > 2 && (b.drip -= dt) < 0) { b.drip = rnd(0.05, 0.14); const p = this.brewXY(); this.bits.push({ type: 'drip', x: p.x + rnd(-1.4, 1.4) * S, y: p.y - (12.6 + b.y - 10.6) * CE * S, vx: 0, vy: 0, in: 2, col: b.kind === 'teh' ? css(STREAM.teh, 0.9) : '#2a1006', floor: p.y - 11 * CE * S, r: 0.13 }); }
    if (b.dips >= 3 && b.y < 0.5 && !b.grab) { b.hold = (b.hold || 0) + dt; if (b.hold > 0.35) { b.leave = 0.001; this.sound?.lift(); } } if (rnd() < dt * 7) this.puffAt(this.brewXY().x + rnd(-3, 3) * S, this.baseY - 12.4 * S * CE, 1.1);
  }
  stepCup(dt) {
    const c = this.cup, S = this.S; let ax = 0; const x0 = c.x;
    if (this.carry) { const gx = clamp(this.ptr.x + this.carry.dx, this.cx - this.range, this.cx + this.range), gl = clamp((this.carry.y - this.ptr.y) / S + this.carry.l0, 0, 7); c.x += (gx - c.x) * near(16, dt); c.lift += (gl - c.lift) * near(16, dt); c.v = 0; }
    else if (c.lift > 0 || c.v) { c.v -= G * 0.62 * dt; c.lift += c.v * dt; if (c.lift <= 0) { const hit = -c.v; c.lift = 0; c.v = hit > 60 ? hit * 0.2 : 0; this.sound?.clink(clamp(hit / 150, 0.15, 1), c.type); this.ripple = Math.max(this.ripple, clamp(hit / 160)); c.sv += rnd(-1, 1) * clamp(hit / 200) * 1.2; } }
    const vx = (c.x - x0) / Math.max(dt, 1e-3) / S; ax = (vx - (c.vx || 0)) / Math.max(dt, 1e-3); c.vx = vx; const w = 11.5; c.sv += (-w * w * c.slosh - 1.9 * c.sv + clamp(ax, -900, 900) * 0.062) * dt; c.slosh = clamp(c.slosh + c.sv * dt, -0.2, 0.2);
    if (Math.abs(c.slosh) > 0.17 && this.level > this.V.brim - 1.3 && volume(this.mix) > 0.3) { this.spill(c.x + Math.sign(c.slosh) * (this.V.half + 0.8) * S, 0.012, css(averageTint(this.mix))); }
    if (Math.abs(c.sv) > 0.4) this.still = 0;
    if (this.pull) { const p = clamp((this.pull.y - this.ptr.y) / (7 * S)); this.tie = Math.max(0, p); if (p >= 1) { const no = this.hooks.gate('string'); if (no) { this.hooks.slip(no, 'string'); this.pull = null; } else { this.mix.tied = true; this.pull = null; this.sound?.tie(); this.touchMix('tie'); } } } else this.tie += ((this.mix.tied ? 1 : 0) - this.tie) * near(10, dt);
  }
  stepTool(t, dt) {
    const d = t.d, S = this.S; t.age += dt; t.k = Math.min(1, t.k + dt / 0.26); const e = ease(t.k), g = t.touch ? d.touch : d.mouse; let x = this.ptr.x + lerp(t.off0.x, -g[0] * S, e), y = this.ptr.y + lerp(t.off0.y, -g[1] * S, e);
    const m = this.cup && this.mouth(), works = m && !['vessel', 'side', 'drop', 'wipe'].includes(d.kind); let over = works && t.k > 0.55 && x > m.x - m.r * 1.2 && x < m.x + m.r * 2.2 && y < m.y + 3 * S && y > m.y - 34 * S;
    if (d.kind === 'stir') over = works && t.k > 0.55 && Math.abs(x - m.x) < m.r * 1.5 && y > m.y - 2.6 * S && y < this.cupY() + 1 * S;
    const no = over ? this.hooks.gate(t.id) : null; if (over && !t.checked) { t.checked = true; if (no) { t.refused = true; t.shake = 0.42; this.hooks.slip(no, t.id); } else if (this.script && this.brimful && this.hooks.noRoom(t.id)) { t.refused = true; t.shake = 0.42; this.over(t.id, true); } } if (!over && t.checked && (!m || Math.abs(x - m.x) > m.r * 2.4 || y < m.y - 34 * S || y > m.y + 4 * S || d.kind === 'stir')) { t.checked = false; t.refused = false; t.stop = false; } const go = over && !no && !t.refused && !t.stop;
    t.over = over;
    if (over && d.kind !== 'stir') y = Math.min(y, m.y - (d.kind === 'jug' ? 0.7 : 1.0) * S);
    if (d.kind === 'pour' || d.kind === 'jug') this.tipPot(t, dt, go, m, x, y); else if (d.kind === 'dose') this.tipSpoon(t, dt, go, m, x); else if (d.kind === 'scoop') this.tipScoop(t, dt, go, m, x); else if (d.kind === 'stir') { const p = this.stir(t, dt, go, m, x, y); x = p.x; y = p.y; } else if (d.kind === 'wipe') this.wipe(t, dt, x, y); else t.th += (0 - t.th) * near(10, dt);
    if (t.shake > 0) { t.shake -= dt; x += Math.sin(t.shake * 46) * 5 * clamp(t.shake * 4); }
    x += t.ax; const px = t.P.x, k = near(d.kind === 'stir' && t.dip ? 40 : 26, dt); t.P0 = { ...t.P }; t.P.x += (x - t.P.x) * k; t.P.y += (y - t.P.y) * k; const vx = (t.P.x - px) / Math.max(dt, 1e-3) / S; t.sv += (-130 * t.sway - 13 * t.sv - clamp(vx - (t.vx || 0), -60, 60) * 0.9) * dt; t.sway = clamp(t.sway + t.sv * dt, -0.16, 0.16); t.vx = vx;
  }
  tipPot(t, dt, go, m, x, y) {
    const d = t.d, S = this.S, jug = d.kind === 'jug'; let want = go ? d.pour : 0;
    if (jug) { const up = m ? (m.y - y) / S : 0; if (go && this.held < 0.98 && !t.pouring && up < 3.2) { want = 6; const v = volume(this.mix); if (v > 0.15) { this.held = Math.min(1, this.held + dt / 0.42); t.taking = 0.1; this.still = 0; } } else { t.taking = 0; if (!(go && this.held > 0.01 && (t.pouring || up > 4.2))) want = 8; else { t.pouring = true; t.high = Math.max(t.high, up); } } }
    if (t.stop || !go) want = jug ? 6 : 0; t.th += (want - t.th) * near(want > d.start ? 5.2 : t.over ? 11 : 20, dt); const flow = clamp((t.th - d.start) / (d.pour - d.start)) ** 1.15; let fx = 0;
    if (go && m) { const h = Math.max(1, (this.surfY() - t.P.y) / S), T = (-d.vy + Math.sqrt(d.vy * d.vy + 2 * G * h)) / G; fx = m.x + d.vx * T * S * 0.96 - x; } t.ax += ((go ? clamp(fx, -m.r * 2.4, m.r * 2.4) * 0.9 : 0) - t.ax) * near(go ? 7 : 5, dt);
    if (flow > 0.02 && (!jug || this.held > 0)) {
      if (!t.flowing) { t.flowing = true; t.seg = Math.random(); } const n = 3; for (let i = 1; i <= n; i++) { const a = i / n, p = t.P0 || t.P; let dv = (flow * d.rate * dt) / n; if (jug) { dv = Math.min(dv * 1.2, this.held); this.held -= dv; } const vx = -d.vx * S * (0.55 + 0.45 * flow) * (1 + 0.035 * Math.sin(this.time * 17) + 0.025 * Math.sin(this.time * 29)), late = (1 - a) * dt; this.parcels.push({ x: lerp(p.x, t.P.x, a) + vx * late, y: lerp(p.y, t.P.y, a) + (d.vy + G * late / 2) * S * late, vx, vy: (d.vy + G * late) * S, w: d.width * Math.sqrt(flow), key: d.key, id: t.id, dv, seg: t.seg, in: m ? 0 : -1, y0: t.P.y, g: 1 }); }
      const cap = this.hooks.limit(t.id, !!this.script); if (cap && !jug) { const air = this.parcels.reduce((s, p) => s + (p.key === d.key && p.in >= 0 ? p.dv : 0), 0), v = cap.key === 'total' ? volume(this.mix) : this.mix[cap.key]; if (v + air >= cap.max) { t.stop = true; if (!this.script) this.hooks.enough(t.id); } }
    } else if (t.flowing) { t.flowing = false; for (let i = 0; i < 2; i++) this.bits.push({ type: 'drip', x: t.P.x, y: t.P.y, vx: -6 * S, vy: i * 30 * S, in: 0, col: css(d.key === 'back' ? averageTint(this.mix) : STREAM[d.key], d.key === 'water' ? 0.6 : 1), r: 0.12 }); }
    if (jug && t.pouring && this.held <= 0.005) { this.held = 0; t.pouring = false; if (t.high > 6) { this.mix.pulls++; this.touchMix('pull'); } this.hooks.pulled(this.mix.pulls, t.high > 6); t.high = 0; }
    this.sound?.pour(flow > 0.05 && !(jug && this.held <= 0) ? flow : 0, d.key, this.V ? clamp((this.level - this.V.z0) / (this.V.full - this.V.z0)) : 0);
  }
  tipSpoon(t, dt, go, m, x) {
    const d = t.d, S = this.S, milk = d.what === 'cond', dump = t.load > 0 && (go || t.dumping); t.ax += ((go ? clamp(m.x + 0.9 * S - x, -m.r * 2.2, m.r * 2.2) * 0.85 : 0) - t.ax) * near(7, dt); t.th += ((dump ? d.tip : t.load > 0 ? 2 : 14) - t.th) * near(dump ? 6 : 8, dt);
    if (dump && t.th > d.tip * 0.62) {
      if (!t.dumping) { t.dumping = true; t.seg = Math.random(); if (!milk) d.what === 'milo' ? this.sound?.powder() : this.sound?.sugar(); } const dl = Math.min(t.load, dt / d.time); t.load -= dl;
      if (milk) for (let i = 0; i < 2; i++) this.parcels.push({ x: t.P.x + 0.15 * S, y: t.P.y + 0.1 * S, vx: Math.sin(this.time * 6.5 + i * 0.05) * 1.6 * S, vy: 14 * S, w: 0.62 * (0.4 + 0.6 * Math.min(1, t.load * 3)), key: 'condensed', id: t.id, dv: dl / 2, seg: t.seg, in: 0, y0: t.P.y, g: 0.16 });
      else for (let i = 0; i < 7; i++) this.bits.push({ type: 'grain', what: d.what, col: d.what === 'milo' ? (rnd() < 0.7 ? '#5b321a' : '#8a5a34') : null, x: t.P.x + rnd(-0.5, 0.7) * S, y: t.P.y + rnd(-0.3, 0.3) * S, vx: rnd(-14, 6) * S, vy: rnd(0, 30) * S, in: 0, dv: dl / 7, r: rnd(0.05, 0.1) });
      if (t.load <= 0.0001) { t.load = 0; t.dumping = false; }
    }
    if (t.load === 0 && !this.script) { const s = this.hooks.slot(t.id); if (s && Math.hypot(this.ptr.x - s.x, this.ptr.y - (s.y - 4 * s.s)) < Math.max(56, 8 * s.s)) { t.load = 1; t.checked = false; t.refused = false; this.sound?.plop(milk ? 0.8 : 0.3); } }
  }
  tipScoop(t, dt, go, m, x) {
    const d = t.d, S = this.S; t.ax += ((go ? clamp(m.x + 1.0 * S - x, -m.r * 2.2, m.r * 2.2) * 0.85 : 0) - t.ax) * near(7, dt); const dump = t.cubes > 0 && go; t.th += ((dump ? d.tip : 0) - t.th) * near(dump ? 5 : 8, dt); t.wait = (t.wait || 0) - dt;
    if (dump && t.th > 27 && t.wait <= 0) { t.wait = 0.085; t.cubes--; this.bits.push({ type: 'cube', i: (t.cubes + 1) % 6, x: t.P.x + 0.4 * S, y: t.P.y - 0.4 * S, vx: rnd(-14, -4) * S, vy: 20 * S, a: rnd(-0.4, 0.4), va: rnd(-6, 6), in: 0, life: 6 }); this.sound?.ice(0.35); }
    if (t.cubes === 0 && !this.script) { const s = this.hooks.slot(t.id); if (s && Math.hypot(this.ptr.x - s.x, this.ptr.y - (s.y - 4 * s.s)) < Math.max(56, 8 * s.s)) { t.cubes = 5; t.checked = false; t.refused = false; this.sound?.ice(0.8); } }
  }
  stir(t, dt, go, m, x, y) {
    const S = this.S, V = this.V; t.dip = false; if (!go || !(this.level > V.z0 + 0.35)) { t.th += (66 - t.th) * near(9, dt); t.n = null; if (go && this.level <= V.z0 + 0.35) y = Math.min(y, m.y - 0.5 * S); return { x, y }; }
    t.dip = true; const sy = this.surfY(), R = V.r(this.level) * S, lim = 1 - 1.15 / V.r(this.level); let nx = (x - m.x) / R, ny = (y - sy) / (R * SE * V.squash); const q = Math.hypot(nx, ny), hit = q > lim; if (hit) { nx *= lim / q; ny *= lim / q; }
    if (t.n) { const vx = (nx - t.n.x) / Math.max(dt, 1e-3), vy = (ny - t.n.y) / Math.max(dt, 1e-3), sp = Math.hypot(vx, vy); this.skin.splat(nx, ny, 0.30, clamp(vx, -9, 9) * 5.5, clamp(vy, -9, 9) * 5.5); const z01 = clamp((this.level - V.z0) / (V.brim - V.z0)); this.fluid.splat(0.5 + nx * 0.42, z01 * 0.55, 0.15, clamp(vx, -9, 9) * 4.5, Math.abs(vx) * rnd(-3, 5)); this.fluid.splat(0.5 + nx * 0.4, z01 * 0.12, 0.12, clamp(vx, -9, 9) * 3, sp * 3.2);
      const pw = clamp((sp - 0.6) / 5); if (pw > 0) { this.blend = Math.max(this.blend, 0.45 + 0.55 * pw); if (this.mix.mixed < 1) { this.mix.mixed = Math.min(1, this.mix.mixed + pw * dt * 0.62); this.touchMix('stir'); } if (this.mix.dust > 0) { const sunk = Math.min(this.mix.dust, pw * dt * 0.8); this.mix.dust -= sunk; this.mix.milo += sunk; this.touchMix('stir'); } this.ripple = Math.max(this.ripple, pw * 0.4); this.still = 0; } if ((hit && !t.hit && sp > 1.5) || (hit && sp > 2.4 && this.time - (t.ting || 0) > 0.17)) { this.sound?.ting(clamp(sp / 9, 0.2, 1), this.cup.type); t.ting = this.time; } t.hit = hit; }
    t.n = { x: nx, y: ny }; t.th += (66 - nx * 9 - t.th) * near(12, dt); return { x: m.x + nx * R, y: sy + ny * R * SE * V.squash };
  }
  wipe(t, dt, x, y) { const S = this.S, sp = Math.hypot(t.P.x - x, t.P.y - y) / S; let n = 0; for (const s of this.spills) if (Math.abs(s.x - t.P.x) < 8 * S && Math.abs(s.y - t.P.y) < 5 * S) { s.r -= dt * (1.5 + 12 * Math.min(1, sp)); n++; } if (n && sp > 0.15) this.sound?.wipe(clamp(sp / 2)); }

  stepStream(dt) {
    const S = this.S, m = this.cup && this.mouth(), V = this.V, keep = []; const surf = m ? this.surfY() : 0;
    for (const p of this.parcels) {
      p.vy += G * S * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.key === 'condensed') { p.vx *= Math.exp(-dt * 6); p.vy = Math.min(p.vy, 58 * S); }
      if (!m) p.in = -1; else if (p.in === 0 && p.y >= m.y) { const ok = Math.abs(p.x - m.x) < m.r * 0.98 && !this.mix.tied; if (ok) p.in = 1; else if (Math.abs(p.x - m.x) < m.r * 0.98) p.in = -2; else p.in = -1; }
      if (p.in === 1 && p.y >= surf) { this.land(p, m, V); continue; } if (p.in === -2 && p.y >= m.y) { this.spill(m.x + Math.sign(p.x - m.x || 1) * (V.half + 0.6) * S, p.dv * 0.5, this.hue(p)); continue; }
      if (p.in === -1 && p.y >= this.baseY + 0.6 * S) { this.spill(p.x, p.dv, this.hue(p)); if (p.key === 'back') this.mix.water = this.mix.water; continue; } if (p.y < this.H + 200) keep.push(p);
    }
    this.parcels = keep;
  }
  hue(p) { return p.key === 'back' ? css(averageTint(this.mix)) : p.key === 'water' ? 'rgba(214,232,232,.75)' : css(STREAM[p.key]); }
  land(p, m, V) {
    { const past = (p.y - this.surfY()) / Math.max(p.vy, 1); this.mark = { ...p, x: p.x - p.vx * past, y: this.surfY(), in: 1, t: this.time }; }
    const S = this.S, nx = clamp((p.x - m.x) / (V.r(Math.max(this.level, V.z0 + 0.3)) * S), -0.9, 0.9), z01 = clamp((this.level - V.z0) / (V.brim - V.z0)), h = (p.y - p.y0) / S, sp = Math.min(1, h / 16), x01 = 0.5 + nx * 0.46;
    if (p.key === 'condensed') { this.added = 'condensed'; this.mix.cond = Math.min(9, this.mix.cond + p.dv); if (volume(this.mix) - this.mix.cond * COND_VOL > 0.02) { this.fluid.splat(x01, Math.max(0.02, z01 - 0.05), 0.045, 0, -16, 0, 0.5); this.skin.splat(nx, 0, 0.10, 0, 0, 0.22); } this.ripple = Math.max(this.ripple, 0.15); if (rnd() < dt60(4)) this.sound?.plop(0.12); this.mix.mixed = Math.min(this.mix.mixed, 0.4); this.touchMix('cond'); return; }
    if (p.key === 'back') { this.fluid.splat(x01, z01 - 0.03, 0.08, rnd(-14, 14), -30 * (0.4 + sp)); this.skin.burst(nx, 0, 0.18, 0.7 + sp, 0, 0.05 + 0.10 * sp); this.froth = Math.min(1, this.froth + p.dv * (0.10 + 0.42 * sp)); this.blend = 1; this.mix.mixed = Math.min(1, this.mix.mixed + p.dv * 0.6); this.ripple = 1; this.still = 0; this.foam(nx, 0.6); return; }
    const top = V.levelAt(volume(this.mix) + this.iceVol() + p.dv), cap = this.hooks.limit(p.id, !!this.script); const v = cap ? (cap.key === 'total' ? volume(this.mix) : this.mix[cap.key]) : 0; let dv = cap ? Math.min(p.dv, Math.max(0, cap.max + 0.004 - v)) : p.dv;
    if (top >= V.brim) { dv = 0; this.spill(this.cup.x + (rnd() < 0.5 ? -1 : 1) * rnd(0.5, 1) * (V.half + 1) * S, p.dv, this.hue(p)); this.over(p.key); }
    if (dv > 0) { this.mix[p.key] += dv; this.touchMix(p.key); if (p.key !== 'evap') this.poured = this.time; }
    if (p.key === 'evap') { this.fluid.splat(x01, z01 - 0.02, 0.05, rnd(-5, 5), -20, 0.42); this.skin.burst(nx, 0, 0.17, 0.55, 0.32); this.mix.mixed = Math.min(this.mix.mixed, 0.5); }
    else { this.fluid.splat(x01, z01 - 0.03, 0.065, rnd(-9, 9), -(9 + 16 * sp) * (this.mix.cond && this.mix.mixed < 0.4 ? 0.45 : 1)); this.skin.burst(nx, 0, 0.15, 0.45 + 0.6 * sp, 0, p.key === 'water' ? 0 : 0.015 + 0.05 * sp); if (rnd() < 0.12 + 0.3 * sp) this.foam(nx, 0.35); }
    this.ripple = Math.max(this.ripple, 0.55 + 0.4 * sp); this.still = 0;
  }
  foam(nx, k) { if (this.bubbles.length < 70) this.bubbles.push({ a: rnd(TAU), q: clamp(Math.abs(nx) + rnd(0.1, 0.5), 0, 0.96), r: rnd(0.06, 0.2) * (0.7 + k), life: rnd(2, 9), v: rnd(-0.4, 0.4) }); }
  /** Full to the brim? */
  get brimful() { return !!this.V && this.level >= this.V.brim - 0.12; }
  /** Something didn't fit just now. */
  get flooding() { return this.time - this.flood < 0.6; }
  /** It doesn't fit: say so at every new try, and go on saying it for as long as it goes on. */
  over(what, refused = false) { const fresh = !this.flooding || what !== this.floodOf; this.flood = this.time; this.floodOf = what; if (fresh || this.time - this.floodSaid > 2) { this.floodSaid = this.time; this.hooks.full(what, fresh, refused); } }
  spill(x, dv, color) { let s = this.spills.find((q) => Math.abs(q.x - x) < (1.6 + q.r) * this.S); if (!s) { if (this.spills.length > 9) return; s = { x, y: this.baseY + rnd(0.4, 2.2) * this.S, r: 0.3, area: 0, color, seed: rnd(9), age: 0 }; this.spills.push(s); } s.area += dv * 26; if (!s.told && s.area > 0.45) { s.told = true; this.hooks.spill(); }   // a drip off the spout is not a spill
    s.r = Math.min(4.2, Math.max(s.r, Math.sqrt(s.area + 0.1))); s.color = color; s.age = 0; }

  stepBits(dt) {
    const S = this.S, m = this.cup && this.mouth(), V = this.V, keep = [];
    for (const b of this.bits) {
      b.vy += G * S * dt * (b.type === 'grain' ? 0.8 : 1); b.x += b.vx * dt; b.y += b.vy * dt; if (b.a !== undefined) b.a += (b.va || 0) * dt; if (b.life !== undefined) b.life -= dt;
      if (b.in === 2) { if (b.y >= b.floor) continue; keep.push(b); continue; }
      if (m && b.in === 0 && b.y >= m.y) b.in = Math.abs(b.x - m.x) < m.r * (b.type === 'grain' ? 1.02 : 0.96) && !this.mix.tied ? 1 : -1; if (!m) b.in = -1;
      if (b.in === 1) {
        if (b.type === 'cube') { this.added = 'ice'; this.cubes.push({ x: clamp((b.x - m.x) / S, -2, 2), z: Math.max(V.z0 + 1, (this.cupY() - b.y) / (S * CE)), d: [-0.7, 0.7, -0.2, 0.5, -0.5, 0.2][this.cubes.length % 6], vx: b.vx / S, vz: -b.vy / S / CE, a: b.a, va: b.va, i: b.i, s: 1.04 }); this.mix.ice = this.cubes.length; this.touchMix('ice'); continue; }
        const y1 = this.surfY(); if (b.y >= y1) {
          if (b.type === 'grain') { if (b.what === 'milo') { this.added = 'milo'; const top = this.mix.ice >= 3 && volume(this.mix) > 0.45; this.mix[top ? 'dust' : 'milo'] = Math.min(9, this.mix[top ? 'dust' : 'milo'] + b.dv); if (!top) this.mix.mixed = Math.min(this.mix.mixed, 0.3); this.touchMix(top ? 'dino' : 'milo'); } else { this.mix.sugar += b.dv; this.touchMix('sugar'); } if (rnd() < 0.2) this.ripple = Math.max(this.ripple, 0.12); continue; } if (b.type === 'drip') { this.ripple = Math.max(this.ripple, 0.3); continue; }
          const nx = (b.x - m.x) / m.r; this.floats.push({ kind: b.type, x: ((b.x - m.x) / S) * 0.6, d: rnd(-0.3, 0.4), k: 1, a: rnd(-0.2, 0.2) }); this.mix[b.type]++; this.touchMix(b.type); this.sound?.plop(0.9); this.ripple = 1; this.skin.burst(nx, 0, 0.3, 1.4); this.splash(b.x, y1, 7); continue;
        }
      } else if (b.in === -1 && b.y >= this.baseY + 0.4 * S) {
        if (b.type === 'grain') { if (rnd() < 0.5) continue; b.vy *= -0.2; b.vx *= 0.4; b.in = 3; b.life = 1.6; } else if (b.type === 'drip') { this.spill(b.x, 0.004, b.col); continue; }
        else { if (Math.abs(b.vy) > 60 * S) this.sound?.ice(0.6); b.y = this.baseY + 0.4 * S; b.vy *= -0.3; b.vx *= 0.7; b.va *= 0.5; if (Math.abs(b.vy) < 25 * S) { b.vy = 0; } if (b.life < 0) { if (b.type === 'cube') this.spill(b.x, 0.03, 'rgba(214,232,232,.75)'); continue; } }
      } else if (b.in === 3) { b.vy = 0; b.vx = 0; if (b.life < 0) continue; } if (b.y > this.H + 100) continue; keep.push(b);
    }
    this.bits = keep;
  }
  splash(x, y, n) { for (let i = 0; i < n; i++) this.bits.push({ type: 'drip', x: x + rnd(-1, 1) * this.S, y: y - 2, vx: rnd(-26, 26) * this.S, vy: -rnd(40, 105) * this.S, in: 0, col: css(averageTint(this.mix)), r: rnd(0.06, 0.15) }); }

  stepDrink(dt) {
    const V = this.V, m = this.mix, F = this.fluid; if (!V) return; const vol = volume(m), base = vol * (1 - 0.86 * this.held) + this.iceVol(), extra = base - V.hold, thin = m.kopi + m.teh + m.water + m.evap, goal = vol > 0.001 ? V.levelAt(base) : V.z0; this.level += (Math.max(goal, V.z0) - this.level) * near(this.held > 0 ? 16 : 9, dt); if (this.level < V.z0) this.level = V.z0;
    if (extra > 0.0005 && thin > extra && !this.table) { // a spoon of milk or a scoop of ice into a full cup pushes that much drink over the side
      const k = 1 - extra / thin; for (const n of ['kopi', 'teh', 'water', 'evap']) m[n] *= k; this.spill(this.cup.x + (rnd() < 0.5 ? -1 : 1) * rnd(0.6, 1) * (V.half + 1) * this.S, extra, css(averageTint(m))); this.touchMix('brim'); this.over(this.added || 'more'); }
    // ice bobs, knocks and settles
    for (const c of this.cubes) { const r = 1.12, f = vol > 0.02 ? clamp((this.level - (c.z - r)) / (2 * r)) : 0; c.vz += (-420 + 420 * (f / 0.60)) * dt; const k = Math.exp(-dt * (0.6 + 6 * f)); c.vx *= k; c.vz *= k; c.va *= Math.exp(-dt * (1 + 5 * f)); c.x += c.vx * dt; c.z += c.vz * dt; c.a += c.va * dt + Math.sin(this.time * 1.3 + c.i) * 0.0006; const lim = V.r(clamp(c.z, V.z0, V.brim)) - 0.42 - r * 0.92; if (Math.abs(c.x) > lim) { if (Math.abs(c.vx) > 12) this.sound?.ice(0.5); c.x = Math.sign(c.x) * Math.max(0, lim); c.vx *= -0.35; } if (c.z < V.z0 + r * 0.9) { if (c.vz < -40) this.sound?.ice(0.9); c.z = V.z0 + r * 0.9; c.vz *= -0.2; c.va *= 0.6; } }
    for (let it = 0; it < 3; it++) for (let i = 0; i < this.cubes.length; i++) for (let j = i + 1; j < this.cubes.length; j++) { const a = this.cubes[i], b = this.cubes[j], dx = b.x - a.x || 0.01, dz = b.z - a.z || 0.01, q = Math.hypot(dx, dz), min = 1.12 * (Math.abs(a.d - b.d) > 0.9 ? 1.42 : 1.84); if (q < min) { const p = ((min - q) / q) * 0.5; a.x -= dx * p; b.x += dx * p; a.z -= dz * p; b.z += dz * p; if (Math.abs(a.vz - b.vz) > 40 && it === 0) this.sound?.ice(0.4); const vx = (a.vx + b.vx) / 2, vz = (a.vz + b.vz) / 2; a.vx = b.vx = vx; a.vz = b.vz = vz; } }
    for (const f of this.floats) { if (f.kind === 'butter' && vol > 0.1) { const melt = m.ice ? 0.01 : 0.055 + this.blend * 0.25; f.k = Math.max(0, f.k - dt * melt); if (rnd() < dt * (1 + this.blend * 6) && this.oil.length < 16) this.oil.push({ x: rnd(-0.8, 0.8), d: rnd(-0.75, 0.75), r: rnd(0.12, 0.4), k: 1 }); } f.x += Math.sin(this.time + f.d * 5) * dt * 0.05; f.x = clamp(f.x, -2, 2); }
    if (this.floats.some((f) => f.k <= 0.02)) this.floats = this.floats.filter((f) => f.k > 0.02 || (f.k = 0)); this.ripple *= Math.exp(-dt * 2.2); this.blend *= Math.exp(-dt * 1.4); this.still += dt;
    for (const b of this.bubbles) { b.life -= dt * (m.ice ? 0.7 : 1); b.a += b.v * dt * (0.4 + this.blend * 3); b.q += (0.94 - b.q) * dt * 0.35; } if (this.bubbles.length && this.bubbles[0].life < 0) this.bubbles = this.bubbles.filter((b) => b.life > 0);
    if (vol <= 0.001) { F.top = 0; return; }
    F.level(clamp((this.level - V.z0) / (V.brim - V.z0)), this.time - (this.poured || -9) > 0.35); const q = concentrations(m), only = vol - m.cond * COND_VOL < 0.02; if (only) F.solidMilk();
    if (this.still < 9) { const s = Math.min(dt, 1 / 40), target = { e: q.e, c: q.c }; F.step(s, { heavyE: 0.9, heavyC: 5, drag: 0.7, blend: this.blend, target }); if (m.mixed >= 1 || (m.mixed > 0.85 && this.blend > 0.2)) this.blend = Math.max(this.blend, 0.35 * (this.still < 2.5 ? 1 : 0)); const sk = F.skin(); this.skin.step(s, clamp(only ? 1 : sk[0] + sk[1]), 1.1 + this.blend * 2.4, this.froth); }
    if (this.froth > 0) this.froth = Math.max(m.pulls ? 0.5 : 0, this.froth - dt * 0.02);
  }
  stepHoming(dt) {
    const keep = []; for (const h of this.homing) { const s = this.hooks.slot(h.id); h.t += dt / 0.34; if (h.t >= 1 || !s) { this.hooks.home(h.id); if (!h.silent) this.sound?.tap(0.5); continue; } if (!h.silent) { const t = this.makeTool(h.id, s, 0, 0, false), e = ease(clamp(h.t)); h.from ||= { x: h.P.x, y: h.P.y, th: h.th, s: h.s }; h.P = { x: lerp(h.from.x, t.P.x, e), y: lerp(h.from.y, t.P.y, e) - Math.sin(e * Math.PI) * 24 }; h.th = lerp(h.from.th, t.th, e); h.s = lerp(h.from.s, s.s, e); } keep.push(h); } this.homing = keep;
  }
  puffAt(x, y, k = 1) { if (this.steam.length < 46) this.steam.push({ x, y, t: 0, T: rnd(1.4, 2.6), s: rnd(1.4, 2.6) * k, v: rnd(3.2, 5.6), w: rnd(6), a: k }); }
  stepAir(dt) {
    const S = this.S; if (this.cup && this.mix.ice < 3 && this.mix.kopi + this.mix.teh + this.mix.water > 0.08 && !this.table?.dry && !this.mix.tied && !this.calm && rnd() < dt * 5) { const m = this.mouth(); this.puffAt(m.x + rnd(-0.6, 0.6) * m.r, this.surfY() - 0.5 * S, 0.85); }
    this.steam = this.steam.filter((s) => { s.t += dt; s.y -= s.v * S * dt * (1 - 0.4 * (s.t / s.T)); s.x += Math.sin(this.time * 1.1 + s.w) * S * 0.6 * dt; return s.t < s.T; });
    this.spills = this.spills.filter((s) => { s.age += dt; if (s.age > 26) s.r -= dt * 0.35; return s.r > 0.18; }); for (const o of this.oil) o.r += dt * 0.004; for (const s of this.sides) if (s.drop > 0) s.drop = Math.max(0, s.drop - dt * 60);
  }

  // ---- drawing
  render() {
    const c = this.ctx, S = this.S, A = this.art; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.W, this.H);
    for (const s of this.spills) this.drawSpill(c, s);
    const t = this.tool; if (t && !['wipe'].includes(t.d.kind)) { const h = clamp((this.baseY - t.P.y) / (S * 26)), cx = t.P.x + ({ pour: 9, jug: 6, dose: 5, scoop: 4 }[t.d.kind] || 0) * S; if (Math.abs(t.P.x - this.cx) < this.range + 22 * S && t.P.y < this.baseY + 3 * S) { c.globalAlpha = 0.42 * (1 - h * 0.62) * ease(t.k); const rw = (7 + h * 7) * S, rh = (2.6 + h * 2.6) * S; c.drawImage(dusk(), cx - rw, this.baseY + 1.2 * S - rh, rw * 2, rh * 2); c.globalAlpha = 1; } }
    if (!this.table) for (const s of this.sides) { const y = s.y - s.drop * S; A.draw(c, 'sh_plate', s.x, s.y, S * 0.86, { alpha: 0.7 }); A.draw(c, s.id, s.x, y, S * 0.86); }
    if (this.brew) this.drawBrew(c);
    if (this.cup) { const y = this.cupY(), inFlow = this.parcels.some((p) => p.in >= 0) || this.bits.some((b) => b.in === 1) || t?.dip; drawVessel(c, A, this.cup.x, y, S, this.view(), { inside: inFlow ? (g) => { this.drawStream(g, true); this.drawBits(g, true); if (t?.dip) this.drawDipped(g, t); } : null }); if (this.tie > 0 && this.tie < 0.95 && this.pull) this.drawPull(c); if (t?.taking) this.drawTake(c, t); }
    if (this.table) for (const s of this.sides) { A.draw(c, 'sh_plate', s.x, s.y, s.s, { alpha: 0.75 }); const n = s.n ? s.id + s.n : s.id; A.draw(c, A.has(n) ? n : s.id, s.x + Math.sin(this.time * 60) * s.nudge * 0.12 * s.s, s.y - s.nudge * 0.25 * s.s, s.s); }
    this.drawStream(c, false); this.drawBits(c, false); this.drawSteam(c);
    for (const h of this.homing) if (!h.silent) this.drawTool(c, h.id, h.P, h.th, h.s, h.load, h.cubes, 0); if (t) { if (t.dip) this.drawDipped(c, t, true); else this.drawTool(c, t.id, t.P, t.th, lerp(t.s0, S, ease(t.k)), t.load, t.cubes, t.sway); }
  }
  drawTool(c, id, P, th, s, load = 1, cubes = 5, sway = 0) {
    const A = this.art, d = TOOLS[id], k = d.kind, deg = th - (sway * 180) / Math.PI * (['pour', 'jug', 'dose', 'scoop', 'stir'].includes(k) ? 0.55 : 0);
    if (k === 'pour' || k === 'jug') { A.tilt(c, d.fam, P.x, P.y, s, deg); return; }
    if (k === 'dose') { if (load < 0.985) A.tilt(c, 'spoon', P.x, P.y, s, deg); if (load > 0.01) A.tilt(c, d.full, P.x, P.y, s, Math.min(deg, 60), load < 0.985 ? clamp(load * 1.25) : 1); return; }
    if (k === 'stir') { A.tilt(c, 'spoon', P.x, P.y, s, deg); return; }
    if (k === 'scoop') { if (cubes === 5 && deg < 31) { A.tilt(c, 'scoopice', P.x, P.y, s, deg); return; } A.tilt(c, 'scoop', P.x, P.y, s, deg); const a = (deg * Math.PI) / 180; for (let i = 5 - cubes; i < 5; i++) { const x = SCOOP_CUBES[i][0] - SCOOP_TIP[0], z = SCOOP_CUBES[i][1] - SCOOP_TIP[1]; A.draw(c, 'ice', P.x + (x * Math.cos(a) - z * Math.sin(a)) * s, P.y - (x * Math.sin(a) + z * Math.cos(a)) * CE * s, s * 0.92, { frame: A.meta.ice?.frames[i], rot: -a }); } return; }
    if (k === 'vessel') { const V = VESSELS[id]; c.save(); c.translate(P.x, P.y); c.rotate(sway * 0.8); for (const n of V.body) A.draw(c, n, 0, 0, s); c.restore(); return; }
    A.draw(c, d.sprite, P.x, P.y, s * (k === 'side' ? 0.9 : 1), { rot: sway });
  }
  /** Spoon standing in the drink: only the part above the surface shows. */
  drawDipped(c, t, outside = false) { const S = this.S, m = this.mouth(); c.save(); c.beginPath(); if (outside) { c.rect(0, 0, this.W, m.y); c.rect(m.x + m.r * 0.6, m.y, S * 20, m.r * 0.35); } else c.rect(t.P.x - 30 * S, t.P.y - 40 * S, 60 * S, 40 * S); c.clip(); const a = (t.th * Math.PI) / 180, deep = 1.5; A_tilt(this.art, c, t.P.x - Math.cos(a) * deep * S, t.P.y + Math.sin(a) * deep * CE * S, S, t.th); c.restore(); }
  drawPull(c) { const S = this.S, m = this.mouth(), y = Math.min(m.y, this.ptr.y), k = this.tie; c.strokeStyle = '#d3263a'; c.lineWidth = 0.24 * S; c.lineJoin = 'round'; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(m.x + s * lerp(3.9, 0.7, k) * S, lerp(m.y + 0.6 * S, m.y + 1.2 * S, k)); c.quadraticCurveTo(m.x + s * 2.2 * S, lerp(m.y, y, 0.5), m.x, y); } c.stroke(); }
  drawTake(c, t) { const S = this.S, m = this.mouth(), col = css(averageTint(this.mix)); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 0.95 * S; const x0 = m.x + m.r * 0.72, y0 = m.y + 0.1 * S, x1 = t.P.x + 3.4 * S, y1 = t.P.y + 0.6 * S; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 2.6 * S, x1, y1); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.16 * S; c.stroke(); }
  /** Every unbroken pour, as points from the drink up to the spout. Fast coffee crosses centimetres between two frames, so the two ends are added: where it last met
      the drink, and the spout it is leaving. */
  flows() {
    const S = this.S, k = this.mark, t = this.tool, out = []; let run = null, q = null;
    for (const p of this.parcels) { if (!q || q.seg !== p.seg || q.key !== p.key || Math.abs(q.y - p.y) > 9 * S) { run = k && p.in >= 0 && p.seg === k.seg && p.key === k.key && this.time - k.t < 0.07 ? [k] : []; out.push(run); } run.push(p); q = p; }
    if (q && t?.flowing && t.seg === q.seg) run.push({ ...q, x: t.P.x, y: t.P.y, vy: q.vy * 0.8 }); return out;
  }
  /** The stream inside the cup, or the stream outside it. Each time the whole line is drawn, cut off at the rim on an exact row of pixels, so the two halves meet without a gap or a knot. */
  drawStream(c, inside) {
    if (!this.parcels.length) return; const S = this.S, m = this.cup && this.mouth(), cut = m ? Math.round(m.y * this.dpr) / this.dpr : 0, looks = { kopi: ['rgba(92,38,14,.96)', 'rgba(33,13,5,.98)', 0.34], teh: ['rgba(206,96,30,.92)', 'rgba(150,56,14,.95)', 0.45], water: ['rgba(236,248,248,.62)', 'rgba(176,206,206,.42)', 0.9], evap: ['#f7ecd6', '#fffaf0', 0.5], condensed: ['#f1dcab', '#f8e8c0', 0.6], back: null };
    const tone = averageTint(this.mix), back = [css([tone[0] * 1.12, tone[1] * 1.12, tone[2] * 1.15]), css(tone), 0.4], wide = (p) => Math.max(0.1, p.w * ((28 * S) / Math.max(28 * S, Math.hypot(p.vx, p.vy))) ** 0.34) * S;
    const draw = (run) => {
      if (run.length < 2) return; for (let k = 0; k < 2; k++) { const o = run.map((p) => [p.x, p.y]); for (let i = 1; i < run.length - 1; i++) run[i] = { ...run[i], x: (o[i - 1][0] + 2 * o[i][0] + o[i + 1][0]) / 4, y: (o[i - 1][1] + 2 * o[i][1] + o[i + 1][1]) / 4 }; }
      const L = looks[run[0].key] || back, n = run.length, side = run.map((p, i) => { const q = run[Math.max(0, i - 1)], r = run[Math.min(n - 1, i + 1)], dx = r.x - q.x, dy = r.y - q.y, l = Math.hypot(dx, dy) || 1; return { x: p.x, y: p.y, nx: -dy / l, ny: dx / l, w: (wide(q) + 2 * wide(p) + wide(r)) / 4 }; });
      const ribbon = (k, off = 0) => { c.beginPath(); side.forEach((p, i) => { const x = p.x + p.nx * p.w * (off + k / 2), y = p.y + p.ny * p.w * (off + k / 2); i ? c.lineTo(x, y) : c.moveTo(x, y); }); for (let i = n - 1; i >= 0; i--) { const p = side[i]; c.lineTo(p.x + p.nx * p.w * (off - k / 2), p.y + p.ny * p.w * (off - k / 2)); } c.closePath(); c.fill(); };
      c.fillStyle = L[0]; ribbon(1); c.fillStyle = L[1]; ribbon(0.6, 0.04); c.fillStyle = `rgba(255,255,255,${L[2]})`; ribbon(0.13, side[0].nx > 0 ? -0.22 : 0.22); c.fillStyle = L[0]; for (const q of [side[0], side[n - 1]]) { c.beginPath(); c.arc(q.x, q.y, q.w / 2, 0, TAU); c.fill(); }
    };
    const pass = (part) => { const goes = part[0].in >= 0; if (inside && !goes) return; c.save(); if (goes && m) { c.beginPath(); if (inside) c.rect(0, cut, this.W, this.H); else c.rect(0, -this.H, this.W, this.H + cut); c.clip(); } draw(part); c.restore(); };
    for (const run of this.flows()) { let part = [run[0]]; for (let i = 1; i < run.length; i++) { const q = run[i - 1], p = run[i]; part.push(p); if (q.in >= 0 !== p.in >= 0) { pass(part); part = [q, p]; } } pass(part); }   // a pour half in, half out of the cup is two pours
  }
  drawBits(c, inside) {
    const S = this.S, A = this.art; for (const b of this.bits) { if ((b.in === 1) !== inside) continue;
      if (b.type === 'crumb') { c.fillStyle = b.col; const r = Math.max(1.5, b.r * S); c.fillRect(b.x - r / 2, b.y - r / 2, r * 1.2, r); }
      else if (b.type === 'grain') { c.fillStyle = b.col || (b.life !== undefined && b.life < 0.5 ? `rgba(255,255,255,${b.life * 2})` : '#fffdf6'); const r = Math.max(1, b.r * S); c.fillRect(b.x - r / 2, b.y - r / 2, r, r); }
      else if (b.type === 'drip') { c.fillStyle = b.col; c.beginPath(); c.ellipse(b.x, b.y, b.r * S, b.r * S * 1.5, 0, 0, TAU); c.fill(); }
      else if (b.type === 'cube') A.draw(c, 'ice', b.x, b.y, S * 1.04, { frame: A.meta.ice?.frames[b.i], rot: b.a, alpha: b.in === -1 ? clamp(b.life) : 1 });
      else A.draw(c, b.type === 'butter' ? 'butterpat' : 'gingerbits', b.x, b.y, S * 0.85, { rot: b.a, alpha: b.in === -1 ? clamp(b.life) : 1 }); }
  }
  drawSpill(c, s) { const S = this.S, r = s.r * S; c.save(); c.translate(s.x, s.y); c.scale(1, 0.46); c.fillStyle = s.color; c.globalAlpha = 0.9; c.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU, k = 1 + 0.16 * Math.sin(a * 3 + s.seed) + 0.09 * Math.sin(a * 5 + s.seed * 2); const x = Math.cos(a) * r * k * 1.15, y = Math.sin(a) * r * k; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.fill(); c.globalAlpha = 0.5; c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = Math.max(1, S * 0.07); c.beginPath(); c.arc(-r * 0.15, -r * 0.1, r * 0.62, Math.PI * 1.05, Math.PI * 1.5); c.stroke(); c.restore(); }
  drawSteam(c) { const S = this.S, p = puff(); for (const s of this.steam) { const q = s.t / s.T, z = s.s * S * (0.8 + 1.5 * q) * 1.5; c.globalAlpha = 0.20 * Math.sin(Math.PI * Math.min(1, q * 1.1)) * Math.min(1, s.a); c.drawImage(p, s.x - z / 2, s.y - z / 2, z, z * 1.25); } c.globalAlpha = 1; }
  drawBrew(c) {
    const b = this.brew, A = this.art, S = this.BS, p = this.brewXY(), teh = b.kind === 'teh', rim = teh ? { r: 3.98, z: 10.9, lz: 8.9, lr: 4.2 } : { r: 4.34, z: 12.6, lz: 10.6, lr: 4.36 }, ry = p.y - rim.z * CE * S; A.draw(c, teh ? 'sh_mug' : 'sh_mug', p.x, p.y, S * 1.25, { alpha: 0.7 }); A.draw(c, b.kind, p.x, p.y, S, { frame: A.frame(b.kind, 0) });
    c.save(); c.beginPath(); c.ellipse(p.x, ry, rim.r * S, rim.r * SE * S, 0, 0, TAU); c.clip(); const col = teh ? tint(0, lerp(0.10, 0.95, b.dark), 0, 0) : tint(lerp(0.12, 1, b.dark), 0, 0, 0), ly = p.y - rim.lz * CE * S; c.fillStyle = css(col); c.beginPath(); c.ellipse(p.x, ly, rim.lr * S, rim.lr * SE * S, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,240,220,.22)'; c.lineWidth = 0.1 * S; for (let i = 0; i < 2; i++) { const q = (this.time * 0.5 + i * 0.5) % 1; c.globalAlpha = (1 - q) * clamp(Math.abs(b.v) / 20); c.beginPath(); c.ellipse(p.x, ly, rim.lr * S * q, rim.lr * SE * S * q, 0, 0, TAU); c.stroke(); } c.restore();
    c.save(); c.beginPath(); c.rect(0, 0, this.W, ry); c.ellipse(p.x, ry, rim.r * S, rim.r * SE * S, 0, 0, Math.PI); c.rect(p.x + rim.r * S * 0.9, ry, 20 * S, 2 * S); c.clip(); A.draw(c, 'sock_' + b.kind, p.x, ry - (b.y + 0.25) * CE * S, S, { rot: b.wob, alpha: b.leave ? clamp(1 - (b.leave - 0.35) / 0.4) : 1 }); c.restore();
  }
}
const dt60 = (perSecond) => perSecond / 60;
const A_tilt = (art, c, x, y, s, deg) => art.tilt(c, 'spoon', x, y, s, deg);
