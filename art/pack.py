"""Raw renders -> web sprites. Tilt frames become one atlas per tool; everything lands in ../assets with a manifest.
usage: pack.py RAW_DIR [name ...]   (with names: add or replace only those single pictures)"""
import json, os, sys, glob, re
import numpy as np
from PIL import Image, ImageFilter
RAW = sys.argv[1]; ONLY = set(sys.argv[2:]); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets"); os.makedirs(OUT, exist_ok=True)
GLASS = {"mug", "tall", "bag_open", "bag_tied", "s_mug", "s_tall", "s_bag"} | {f"ice{i}" for i in range(6)}
Q = {"wall": 82, "counter": 80, "strip": 84, "shelf": 82}

def box(a, r):
    """Fast box mean."""
    p = np.pad(a, r + 1, mode="edge"); c = p.cumsum(0).cumsum(1); k = 2 * r + 1
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k])[: a.shape[0], : a.shape[1]] / (k * k)

def clean_glass(im, soften):
    """The denoiser skips alpha: smooth its grain, guided by the clean colour, and let dark glass edges stay see-through."""
    a = np.asarray(im).astype(np.float64) / 255; rgb, al = a[..., :3], a[..., 3]; g = (rgb @ [.3, .59, .11]) * al
    r, eps = 3, 2e-3; mg, ma = box(g, r), box(al, r); cov, var = box(g * al, r) - mg * ma, box(g * g, r) - mg * mg
    k = cov / (var + eps); b = ma - k * mg; q = np.clip(box(k, r) * g + box(b, r), 0, 1)
    solid = np.clip((ma - .90) / .08, 0, 1); q = q * (1 - solid) + al * solid
    outside = al < 1 / 255; q[outside & (ma < .02)] = 0
    if soften:
        lum = np.clip((rgb @ [.3, .59, .11]) / .42, 0, 1); q = q * (.42 + .58 * lum ** .8)
    return Image.fromarray((np.dstack([rgb, q]) * 255 + .5).astype(np.uint8), "RGBA")

def bleed(im):
    """Give fully clear pixels their neighbours' colour, so scaled edges never show a dark fringe."""
    a = np.asarray(im).copy(); al = a[..., 3:4].astype(np.float32) / 255
    if al.min() > .99: return im
    pm = Image.fromarray((a[..., :3] * al).astype(np.uint8)); bl = np.asarray(pm.filter(ImageFilter.GaussianBlur(3))).astype(np.float32); ba = np.asarray(Image.fromarray(a[..., 3]).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[..., None] / 255
    m = al[..., 0] < .02; a[m, :3] = np.clip(bl / np.maximum(ba, .02), 0, 255)[m]
    return Image.fromarray(a, "RGBA")

man, frames = {}, {}
for p in sorted(glob.glob(os.path.join(RAW, "*.png"))):
    n = os.path.basename(p)[:-4]; jp = p[:-4] + ".json"
    if n.startswith("test_") or not os.path.exists(jp) or (ONLY and n not in ONLY): continue
    try: im = Image.open(p).convert("RGBA"); im.load()
    except Exception: continue
    m = json.load(open(jp))
    if n in ("counter", "shelf"): im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 250 else 0).getbbox())
    if n in ("wall", "strip", "counter", "shelf"): im.convert("RGB" if n != "shelf" else "RGBA").save(os.path.join(OUT, n + ".webp"), quality=Q[n], method=6); continue
    if n.endswith("_full"): im = Image.alpha_composite(Image.new("RGBA", im.size, (0, 0, 0, 255)), im)
    if n in GLASS: im = clean_glass(im, n in {"mug", "tall", "s_mug", "s_tall"})
    if n == "straw":  # drawn with its foot at the origin
        pass
    t = re.match(r"^(kopi|teh|water|evap|jug|spoonmilk|spoonsugar|spoonmalt|spoon|scoopice|scoop)_(\d\d)$", n); i = re.match(r"^(ice)(\d)$", n)
    x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox() or (0, 0, im.width, im.height)
    x0, y0 = max(0, x0 - 2), max(0, y0 - 2); x1, y1 = min(im.width, x1 + 2), min(im.height, y1 + 2); im = bleed(im.crop((x0, y0, x1, y1)))
    rec = dict(w=im.width, h=im.height, ppu=m["ppu"], ox=round(m["o"][0] - x0, 2), oy=round(m["o"][1] - y0, 2))
    if "tip" in m["pts"]: rec["tx"], rec["ty"] = round(m["pts"]["tip"][0] - x0, 2), round(m["pts"]["tip"][1] - y0, 2)
    if t: frames.setdefault(t[1], []).append((int(t[2]), im, rec))
    elif i: frames.setdefault("ice", []).append((int(i[2]), im, rec))
    else:
        im.save(os.path.join(OUT, n + ".webp"), quality=70 if n.startswith("sh_") else 86, alpha_quality=80 if n.startswith("sh_") else 92, method=6); man[n] = dict(file=n + ".webp", **rec)
for fam, fr in frames.items():
    fr.sort(key=lambda f: f[0]); cols = max(1, int(np.ceil(np.sqrt(len(fr) * max(f[1].height for f in fr) / max(f[1].width for f in fr))))); x = y = rowh = 0; W = 0; place = []
    for k, (a, im, rec) in enumerate(fr):
        if k and k % cols == 0: x, y, rowh = 0, y + rowh + 2, 0
        place.append((x, y)); x += im.width + 2; rowh = max(rowh, im.height); W = max(W, x)
    H = y + rowh; sheet = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for (a, im, rec), (px, py) in zip(fr, place): sheet.paste(im, (px, py)); rec.update(x=px, y=py, a=a)
    sheet.save(os.path.join(OUT, fam + ".webp"), quality=82, alpha_quality=90, method=6); man[fam] = dict(file=fam + ".webp", frames=[f[2] for f in fr])
if ONLY: man = {**json.load(open(os.path.join(OUT, "sprites.json"))), **man}
json.dump(man, open(os.path.join(OUT, "sprites.json"), "w"), separators=(",", ":"))
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)); print(len(man), "sprites", f"{tot/1e6:.2f} MB")
