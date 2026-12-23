// Every sound is made on the spot: pouring that rises in pitch as the cup fills, spoon on porcelain, ice on glass.
export class Sound {
  constructor() { this.on = true; try { this.on = localStorage.getItem('kopio.sound') !== 'off'; } catch {} this.ctx = null; this.last = {}; }
  toggle() { this.on = !this.on; try { localStorage.setItem('kopio.sound', this.on ? 'on' : 'off'); } catch {} if (this.on) this.wake(); else if (this.stream) this.stream.g.gain.value = 0; return this.on; }
  /** Browsers only allow sound after a touch, so this is called from the first one. */
  wake() {
    if (!this.on) return; if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { const c = (this.ctx = new AC()); this.out = c.createGain(); this.out.gain.value = 0.75; const k = c.createDynamicsCompressor(); this.out.connect(k); k.connect(c.destination); const n = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { this.ctx = null; }
  }
  ok(name, gap = 0.03) { if (!this.on || !this.ctx || this.ctx.state !== 'running') return false; const t = this.ctx.currentTime; if (t - (this.last[name] || -9) < gap) return false; this.last[name] = t; return true; }
  tone(f, t, dur, g, type = 'sine', f2) { const c = this.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.003); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a); a.connect(this.out); o.start(t); o.stop(t + dur + 0.02); }
  hiss(t, dur, g, type, f, q = 0.8, f2) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + Math.min(0.02, dur / 4)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(a); a.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  chime(parts, v, spread = 0.03) { const t = this.ctx.currentTime, d = 1 + (Math.random() - 0.5) * spread; for (const [f, dur, g] of parts) this.tone(f * d, t, dur, g * v); }

  pour(flow, key, fill) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return; const c = this.ctx, t = c.currentTime;
    if (!this.stream) { if (!flow) return; const s = c.createBufferSource(), hi = c.createBiquadFilter(), re = c.createBiquadFilter(), g = c.createGain(), r = c.createGain(); s.buffer = this.noise; s.loop = true; hi.type = 'bandpass'; hi.Q.value = 0.7; re.type = 'bandpass'; re.Q.value = 7; g.gain.value = 0; r.gain.value = 1.5; s.connect(hi); s.connect(re); re.connect(r); hi.connect(g); r.connect(g); g.connect(this.out); s.start(); this.stream = { s, hi, re, g }; }
    const q = this.stream, thin = key === 'evap'; q.g.gain.setTargetAtTime(flow * (thin ? 0.045 : 0.13), t, flow ? 0.05 : 0.035); q.hi.frequency.setTargetAtTime((thin ? 2600 : 1500) + fill * 900, t, 0.08); q.re.frequency.setTargetAtTime(330 + fill * fill * 950 + Math.sin(t * 31) * 25, t, 0.05);
  }
  ting(v = 1, type) { if (!this.ok('ting', 0.05)) return; this.chime(type === 'cup' ? [[2790, 0.20, 0.10], [4380, 0.13, 0.06], [6900, 0.07, 0.03]] : [[2240, 0.32, 0.08], [3910, 0.24, 0.06], [6050, 0.12, 0.03]], v, 0.06); }
  clink(v = 1, type) { if (!this.ok('clink', 0.06)) return; const t = this.ctx.currentTime; this.hiss(t, 0.07, 0.22 * v, 'lowpass', 420); this.chime(type === 'bag' ? [[180, 0.08, 0.12]] : [[1320, 0.10, 0.09], [2510, 0.13, 0.07], [4020, 0.07, 0.04]], v); }
  ice(v = 1) { if (!this.ok('ice', 0.045)) return; const t = this.ctx.currentTime, f = 2900 + Math.random() * 1900; this.tone(f, t, 0.07, 0.08 * v); this.tone(f * 1.63, t, 0.045, 0.05 * v); this.hiss(t, 0.03, 0.08 * v, 'highpass', 4200); }
  plop(v = 1) { if (!this.ok('plop', 0.05)) return; const t = this.ctx.currentTime; this.tone(360, t, 0.13, 0.22 * v, 'sine', 130); this.hiss(t, 0.09, 0.06 * v, 'bandpass', 900); }
  sugar() { if (!this.ok('sugar', 0.2)) return; const t = this.ctx.currentTime; for (let i = 0; i < 4; i++) this.hiss(t + i * 0.09, 0.14, 0.05, 'highpass', 5200); }
  dunk(n = 1) { if (!this.ok('dunk', 0.2)) return; const t = this.ctx.currentTime; this.hiss(t, 0.42, 0.24, 'lowpass', 900, 0.8, 260); this.tone(230 - n * 18, t + 0.05, 0.16, 0.16, 'sine', 95); this.tone(310, t + 0.17, 0.09, 0.08, 'sine', 170); }
  lift() { if (!this.ok('lift', 0.3)) return; this.hiss(this.ctx.currentTime, 0.45, 0.08, 'bandpass', 500, 1, 1900); }
  pick(kind) { if (!this.ok('pick', 0.05)) return; const t = this.ctx.currentTime; if (kind === 'vessel') this.chime([[1710, 0.08, 0.05], [3150, 0.06, 0.03]], 1); else if (['pour', 'jug', 'scoop', 'dose', 'stir'].includes(kind)) this.chime([[980, 0.09, 0.05], [2330, 0.12, 0.04], [3870, 0.06, 0.02]], 0.9); else this.hiss(t, 0.06, 0.06, 'bandpass', 700); }
  tap(v = 1) { if (!this.ok('tap', 0.03)) return; this.tone(760, this.ctx.currentTime, 0.035, 0.07 * v, 'triangle', 420); }
  neon() { if (!this.ok('neon', 0.09)) return; const t = this.ctx.currentTime; for (const d of [0, 0.07, 0.16]) { this.tone(118, t + d, 0.045, 0.035, 'square'); this.tone(5200, t + d, 0.02, 0.018); } }
  tie() { if (!this.ok('tie', 0.2)) return; const t = this.ctx.currentTime; this.hiss(t, 0.18, 0.30, 'bandpass', 2200, 2, 5200); this.tone(420, t + 0.06, 0.12, 0.09, 'triangle', 900); }
  slip() { if (!this.ok('slip', 0.25)) return; const t = this.ctx.currentTime; this.hiss(t, 0.05, 0.16, 'highpass', 2600); this.hiss(t + 0.13, 0.05, 0.16, 'highpass', 2600); }
  wipe(v = 1) { if (!this.ok('wipe', 0.11)) return; this.hiss(this.ctx.currentTime, 0.16, 0.15 * v, 'bandpass', 1300, 0.7, 2300); }
  good() { if (!this.ok('good', 0.1)) return; const t = this.ctx.currentTime; this.tone(1318, t, 0.16, 0.06); this.tone(1760, t + 0.075, 0.26, 0.06); }
  bell() { if (!this.ok('bell', 0.3)) return; this.chime([[2093, 1.7, 0.16], [4210, 1.1, 0.07], [6320, 0.6, 0.035], [1046, 0.5, 0.04]], 1, 0); }
}
