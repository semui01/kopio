// Pick up everything on the shelves by hand, on a computer and a phone. Whatever held it (plate, tin, bowl, bucket, mug, rail) must stay, exactly where it was,
// and everything must be back in place once you let go.      usage: node tests/shelf.mjs [computer|phone]
import { launch, report, serve, visit } from './browser.mjs';
const site = await serve(), browser = await launch(), R = report(), only = process.argv[2];
const HELD = ['condensed', 'sugar', 'milo', 'ice', 'spoon', 'butter', 'ginger', 'towel'];   // everything else is picked up whole: cups, pots, the thin milk, plates of food
/** Where the thing on the shelf stands on screen, its picture's own zero point, for the full picture and for what stays behind. */
const look = (p, id) => p.evaluate((id) => { const k = window.kopio, i = k.items[id], at = (img, name) => { const r = img.getBoundingClientRect(), m = k.stage.art.meta[name], s = r.width / m.w; return { shown: r.width > 0 && getComputedStyle(img).visibility === 'visible' && img.complete && img.naturalWidth > 0, x: r.left + m.ox * s, y: r.top + m.oy * s, scale: s * m.ppu }; }; const r = i.btn.querySelector('.pic').getBoundingClientRect(); return { full: at(i.a, 's_' + id), left: i.b ? at(i.b, `s_${id}_x`) : null, mid: [r.left + r.width / 2, r.top + r.height * (id === 'towel' ? 0.6 : 0.5)], inHand: k.stage.tool?.id || null, home: !i.btn.classList.contains('gone') }; }, id);

async function shelves(kind) {
  const v = await visit(browser, site.url, kind), { p } = v; await p.evaluate(() => { const s = window.kopio.stage; s.sound.on = false; s.finishBrew(); s.place('mug', { x: s.cx, y: s.baseY }); }); await p.waitForTimeout(900); const wrong = [];
  for (const id of await p.evaluate(() => Object.keys(window.kopio.items))) {
    if (id === 'mug') continue; await p.evaluate((id) => window.kopio.items[id].btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }), id); await p.waitForTimeout(120); const a = await look(p, id), [x, y] = a.mid;
    await v.down(x, y); await v.move(x, y - 40, 5); await v.move(x + (kind === 'phone' ? 0 : x < 700 ? 60 : -60), y - 90, 5); await p.waitForTimeout(60); const b = await look(p, id), held = HELD.includes(id);
    if (b.inHand !== id) wrong.push(`${id}: not picked up`); if (b.full.shown) wrong.push(`${id}: still on the shelf as well`); if (held !== !!b.left?.shown) wrong.push(`${id}: ${held ? 'what held it is gone' : 'something was left behind'}`);
    if (held && b.left) { const d = Math.hypot(b.left.x - a.full.x, b.left.y - a.full.y), s = Math.abs(b.left.scale / a.full.scale - 1); if (d > 0.8 || s > 0.01) wrong.push(`${id}: what stays moved by ${d.toFixed(1)} px, size off by ${(100 * s).toFixed(1)}%`); }
    await v.up(); await v.until(`!window.kopio.stage.tool && !window.kopio.stage.homing.length`, 3000); await p.waitForTimeout(40); const c = await look(p, id); if (!['cup', 'classic', 'tall', 'bag', 'toast', 'eggs'].includes(id) && (!c.home || !c.full.shown)) wrong.push(`${id}: did not come back`);
    await p.evaluate(() => { const k = window.kopio, s = k.stage; s.sides = []; for (const i of Object.values(k.items)) i.btn.classList.remove('gone'); });
  }
  R.ok(`${kind}: take anything, and what held it stays put`, !wrong.length, wrong.join('; ') || 'all shelves'); R.ok(`${kind}: no errors`, !v.errors.length, v.errors.join('; ')); await v.close();
}
await Promise.all(['computer', 'phone'].filter((k) => !only || k === only).map(shelves)); const code = R.done(); await browser.close(); site.close(); process.exit(code);
