// Rasterise SVG textures to PNG with the installed Chromium.
// usage: node raster.mjs in.svg out.png width height
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const jobs = process.argv.slice(2);
const browser = await chromium.launch();
for (let i = 0; i + 3 < jobs.length + 0; i += 4) {
  const [src, out, w, h] = [jobs[i], jobs[i + 1], +jobs[i + 2], +jobs[i + 3]];
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const svg = readFileSync(src, 'utf8');
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${w}px;height:${h}px}</style>${svg}`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: out, omitBackground: true });
  await page.close();
  console.log('ok', out, w, h);
}
await browser.close();
