// How the drink looks and moves. Colour comes from what is in it (light absorbed by the brew, scattered by the milk);
// movement comes from a small fluid simulation, so milk really sinks, plumes and swirls when you stir.
import { COND_VOL, volume } from './lingo.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ colour
const ABSORB = { kopi: [1.72, 5.0, 13.8], teh: [0.30, 2.15, 9.2], milo: [0.90, 2.75, 6.4] };          // per unit of strength, r g b
const MILK_K = [0.004, 0.022, 0.085], COND_K = [0.006, 0.040, 0.165];         // the milks' own tint
const toS = (v) => Math.round(255 * clamp(v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));

/** Opaque colour (Kubelka-Munk) for brew strengths k,t, milk fractions e (evaporated), c (condensed) and Milo ml (1 = two spoons a cup). */
export function tint(k, t, e, c, froth = 0, ml = 0) {
  const out = [0, 0, 0], S = 0.05 + 9.5 * e + 8.5 * c + 0.42 * ml;
  for (let i = 0; i < 3; i++) {
    const K = 0.02 + ABSORB.kopi[i] * k + ABSORB.teh[i] * t + ABSORB.milo[i] * ml + MILK_K[i] * e * 12 + COND_K[i] * c * 12, q = K / S;
    let r = 1 + q - Math.sqrt(q * q + 2 * q); r = r * 0.93 + 0.004;
    if (froth) r = lerp(r, 0.42 + 0.55 * r, froth);
    out[i] = r;
  }
  return out;
}
export const css = (rgb, a = 1) => `rgba(${toS(rgb[0])},${toS(rgb[1])},${toS(rgb[2])},${a})`;
/** Light that makes it through d cm of a clear drink. */
const CLEAR_KOPI = [4.3, 8.0, 13.5];   // robusta brew lets almost nothing through except at the rim; tea glows
const through = (k, t, d) => [0, 1, 2].map((i) => Math.exp(-(CLEAR_KOPI[i] * k + ABSORB.teh[i] * t) * 0.26 * d));

/** Per-litre strengths of everything in a cup. */
export function concentrations(m) {
  const v = Math.max(volume(m), 1e-4), ice = m.ice ? 1 + m.ice * 0.02 : 1;
  return { k: m.kopi / v / ice, t: m.teh / v / ice, e: m.evap / v, c: (m.cond * COND_VOL) / v, ml: ((m.milo || 0) * 0.5 * (0.55 + 0.45 * m.mixed)) / v / ice, v };
}
export function averageTint(m) { const q = concentrations(m); return tint(q.k, q.t, q.e, q.c, 0, q.ml); }
export const STREAM = { kopi: tint(1, 0, 0, 0), teh: [0.36, 0.085, 0.012], water: [0.86, 0.94, 0.95], evap: tint(0, 0, 0.9, 0), condensed: tint(0, 0, 0, 0.9) };

// ------------------------------------------------------------------ fluid
const NX = 60, NZ = 96;
/** Side-on slice of the drink: two milks carried by one velocity field. */
export class Fluid {
  constructor() { const n = NX * NZ; for (const k of ['u', 'w', 'u0', 'w0', 'p', 'div', 'e', 'c', 'e0', 'c0', 'f', 'f0']) this[k] = new Float32Array(n); this.solid = new Uint8Array(n); this.top = 0; this.energy = 0; }
  reset() { for (const k of ['u', 'w', 'u0', 'w0', 'p', 'div', 'e', 'c', 'e0', 'c0', 'f', 'f0']) this[k].fill(0); this.top = 0; this.energy = 0; }
  /** An independent copy, so a served drink keeps its swirls after the counter is wiped. */
  copy() { const f = new Fluid(); for (const k of ['u', 'w', 'p', 'e', 'c', 'f', 'solid']) f[k].set(this[k]); f.top = this.top; return f; }
  /** Shape the walls: halfWidth(z01) as a fraction of the widest half width. */
  shape(half) { for (let j = 0; j < NZ; j++) { const h = half((j + 0.5) / NZ); for (let i = 0; i < NX; i++) this.solid[j * NX + i] = Math.abs(((i + 0.5) / NX) * 2 - 1) > h ? 1 : 0; } }
  fill(e, c) { this.e.fill(e); this.c.fill(c); this.u.fill(0); this.w.fill(0); }
  /** Set how far up the liquid reaches (0..1). Freshly poured layers start clear; carry = the same drink pushed up by ice. */
  level(z01, carry = false) { const t = Math.max(0, Math.min(NZ - 1, Math.floor(z01 * NZ))); if (t > this.top) for (let j = this.top; j < t; j++) for (let i = 0; i < NX; i++) { const q = j * NX + i, b = Math.max(0, j - 1) * NX + i; this.e[q] = this.e[b] * (carry ? 1 : 0.55); this.c[q] = carry ? this.c[b] : 0; this.u[q] = this.u[b] * 0.6; this.w[q] = this.w[b] * 0.6; } this.top = t; }
  splat(x01, z01, r, du, dw, de = 0, dc = 0) {
    const ci = x01 * NX, cj = z01 * NZ, R = r * NX, R2 = R * R;
    for (let j = Math.max(0, (cj - R * 2) | 0); j < Math.min(this.top, cj + R * 2); j++) for (let i = Math.max(0, (ci - R * 2) | 0); i < Math.min(NX, ci + R * 2); i++) {
      const q = j * NX + i; if (this.solid[q]) continue; const dx = i + 0.5 - ci, dz = j + 0.5 - cj, g = Math.exp(-(dx * dx + dz * dz) / R2);
      this.u[q] += du * g; this.w[q] += dw * g; if (de) this.e[q] = Math.min(1, this.e[q] + de * g); if (dc) this.c[q] = Math.min(1, this.c[q] + dc * g);
    }
    this.energy = 1;
  }
  /** Lay condensed milk along the bottom. */
  settle(amount, z01) { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const wob = 0.18 * Math.sin(i * 0.21 + amount * 2) + 0.12 * Math.sin(i * 0.47); this.c[j * NX + i] = clamp((z01 * NZ - j) * 0.7 + wob + 0.35); } }
  sample(a, x, z) { x = x < 0 ? 0 : x > NX - 1.001 ? NX - 1.001 : x; const m = Math.max(1, this.top) - 1.001; z = z < 0 ? 0 : z > m ? Math.max(0, m) : z; const i = x | 0, j = z | 0, s = x - i, t = z - j, q = j * NX + i; return (a[q] * (1 - s) + a[q + 1] * s) * (1 - t) + (a[q + NX] * (1 - s) + a[q + NX + 1] * s) * t; }
  step(dt, { heavyE = 2.2, heavyC = 9, drag = 0.55, blend = 0, target = null } = {}) {
    const top = this.top; if (top < 3) return; const { u, w, u0, w0, p, div, solid } = this; let peak = 0;
    for (let q = 0, n = top * NX; q < n; q++) { if (solid[q]) { u[q] = w[q] = 0; continue; } w[q] -= (heavyE * this.e[q] + heavyC * this.c[q]) * dt * 26; }
    // keep it incompressible
    for (let j = 0; j < top; j++) for (let i = 0; i < NX; i++) { const q = j * NX + i; if (solid[q]) { div[q] = 0; continue; } const L = i > 0 && !solid[q - 1] ? u[q - 1] : 0, R = i < NX - 1 && !solid[q + 1] ? u[q + 1] : 0, D = j > 0 ? w[q - NX] : 0, U = j < top - 1 ? w[q + NX] : 0; div[q] = -0.5 * (R - L + U - D); }
    for (let k = 0; k < 16; k++) for (let j = 0; j < top; j++) for (let i = 0; i < NX; i++) { const q = j * NX + i; if (solid[q]) continue; const c = p[q], L = i > 0 && !solid[q - 1] ? p[q - 1] : c, R = i < NX - 1 && !solid[q + 1] ? p[q + 1] : c, D = j > 0 ? p[q - NX] : c, U = j < top - 1 ? p[q + NX] : c; p[q] = (div[q] + L + R + D + U) * 0.25; }
    const damp = Math.exp(-drag * dt);
    for (let j = 0; j < top; j++) for (let i = 0; i < NX; i++) { const q = j * NX + i; if (solid[q]) continue; const c = p[q], L = i > 0 && !solid[q - 1] ? p[q - 1] : c, R = i < NX - 1 && !solid[q + 1] ? p[q + 1] : c, D = j > 0 ? p[q - NX] : c, U = j < top - 1 ? p[q + NX] : c; u[q] = clamp((u[q] - 0.5 * (R - L)) * damp, -90, 90); w[q] = clamp((w[q] - 0.5 * (U - D)) * damp, -90, 90); if (j === 0 && w[q] < 0) w[q] = 0; if (j === top - 1 && w[q] > 0) w[q] = 0; peak = Math.max(peak, Math.abs(u[q]) + Math.abs(w[q])); }
    u0.set(u); w0.set(w); this.e0.set(this.e); this.c0.set(this.c);
    for (let j = 0; j < top; j++) for (let i = 0; i < NX; i++) {
      const q = j * NX + i; if (solid[q]) continue; const x = i - u0[q] * dt, z = j - w0[q] * dt; u[q] = this.sample(u0, x, z); w[q] = this.sample(w0, x, z);
      this.e[q] = this.sample(this.e0, x, z); const st = 1 - 0.93 * clamp(this.c0[q] * 1.6) * (1 - clamp(blend * 1.6)); this.c[q] = this.sample(this.c0, i - u0[q] * dt * st, j - w0[q] * dt * st);
      if (target && blend > 0) { const k = clamp(blend * blend * dt * 2.2); this.e[q] += (target.e - this.e[q]) * k; this.c[q] += (target.c - this.c[q]) * k; }
    }
    this.energy = peak;
  }
  /** Condensed milk alone in the cup: solid all the way through. */
  solidMilk() { for (let q = 0; q < this.top * NX; q++) { this.c[q] = 1; this.e[q] = 0; } }
  /** Average milk near the surface, which is what you see from above. */
  skin() { let e = 0, c = 0, n = 0; for (let j = Math.max(0, this.top - 5); j < this.top; j++) for (let i = 0; i < NX; i++) { const q = j * NX + i; if (!this.solid[q]) { e += this.e[q]; c += this.c[q]; n++; } } return n ? [e / n, c / n] : [0, 0]; }
}

const TN = 72;
/** The surface seen from above: a disc of swirling milk. */
export class Skin {
  constructor() { const n = TN * TN; for (const k of ['m', 'm0', 'u', 'v', 'u0', 'v0', 'f', 'f0', 'p', 'd']) this[k] = new Float32Array(n); this.inside = new Uint8Array(n); for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) { const x = ((i + 0.5) / TN) * 2 - 1, y = ((j + 0.5) / TN) * 2 - 1; this.inside[j * TN + i] = x * x + y * y < 0.985 ? 1 : 0; } }
  reset() { for (const k of ['m', 'u', 'v', 'f', 'p']) this[k].fill(0); }
  copy() { const s = new Skin(); for (const k of ['m', 'u', 'v', 'f', 'p']) s[k].set(this[k]); return s; }
  splat(x, y, r, du, dv, dm = 0, df = 0) { const ci = (x * 0.5 + 0.5) * TN, cj = (y * 0.5 + 0.5) * TN, R = r * TN * 0.5, R2 = R * R; for (let j = Math.max(1, (cj - 2 * R) | 0); j < Math.min(TN - 1, cj + 2 * R); j++) for (let i = Math.max(1, (ci - 2 * R) | 0); i < Math.min(TN - 1, ci + 2 * R); i++) { const q = j * TN + i; if (!this.inside[q]) continue; const dx = i + 0.5 - ci, dy = j + 0.5 - cj, g = Math.exp(-(dx * dx + dy * dy) / R2); this.u[q] += du * g; this.v[q] += dv * g; if (dm) this.m[q] = clamp(this.m[q] + dm * g, 0, 1); if (df) this.f[q] = clamp(this.f[q] + df * g, 0, 1); } }
  /** Push outwards from an impact. */
  burst(x, y, r, k, dm = 0, df = 0) { for (let i = 0; i < 6; i++) { const a = i * 1.0472 + k, dx = Math.cos(a), dy = Math.sin(a); this.splat(x + dx * r * 0.7, y + dy * r * 0.7, r * 0.7, dx * k * 9, dy * k * 9, dm / 4, df / 4); } }
  at(a, x, y) { x = clamp(x, 0, TN - 1.001); y = clamp(y, 0, TN - 1.001); const i = x | 0, j = y | 0, s = x - i, t = y - j, q = j * TN + i; return (a[q] * (1 - s) + a[q + 1] * s) * (1 - t) + (a[q + TN] * (1 - s) + a[q + TN + 1] * s) * t; }
  /** target: milk level the surface relaxes towards; frothTo: resting froth. */
  step(dt, target, rate, frothTo) {
    const { u, v, u0, v0, p, d, inside } = this;
    for (let j = 1; j < TN - 1; j++) for (let i = 1; i < TN - 1; i++) { const q = j * TN + i; d[q] = inside[q] ? -0.5 * ((inside[q + 1] ? u[q + 1] : 0) - (inside[q - 1] ? u[q - 1] : 0) + (inside[q + TN] ? v[q + TN] : 0) - (inside[q - TN] ? v[q - TN] : 0)) : 0; }
    for (let k = 0; k < 10; k++) for (let j = 1; j < TN - 1; j++) for (let i = 1; i < TN - 1; i++) { const q = j * TN + i; if (!inside[q]) continue; const c = p[q]; p[q] = (d[q] + (inside[q - 1] ? p[q - 1] : c) + (inside[q + 1] ? p[q + 1] : c) + (inside[q - TN] ? p[q - TN] : c) + (inside[q + TN] ? p[q + TN] : c)) * 0.25; }
    const damp = Math.exp(-0.9 * dt);
    for (let j = 1; j < TN - 1; j++) for (let i = 1; i < TN - 1; i++) { const q = j * TN + i; if (!inside[q]) { u[q] = v[q] = 0; continue; } const c = p[q]; u[q] = clamp((u[q] - 0.5 * ((inside[q + 1] ? p[q + 1] : c) - (inside[q - 1] ? p[q - 1] : c))) * damp, -90, 90); v[q] = clamp((v[q] - 0.5 * ((inside[q + TN] ? p[q + TN] : c) - (inside[q - TN] ? p[q - TN] : c))) * damp, -90, 90); }
    u0.set(u); v0.set(v); this.m0.set(this.m); this.f0.set(this.f); const kr = 1 - Math.exp(-rate * dt), kf = 1 - Math.exp(-0.35 * dt);
    for (let j = 1; j < TN - 1; j++) for (let i = 1; i < TN - 1; i++) { const q = j * TN + i; if (!inside[q]) continue; const x = i - u0[q] * dt, y = j - v0[q] * dt; u[q] = this.at(u0, x, y); v[q] = this.at(v0, x, y); let m = this.at(this.m0, x, y), f = this.at(this.f0, x, y); m += (target - m) * kr; f += (frothTo - f) * kf; this.m[q] = m; this.f[q] = f; }
  }
}

// ------------------------------------------------------------------ painting (per pixel, small, then scaled up)
const BW = 120, BH = 200, SW = 132, SH = 72;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const FROTH = new Float32Array(128 * 128);
{ // froth: fine cream with a scatter of bigger bubbles, each with a soft rim and a bright side
  const pts = []; for (let i = 0; i < 900; i++) pts.push([hash(i, 1) * 128, hash(i, 2) * 128, 0.9 + 1.0 * hash(i, 3)]); for (let i = 0; i < 70; i++) pts.push([hash(i, 4) * 128, hash(i, 5) * 128, 2 + 2.4 * hash(i, 6) ** 2]);
  FROTH.fill(0.72); for (const [x, y, r] of pts) for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j) / r; if (d < 1.12) { const q = (((y + j) & 127) << 7) | ((x + i) & 127); FROTH[q] = d > 0.78 ? 0.54 : 0.82 + 0.16 * (1 - d) - ((i + j) / r) * 0.06; } }
}
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export class Painter {
  constructor() { this.body = canvasOf(BW, BH); this.bctx = this.body.getContext('2d'); this.bimg = this.bctx.createImageData(BW, BH); this.top = canvasOf(SW, SH); this.tctx = this.top.getContext('2d'); this.timg = this.tctx.createImageData(SW, SH); this.lutKey = ''; this.lut = new Uint8ClampedArray(256 * 3); this.lutC = new Uint8ClampedArray(256 * 3); }
  /** Colours for milk 0..1, once per change of strength. */
  prepare(k, t, ml = 0) { const key = `${k.toFixed(3)}|${t.toFixed(3)}|${ml.toFixed(3)}`; if (key === this.lutKey) return; this.lutKey = key; for (let i = 0; i < 256; i++) { const f = (i / 255) ** 1.6, w = 1 - f; const a = tint(k * w, t * w, f, 0, 0, ml * w), b = tint(k * w, t * w, 0, f, 0, ml * w); for (let j = 0; j < 3; j++) { this.lut[i * 3 + j] = toS(a[j]); this.lutC[i * 3 + j] = toS(b[j]); } } }
  /** Side of a see-through vessel. half(z01): outline as a fraction of the box half-width; level, box in cm. */
  paintBody(fl, { k, t, ml = 0, level, depth, radius, rTop = radius, squash = 1, froth = 0, clear, reuse = false }) {
    if (reuse && this.bodyDone) return this.bodyDone; this.prepare(k, t, ml); const px = this.bimg.data, F = fl, bend = rTop * 0.5 * squash;
    const tr = []; for (let i = 0; i < BW; i++) { const s = ((i + 0.5) / BW) * 2 - 1, d = 2 * radius * Math.sqrt(Math.max(0, 1 - s * s)); const q = through(k, t, d * 0.62 + 0.25); tr.push([toS(q[0] * 0.80 + 0.002), toS(q[1] * 0.80 + 0.0012), toS(q[2] * 0.74 + 0.0008)]); }
    const total = depth + bend; // cm covered by the image, top row = surface centre line
    for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) {
      const s = ((i + 0.5) / BW) * 2 - 1, sr = (s * radius) / rTop, arc = Math.sqrt(Math.max(0, 1 - sr * sr)) * bend, y = (j / BH) * total, zc = level - (y - arc) / 0.866; const o = (j * BW + i) * 4;
      if (zc > level + 0.02 || zc < -1.2) { px[o + 3] = 0; continue; }
      const z01 = clamp(zc / F.height, 0, 0.999), gz = z01 * NZ - 0.5, gx = (s * 0.5 + 0.5) * NX - 0.5, e = F.sample(F.e, gx, gz), c = F.sample(F.c, gx, gz), m = clamp(e + c), li = Math.round(m ** 0.625 * 255) * 3, mixc = m > 0 ? c / (e + c + 1e-6) : 0;
      let r = lerp(this.lut[li], this.lutC[li], mixc), g = lerp(this.lut[li + 1], this.lutC[li + 1], mixc), b = lerp(this.lut[li + 2], this.lutC[li + 2], mixc);
      const see = clamp(1 - m * 26) * clear; if (see > 0) { r = lerp(r, Math.max(r, tr[i][0]), see); g = lerp(g, Math.max(g, tr[i][1]), see); b = lerp(b, Math.max(b, tr[i][2]), see); }
      const light = 0.70 + 0.40 * Math.exp(-((s + 0.42) ** 2) / 0.16) + 0.10 * Math.exp(-((s - 0.72) ** 2) / 0.02) - 0.20 * s * s - 0.06 * s, h = level - zc;
      if (froth > 0.02 && h < froth) { const n = FROTH[(((h * 26) & 127) << 7) | ((s * 90 + 128) & 127)], q = clamp((froth - h) * 3); r = lerp(r, lerp(r, 255, 0.55) * (0.72 + 0.34 * n), q); g = lerp(g, lerp(g, 244, 0.55) * (0.72 + 0.34 * n), q); b = lerp(b, lerp(b, 222, 0.52) * (0.72 + 0.34 * n), q); }
      const lip = h < 0.16 ? 1.10 : 1; px[o] = r * light * lip; px[o + 1] = g * light * lip; px[o + 2] = b * light * lip; px[o + 3] = 255;
    }
    this.bctx.putImageData(this.bimg, 0, 0); this.bodyDone = total; return total;
  }
  /** Surface disc, already squashed to an ellipse. gleam 0..1 fades the window reflection. */
  paintTop(skin, { k, t, ml = 0, condShare, froth = 0, rippleT = 0, ripple = 0, clear, tilt = 0, reuse = false }) {
    if (reuse && this.topDone) return; this.topDone = true; this.prepare(k, t, ml); const px = this.timg.data, deep = through(k, t, 4.1), glow = [toS(deep[0] * 0.62), toS(deep[1] * 0.62), toS(deep[2] * 0.6)];   // looking down into clear tea, the light comes back amber
    for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) {
      const x = ((i + 0.5) / SW) * 2 - 1, y = ((j + 0.5) / SH) * 2 - 1, r2 = x * x + y * y, o = (j * SW + i) * 4; if (r2 > 1.02) { px[o + 3] = 0; continue; }
      const gx = (x * 0.5 + 0.5) * TN - 0.5, gy = (y * 0.5 + 0.5) * TN - 0.5, m = clamp(skin.at(skin.m, gx, gy)), f = clamp(skin.at(skin.f, gx, gy)), li = Math.round(m ** 0.625 * 255) * 3, rad = Math.sqrt(r2);
      let r = lerp(this.lut[li], this.lutC[li], condShare), g = lerp(this.lut[li + 1], this.lutC[li + 1], condShare), b = lerp(this.lut[li + 2], this.lutC[li + 2], condShare);
      const see = clamp(1 - m * 26) * clear; if (see > 0) { r = lerp(r, Math.max(r, glow[0]), see); g = lerp(g, Math.max(g, glow[1]), see); b = lerp(b, Math.max(b, glow[2]), see); }
      const thin = clamp((rad - 0.90) / 0.10); if (thin > 0) { const q = thin * 0.55; r = lerp(r, r * 0.6 + 92, q * (0.35 + 0.65 * clear)); g = lerp(g, g * 0.7 + 42, q * (0.35 + 0.65 * clear)); b = lerp(b, b * 0.8 + 14, q * (0.35 + 0.65 * clear)); }
      let L = 0.90 + 0.16 * clamp(-x * 0.55 - y * 0.35 + 0.35) - 0.16 * clamp((y - 0.55) * 1.6);
      const wob = ripple * 0.10 * Math.sin(rad * 24 - rippleT * 15), gu = x + 0.10 * y + wob * 0.6 + tilt * 0.8, gv = y + wob;
      // the shopfront window, mirrored: three panes by two
      const wx = (gu + 0.62) / 0.62, wy = (gv + 0.80) / 0.62; let win = 0; if (wx > -0.1 && wx < 1.1 && wy > -0.1 && wy < 1.1) { const ed = (v) => clamp((0.5 - Math.abs(v - 0.5)) * 11 + 0.1), bar = (v, n) => clamp((Math.abs(((v * n) % 1) - 0.5) < 0.46 ? 1 : 0.25)); win = ed(wx) * ed(wy) * bar(clamp(wx, 0, 0.999), 3) * bar(clamp(wy, 0, 0.999), 2); }
      const fro = clamp(f + froth * 0.9), shine = (win * 0.30 + 0.05 * clamp(0.3 - y)) * (1 - fro * 0.85) * (0.55 + 0.45 * clear);
      if (fro > 0.02) { const n = FROTH[(((y * 46 + 640) & 127) << 7) | ((x * 84 + 640) & 127)], q = clamp(fro * 1.35 * (0.55 + 0.6 * n)); r = lerp(r, lerp(r, 255, 0.66) * (0.78 + 0.27 * n), q); g = lerp(g, lerp(g, 244, 0.66) * (0.78 + 0.27 * n), q); b = lerp(b, lerp(b, 224, 0.62) * (0.78 + 0.27 * n), q); }
      px[o] = r * L + 255 * shine; px[o + 1] = g * L + 250 * shine; px[o + 2] = b * L + 238 * shine; px[o + 3] = r2 > 0.985 ? 255 * clamp((1.02 - r2) / 0.035) : 255;
    }
    this.tctx.putImageData(this.timg, 0, 0);
  }
}
