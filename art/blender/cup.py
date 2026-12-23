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

if __name__ == "__main__":
    reset()
    s = saucer(); c = kopi_cup(); c.location = (0, 0, .62)
    shoot("test_cup", [s, c], ppu=36)
