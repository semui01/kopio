// Listens to the real audio output: is there any sound left once you stop pouring, in every way a pour can stop?
import { launch, report, serve, visit } from './browser.mjs';
const site = await serve(), browser = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), R = report();
async function listen(ways) {
  const v = await visit(browser, site.url), { p } = v; await p.mouse.click(720, 60);
  await p.evaluate(() => { const s = window.kopio.stage.sound; s.on = true; s.wake(); const an = s.ctx.createAnalyser(); an.fftSize = 2048; s.out.connect(an); const buf = new Float32Array(2048); window.loudest = async (ms) => { let top = 0; const t = performance.now(); while (performance.now() - t < ms) { an.getFloatTimeDomainData(buf); let e = 0; for (const x of buf) e += x * x; top = Math.max(top, Math.sqrt(e / buf.length)); await new Promise((r) => setTimeout(r, 20)); } return top; }; });
  for (const [name, tool, stop] of ways) {
    const at = await p.evaluate(async (id) => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); const k = window.kopio, s = k.stage, { TOOLS } = await import('./js/stage.js'); k.hold(false); if (!s.sound.on) document.getElementById('b-sound').click(); if (s.brew) s.finishBrew(); s.reset(); for (const i of Object.values(k.items)) i.btn.classList.remove('gone'); s.place('tall', { x: s.cx, y: s.baseY }); await new Promise((r) => setTimeout(r, 700)); const r = k.items[id].btn.querySelector('.pic').getBoundingClientRect(), m = s.mouth(), [dx, dy] = TOOLS[id].mouse; return { from: [r.left + r.width / 2, r.top + r.height / 2], to: [m.x + (dx + 1.5) * s.S, m.y + (dy - 4) * s.S] }; }, tool);
    await v.down(...at.from); await v.move(...at.to); const flows = await v.until(() => window.kopio.stage.parcels.length > 10); await p.waitForTimeout(400); const during = await p.evaluate(() => window.loudest(250)); await stop(v); await p.waitForTimeout(900); const after = await p.evaluate(() => window.loudest(500)); await v.up(); R.ok(name, flows && during > 0.002 && after < 0.0006, `${during.toFixed(4)} while pouring, ${after.toFixed(4)} after`);
  }
  R.ok('no errors', !v.errors.length, v.errors.join('; ')); await v.close();
}
const click = (id) => (v) => v.p.evaluate((x) => document.getElementById(x).click(), id), letGo = (v) => v.up();
await Promise.all([
  listen([['let go of the kopi pot', 'kopi', letGo], ['let go of the teh pot', 'teh', letGo], ['let go of the kettle', 'water', letGo], ['let go of the milk tin', 'evap', letGo]]),
  listen([['pull the pot away', 'kopi', (v) => v.move(1380, 60, 6)], ['start over', 'teh', click('again')], ['open the menu', 'kopi', click('m-order')], ['turn the sound off', 'teh', click('b-sound')], ['the page stops running', 'kopi', (v) => v.p.evaluate(() => window.kopio.hold(true))]]),
]);
const code = R.done(); await browser.close(); site.close(); process.exit(code);
