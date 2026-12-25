"""Draws the green print of the old-school kopitiam cup and its saucer: an engraved bouquet, cut line by line and dot by dot like the old transfer prints.
My own drawing in that tradition, not a copy of any one cup. usage: bouquet.py  ->  png/classic_cup.png, png/classic_saucer.png, png/note_front.png (the card on the friend's table) and ../../assets/spray.webp (for the open card)
Everything is in centimetres on the china. Ink is 255, bare glaze is 0; whatever is in front first wipes a clean patch for itself."""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "png"); GREEN = (30, 82, 58); TAU = math.tau

class Ink:
    def __init__(s, w, h, ppc=150, ss=2): s.k = ppc * ss; s.ss = ss; s.im = Image.new("L", (round(w * s.k), round(h * s.k)), 0); s.d = ImageDraw.Draw(s.im); s.at = [(w / 2, h / 2, 0.0, 1.0)]
    def px(s, p):
        x, y = p
        for ox, oy, a, k in reversed(s.at): x, y = ox + k * (x * math.cos(a) - y * math.sin(a)), oy + k * (x * math.sin(a) + y * math.cos(a))
        return x * s.k, s.im.height - y * s.k
    def fill(s, pts, v=255): s.d.polygon([s.px(p) for p in pts], fill=v)
    def dot(s, x, y, r, v=255): X, Y = s.px((x, y)); r *= s.k * math.prod(q[3] for q in s.at); s.d.ellipse((X - r, Y - r, X + r, Y + r), fill=v)
    def line(s, pts, w0, w1=None, v=255, belly=False):
        """A cut line: swells and tapers like one made by hand."""
        w1 = w0 if w1 is None else w1; n = len(pts); L, R = [], []
        for i, (x, y) in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; t = i / max(1, n - 1); w = (w0 + (w1 - w0) * t) / 2
            if belly: w = max(w1, w0 * math.sin(math.pi * min(1, t * .9 + .1))) / 2
            L.append((x - dy / l * w, y + dx / l * w)); R.append((x + dy / l * w, y - dx / l * w))
        s.fill(L + R[::-1], v); s.dot(*pts[0], w0 / 2 * (.3 if belly else 1), v); s.dot(*pts[-1], w1 / 2, v)
    def png(s, path, seed=5):
        """The transfer never takes perfectly: the edges are a touch rough and the green is a little uneven."""
        rnd = np.random.default_rng(seed); w, h = s.im.width // s.ss, s.im.height // s.ss; a = np.asarray(s.im.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
        soft = lambda r, n: np.asarray(Image.fromarray((rnd.random((max(2, h // n), max(2, w // n))) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
        a = np.clip((a + (soft(1, 3) - .5) * .22 - .5) * 2.4 + .5, 0, 1) * (.90 + .10 * soft(4, 40)); im = np.zeros((h, w, 4), np.uint8); im[..., :3] = GREEN; im[..., 3] = (a * 255).astype(np.uint8); Image.fromarray(im, "RGBA").save(path, optimize=True)

R = random.Random(8)
def curve(pts, n=10):
    P = [pts[0], *pts, pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for k in range(n): t = k / n; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - 3 * c[j] + d[j] - a[j]) * t ** 3) for j in (0, 1)))
    return out + [pts[-1]]

# ---------------------------------------------------------------- flowers
def petal(ink, F, th, L, W, dark=.5, dots=190, lines=19, line=.046):
    """One broad, wavy petal. F takes the flower's own plane to the china (it leans away from you); th is the way the petal points."""
    f = [R.uniform(0, TAU) for _ in range(3)]; notch = R.uniform(-.5, .5)
    hw = lambda s: W * (.15 + .85 * math.sin(math.pi / 2 * min(1, s / .68)))
    P = lambda s, t: F(L * (s * math.cos(th) - t * math.sin(th)), L * (s * math.sin(th) + t * math.cos(th)))
    ruff = lambda a: 1 + .085 * math.sin(3.4 * a + f[0]) + .050 * math.sin(8 * a + f[1]) + .022 * math.sin(17 * a + f[2]) - .17 * math.exp(-((a - notch) / .16) ** 2)
    side = [i / 9 * .66 + .03 for i in range(10)]; edge = [(s, -hw(s) * (1 + .03 * math.sin(9 * s + f[0]))) for s in side] + [(.70 + .30 * math.cos(a) * ruff(a), math.sin(a) * hw(.7) * (.6 + .4 * ruff(a))) for a in [(-1.45 + 2.9 * i / 38) for i in range(39)]] + [(s, hw(s) * (1 + .03 * math.sin(8 * s + f[1]))) for s in side[::-1]]
    out = [P(*e) for e in edge]; ink.fill(out, 0); ink.line(out, line, line * .8)
    for i in range(lines):   # lines out of the throat, following the petal
        v = -.9 + 1.8 * (i + R.uniform(.2, .8)) / lines; e = (.30 + .34 * dark + R.uniform(-.10, .16)) * (1 - .25 * abs(v)); ink.line([P(s, v * hw(s) * .95) for s in np.linspace(.08, e, 9)], .050, .012)
    for i in range(int(lines * .8)):   # and a few back from the wavy edge
        a = R.uniform(-1.25, 1.25); o = (.70 + .30 * math.cos(a) * ruff(a), math.sin(a) * hw(.7) * (.6 + .4 * ruff(a))); q = R.uniform(.80, .93); ink.line([P(o[0] + (o[0] * q - o[0]) * k / 4, o[1] + (o[1] * q - o[1]) * k / 4) for k in range(5)], .032, .010)
    n = 0
    while n < dots:   # dots carry the shade from the lines out into the light
        s, v = R.uniform(.28, .97), R.uniform(-.93, .93)
        if R.random() < max(0, (.95 - s) / .67) ** 1.5 * (.5 + dark) + .30 * abs(v) ** 5 + .05: x, y = P(s * (1 - .10 * v * v), v * hw(s) * .93); ink.dot(x, y, R.uniform(.014, .023)); n += 1

def plane(x, y, rot, lean): c, s = math.cos(rot), math.sin(rot); return lambda u, v: (x + u * c - v * lean * s, y + u * s + v * lean * c)

def blossom(ink, x, y, r, rot=0.0, lean=.88, n=5, dark=.5, w=.60):
    """A wide open flower with a dark throat."""
    F = plane(x, y, rot, lean); base = R.uniform(0, TAU)
    for i in sorted(range(n), key=lambda i: (i * 2) % n): petal(ink, F, base + TAU * i / n + R.uniform(-.14, .14), r * R.uniform(.86, 1.10), w * R.uniform(.90, 1.10), dark)
    star = []; k = 26
    for i in range(k * 2): q = r * (R.uniform(.24, .38) if i % 2 else R.uniform(.12, .17)); star.append(F(q * math.cos(math.pi * i / k), q * math.sin(math.pi * i / k)))
    ink.fill(star)
    for i in range(7): a, q = TAU * i / 7 + R.uniform(-.2, .2), r * R.uniform(.09, .17); p = F(q * math.cos(a), q * math.sin(a)); ink.line([F(q * .3 * math.cos(a), q * .3 * math.sin(a)), p], .018, .018, 0); ink.dot(*p, r * .026, 0)
    ink.dot(*F(0, 0), r * .05, 0); ink.dot(*F(0, 0), r * .022)

def peony(ink, x, y, r, rot=0.0, lean=.72, dark=.75):
    """Rows of petals, one inside the other."""
    F = plane(x, y, rot, lean)
    for n, k, w in ((8, 1.0, .46), (7, .74, .48), (5, .50, .56), (4, .30, .62)):
        b = R.uniform(0, TAU)
        for i in range(n): petal(ink, F, b + TAU * i / n, r * k * R.uniform(.92, 1.06), w, dark, dots=int(40 * k), lines=int(8 + 7 * k), line=.040)
    ink.dot(*F(0, 0), r * .06)

def floret(ink, x, y, r):
    a0, n = R.uniform(0, TAU), 5; ring = [(x + r * (1 + .24 * math.cos(n * a + a0)) * math.cos(a), y + r * (1 + .24 * math.cos(n * a + a0)) * math.sin(a)) for a in np.linspace(0, TAU, 41)]
    ink.fill(ring, 0); ink.line(ring, .034, .034); ink.dot(x, y, r * .19)
    for i in range(n): a = (TAU * i + math.pi - a0) / n; ink.line([(x + r * .30 * math.cos(a), y + r * .30 * math.sin(a)), (x + r * .72 * math.cos(a), y + r * .72 * math.sin(a))], .020, .010)

def cluster(ink, shape, r=.17):
    """A head of tiny flowers, dark in the gaps."""
    shape = curve(shape + shape[:1], 8); xs, ys = zip(*shape); m = Image.new("L", (400, 400), 0); X0, Y0, k = min(xs), min(ys), 396 / max(max(xs) - min(xs), max(ys) - min(ys)); ImageDraw.Draw(m).polygon([((x - X0) * k, (y - Y0) * k) for x, y in shape], fill=1); m = np.asarray(m)
    ink.fill([(x + R.uniform(-.03, .03), y + R.uniform(-.03, .03)) for x, y in shape]); pts, miss = [], 0
    while miss < 2500:
        x, y = R.uniform(X0, max(xs)), R.uniform(Y0, max(ys)); inside = m[min(399, int((y - Y0) * k)), min(399, int((x - X0) * k))]
        if inside and all(math.hypot(x - a, y - b) > r * 1.62 for a, b in pts): pts.append((x, y))
        else: miss += 1
    for _ in range(700):
        x, y = R.uniform(X0, max(xs)), R.uniform(Y0, max(ys)); q = r * R.uniform(.32, .46)
        if m[min(399, int((y - Y0) * k)), min(399, int((x - X0) * k))] and all(math.hypot(x - a, y - b) > r * .98 + q for a, b in pts): ink.dot(x, y, q, 0); ink.dot(x, y, q * .35)
    for x, y in sorted(pts, key=lambda p: -p[1]): floret(ink, x, y, r * R.uniform(.92, 1.12))

# ---------------------------------------------------------------- leaves
def leaf(ink, x, y, deg, L, W=.42, tone="dark", bend=.12, veins=6, teeth=9):
    """dark: solid, with the veins and the light scratched out. light: outlined, with a few cut lines."""
    a, ph = math.radians(deg), R.uniform(0, 1); mid = lambda s: (s * L, bend * L * math.sin(math.pi * s * .9)); hw = lambda s: W * L * .5 * math.sin(math.pi * min(1, max(0, s)) ** .78) ** .85
    P = lambda s, t: (lambda u, v: (x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)))(mid(s)[0], mid(s)[1] + t)
    saw = lambda s: 1 + .15 * ((s * teeth + ph) % 1 - .55) * (1 if .08 < s < .95 else 0); S = np.linspace(0, 1, 70); out = [P(s, hw(s) * saw(s)) for s in S] + [P(s, -hw(s) * saw(s + .05)) for s in S[::-1]]
    ink.fill(out, 255 if tone == "dark" else 0); cut = 0 if tone == "dark" else 255
    def vein(s0, side, reach, w0, w1): ink.line([P(min(.995, s0 + .20 * q + .05 * q * q), side * hw(min(.99, s0 + .22 * q)) * q * .96) for q in np.linspace(0, reach, 9)], w0, w1, cut)
    for side in (1, -1):
        for i in range(veins):
            s0 = .05 + .74 * i / veins; vein(s0, side, .93, .036, .016); step = .74 / veins; lit = side > 0
            for k in range(1, 5 if tone == "dark" and lit else 4): 
                if tone == "dark": q = R.uniform(.45, .92) if lit else R.uniform(.15, .5); vein(s0 + step * k / (5 if lit else 4), side, q, .020 if lit else .016, .008)
                elif not lit or R.random() < .45: vein(s0 + step * k / 4, side, R.uniform(.35, .85) if not lit else R.uniform(.2, .45), .022, .008)
    ink.line([P(s, 0) for s in np.linspace(-.02, .97, 24)], .050, .014, cut); ink.line(out, .032, .026)

def fern(ink, pts, l=.30, n=9, w=.30, tip=.45):
    """A sprig: pairs of small dark leaflets along a stem."""
    c = curve(pts, 12); ink.line(c, .034, .016); d = np.cumsum([0] + [math.dist(p, q) for p, q in zip(c, c[1:])]); tot = d[-1]
    for i in range(n * 2 + 1):
        s = (.10 + .90 * (i // 2) / n) if i < n * 2 else 1.0; j = min(len(c) - 2, int(np.searchsorted(d, s * tot))); (x, y), (x2, y2) = c[max(0, j - 1)], c[min(len(c) - 1, j + 1)]; a = math.atan2(y2 - y, x2 - x); side = 1 if i % 2 else -1
        q = l * (1 - (1 - tip) * s) * R.uniform(.85, 1.12); b = a if i == n * 2 else a + side * R.uniform(.72, .98); x, y = c[j]; T = np.linspace(0, 1, 9); half = lambda t: q * w * math.sin(math.pi * t ** .8) * .5 + .006
        ink.fill([(x + q * t * math.cos(b) - half(t) * math.sin(b), y + q * t * math.sin(b) + half(t) * math.cos(b)) for t in T] + [(x + q * t * math.cos(b) + half(t) * math.sin(b), y + q * t * math.sin(b) - half(t) * math.cos(b)) for t in T[::-1]])

def tuft(ink, x, y, deg, l, n=16, spread=50):
    """Fine grassy strokes that fill the shade between things."""
    for i in range(n): a = math.radians(deg + R.uniform(-spread, spread)); q = l * R.uniform(.5, 1.1); b = R.uniform(-.25, .25); x0, y0 = x + R.uniform(-.12, .12) * l, y + R.uniform(-.12, .12) * l; ink.line([(x0 + q * t * math.cos(a + b * t), y0 + q * t * math.sin(a + b * t)) for t in np.linspace(0, 1, 7)], .050, .010)

# ---------------------------------------------------------------- the bouquets
def bouquet(ink):
    for p, l, n in ((((-3.2, 1.2), (-3.7, 1.9), (-3.95, 2.75)), .36, 9), (((-3.6, .7), (-4.4, 1.2), (-4.9, 2.0)), .34, 9), (((-3.9, -.6), (-4.7, -.5), (-5.5, -.1)), .34, 9), (((-3.2, -1.7), (-3.9, -2.1), (-4.4, -2.8)), .34, 8), (((-1.5, -2.3), (-1.85, -2.8), (-2.0, -3.3)), .32, 6),
                    (((1.9, -2.0), (2.5, -2.45), (2.75, -3.1)), .34, 8), (((2.4, -1.3), (3.1, -1.55), (3.65, -2.15)), .34, 8), (((2.0, 1.2), (2.65, 1.75), (2.9, 2.6)), .34, 9), (((1.3, 2.2), (1.7, 2.65), (1.75, 3.15)), .28, 6), (((-.6, 2.3), (-.8, 2.75), (-.65, 3.2)), .28, 6), (((-2.6, 2.1), (-2.7, 2.6), (-2.5, 3.1)), .28, 6)): fern(ink, p, l, n)
    for x, y, d, l, n in ((-3.0, .8, 150, 1.6, 34), (-2.6, 1.6, 115, 1.3, 30), (-3.0, -.6, 195, 1.5, 34), (2.2, -1.0, -25, 1.3, 30), (-1.0, 1.7, 95, 1.2, 28), (.2, -1.9, -90, 1.2, 28), (-1.9, -1.6, 235, 1.3, 30), (1.6, -1.7, -50, 1.2, 30), (1.9, 1.3, 45, 1.1, 22)): tuft(ink, x, y, d, l, n)
    for a in ((-3.0, .55, 166, 1.9), (-3.0, -.2, 184, 2.0), (-2.7, -.9, 208, 1.95), (-2.3, -1.3, 232, 1.9), (-1.7, -1.7, 250, 1.65), (-.9, -2.0, 256, 1.45), (-.1, -2.35, 262, 1.15), (.7, -2.35, 282, 1.2), (1.4, -2.0, 296, 1.45), (1.9, -1.6, 318, 1.55), (-2.8, 1.25, 140, 1.5), (-1.5, -.9, 262, 1.6), (.6, -1.0, 270, 1.4), (2.0, -.2, 5, 1.3)): leaf(ink, *a)
    leaf(ink, 1.7, 1.45, 44, 1.75, .52, "light"); leaf(ink, -1.35, 1.75, 112, 1.35, .5, "light"); leaf(ink, -.75, 1.6, 92, 1.4, .5)
    cluster(ink, [(-.75, 1.3), (-.55, 2.15), (.15, 2.65), (1.05, 2.7), (1.75, 2.3), (1.95, 1.6), (1.4, 1.0), (.2, .9)], .18); cluster(ink, [(1.8, .4), (2.6, .6), (3.1, .1), (3.0, -.75), (2.4, -1.25), (1.6, -1.0)], .165)
    peony(ink, -2.35, 1.6, 1.08, .5, .82, .55); peony(ink, .35, -1.85, 1.28, .2, .68, .8)
    blossom(ink, -1.55, -.02, 1.62, 1.9, .84); blossom(ink, .82, .30, 1.64, -.3, .90)
    # the sprig that reaches for the handle
    ink.line(curve([(2.7, .35), (3.4, .66), (4.1, .55), (4.8, .15)]), .050, .032); ink.line(curve([(3.4, .66), (3.9, 1.3), (4.4, 1.75)]), .042, .026); fern(ink, ((3.1, .6), (3.35, 1.35), (3.4, 2.1)), .32, 8); fern(ink, ((4.4, .4), (4.95, .85), (5.3, 1.5)), .32, 7)
    for a in ((4.2, .45, 262, 2.0, .42, "light"), (4.55, .25, 298, 1.85, .44, "light"), (3.95, .55, 234, 1.55, .42), (4.7, .2, 336, 1.5, .44)): leaf(ink, *a)
    blossom(ink, 3.80, 1.0, .74, .8, .66, 5, .8); cluster(ink, [(4.0, 1.5), (4.2, 2.1), (4.75, 2.2), (5.0, 1.7), (4.6, 1.3)], .15)

def spray(ink):
    """The small one, three times round the saucer."""
    for p, l, n in ((((1.0, .3), (1.7, .7), (2.3, .75)), .30, 8), (((-1.0, .3), (-1.7, .55), (-2.3, .35)), .30, 8), (((-.4, .8), (-.6, 1.3), (-.4, 1.75)), .28, 7), (((.9, -.5), (1.6, -.7), (2.1, -.5)), .28, 7)): fern(ink, p, l, n)
    for a in ((-.8, -.3, 198, 1.6), (-.4, -.6, 236, 1.4), (.3, -.7, 280, 1.2), (.8, -.6, 318, 1.4), (1.0, .0, -8, 1.65, .44, "light"), (.7, .5, 42, 1.45), (.1, .7, 86, 1.1)): leaf(ink, *a)
    cluster(ink, [(-1.6, .1), (-1.4, .85), (-.7, 1.15), (.0, .8), (-.4, .0)], .17); blossom(ink, .22, .02, 1.16, .6, .92)

def frame(ink, w, h, m=.30, r=.34):
    """A double line round a card, with corners cut in like an old label."""
    def ring(m, r, t):
        X, Y = w / 2 - m, h / 2 - m; pts = []
        for cx, cy, a0 in ((X, Y, 270), (-X, Y, 360), (-X, -Y, 90), (X, -Y, 180)): pts += [(cx + r * math.cos(math.radians(a0 - i * 9)), cy + r * math.sin(math.radians(a0 - i * 9))) for i in range(11)]
        ink.line(pts + pts[:1], t, t)
    ring(m, r, .075); ring(m + .16, r, .030)

def sprig(ink):
    """A small bunch for a corner: it grows to the right and up."""
    for p, l, n in ((((.3, .2), (1.3, .35), (2.2, .15)), .26, 9), (((.2, .3), (.35, 1.2), (.1, 2.0)), .26, 8), (((.4, .4), (1.1, 1.0), (1.4, 1.7)), .24, 7)): fern(ink, p, l, n)
    for a in ((.4, .1, 8, 1.35), (.2, .5, 72, 1.25), (.5, .45, 40, 1.2, .46, "light"), (.0, .0, 330, .9), (-.1, .3, 110, .9)): leaf(ink, *a)
    cluster(ink, [(.65, .25), (1.25, .30), (1.45, .75), (1.05, 1.0), (.6, .8)], .13); blossom(ink, .12, .14, .72, .5, .94, 5, .6)

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    cup = Ink(25.9, 7.0); cup.at.append((0, 0, 0, 1)); bouquet(cup); cup.png(os.path.join(OUT, "classic_cup.png"))
    sau = Ink(14.84, 14.84, 130)
    for d in (190, -70, 25): a = math.radians(d); sau.at.append((4.95 * math.cos(a), 4.95 * math.sin(a), a + math.pi / 2, .94)); spray(sau); sau.at.pop()
    sau.png(os.path.join(OUT, "classic_saucer.png"))
    card = Ink(6.8, 5.2, 150); frame(card, 6.8, 5.2)
    for x, y, a in ((-2.62, -1.86, 0), (2.62, 1.86, math.pi)): card.at.append((x, y, a, .66)); sprig(card); card.at.pop()
    card.png(os.path.join(OUT, "note_front.png")); one = Ink(3.6, 3.6, 110); one.at.append((-1.0, -1.0, 0, 1.0)); sprig(one); one.png(os.path.join(OUT, "spray.png")); Image.open(os.path.join(OUT, "spray.png")).save(os.path.join(OUT, "../../../assets/spray.webp"), quality=60, alpha_quality=70, method=6)
