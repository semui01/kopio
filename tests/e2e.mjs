// Plays whole orders in a real browser, faster than real time: every step is a tap on the right thing, then Serve.
// Needs Playwright (npx playwright install chromium). usage: node tests/e2e.mjs [url] [random orders]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium; for (const base of [import.meta.url, '/opt/node22/lib/node_modules/']) { try { ({ chromium } = createRequire(base)('playwright')); break; } catch {} }
if (!chromium) { console.error('Playwright is not installed: npm i -D playwright && npx playwright install chromium'); process.exit(2); }
const root = join(fileURLToPath(import.meta.url), '../..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let url = process.argv[2]?.startsWith('http') ? process.argv[2] : null, server; const extra = +(process.argv[3] || (url ? 0 : process.argv[2]) || 12);
if (!url) { server = createServer(async (q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html'; try { const b = await readFile(join(root, p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0); await new Promise((r) => server.once('listening', r)); url = `http://127.0.0.1:${server.address().port}/`; }
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 800 } }), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(url); await page.waitForFunction(() => window.kopio?.stage?.brew);
const results = await page.evaluate(async (extra) => {
  const k = window.kopio, L = k.L, s = k.stage; k.hold(true); s.sound.on = false; s.fluid.step = s.skin.step = () => {};   // swirls are for looking at; skipping them keeps this quick
  const out = [], specs = [...L.POPULAR, ...Array.from({ length: extra }, () => L.randomSpec())]; await s.art.ready;
  for (const spec of specs) {
    k.startOrder(spec); const want = L.nameText(spec), log = []; let t = 0, stuck = 0, last = -1; const run = (sec) => { for (let i = 0; i < sec * 60; i++) { k.tick(1 / 60); t += 1 / 60; } };
    if (s.brew) { s.auto('sock'); run(5); }
    while (k.order.steps[k.order.i].id !== 'serve' && t < 150) { const st = k.order.steps[k.order.i]; if (k.order.i === last && ++stuck > 5) break; if (k.order.i !== last) { last = k.order.i; stuck = 0; } if (st.id === 'tie') s.auto('string'); else k.use(st.tools[0]); let n = 0; do { run(0.25); n++; } while ((s.busy() || s.homing.length) && n < 60); log.push(st.id); }
    const got = L.specOf(s.mix) && L.nameText(L.specOf(s.mix)); out.push({ want, got, ok: got === want && k.order.steps[k.order.i].id === 'serve' && k.order.slips === 0, slips: k.order.slips, spills: k.order.spills, seconds: Math.round(t), stuckAt: k.order.steps[k.order.i].id, vol: +L.volume(s.mix).toFixed(2), log: log.join(' ') });
  } return out;
}, extra);
let bad = 0; for (const r of results) { if (!r.ok) bad++; console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.want.padEnd(38)} ${String(r.seconds).padStart(3)}s  vol ${r.vol} spills ${r.spills}${r.ok ? '' : `  got "${r.got}" stuck at ${r.stuckAt}, slips ${r.slips}: ${r.log}`}`); }
console.log(`${results.length - bad}/${results.length} orders came out right`); const real = errors.filter((e) => !/404/.test(e)); if (real.length) console.log('page errors:', real); await browser.close(); server?.close(); process.exit(bad || real.length ? 1 : 0);
