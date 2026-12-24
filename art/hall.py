"""Turns a picture of a busy coffee shop into the view over the counter: out of focus like a real lens would leave it, a little hazy, and small.
usage: python art/hall.py <picture> [out.webp] [blur radius in px at 1635 wide]        needs numpy and pillow

Out of focus does three jobs: the counter feels close and the customers further away, the clues and labels stay easy to read, and nobody can be recognised.
"""
import pathlib, sys
import numpy as np
from PIL import Image

def lens(x, r):
    """Blur with a round aperture, in linear light, so lamps and sunny leaves turn into soft discs instead of grey fog."""
    lin = x ** 2.2; lin = lin + 1.6 * np.maximum(lin - .72, 0) ** 1.5; n = int(np.ceil(r)) + 2; g = np.arange(-n, n + 1); d = np.hypot(*np.meshgrid(g, g)); k = np.clip(r + .5 - d, 0, 1); k /= k.sum()
    p = np.pad(lin, ((n, n), (n, n), (0, 0)), 'reflect'); s = (p.shape[0] + 2 * n, p.shape[1] + 2 * n); K = np.fft.rfft2(k, s); y = np.stack([np.fft.irfft2(np.fft.rfft2(p[..., c], s) * K, s) for c in range(3)], -1)
    return np.clip(y[2 * n:2 * n + x.shape[0], 2 * n:2 * n + x.shape[1]], 0, 1) ** (1 / 2.2)

def grade(x):
    """Pull it back a little behind the counter: less contrast, a touch less colour, warm air in between."""
    grey = x @ np.array([.299, .587, .114]); x = grey[..., None] + (x - grey[..., None]) * .92; return np.clip(x * .84 + np.array([1, .955, .87]) * .115, 0, 1)

if __name__ == '__main__':
    out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else pathlib.Path(__file__).parent.parent / 'assets/hall.webp'); r = float(sys.argv[3]) if len(sys.argv) > 3 else 10
    im = Image.open(sys.argv[1]).convert('RGB'); im = im.resize((1635, round(im.height * 1635 / im.width)), Image.LANCZOS); y = grade(lens(np.asarray(im, float) / 255, r)); y = y[int(.04 * len(y)):int(.757 * len(y))]   # cut at table height: from behind a counter you see customers and their cups, not their shoes
    y = np.clip(y + np.random.default_rng(1).normal(0, .006, y.shape[:2])[..., None], 0, 1)   # a breath of grain, so the soft areas don't show bands
    Image.fromarray((y * 255 + .5).astype(np.uint8)).resize((1400, round(len(y) * 1400 / 1635)), Image.LANCZOS).save(out, quality=74, method=6); print(out, Image.open(out).size, round(out.stat().st_size / 1000), 'kB')
