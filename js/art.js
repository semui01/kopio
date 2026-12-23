// Loads the rendered sprites and draws them at real scale (every sprite knows how many pixels make a centimetre).
export class Art {
  constructor(base = 'assets/') { this.base = base; this.meta = {}; this.img = {}; this.done = 0; this.total = 1; this.ready = new Promise((r) => { this.first = r; }); this.whole = new Promise((r) => { this.last = r; }); }   // ready: enough to start; whole: every picture is in
  async load(onProgress) {
    this.meta = await (await fetch(this.base + 'sprites.json')).json();
    const first = ['saucer', 'kopicup', 'sh_cup', 'kopi', 'sock_kopi', 'mug', 'tall', 'bag_open', 'spoonmilk', 'spoon', 'water'], names = Object.keys(this.meta).filter((n) => !n.startsWith('s_')).sort((a, b) => (first.indexOf(b) >= 0) - (first.indexOf(a) >= 0) || first.indexOf(a) - first.indexOf(b));
    this.total = names.length; const queue = [...names];
    const work = async () => { for (let n; (n = queue.shift()); ) { try { this.img[n] = await this.fetchImage(this.base + this.meta[n].file); } catch (e) { console.warn('sprite', n, e); } this.done++; onProgress?.(this.done / this.total); if (first.every((f) => !this.meta[f] || this.img[f])) this.first(); } };
    await Promise.all(Array.from({ length: 6 }, work)); this.first(); this.complete = true; this.last();
  }
  // Going through fetch keeps the canvas clean, so the finished card can be saved as a picture.
  async fetchImage(url) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return await createImageBitmap(await r.blob()); }
    catch { return await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); }
  }
  has(n) { return !!this.img[n]; }
  /** Frame nearest to angle a (degrees) of a tilt family. */
  frame(fam, a = 0) { const f = this.meta[fam]?.frames; if (!f) return null; let b = f[0]; for (const x of f) if (Math.abs(x.a - a) < Math.abs(b.a - a)) b = x; return b; }
  /** Draw a sprite with its origin (or tip) at x,y; s = px per cm. */
  draw(ctx, name, x, y, s, { alpha = 1, rot = 0, tip = false, sx = 1, sy = 1, frame = null } = {}) {
    const img = this.img[name], m = frame || this.meta[name]; if (!img || !m || alpha <= 0) return false; const k = s / m.ppu, ax = tip ? m.tx : m.ox, ay = tip ? m.ty : m.oy;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    if (frame) ctx.drawImage(img, m.x, m.y, m.w, m.h, -ax * k, -ay * k, m.w * k, m.h * k); else ctx.drawImage(img, -ax * k, -ay * k, m.w * k, m.h * k);
    ctx.restore(); return true;
  }
  /** Tilting tool: nearest rendered angle plus the small remainder as a turn, so the light on the steel moves as it tips. */
  tilt(ctx, fam, x, y, s, deg, alpha = 1) { const f = this.frame(fam, deg); return f ? this.draw(ctx, fam, x, y, s, { frame: f, tip: true, rot: ((f.a - deg) * Math.PI) / 180, alpha }) : false; }
}
