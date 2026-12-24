// A poured stream must be one unbroken line from the spout to the drink, however high you lift the pot and however slow the device.
// Plays every pour frame by frame and compares each picture with the same picture without the stream.      usage: node tests/stream.mjs
import { launch, report, serve, visit } from './browser.mjs';
const site = await serve(), browser = await launch(), R = report(), CUPS = ['cup', 'classic', 'mug', 'tall', 'bag'], KINDS = ['computer', 'phone'];
async function pours(cups, kind) {
  const v = await visit(browser, site.url, kind), { p } = v, all = await p.evaluate(async (cups) => {
    const k = window.kopio, s = k.stage, { TOOLS, VESSELS } = await import('./js/stage.js'), out = []; await s.art.whole; k.hold(true); s.sound.on = false; s.calm = true; const cv = s.canvas, g = cv.getContext('2d', { willReadFrequently: true });
    /** Longest stretch without any liquid between the spout and the surface, in cm, on the picture as drawn now. */
    const hole = () => {
      const S = s.S, d = s.dpr, m = s.mouth(), t = s.tool, V = s.V, front = m.y + V.rim.r * 0.5 * S, y0 = Math.max(0, Math.round((t.P.y + 0.5 * S) * d)), y1 = Math.round(Math.min(s.surfY(), V.opaque ? front - 0.3 * S : s.surfY()) * d), x0 = Math.round((m.x - 9 * S) * d), w = Math.round(18 * S * d), h = y1 - y0; if (h < 8) return 0;
      const shot = () => { s.render(); return g.getImageData(x0, y0, w, h).data; }, a = shot(), keep = s.parcels, mark = s.mark, bits = s.bits; s.bits = []; const b0 = shot(); s.parcels = []; s.mark = null; const b = shot(); s.parcels = keep; s.mark = mark; s.bits = bits; let run = 0, worst = 0;
      for (let y = 0; y < h; y++) { let wet = false; for (let x = 0; x < w * 4; x += 4) { const i = y * w * 4 + x; if (Math.abs(b0[i] - b[i]) + Math.abs(b0[i + 1] - b[i + 1]) + Math.abs(b0[i + 2] - b[i + 2]) > 14) { wet = true; break; } } run = wet ? 0 : run + 1; worst = Math.max(worst, run); } return worst / d / S; };
    for (const cup of cups) for (const [id, high, fps] of [['jug', 0, 60], ['jug', 0, 30], ['kopi', 4, 60], ['kopi', 20, 60], ['kopi', 20, 25], ['teh', 20, 60], ['water', 20, 60], ['evap', 16, 60]]) {
      s.reset(); s.brew = null; for (const i of Object.values(k.items)) i.btn.classList.remove('gone'); s.place(cup, { x: s.cx, y: s.baseY }); Object.assign(s.mix, { kopi: 0.3, water: 0.25, cond: 1, mixed: 1 }); if (cup === 'bag' && id === 'jug') continue; const dt = 1 / fps, step = () => { if (dt > 0.024) { s.update(dt / 2); s.update(dt / 2); } else s.update(dt); }; for (let i = 0; i < fps; i++) step();
      let worst = 0, seen = 0, broken = 0, reached = false; if (id === 'jug') s.auto('jug', k.slot('jug')); else { const m = s.mouth(), [dx, dy] = TOOLS[id].mouse, sl = k.slot(id); s.grab(id, sl, sl.x, sl.y, false); s.move(m.x + (dx + 2) * s.S, m.y + (dy - high) * s.S); }
      for (let i = 0; i < fps * (id === 'jug' ? 7 : 1.6); i++) { const before = s.parcels.length; step(); const t = s.tool; if (!t) { if (id === 'jug') continue; break; } const flowing = t.flowing && s.parcels.length > 1; if (!flowing) { reached = false; continue; } const low = Math.max(...s.parcels.filter((q) => q.in >= 0).map((q) => q.y), 0); if (!reached) { if (low > s.surfY() - 1.2 * s.S || s.mark?.t > s.time - 0.05) reached = i; continue; } if (i - reached < 3) continue; const h = hole(); seen++; if (h > 0.4) broken++; worst = Math.max(worst, h); }
      out.push({ cup, id, high, fps, seen, broken, worst: +worst.toFixed(1) });
    } return out; }, cups); await v.close(); if (v.errors.length) R.ok('no errors', false, v.errors.join('; ')); return all;
}
const jobs = KINDS.flatMap((kind) => CUPS.map((c) => [c, kind])); await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = jobs.shift()); ) {
  const [c, kind] = job, mine = await pours([c], kind), bad = mine.filter((r) => r.broken), frames = mine.reduce((a, r) => a + r.seen, 0); R.ok(`${kind}, ${c}: every pour is one unbroken stream`, !bad.length && frames > 60, bad.length ? bad.map((r) => `${r.id}${r.high > 10 ? ' from high up' : ''} at ${r.fps} fps: broken in ${r.broken} of ${r.seen} frames, up to ${r.worst} cm`).join(' | ') : `${frames} frames`);
} }));
const code = R.done(); await browser.close(); site.close(); process.exit(code);
