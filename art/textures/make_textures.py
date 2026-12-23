"""Draws every printed surface in Kopio as SVG: cup print, tin labels, wall tiles, towel.
All artwork is original; the two tin brands (Hornbill, Otter) are made up for the app."""
import math, random, pathlib
OUT = pathlib.Path(__file__).parent

def P(x, y): return f"{x:.2f} {y:.2f}"
def rot(x, y, a):
    c, s = math.cos(a), math.sin(a)
    return x * c - y * s, x * s + y * c

# ---------- botanical parts -------------------------------------------------
def petal(cx, cy, ang, L, W, notch=0.0, round_=0.62):
    """Petal growing from (cx,cy) along ang (radians, y down)."""
    pts = [(0, 0), (L * .18, -W * .55), (L * round_, -W * .78), (L * (1 - notch), -W * .16),
           (L * (1 - notch * 1.8), 0), (L * (1 - notch), W * .16), (L * round_, W * .78), (L * .18, W * .55)]
    q = [(cx + rot(x, y, ang)[0], cy + rot(x, y, ang)[1]) for x, y in pts]
    return (f"M{P(*q[0])} C{P(*q[1])} {P(*q[2])} {P(*q[3])} Q{P(*q[4])} {P(*q[5])} "
            f"C{P(*q[6])} {P(*q[7])} {P(*q[0])}Z")

def veins(cx, cy, ang, L, W, n=3):
    d = ""
    for i in range(-n, n + 1):
        k = i / (n + .6)
        x0, y0 = rot(L * .16, W * .10 * k, ang)
        x1, y1 = rot(L * .55, W * .62 * k, ang)
        x2, y2 = rot(L * (.86 - .16 * abs(k)), W * .55 * k, ang)
        d += f"M{P(cx + x0, cy + y0)} Q{P(cx + x1, cy + y1)} {P(cx + x2, cy + y2)}"
    return d

def orchid(cx, cy, s, tilt=0.0, c=None):
    """Vanda-style orchid: three sepals, two broad petals, a ruffled fan lip."""
    c = c or dict(line="#17603f", a="#a8d3b7", b="#d5ebda", lip="#5fa780", eye="#17603f")
    g = [f'<g stroke="{c["line"]}" stroke-width="{s*.028:.2f}" stroke-linejoin="round" stroke-linecap="round">']
    A = lambda deg: math.radians(deg) + tilt
    for deg, L, W in [(-90, .98, .40), (38, .98, .42), (142, .98, .42)]:
        g.append(f'<path fill="{c["b"]}" d="{petal(cx, cy, A(deg), s*L, s*W, .04)}"/>')
        g.append(f'<path fill="none" opacity=".55" stroke-width="{s*.016:.2f}" d="{veins(cx, cy, A(deg), s*L, s*W, 2)}"/>')
    for deg in (-24, 204):
        g.append(f'<path fill="{c["a"]}" d="{petal(cx, cy, A(deg), s*1.08, s*.66, .05, .66)}"/>')
        g.append(f'<path fill="none" opacity=".6" stroke-width="{s*.016:.2f}" d="{veins(cx, cy, A(deg), s*1.08, s*.66, 3)}"/>')
    # lip: ruffled fan
    pts, n = [], 11
    for i in range(n + 1):
        t = -1 + 2 * i / n
        r = s * (.66 + (.055 if i % 2 else -.02))
        a = A(90 - 58 * t)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    d = f"M{P(cx, cy)} L{P(*pts[0])} " + " ".join(
        f"Q{P((pts[i][0]+pts[i+1][0])/2 + (pts[i][0]-cx)*.07, (pts[i][1]+pts[i+1][1])/2 + (pts[i][1]-cy)*.07)} {P(*pts[i+1])}" for i in range(n)) + "Z"
    g.append(f'<path fill="{c["lip"]}" d="{d}"/>')
    g.append(f'<path fill="none" stroke-width="{s*.018:.2f}" d="' + "".join(
        f"M{P(cx + s*.2*math.cos(A(90-t)), cy + s*.2*math.sin(A(90-t)))}L{P(cx + s*.55*math.cos(A(90-t)), cy + s*.55*math.sin(A(90-t)))}" for t in (-40, -20, 0, 20, 40)) + '"/>')
    x, y = rot(0, s * .1, tilt)
    g.append(f'<circle cx="{cx+x:.2f}" cy="{cy+y:.2f}" r="{s*.13:.2f}" fill="{c["b"]}"/><circle cx="{cx+x:.2f}" cy="{cy+y:.2f}" r="{s*.05:.2f}" fill="{c["eye"]}"/></g>')
    return "".join(g)

def leaf(cx, cy, ang, L, W, c):
    n = 5
    q = [(cx + rot(x, y, ang)[0], cy + rot(x, y, ang)[1]) for x, y in [(0, 0), (L*.2, -W*.72), (L*.66, -W*.6), (L, 0), (L*.66, W*.6), (L*.2, W*.72)]]
    d = f"M{P(*q[0])} C{P(*q[1])} {P(*q[2])} {P(*q[3])} C{P(*q[4])} {P(*q[5])} {P(*q[0])}Z"
    x1, y1 = rot(L * .94, 0, ang)
    v = f"M{P(cx, cy)} L{P(cx + x1, cy + y1)}"
    for i in range(1, n):
        t = i / n
        for sgn in (-1, 1):
            a0 = rot(L * t * .85, 0, ang); a1 = rot(L * (t * .85 + .13), sgn * W * .52 * math.sin(math.pi * min(1, t + .08)), ang)
            v += f"M{P(cx + a0[0], cy + a0[1])} L{P(cx + a1[0], cy + a1[1])}"
    return (f'<path d="{d}" fill="{c["leaf"]}" stroke="{c["line"]}" stroke-width="{L*.022:.2f}"/>'
            f'<path d="{v}" fill="none" stroke="{c["vein"]}" stroke-width="{L*.014:.2f}" stroke-linecap="round"/>')

def bud(cx, cy, ang, s, c):
    return (f'<path d="{petal(cx, cy, ang, s, s*.62)}" fill="{c["a"]}" stroke="{c["line"]}" stroke-width="{s*.05:.2f}"/>'
            f'<path d="{veins(cx, cy, ang, s, s*.62, 1)}" fill="none" stroke="{c["line"]}" stroke-width="{s*.03:.2f}" opacity=".6"/>')

GREEN = dict(line="#17603f", a="#a8d3b7", b="#d9eedf", lip="#4f9b72", eye="#17603f", leaf="#3c8a62", vein="#bfe0cb")

def spray(x, y, s, flip=1, c=GREEN):
    """One spray: stem, leaves, two orchids, three buds."""
    g = []
    stem = f"M{P(x - 2.5*s*flip, y + .75*s)} C{P(x - 1.3*s*flip, y + 1.25*s)} {P(x + .9*s*flip, y + .9*s)} {P(x + 2.3*s*flip, y - .55*s)}"
    g.append(f'<path d="{stem}" fill="none" stroke="{c["line"]}" stroke-width="{s*.075:.2f}" stroke-linecap="round"/>')
    def dirn(deg): return math.radians(deg if flip > 0 else 180 - deg)
    for dx, dy, deg, L, W in [(-2.1, .85, 200, 1.25, .5), (-1.7, .98, 118, 1.0, .42), (-1.75, .92, 252, 1.05, .42), (.65, .72, 70, .95, .4), (1.35, .3, 20, .95, .36), (.2, .9, 122, .9, .36)]:
        g.append(leaf(x + dx*s*flip, y + dy*s, dirn(deg), L*s, W*s, c))
    for dx, dy, deg, k in [(2.3, -.55, -60, .52), (2.02, -.2, 18, .46), (1.75, .08, -100, .42)]:
        g.append(bud(x + dx*s*flip, y + dy*s, dirn(deg), k*s, c))
    g.append(orchid(x - .78*s*flip, y - .02*s, s*.98, -.16*flip, c))
    g.append(orchid(x + .92*s*flip, y - .3*s, s*.72, .24*flip, c))
    return "".join(g)

def svg(w, h, body, defs=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><defs>{defs}</defs>{body}</svg>'

# ---------- cup print (wraps once round the cup) ----------------------------
def cup():
    W, H = 4096, 900
    b = []
    for y, t in ((36, 26), (78, 7)): b.append(f'<rect x="0" y="{y}" width="{W}" height="{t}" fill="#17603f"/>')
    n = 64
    for i in range(n):   # little lappet border under the rim
        x = (i + .5) * W / n
        b.append(f'<path d="M{x-28:.1f} 96 Q{x:.1f} 150 {x+28:.1f} 96" fill="none" stroke="#17603f" stroke-width="6"/><circle cx="{x:.1f}" cy="107" r="6" fill="#4f9b72"/>')
    for i in range(4):
        x = (i + .5) * W / 4
        b.append(spray(x, 452, 178, 1 if i % 2 == 0 else -1))
        x2 = (i + 1) * W / 4 % W
        for xx in ({x2, x2 + W} if x2 < 200 else {x2}):
            b.append(bud(xx, 300, math.radians(-90), 62, GREEN)); b.append(leaf(xx, 300, math.radians(60), 74, 34, GREEN)); b.append(leaf(xx, 300, math.radians(120), 74, 34, GREEN))
    b.append(f'<rect x="0" y="800" width="{W}" height="8" fill="#17603f"/><rect x="0" y="826" width="{W}" height="22" fill="#17603f"/>')
    (OUT / "cup.svg").write_text(svg(W, H, "".join(b)))

def saucer():
    S, c = 2048, 1024
    b = [f'<circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="#17603f" stroke-width="{w}"/>' for r, w in ((982, 22), (950, 7), (560, 7))]
    for i in range(6):
        a = i * 60 + 30
        b.append(f'<g transform="rotate({a} {c} {c}) translate({c} {c-752}) scale(.72)">{spray(0, 0, 128, 1 if i%2 else -1)}</g>')
    (OUT / "saucer.svg").write_text(svg(S, S, "".join(b)))

# ---------- tins --------------------------------------------------------------
def hornbill(x, y, s, flip=1):
    """Oriental pied hornbill, head and shoulders."""
    t = f'transform="translate({x} {y}) scale({s*flip} {s})"'
    return f'''<g {t} stroke-linejoin="round">
    <path d="M-62 120 C-92 40 -78 -34 -30 -62 C2 -80 40 -66 52 -34 C62 -4 44 20 40 48 C38 78 60 98 70 120Z" fill="#17201d"/>
    <path d="M-20 120 C-30 88 -18 62 8 52 C30 60 44 86 48 120Z" fill="#fbf6e6"/>
    <path d="M22 -46 C64 -84 134 -66 150 14 C152 26 146 30 140 22 C122 -6 92 -14 52 -10 C36 -10 24 -26 22 -46Z" fill="#f4c33c" stroke="#17201d" stroke-width="5"/>
    <path d="M50 -12 C92 -14 124 0 138 26 C112 16 84 14 54 12 C44 8 42 -8 50 -12Z" fill="#e9a92a" stroke="#17201d" stroke-width="5"/>
    <path d="M12 -58 C30 -104 92 -112 116 -70 C94 -78 58 -78 34 -46 C22 -44 14 -48 12 -58Z" fill="#fbe08a" stroke="#17201d" stroke-width="5"/>
    <path d="M84 -88 C98 -86 108 -80 116 -70 C108 -73 98 -75 88 -75Z" fill="#17201d"/>
    <path d="M-14 -36 C-6 -52 20 -52 28 -34 C22 -18 -6 -18 -14 -36Z" fill="#cfe6f4"/>
    <circle cx="10" cy="-35" r="10" fill="#8f1d1d"/><circle cx="10" cy="-35" r="5" fill="#0c0c0c"/><circle cx="13" cy="-38" r="2" fill="#fff"/></g>'''

def otter(x, y, s):
    """Smooth-coated otter holding a fish, front view."""
    return f'''<g transform="translate({x} {y}) scale({s})" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-74 120 C-84 60 -60 22 0 22 C60 22 84 60 74 120Z" fill="#6b4630"/><path d="M-44 120 C-48 76 -30 48 0 48 C30 48 48 76 44 120Z" fill="#e9d2b2"/>
    <circle cx="-58" cy="-52" r="15" fill="#5a3826"/><circle cx="58" cy="-52" r="15" fill="#5a3826"/><circle cx="-58" cy="-51" r="7" fill="#c99a78"/><circle cx="58" cy="-51" r="7" fill="#c99a78"/>
    <path d="M-72 -14 C-76 -72 -38 -92 0 -92 C38 -92 76 -72 72 -14 C68 28 34 44 0 44 C-34 44 -68 28 -72 -14Z" fill="#6b4630"/>
    <path d="M-46 2 C-48 -22 -26 -28 0 -28 C26 -28 48 -22 46 2 C42 30 22 38 0 38 C-22 38 -42 30 -46 2Z" fill="#f0dcc0"/>
    <path d="M-15 -23 C-9 -31 9 -31 15 -23 C16 -12 6 -6 0 -6 C-6 -6 -16 -12 -15 -23Z" fill="#241813"/>
    <path d="M0 -6 V6 M0 6 C-6 16 -18 16 -22 9 M0 6 C6 16 18 16 22 9" fill="none" stroke="#241813" stroke-width="4"/>
    <circle cx="-34" cy="-44" r="8.5" fill="#160f0b"/><circle cx="34" cy="-44" r="8.5" fill="#160f0b"/><circle cx="-31" cy="-47" r="2.8" fill="#fff"/><circle cx="37" cy="-47" r="2.8" fill="#fff"/>
    <path d="M-40 4 L-92 -4 M-40 11 L-92 14 M-38 18 L-86 32 M40 4 L92 -4 M40 11 L92 14 M38 18 L86 32" stroke="#f7ead6" stroke-width="3" fill="none"/>
    <path d="M-52 92 C-30 70 34 70 54 90 L82 72 C80 84 80 98 84 110 L54 98 C34 116 -30 116 -52 92Z" fill="#8fb9c9" stroke="#2f5b6b" stroke-width="4"/><circle cx="-34" cy="89" r="4" fill="#12242b"/>
    <ellipse cx="-22" cy="98" rx="17" ry="13" fill="#5a3826"/><ellipse cx="26" cy="98" rx="17" ry="13" fill="#5a3826"/></g>'''

F = "font-family=\"'Bowlby One','Anton',sans-serif\""
FN = "font-family=\"'WenQuanYi Zen Hei','Noto Sans SC',sans-serif\" font-weight=\"900\""

def tin_condensed():
    W, H = 3000, 1000
    b = ['<rect width="3000" height="1000" fill="#fbf3dc"/>', '<rect width="3000" height="150" fill="#c8202f"/><rect y="850" width="3000" height="150" fill="#c8202f"/>',
         '<rect y="150" width="3000" height="16" fill="#e9b93a"/><rect y="834" width="3000" height="16" fill="#e9b93a"/>']
    for k in range(3):
        cx = 500 + k * 1000
        rays = "".join(f'<path d="M{cx} 470 L{cx+520*math.cos(a-.055):.1f} {470+520*math.sin(a-.055):.1f} L{cx+520*math.cos(a+.055):.1f} {470+520*math.sin(a+.055):.1f}Z" fill="#f7e2a4"/>' for a in [i*math.pi/14 for i in range(28)])
        b.append(f'<clipPath id="r{k}"><rect x="{cx-430}" y="166" width="860" height="668"/></clipPath><g clip-path="url(#r{k})">{rays}</g>')
        b.append(f'<circle cx="{cx}" cy="452" r="232" fill="#1f7a63"/><circle cx="{cx}" cy="452" r="232" fill="none" stroke="#e9b93a" stroke-width="16"/><circle cx="{cx}" cy="452" r="212" fill="none" stroke="#fbf3dc" stroke-width="5"/>')
        b.append(f'<clipPath id="h{k}"><circle cx="{cx}" cy="452" r="206"/></clipPath><g clip-path="url(#h{k})">{hornbill(cx-28, 462, 1.62)}</g>')
        b.append(f'<path d="M{cx-370} 690 L{cx+370} 690 L{cx+340} 742 L{cx+370} 794 L{cx-370} 794 L{cx-340} 742Z" fill="#c8202f"/><text x="{cx}" y="771" {F} font-size="80" text-anchor="middle" fill="#fff" textLength="560" lengthAdjust="spacingAndGlyphs">HORNBILL</text>')
        b.append(f'<text x="{cx-95}" y="106" {F} font-size="76" text-anchor="middle" fill="#fff" textLength="560" lengthAdjust="spacingAndGlyphs">SUSU PEKAT</text><text x="{cx+290}" y="108" {FN} font-size="84" text-anchor="middle" fill="#fbe7a8" letter-spacing="8">煉奶</text>')
        b.append(f'<text x="{cx}" y="955" {F} font-size="86" text-anchor="middle" fill="#fff" textLength="780" lengthAdjust="spacingAndGlyphs">CONDENSED MILK</text>')
        for sx, ch in ((cx - 345, "甜"), (cx + 345, "香")):
            b.append(f'<circle cx="{sx}" cy="300" r="62" fill="#fff" stroke="#c8202f" stroke-width="9"/><text x="{sx}" y="329" {FN} font-size="80" text-anchor="middle" fill="#c8202f">{ch}</text>')
        b.append(orchid(cx - 500 if k else 0, 560, 80, 0, dict(line="#7d1f55", a="#e58bb8", b="#f6c9dd", lip="#b83280", eye="#f4c33c")))
        if k == 2: b.append(orchid(3000, 560, 80, 0, dict(line="#7d1f55", a="#e58bb8", b="#f6c9dd", lip="#b83280", eye="#f4c33c")))
    (OUT / "tin_condensed.svg").write_text(svg(W, H, "".join(b)))

def tin_evap():
    W, H = 3000, 1300
    b = ['<rect width="3000" height="1300" fill="#f7fbf6"/>', '<rect width="3000" height="640" fill="#1b5fa8"/>',
         '<path d="' + "M0 640 " + " ".join(f"Q{x+62.5:.1f} {700 if (i%2==0) else 580} {x+125:.1f} 640" for i, x in enumerate([j*125 for j in range(24)])) + ' L3000 700 L0 700Z" fill="#f7fbf6"/>',
         '<rect y="1180" width="3000" height="120" fill="#1b5fa8"/><rect y="1158" width="3000" height="14" fill="#e9b93a"/>']
    for k in range(3):
        cx = 500 + k * 1000
        b.append(f'<ellipse cx="{cx}" cy="600" rx="300" ry="286" fill="#f3d9a0"/><ellipse cx="{cx}" cy="600" rx="300" ry="286" fill="none" stroke="#fff" stroke-width="18"/><ellipse cx="{cx}" cy="600" rx="276" ry="262" fill="none" stroke="#c8202f" stroke-width="8"/>')
        b.append(f'<clipPath id="o{k}"><ellipse cx="{cx}" cy="600" rx="270" ry="256"/></clipPath><g clip-path="url(#o{k})"><rect x="{cx-300}" y="690" width="600" height="200" fill="#6db3cf"/><path d="M{cx-300} 712 q50 -24 100 0 t100 0 t100 0 t100 0 t100 0 t100 0" fill="none" stroke="#fff" stroke-width="9" opacity=".7"/>{otter(cx, 612, 1.95)}</g>')
        b.append(f'<text x="{cx}" y="250" {F} font-size="150" text-anchor="middle" fill="#fff" textLength="640" lengthAdjust="spacingAndGlyphs">OTTER</text><text x="{cx}" y="112" {F} font-size="58" text-anchor="middle" fill="#ffe28a" letter-spacing="10">CAP MEMERANG</text>')
        b.append(f'<text x="{cx}" y="1004" {F} font-size="88" text-anchor="middle" fill="#c8202f" textLength="660" lengthAdjust="spacingAndGlyphs">SUSU SEJAT</text><text x="{cx}" y="1112" {FN} font-size="96" text-anchor="middle" fill="#1b5fa8" letter-spacing="24">淡奶</text>')
        b.append(f'<text x="{cx}" y="1262" {F} font-size="58" text-anchor="middle" fill="#fff" letter-spacing="6">EVAPORATED MILK</text>')
    (OUT / "tin_evap.svg").write_text(svg(W, H, "".join(b)))

def ball(x, y, r):
    pent = lambda cx, cy, q, a0: "M" + " L".join(P(cx + q * math.cos(a0 + i * 1.2566), cy + q * math.sin(a0 + i * 1.2566)) for i in range(5)) + "Z"
    out = "".join(f'<path d="{pent(x + .80*r*math.cos(-1.5708 + i*1.2566 + .6283), y + .80*r*math.sin(-1.5708 + i*1.2566 + .6283), r*.27, 1.5708 + i*1.2566 + .6283)}" fill="#17201d"/><path d="M{P(x + .34*r*math.cos(-1.5708 + i*1.2566), y + .34*r*math.sin(-1.5708 + i*1.2566))} L{P(x + .74*r*math.cos(-1.5708 + i*1.2566), y + .74*r*math.sin(-1.5708 + i*1.2566))}" stroke="#17201d" stroke-width="{r*.06:.1f}"/>' for i in range(5))
    return f'<clipPath id="b{int(x)}"><circle cx="{x}" cy="{y}" r="{r}"/></clipPath><circle cx="{x}" cy="{y}" r="{r}" fill="#fff"/><g clip-path="url(#b{int(x)})"><path d="{pent(x, y, r*.36, -1.5708)}" fill="#17201d"/>{out}</g><circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#17201d" stroke-width="{r*.09:.1f}"/>'

def cat(x, y, s):
    """Singapura cat in a football kit, mid-kick. Big ears, big eyes, sepia coat."""
    fur, dark, pale, ink = "#b98558", "#7a4e2c", "#f1dcc0", "#2a1a10"
    return f'''<g transform="translate({x} {y}) scale({s})" stroke="{ink}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-40 58 C-92 66 -104 20 -82 -2 C-72 -12 -60 -4 -66 8 C-76 28 -62 40 -34 34" fill="{fur}"/>
    <path d="M-14 72 C-22 98 -30 112 -44 126 L-16 128 C-6 112 4 98 8 80Z" fill="{fur}"/><path d="M-46 124 C-52 134 -40 138 -14 136 L-14 126Z" fill="#fff"/>
    <path d="M14 66 C38 74 58 72 80 58 L90 78 C66 98 34 98 8 88Z" fill="{fur}"/><path d="M78 52 C88 44 100 52 102 66 C104 78 98 88 88 86Z" fill="#fff"/>
    <path d="M-34 10 C-42 46 -34 76 -8 86 C18 90 36 76 34 44 L30 6Z" fill="#f4c33c"/><path d="M-30 62 C-26 82 -10 92 10 90 C28 88 38 76 38 60Z" fill="#fff"/><path d="M-4 24 L8 20 L4 52" fill="none" stroke="#0c5a33" stroke-width="9"/>
    <path d="M-30 18 C-52 20 -64 34 -66 50 L-50 54 C-46 44 -40 40 -28 40Z" fill="{fur}"/><path d="M28 18 C50 8 62 -4 68 -16 L54 -26 C48 -14 38 -6 24 0Z" fill="{fur}"/>
    <path d="M-52 -50 L-58 -112 C-40 -108 -24 -96 -14 -80Z" fill="{fur}"/><path d="M52 -50 L58 -112 C40 -108 24 -96 14 -80Z" fill="{fur}"/><path d="M-47 -66 L-50 -98 C-40 -94 -32 -88 -26 -80Z" fill="#e9a98f" stroke="none"/><path d="M47 -66 L50 -98 C40 -94 32 -88 26 -80Z" fill="#e9a98f" stroke="none"/>
    <path d="M-58 -34 C-60 -72 -30 -88 0 -88 C30 -88 60 -72 58 -34 C56 -2 28 14 0 14 C-28 14 -56 -2 -58 -34Z" fill="{fur}"/>
    <path d="M-8 -86 L-4 -66 M8 -86 L4 -66 M0 -88 V-70" stroke="{dark}" stroke-width="5"/><path d="M-26 -10 C-24 -24 -12 -28 0 -28 C12 -28 24 -24 26 -10 C24 4 12 10 0 10 C-12 10 -24 4 -26 -10Z" fill="{pale}" stroke="none"/>
    <ellipse cx="-26" cy="-38" rx="15" ry="16" fill="#cfe08a"/><ellipse cx="26" cy="-38" rx="15" ry="16" fill="#cfe08a"/><ellipse cx="-24" cy="-37" rx="7" ry="12" fill="{ink}" stroke="none"/><ellipse cx="28" cy="-37" rx="7" ry="12" fill="{ink}" stroke="none"/><circle cx="-27" cy="-43" r="3.6" fill="#fff" stroke="none"/><circle cx="25" cy="-43" r="3.6" fill="#fff" stroke="none"/>
    <path d="M-7 -22 H7 L0 -14Z" fill="#c9705f"/><path d="M0 -14 V-9 M0 -9 C-4 0 -14 0 -17 -6 M0 -9 C4 0 14 0 17 -6" fill="none"/><path d="M-30 -14 L-62 -20 M-30 -7 L-62 -4 M30 -14 L62 -20 M30 -7 L62 -4" stroke="{pale}" stroke-width="3"/></g>'''

def tin_malt():
    W, H = 3000, 1260
    b = ['<rect width="3000" height="1260" fill="#0f7a45"/>', '<rect width="3000" height="330" fill="#0a5a33"/><rect y="330" width="3000" height="14" fill="#f4c33c"/>', '<rect y="1090" width="3000" height="170" fill="#5b2f17"/><rect y="1074" width="3000" height="16" fill="#f4c33c"/>']
    for k in range(3):
        cx = 500 + k * 1000
        b.append(f'<clipPath id="g{k}"><rect x="{cx-500}" y="344" width="1000" height="730"/></clipPath><g clip-path="url(#g{k})">' + "".join(f'<path d="M{cx-60} 1080 L{cx-60+1100*math.cos(a-.05):.0f} {1080+1100*math.sin(a-.05):.0f} L{cx-60+1100*math.cos(a+.05):.0f} {1080+1100*math.sin(a+.05):.0f}Z" fill="#17935a"/>' for a in [-math.pi * (i + .5) / 11 for i in range(11)]) + f'<ellipse cx="{cx}" cy="1086" rx="470" ry="74" fill="#0a5a33"/></g>')
        b.append(cat(cx - 105, 782, 2.18)); b.append(f'<path d="M{cx+128} 806 q40 -40 92 -58 M{cx+142} 846 q40 -26 80 -36 M{cx+144} 886 q34 -12 64 -12" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".85"/>'); b.append(ball(cx + 322, 700, 98))
        b.append(f'<text x="{cx}" y="262" {F} font-size="168" text-anchor="middle" fill="#fff" textLength="800" lengthAdjust="spacingAndGlyphs">MALT COCOA</text><text x="{cx}" y="104" {F} font-size="58" text-anchor="middle" fill="#ffe28a" letter-spacing="10">CAP KUCING</text>')
        b.append(f'<text x="{cx-150}" y="1202" {F} font-size="66" text-anchor="middle" fill="#fff" textLength="500" lengthAdjust="spacingAndGlyphs">CHOCOLATE MALT</text><text x="{cx+280}" y="1204" {FN} font-size="68" text-anchor="middle" fill="#ffe28a">麦芽可可</text>')
    (OUT / "tin_malt.svg").write_text(svg(W, H, "".join(b)))

# ---------- Peranakan tile (one tile, repeats) --------------------------------
def tile():
    S, c = 1024, 512
    col = dict(bg="#f7efd9", green="#2f8f74", mint="#a9d9c4", pink="#e8829f", rose="#c94a72", yellow="#f2bf49", white="#fffaf0")
    b = [f'<rect width="{S}" height="{S}" fill="{col["bg"]}"/>']
    corner = []
    for R, f in ((300, col["mint"]), (246, col["white"]), (222, col["green"])): corner.append(f'<circle r="{R}" fill="{f}"/>')
    for i in range(16):
        a = i * math.pi / 8
        corner.append(f'<path d="{petal(0, 0, a, 206, 62, .02)}" fill="{col["yellow"] if i%2 else col["white"]}"/>')
    corner.append(f'<circle r="62" fill="{col["rose"]}"/><circle r="30" fill="{col["yellow"]}"/>')
    for i in range(24):
        a = i * math.pi / 12 + math.pi / 24
        corner.append(f'<circle cx="{273*math.cos(a):.1f}" cy="{273*math.sin(a):.1f}" r="13" fill="{col["rose"]}"/>')
    for x, y in ((0, 0), (S, 0), (0, S), (S, S)): b.append(f'<g transform="translate({x} {y})">{"".join(corner)}</g>')
    m = []
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        for off, L, W, f in ((-.42, 236, 74, col["green"]), (.42, 236, 74, col["green"])): m.append(f'<path d="{petal(0, 0, a+off, L, W)}" fill="{f}"/>')
    for i in range(4):
        a = i * math.pi / 2
        m.append(f'<path d="{petal(0, 0, a, 430, 96, .0, .7)}" fill="{col["mint"]}"/><path d="{petal(0, 0, a, 360, 54, .0, .7)}" fill="{col["green"]}"/>')
        tx, ty = 408 * math.cos(a), 408 * math.sin(a)
        m.append(f'<circle cx="{tx:.1f}" cy="{ty:.1f}" r="34" fill="{col["yellow"]}"/><circle cx="{tx:.1f}" cy="{ty:.1f}" r="15" fill="{col["rose"]}"/>')
    for ring, L, W, f, st in ((8, 218, 118, col["pink"], 0), (8, 158, 88, col["rose"], .39), (8, 104, 58, "#f6b6c6", 0)):
        for i in range(ring): m.append(f'<path d="{petal(0, 0, i*2*math.pi/ring + math.pi/8 + st, L, W, .06, .7)}" fill="{f}" stroke="{col["white"]}" stroke-width="6"/>')
    m.append(f'<circle r="40" fill="{col["yellow"]}"/><circle r="17" fill="{col["rose"]}"/>')
    b.append(f'<g transform="translate({c} {c})">{"".join(m)}</g>')
    (OUT / "tile.svg").write_text(svg(S, S, "".join(b)))

def towel():
    W, H = 1500, 3000
    b = ['<rect width="1500" height="3000" fill="#fbfaf4"/>']
    for x in (70, 1370): b.append(f'<rect x="{x}" width="26" height="3000" fill="#d3263a"/><rect x="{x+ (46 if x<700 else -20)}" width="8" height="3000" fill="#d3263a"/>')
    b.append(f'<text x="750" y="2300" {F} font-size="150" text-anchor="middle" fill="#d3263a" textLength="1000" lengthAdjust="spacingAndGlyphs">GOOD MORNING</text><text x="750" y="2520" {FN} font-size="190" text-anchor="middle" fill="#d3263a" letter-spacing="80">早安</text>')
    (OUT / "towel.svg").write_text(svg(W, H, "".join(b)))

if __name__ == "__main__":
    random.seed(4)
    cup(); saucer(); tin_condensed(); tin_evap(); tin_malt(); tile(); towel()
    print("textures written")
