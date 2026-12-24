// Shared by the browser tests: finds Playwright, serves the site on a free port and opens pages the way people do.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

let pw; for (const base of [import.meta.url, '/opt/node22/lib/node_modules/']) { try { pw = createRequire(base)('playwright'); break; } catch {} }
if (!pw) { console.error('Playwright is not installed: npm i -D playwright && npx playwright install chromium'); process.exit(2); }

const root = join(fileURLToPath(import.meta.url), '../..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
/** The site at a local address. */
export async function serve() {
  const server = createServer(async (q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html'; try { const b = await readFile(join(root, p)); r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
  await new Promise((r) => server.once('listening', r)); return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}
export const launch = (o) => pw.chromium.launch(o);
/** A page on a computer (mouse), a phone (finger) or a tablet held sideways (finger). down, move and up use whichever it has. before(page) runs ahead of loading. */
export async function visit(browser, url, kind = 'computer', before = null) {
  const finger = kind !== 'computer', c = await browser.newContext(kind === 'phone' ? { ...pw.devices['iPhone 13'], defaultBrowserType: undefined } : kind === 'tablet' ? { viewport: { width: 1194, height: 700 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } }), p = await c.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text())); await before?.(p); await p.goto(url); await p.waitForFunction(() => window.kopio?.ready, null, { timeout: 30000 }); await p.waitForTimeout(300);
  const cdp = finger ? await c.newCDPSession(p) : null, touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points }); let at = { x: 0, y: 0 };
  return { p, errors, kind, close: () => c.close(),
    async down(x, y) { at = { x, y }; if (cdp) await touch('touchStart', [{ x, y, id: 1 }]); else { await p.mouse.move(x, y); await p.mouse.down(); } },
    async move(x, y, steps = 12) { const a = at; for (let i = 1; i <= steps; i++) { const q = { x: a.x + ((x - a.x) * i) / steps, y: a.y + ((y - a.y) * i) / steps }; if (cdp) await touch('touchMove', [{ ...q, id: 1 }]); else await p.mouse.move(q.x, q.y); await p.waitForTimeout(12); } at = { x, y }; },
    async up() { if (cdp) await touch('touchEnd', []); else await p.mouse.up(); },
    until: (fn, ms = 8000) => p.waitForFunction(fn, null, { timeout: ms, polling: 30 }).then(() => true, () => false) };
}
/** Collects results; done() prints the verdict and gives the exit code. */
export function report() { let bad = 0, n = 0; return { ok(name, pass, extra = '') { n++; if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${extra !== '' ? '  (' + extra + ')' : ''}`); }, done() { console.log(bad ? `${bad} of ${n} FAILED` : `all ${n} checks passed`); return bad ? 1 : 0; } }; }
