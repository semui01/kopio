// Background sound: the kopi shop while you make a drink, something calmer while you enjoy one. Two loops, made by art/audio.py.
// It starts at the first touch (browsers allow no sound before that), fades between the two places, dips while you pour, and falls silent
// the moment the page is out of sight. The switch is remembered.
const TRACKS = {
  stall: { file: 'audio/kopi-shop.mp3', from: 0.2, to: 90.2, gain: 0.36 },    // 10 dB under the pouring, in the range where that lives
  table: { file: 'audio/lily-pads.mp3', from: 53.2, to: 149.2, gain: 0.47 },  // plays its opening once, then goes round
};
const KEY = 'kopio.music', saver = () => !!navigator.connection?.saveData;

export class Music {
  constructor(sound) { this.sound = sound; let was = null; try { was = localStorage.getItem(KEY); } catch {} this.on = was ? was !== 'off' : !saver(); this.place = 'stall'; this.bytes = {}; this.loops = {}; this.at = {}; this.now = null; this.retry = this.fails = 0; sound.onstate = () => this.sync(); sound.onpour = (to) => this.dip(to); }
  /** What the switch shows: music needs the sound to be on as well. */
  get playing() { return this.on && this.sound.on; }
  /** The music switch. Turning music on also turns the sound back on, or nothing would seem to happen. */
  toggle() { this.on = !this.playing; try { localStorage.setItem(KEY, this.on ? 'on' : 'off'); } catch {} if (this.on && !this.sound.on) this.sound.toggle(); this.sound.wake(); this.sync(); return this.playing; }
  /** Where are we: at the stall, or sitting at the table? A newly set table starts the music from its opening. */
  go(place) { if (place === 'table' && this.place !== place) this.at.table = 0; this.place = place; return this.sync(); }
  /** Fetch a loop ahead of time, so it is ready at the first touch. Never fails: no music is not worth an error. */
  prepare(place) { if (!this.playing) return Promise.resolve(); return this.fetch(place).then(() => this.sync(), () => {}); }
  fetch(name) { return (this.bytes[name] ||= fetch(TRACKS[name].file, { priority: 'low' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch((e) => { delete this.bytes[name]; this.later(); throw e; })); }
  /** The connection dropped: try again in a while, a few times at most. */
  later() { this.retry = Date.now() + 20000; if (this.fails++ < 3) setTimeout(() => this.sync(), 20100); }
  /** The decoded loop, at 32 kHz where the browser can: it sounds the same here and takes a third less memory. */
  loop(name) {
    return (this.loops[name] ||= this.fetch(name).then((bytes) => new Promise((ok, no) => { let c = this.sound.ctx; try { c = new OfflineAudioContext(1, 1, 32000); } catch {} c.decodeAudioData(bytes.slice(0), ok, no); })).then((b) => {
      const T = TRACKS[name], r = b.sampleRate, n = Math.round(0.06 * r), s = Math.round(T.from * r), e = Math.min(b.length, Math.round(T.to * r)); // MP3 noise differs a little either side of the join, so the last 60 ms melt into what comes before the start
      for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[e - n + i] += (d[s - n + i] - d[e - n + i]) * (i / n); } return { b, from: s / r, to: e / r };
    }).catch((e) => { delete this.loops[name]; throw e; }));
  }
  /** Make what you hear match where you are. Called whenever the place, a switch, the page or the permission to play changes. */
  async sync() {
    const live = () => this.playing && this.sound.ctx?.state === 'running' && !document.hidden ? this.place : null, want = live(); if (this.now && this.now.name !== want) this.stop(want ? 1.2 : 0.35); if (!want || this.now || Date.now() < this.retry) return;
    let L; try { L = await this.loop(want); } catch { return; } if (this.now || live() !== want) { if (live() !== want) this.sync(); return; }
    const c = this.sound.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), at = this.at[want] || 0; if (!this.bus) { this.bus = c.createGain(); this.bus.connect(this.sound.end); }
    s.buffer = L.b; s.loop = true; s.loopStart = L.from; s.loopEnd = L.to; s.connect(g); g.connect(this.bus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(TRACKS[want].gain, t + 1.8); s.start(t, at); this.now = { name: want, s, g, L, t, at }; this.onstart?.(want);
  }
  stop(fade) {
    const { name, s, g, L, t, at } = this.now, c = this.sound.ctx, n = c.currentTime; let p = at + n - t; if (p > L.to) p = L.from + ((p - L.from) % (L.to - L.from)); this.at[name] = p; this.now = null;   // remember the spot, to carry on from there
    const v = g.gain.value; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(v, n); g.gain.linearRampToValueAtTime(0, n + fade); s.stop(n + fade + 0.05);
  }
  /** Step back while something is being poured (a sip only nudges it). Like the pour itself, each call books its own way back up. */
  dip(to = 0.5) { if (!this.bus) return; const t = this.sound.ctx.currentTime; if (t - (this.dipped || -1) < 0.08) return; this.dipped = t; const g = this.bus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.07); g.setTargetAtTime(1, t + 0.3, 0.3); }
}
