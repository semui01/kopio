// Every sound is made on the spot: pouring that rises in pitch as the cup fills, spoon on porcelain, ice on glass.
export class Sound {
  constructor() { this.on = true; try { this.on = localStorage.getItem('kopio.sound') !== 'off'; } catch {} this.ctx = null; this.last = {}; }
  toggle() { this.on = !this.on; try { localStorage.setItem('kopio.sound', this.on ? 'on' : 'off'); } catch {} if (this.on) this.wake(); else this.hush(); return this.on; }
  /** Browsers only allow sound after a touch, so this is called from the first one. */
  wake() {
    if (!this.on) return; if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { navigator.audioSession.type = 'ambient'; } catch {}   // on an iPhone: mind the silent switch, and leave the owner's own music alone
    try { const c = (this.ctx = new AC()); this.end = c.createGain(); this.end.connect(c.destination); c.onstatechange = () => this.onstate?.(); this.out = c.createGain(); this.out.gain.value = 1; const k = c.createDynamicsCompressor(); this.out.connect(k); k.connect(this.end); const n = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { this.ctx = null; }
  }
  /** The page is out of sight: nothing may be heard, whatever was playing. */
  sleep(on) { clearTimeout(this.nap); if (!this.ctx) return; if (!on) { if (this.on) this.ctx.resume().catch(() => {}); return; } this.hush(); this.nap = setTimeout(() => this.ctx.suspend().catch(() => {}), 450); }
  ok(name, gap = 0.03) { if (!this.on || !this.ctx || this.ctx.state !== 'running') return false; const t = this.ctx.currentTime; if (t - (this.last[name] || -9) < gap) return false; this.last[name] = t; return true; }
  tone(f, t, dur, g, type = 'sine', f2) { const c = this.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.003); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a); a.connect(this.out); o.start(t); o.stop(t + dur + 0.02); }
  hiss(t, dur, g, type, f, q = 0.8, f2) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + Math.min(0.02, dur / 4)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(a); a.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  chime(parts, v, spread = 0.03) { const t = this.ctx.currentTime, d = 1 + (Math.random() - 0.5) * spread; for (const [f, dur, g] of parts) this.tone(f * d, t, dur, g * v); }

  /** Called every frame while something flows. It works like a dead man's switch: each call also books its own fade-out, so if the calls
      stop for any reason (you let go, the page is hidden, a sheet opens) the sound stops by itself within a moment. */
  pour(flow, key, fill) {
    const q = this.stream; if (!flow) { this.hush(); return; } if (!this.on || !this.ctx || this.ctx.state !== 'running') return; const c = this.ctx, t = c.currentTime;
    if (!q) { const s = c.createBufferSource(), hi = c.createBiquadFilter(), re = c.createBiquadFilter(), g = c.createGain(), r = c.createGain(); s.buffer = this.noise; s.loop = true; hi.type = 'bandpass'; hi.Q.value = 0.7; re.type = 'bandpass'; re.Q.value = 7; g.gain.value = 0; r.gain.value = 1.5; s.connect(hi); s.connect(re); re.connect(r); hi.connect(g); r.connect(g); g.connect(this.out); s.start(); this.stream = { s, hi, re, g }; return this.pour(flow, key, fill); }
    this.onpour?.(); const thin = key === 'evap', g = q.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(flow * (thin ? 0.045 : 0.13), t, 0.05); g.setTargetAtTime(0, t + 0.16, 0.05); g.setValueAtTime(0, t + 0.62); this.flowing = true;
    q.hi.frequency.setTargetAtTime((thin ? 2600 : 1500) + fill * 900, t, 0.08); q.re.frequency.setTargetAtTime(330 + fill * fill * 950 + Math.sin(t * 31) * 25, t, 0.05);
  }
  /** Silence the pour now. */
  hush() { if (!this.stream || !this.flowing) return; this.flowing = false; const t = this.ctx.currentTime, g = this.stream.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.035); g.setValueAtTime(0, t + 0.4); }
  ting(v = 1, type) { if (!this.ok('ting', 0.05)) return; this.chime(type === 'cup' || type === 'classic' ? [[2790, 0.20, 0.10], [4380, 0.13, 0.06], [6900, 0.07, 0.03]] : [[2240, 0.32, 0.08], [3910, 0.24, 0.06], [6050, 0.12, 0.03]], v, 0.06); }
  clink(v = 1, type) { if (!this.ok('clink', 0.06)) return; const t = this.ctx.currentTime; this.hiss(t, 0.07, 0.22 * v, 'lowpass', 420); this.chime(type === 'bag' ? [[180, 0.08, 0.12]] : [[1320, 0.10, 0.09], [2510, 0.13, 0.07], [4020, 0.07, 0.04]], v); }
  ice(v = 1) { if (!this.ok('ice', 0.045)) return; const t = this.ctx.currentTime, f = 2900 + Math.random() * 1900; this.tone(f, t, 0.07, 0.08 * v); this.tone(f * 1.63, t, 0.045, 0.05 * v); this.hiss(t, 0.03, 0.08 * v, 'highpass', 4200); }
  plop(v = 1) { if (!this.ok('plop', 0.05)) return; const t = this.ctx.currentTime; this.tone(360, t, 0.13, 0.22 * v, 'sine', 130); this.hiss(t, 0.09, 0.06 * v, 'bandpass', 900); }
  sugar() { if (!this.ok('sugar', 0.2)) return; const t = this.ctx.currentTime; for (let i = 0; i < 4; i++) this.hiss(t + i * 0.09, 0.14, 0.05, 'highpass', 5200); }
  dunk(n = 1) { if (!this.ok('dunk', 0.2)) return; const t = this.ctx.currentTime; this.hiss(t, 0.42, 0.24, 'lowpass', 900, 0.8, 260); this.tone(230 - n * 18, t + 0.05, 0.16, 0.16, 'sine', 95); this.tone(310, t + 0.17, 0.09, 0.08, 'sine', 170); }
  lift() { if (!this.ok('lift', 0.3)) return; this.hiss(this.ctx.currentTime, 0.45, 0.08, 'bandpass', 500, 1, 1900); }
  pick(kind) { if (!this.ok('pick', 0.05)) return; const t = this.ctx.currentTime; if (kind === 'vessel') this.chime([[1710, 0.08, 0.05], [3150, 0.06, 0.03]], 1); else if (['pour', 'jug', 'scoop', 'dose', 'stir'].includes(kind)) this.chime([[980, 0.09, 0.05], [2330, 0.12, 0.04], [3870, 0.06, 0.02]], 0.9); else this.hiss(t, 0.06, 0.06, 'bandpass', 700); }
  /** A stiff card picked up, opened or put down. */
  paper(v = 1) { if (!this.ok('paper', 0.1)) return; const t = this.ctx.currentTime; this.hiss(t, 0.07, 0.09 * v, 'highpass', 3600); this.hiss(t + 0.06, 0.17, 0.07 * v, 'bandpass', 2400, 0.9, 5200); this.hiss(t + 0.21, 0.06, 0.05 * v, 'highpass', 5000); }
  tap(v = 1) { if (!this.ok('tap', 0.03)) return; this.tone(760, this.ctx.currentTime, 0.035, 0.07 * v, 'triangle', 420); }
  neon() { if (!this.ok('neon', 0.09)) return; const t = this.ctx.currentTime; for (const d of [0, 0.07, 0.16]) { this.tone(118, t + d, 0.045, 0.035, 'square'); this.tone(5200, t + d, 0.02, 0.018); } }
  tie() { if (!this.ok('tie', 0.2)) return; const t = this.ctx.currentTime; this.hiss(t, 0.18, 0.30, 'bandpass', 2200, 2, 5200); this.tone(420, t + 0.06, 0.12, 0.09, 'triangle', 900); }
  slip() { if (!this.ok('slip', 0.25)) return; const t = this.ctx.currentTime; this.hiss(t, 0.05, 0.16, 'highpass', 2600); this.hiss(t + 0.13, 0.05, 0.16, 'highpass', 2600); }
  wipe(v = 1) { if (!this.ok('wipe', 0.11)) return; this.hiss(this.ctx.currentTime, 0.16, 0.15 * v, 'bandpass', 1300, 0.7, 2300); }
  good() { if (!this.ok('good', 0.1)) return; const t = this.ctx.currentTime; this.tone(1318, t, 0.16, 0.06); this.tone(1760, t + 0.075, 0.26, 0.06); }
  sip(v = 1) { if (!this.ok('sip', 0.22)) return; this.onpour?.(0.8); const t = this.ctx.currentTime; for (let i = 0; i < 6; i++) this.hiss(t + i * 0.045, 0.06, (0.13 + i * 0.03) * v, 'bandpass', 1100 + i * 300, 1.8, 1500 + i * 340); this.tone(520, t + 0.33, 0.12, 0.15 * v, 'triangle', 210); this.tone(240, t + 0.33, 0.11, 0.14 * v, 'sine', 105); }
  gurgle() { if (!this.ok('gurgle', 0.5)) return; const t = this.ctx.currentTime; for (let i = 0; i < 9; i++) { this.hiss(t + i * 0.055 + Math.random() * 0.02, 0.045, 0.12, 'bandpass', 500 + Math.random() * 900, 3); this.tone(150 + Math.random() * 160, t + i * 0.055, 0.04, 0.05, 'triangle'); } }
  crunch(v = 1) { if (!this.ok('crunch', 0.12)) return; const t = this.ctx.currentTime; for (let i = 0; i < 7; i++) this.hiss(t + i * 0.024 + Math.random() * 0.012, 0.028 + Math.random() * 0.03, (0.30 - i * 0.03) * v, 'bandpass', 1500 + Math.random() * 2600, 1.4); this.hiss(t, 0.09, 0.16 * v, 'lowpass', 500); }
  squish() { if (!this.ok('squish', 0.12)) return; const t = this.ctx.currentTime; this.hiss(t, 0.16, 0.30, 'bandpass', 900, 1.6, 2300); this.hiss(t + 0.17, 0.10, 0.2, 'bandpass', 1500, 2, 800); this.tone(620, t + 0.05, 0.1, 0.11, 'triangle', 300); this.tone(300, t + 0.05, 0.1, 0.10, 'sine', 150); this.tone(210, t + 0.2, 0.09, 0.09, 'sine', 110); }
  powder() { if (!this.ok('powder', 0.2)) return; const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.hiss(t + i * 0.1, 0.16, 0.075, 'bandpass', 2300, 0.6); }
  /** Two wooden window shutters: the latch, a creak, and the knock as they meet the wall or each other. */
  leaves(open) { if (!this.ok('leaves', 0.5)) return; const t = this.ctx.currentTime; this.tone(1250, t, 0.05, 0.03, 'triangle', 700); this.hiss(t, 0.05, 0.03, 'bandpass', 2600, 3); this.tone(open ? 190 : 260, t + 0.12, 0.022, 0.34, 'triangle', open ? 285 : 175); for (const [d, v] of [[open ? 0.60 : 0.47, 1], [open ? 0.67 : 0.53, 0.7]]) { this.tone(165, t + d, 0.10 * v, 0.10, 'sine', 95); this.hiss(t + d, 0.09 * v, 0.07, 'lowpass', 900); } }
  /** A roller shutter going up or down. */
  shutter(up) { if (!this.ok('shutter', 0.5)) return; const t = this.ctx.currentTime, n = 13; for (let i = 0; i < n; i++) { const k = up ? i / n : 1 - i / n; this.hiss(t + i * 0.046, 0.035, 0.10 + 0.05 * k, 'bandpass', 700 + 900 * k, 2.4); this.tone(150 + 60 * k, t + i * 0.046, 0.03, 0.05, 'triangle'); } this.hiss(t + n * 0.046, 0.12, 0.26, 'lowpass', 380); this.tone(110, t + n * 0.046, 0.12, 0.16, 'sine', 70); }
  bell() { if (!this.ok('bell', 0.3)) return; this.chime([[2093, 1.7, 0.16], [4210, 1.1, 0.07], [6320, 0.6, 0.035], [1046, 0.5, 0.04]], 1, 0); }
}
