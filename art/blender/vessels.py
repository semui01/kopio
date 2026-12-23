import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from cup import kopi_cup, saucer

def glass(name="glass"): return mat(name, (.965, .995, .98), rough=0.0, trans=1.0, ior=1.47, spec=.5)

# inner profiles double as the liquid shape in the app: (radius, height) pairs
MUG_IN = [(0, 1.15), (3.0, 1.15), (3.32, 1.3), (3.42, 1.7), (3.46, 9.35)]
TALL_IN = [(0, 1.35), (2.3, 1.35), (2.62, 1.5), (2.74, 1.95), (3.52, 14.6)]

def mug():
    out = [(0, .35), (2.6, .3), (3.0, .02), (3.55, 0), (3.78, .2), (3.84, .8), (3.86, 9.2)]
    rim = spline([(3.86, 9.2), (3.84, 9.46), (3.66, 9.55), (3.49, 9.47), (3.46, 9.3)], 5)
    prof = out[:-1] + rim + [(3.42, 1.7), (3.32, 1.3), (3.0, 1.15), (0, 1.15)]
    b = lathe("mug", prof, glass())
    h = tube("mug_h", [(3.5, 0, 7.6), (4.7, 0, 7.95), (5.95, 0, 7.45), (6.35, 0, 5.6), (5.9, 0, 3.6), (4.8, 0, 2.75), (3.4, 0, 2.75)], 1, glass(), squash=(.42, .55), radii=[1.35, 1.0, .95, .95, .95, 1.0, 1.4])
    hug(h, lambda z: 3.80)
    return group("mug", [b, h])

def tall():
    out = [(0, .3), (2.1, .3), (2.5, .02), (2.95, 0), (3.12, .2), (3.16, .7), (3.78, 14.4)]
    rim = spline([(3.78, 14.4), (3.77, 14.62), (3.65, 14.7), (3.53, 14.62), (3.51, 14.4)], 5)
    prof = out[:-1] + rim + [(2.74, 1.95), (2.62, 1.5), (2.3, 1.35), (0, 1.35)]
    return group("tall", [lathe("tall", prof, glass())])

def liquid(profile, level, m, inset=.0):
    pr = [(r - inset if r > .5 else r, z) for r, z in profile if z < level]
    pr.append((float(np.interp(level, [z for _, z in profile[1:]], [r for r, _ in profile[1:]])) - inset, level)); pr.append((0, level))
    return lathe("liq", pr, m)

if __name__ == "__main__":
    reset()
    a = saucer(); c = kopi_cup(); c.location = (0, 0, .62)
    g = mug(); g.location = (14, 0, 0)
    t = tall(); t.location = (24, 0, 0)
    shoot("test_vessels", [a, c, g, t], ppu=26)
