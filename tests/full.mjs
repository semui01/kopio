// A full cup must say so every single time you try to add something, whatever it is, and whether you pour by hand or just tap.
// usage: node tests/full.mjs [computer|phone]
import { launch, report, serve, visit } from './browser.mjs';
const site = await serve(), browser = await launch(), R = report(), only = process.argv[2];

async function cup(kind) {
  const v = await visit(browser, site.url, kind), { p } = v, ok = (n, ...a) => R.ok(`${kind}: ${n}`, ...a), quiet = () => v.until(() => !window.kopio.stage.busy() && !window.kopio.stage.homing.length, 6000);
  await p.evaluate(() => { window.said = []; const el = document.getElementById('say'); new MutationObserver(() => window.said.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true }); });
  const fill = async (amount) => { await p.evaluate((amount) => { const k = window.kopio, s = k.stage; s.finishBrew(); s.reset(); for (const i of Object.values(k.items)) i.btn.classList.remove('gone'); s.place('mug', { x: s.cx, y: s.baseY }); Object.assign(s.mix, { kopi: amount / 2, water: amount / 2, sugar: 1, mixed: 1 }); s.touchMix('stir'); }, amount); await p.waitForTimeout(1100); };
  const st = () => p.evaluate(() => { const s = window.kopio.stage; return { level: s.level, brim: s.V.brim, spills: s.spills.length, said: window.said.splice(0), now: document.getElementById('say').textContent }; });
  /** Take something by hand, hold it over the cup for a while, let go. */
  const byHand = async (id, ms, during) => {
    await p.evaluate((id) => window.kopio.items[id].btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }), id); await p.waitForTimeout(120);
    const q = await p.evaluate(async (id) => { const { TOOLS } = await import('./js/stage.js'), k = window.kopio, s = k.stage, r = k.items[id].btn.querySelector('.pic').getBoundingClientRect(), m = s.mouth(), t = innerWidth < 900 ? TOOLS[id].touch : TOOLS[id].mouse; window.said.length = 0; return { from: [r.left + r.width / 2, r.top + r.height / 2], to: [m.x + (t[0] + 0.5) * s.S, m.y + (t[1] - 3) * s.S] }; }, id);
    await v.down(...q.from); await v.move(q.from[0], q.from[1] - 30, 3); await v.move(...q.to, 10); const seen = await during?.(); await p.waitForTimeout(ms); await v.up(); await quiet(); return seen;
  };
  await fill(0.5); await byHand('teh', 500); let a = await st(); ok('a half-full cup says nothing about being full', !a.said.some((t) => /full/i.test(t)));
  await fill(1.22); const silent = [], high = []; for (const id of ['kopi', 'kopi', 'teh', 'water', 'evap', 'condensed', 'milo', 'ice']) { await byHand(id, id === 'ice' || id === 'milo' ? 1300 : 900); a = await st(); if (!a.said.some((t) => /full/i.test(t))) silent.push(id); if (a.level > a.brim + 0.2) high.push(id); }
  ok('by hand: it says so every time, whatever you add', !silent.length, silent.length ? 'silent for ' + silent.join(', ') : 'kopi twice, teh, water, both milks, Milo, ice'); ok('and the drink never stands above the rim', !high.length, high.join(', '));
  await fill(1.24); const seen = await byHand('water', 100, async () => { const out = []; await v.until(() => window.kopio.stage.flooding); for (let i = 0; i < 12; i++) { out.push(await p.textContent('#say')); await p.waitForTimeout(400); } return out; }); ok('one long pour: the message stays up all along', seen.every((t) => /full/i.test(t)), [...new Set(seen)].join(' / '));
  await fill(1.24); const mute = []; let mess = 0; for (const id of ['kopi', 'teh', 'teh', 'water', 'evap', 'condensed', 'ice']) { await p.evaluate((id) => { window.said.length = 0; window.kopio.use(id); }, id); await p.waitForTimeout(400); await quiet(); a = await st(); if (!/full/i.test(a.now)) mute.push(id); mess += a.spills; }
  ok('tapping: it says so every time, and makes no mess', !mute.length && !mess, mute.length ? 'silent for ' + mute.join(', ') : a.now); ok('no errors', !v.errors.length, v.errors.join('; ')); await v.close();
}
await Promise.all(['computer', 'phone'].filter((k) => !only || k === only).map(cup)); const code = R.done(); await browser.close(); site.close(); process.exit(code);
