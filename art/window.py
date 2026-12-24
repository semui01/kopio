"""Turns a picture of a street seen through an open window into the view from the friend's table.
usage: python art/window.py <picture> [out.webp] [blur radius in px at 1632 wide]        needs numpy and pillow

The window frame is near, so it stays almost sharp. The street is far, so it goes out of focus like it would behind a cup in front of you: nobody can be recognised, no name on a
bus or a shop can be read, and the words on the slip stay easy to read. The street is also brought a little nearer, from the top down, so the shophouses come into view under the slip
and the hedge sinks behind the sill.

It also makes sun.webp, the light on the table: every gap between the leaves throws its own little picture of the sun, a flat oval on the marble, and hundreds of them overlap.
"""
import pathlib, sys
import numpy as np
from PIL import Image, ImageFilter
from hall import lens

OPEN = (279, 1381, 695)   # the opening in the picture: left, right, bottom, at 1632 wide
NEARER, SHIFT = 1.16, 0   # how much nearer the street comes, and how far it moves sideways

def soft(a, r):
    """A wide, cheap blur, for light that spills around the frame."""
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); s = im.size; return np.asarray(im.resize((max(2, round(s[0] / r)), max(2, round(s[1] / r))), Image.BOX).resize(s, Image.BICUBIC)).astype(float) / 255

def sun(path, w=1400, h=290):
    """Light through leaves, as a warm layer to lay over the table: w by h px for 88 by 18.2 cm."""
    g = np.random.default_rng(23); big = lambda n, seed: np.asarray(Image.fromarray((np.random.default_rng(seed).random((max(3, h // n * 2), w // n)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(float) / 255
    gaps = np.clip(big(130, 31) * .60 + big(64, 12) * .40 - .43, 0, 1) ** 1.1; gaps /= gaps.max(); a = np.zeros((h, w)); yy, xx = np.mgrid[-14:15, -30:31]
    for _ in range(6400):
        x, y = g.integers(0, w), g.integers(0, h)
        if g.random() > gaps[y, x]: continue
        k = g.uniform(.75, 1.15); oval = np.clip((1 - np.hypot((xx + yy * .55) / (21 * k), yy / (9 * k))) * 5, 0, 1) * g.uniform(.10, .34); y0, x0 = max(0, y - 14), max(0, x - 30); y1, x1 = min(h, y + 15), min(w, x + 31); a[y0:y1, x0:x1] += oval[y0 - y + 14:y1 - y + 14, x0 - x + 30:x1 - x + 30]
    a = np.clip(1 - np.exp(-a * 1.7), 0, .96); im = np.zeros((h, w, 4), np.uint8); im[..., :3] = (255, 246, 224); im[..., 3] = (a * 255).astype(np.uint8); im = Image.fromarray(im, 'RGBA'); im.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(2.6))); im.resize((w // 2, h // 2), Image.LANCZOS).save(path, quality=50, alpha_quality=62, method=6); print(path, round(path.stat().st_size / 1000), 'kB')

if __name__ == '__main__':
    out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else pathlib.Path(__file__).parent.parent / 'assets/window.webp'); r = float(sys.argv[3]) if len(sys.argv) > 3 else 6.5
    im = Image.open(sys.argv[1]).convert('RGB'); im = im.resize((1632, round(im.height * 1632 / im.width)), Image.LANCZOS); x0, x1, y1 = OPEN; w, h = x1 - x0, y1; cx = (x0 + x1) / 2 + SHIFT
    street = np.asarray(im.resize((w, h), Image.LANCZOS, box=(cx - w / 2 / NEARER, 0, cx + w / 2 / NEARER, h / NEARER)), float) / 255; street = lens(street, r)
    grey = street @ np.array([.299, .587, .114]); street = np.clip((grey[..., None] + (street - grey[..., None]) * .94) * .90 + np.array([1, .97, .90]) * .085, 0, 1)   # warm air between you and the far side of the road
    frame = lens(np.asarray(im, float) / 255, 1.2); H, W = frame.shape[:2]; back = np.zeros_like(frame); back[:y1, x0:x1] = street
    mask = np.zeros((H, W)); mask[:y1, x0:x1] = 1; m = np.pad(mask, 1, 'edge'); mask = (m[:-2, 1:-1] + m[2:, 1:-1] + m[1:-1, :-2] + m[1:-1, 2:] + 4 * m[1:-1, 1:-1]) / 8   # no hard cut along the frame
    fill = np.pad(street, ((0, 2), (2, 2), (0, 0)), 'edge'); back[:y1 + 2, x0 - 2:x1 + 2] = fill; y = frame * (1 - mask[..., None]) + back * mask[..., None]
    y = np.clip(y + soft(back * (mask[..., None] > .5), 34) * .10 * (1 - mask[..., None]), 0, 1); y = np.clip(y + np.random.default_rng(2).normal(0, .005, (H, W))[..., None], 0, 1)   # sunlight spills a little over the frame
    Image.fromarray((y * 255 + .5).astype(np.uint8)).save(out, quality=74, method=6); print(out, Image.open(out).size, round(out.stat().st_size / 1000), 'kB'); sun(out.parent / 'sun.webp')
