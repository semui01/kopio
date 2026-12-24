import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def kopi_cup():
    por = PORCELAIN()
    outer = spline([(2.05, 0), (2.35, 0), (2.42, .32), (2.62, .55), (3.25, 1.45), (3.72, 2.8), (3.98, 4.4), (4.22, 6.05), (4.32, 6.42)], 10)
    rim = spline([(4.32, 6.42), (4.27, 6.56), (4.14, 6.58), (4.04, 6.46)], 6)[1:]
    inner = spline([(4.04, 6.46), (3.72, 4.4), (3.46, 2.85), (3.0, 1.6), (2.2, .92), (1.0, .74), (0, .72)], 10)[1:]
    foot = [(0, .3), (1.6, .3), (1.9, .06), (2.05, 0)]
    pr = mat("cup_print", PORC, rough=.16, coat=.6)
    image_over(pr, "cup.png", PORC, v_range=(.10, .985), du=.125)
    body = lathe("cup_out", outer, pr); inn = lathe("cup_in", rim and [outer[-1]] + rim + inner, por); ft = lathe("cup_foot", foot, por)
    h = tube("handle", [(3.6, 0, 5.25), (4.5, 0, 5.55), (5.55, 0, 5.5), (6.2, 0, 4.7), (5.95, 0, 3.55), (5.05, 0, 2.6), (4.15, 0, 2.35), (3.0, 0, 2.35)], 1,
             por, squash=(.33, .55), radii=[1.35, 1.08, .95, .9, .9, .95, 1.05, 1.1])
    ra = interp(outer); hug(h, lambda z: ra(z) - .12)
    return group("cup", [body, inn, ft, h])

def saucer(drop=0.0):
    por = PORCELAIN()
    pr = mat("saucer_print", PORC, rough=.16, coat=.6)
    top = spline([(0, .62), (2.4, .62), (2.75, .74), (3.4, .66), (4.6, .92), (6.2, 1.55), (7.25, 2.02)], 10)
    rim = spline([(7.25, 2.02), (7.36, 2.0), (7.34, 1.88)], 5)[1:]
    under = spline([(7.34, 1.88), (6.0, 1.22), (4.4, .52), (3.3, .3), (3.2, 0), (2.9, 0), (2.8, .3), (0, .34)], 8)[1:]
    o = lathe("saucer_top", top, pr); u = lathe("saucer_under", [top[-1]] + rim + under, por)
    lay = o.data.uv_layers[0]                      # planar print from above
    for poly in o.data.polygons:
        for li, vi in zip(poly.loop_indices, poly.vertices):
            v = o.data.vertices[vi].co; lay.data[li].uv = (.5 + v.x / (2 * 7.42), .5 + v.y / (2 * 7.42))
    image_over(pr, "saucer.png", PORC)
    return group("saucer", [o, u])

# ---- the old-school one: thick cream china, straight sides, a ring for a handle. Measured from a photograph of a well-used cup; the print is bouquet.py.
CREAM = (.875, .815, .665)
OLD_OUT = [(1.80, 0), (1.98, 0), (2.07, .13), (2.40, .27), (2.86, .73), (3.19, 1.28), (3.41, 1.86), (3.57, 2.5), (3.79, 4.05), (3.96, 5.5), (4.09, 6.9), (4.13, 7.18)]
OLD_IN = [(3.64, 7.18), (3.57, 6.0), (3.43, 4.2), (3.20, 2.6), (2.86, 1.75), (2.2, 1.12), (1.2, .84), (0, .79)]

def classic_cup():
    cr = mat("cream", CREAM, rough=.17, coat=.6); pr = mat("cream_print", CREAM, rough=.17, coat=.6)
    outer = spline(OLD_OUT, 10); rim = spline([(4.13, 7.18), (4.10, 7.36), (3.97, 7.46), (3.81, 7.46), (3.68, 7.36), (3.64, 7.18)], 6)[1:]; inner = spline(OLD_IN, 10)[1:]
    run = np.concatenate([[0], np.cumsum([math.dist(a, b) for a, b in zip(outer, outer[1:])])]); mid = float(np.interp(3.85, [z for _, z in outer], run)); image_over(pr, "classic_cup.png", CREAM, "CLIP", v_range=((mid - 3.5) / run[-1], (mid + 3.5) / run[-1]))
    body = lathe("old_out", outer, pr); inn = lathe("old_in", [outer[-1]] + rim + inner, cr); ft = lathe("old_foot", [(0, .34), (1.5, .34), (1.7, .06), (1.80, 0)], cr)
    h = tube("ring", [(3.50, 0, 6.58), (4.25, 0, 6.90), (4.95, 0, 6.96), (5.62, 0, 6.62), (5.90, 0, 5.98), (5.72, 0, 5.28), (5.20, 0, 4.70), (4.55, 0, 4.24), (3.90, 0, 3.80), (3.30, 0, 3.40)], 1, cr, squash=(.37, .45), radii=[1.35, 1.03, .96, .94, .94, .95, .98, 1.03, 1.12, 1.25])
    ra = interp(outer); hug(h, lambda z: ra(z) - .12); return group("classic", [body, inn, ft, h])

def classic_saucer():
    cr = mat("cream", CREAM, rough=.17, coat=.6); pr = mat("cream_saucer", CREAM, rough=.17, coat=.6)
    top = spline([(0, .62), (2.2, .62), (2.5, .70), (3.2, .70), (4.6, .98), (6.1, 1.52), (7.08, 1.93)], 10); rim = spline([(7.08, 1.93), (7.30, 1.98), (7.44, 1.86), (7.40, 1.64)], 6)[1:]
    under = spline([(7.40, 1.64), (6.0, .98), (4.4, .42), (3.3, .26), (3.2, 0), (2.9, 0), (2.8, .26), (0, .30)], 8)[1:]; o = lathe("old_top", top, pr); u = lathe("old_under", [top[-1]] + rim + under, cr); lay = o.data.uv_layers[0]
    for poly in o.data.polygons:
        for li, vi in zip(poly.loop_indices, poly.vertices): v = o.data.vertices[vi].co; lay.data[li].uv = (.5 + v.x / 14.84, .5 + v.y / 14.84)
    image_over(pr, "classic_saucer.png", CREAM, "CLIP"); return group("classic_saucer", [o, u])

if __name__ == "__main__":
    reset()
    if "classic" in sys.argv: c = classic_cup(); c.location = (0, 0, .62); shoot("test_classic", [classic_saucer(), c], ppu=48); sys.exit()
    s = saucer(); c = kopi_cup(); c.location = (0, 0, .62)
    shoot("test_cup", [s, c], ppu=36)
