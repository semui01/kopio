import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from cup import saucer
from pourers import enamel, chipped, fluid
import random

def noise(o, amp, size, axis=None, seed=0):
    t = bpy.data.textures.new(o.name + "n", "CLOUDS"); t.noise_scale = size; t.noise_depth = 3
    m = o.modifiers.new("d", "DISPLACE"); m.texture = t; m.strength = amp; m.mid_level = .5; m.texture_coords = "OBJECT"
    e = bpy.data.objects.new("e", None); e.location = (seed * 13.1, seed * 7.7, seed * 3.3); bpy.context.scene.collection.objects.link(e); m.texture_coords_object = e
    if axis: m.direction = axis
    return o

def subdiv(o, n=2, simple=False):
    m = o.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = n
    if simple: m.subdivision_type = "SIMPLE"
    return o

# ---------------------------------------------------------------- spoon (bowl at origin, handle to +x)
BL, BW, BD = 2.35, 1.52, .72
def bowl_z(x, y):
    q = (x / BL) ** 2 + (y / (BW * (1 - .10 * x / BL))) ** 2
    return -BD * max(0, 1 - q) ** .85

def spoon():
    st = steel("spoon_steel", .13, (.82, .815, .80), (1, 1, 6))
    V, F = [], []; nr, ns = 18, 72
    for i in range(nr + 1):
        q = i / nr
        for s in range(ns):
            a = 2 * math.pi * s / ns; x = BL * q * math.cos(a); y = BW * q * math.sin(a) * (1 - .10 * q * math.cos(a)); V.append((x, y, bowl_z(x, y)))
    for i in range(nr):
        for s in range(ns): F.append((i * ns + s, i * ns + (s + 1) % ns, (i + 1) * ns + (s + 1) % ns, (i + 1) * ns + s))
    b = mesh("bowl", V, F, st); w = b.modifiers.new("w", "WELD"); w.merge_threshold = 1e-3
    so = b.modifiers.new("t", "SOLIDIFY"); so.thickness = .09; so.offset = -1
    pts = [(1.95, .02), (2.6, .12), (3.6, .42), (5.4, .86), (8.2, 1.35), (11.4, 1.72), (12.2, 1.74)]; wd = [.62, .42, .27, .24, .33, .50, .40]
    path = spline(pts, 8); wi = np.interp(np.linspace(0, 1, len(path)), np.linspace(0, 1, len(wd)), wd)
    V, F = [], []
    for (x, z), k in zip(path, wi):
        for j in range(9):
            t = -1 + j / 4; V.append((x, t * k, z + .05 * (1 - t * t)))
    for i in range(len(path) - 1):
        for j in range(8): a = i * 9 + j; F.append((a, a + 1, a + 10, a + 9))
    h = mesh("shank", V, F, st); so = h.modifiers.new("t", "SOLIDIFY"); so.thickness = .10; so.offset = 0
    bv = h.modifiers.new("b", "BEVEL"); bv.width = .03; bv.segments = 2
    return [b, h]

def spoon_fill(kind):
    """What sits in the bowl: a dome of condensed milk, or a heap of sugar."""
    V, F = [], []; nr, ns = 26, 96; rnd = random.Random(3)
    k = .93 if kind == "milk" else .97
    for i in range(nr + 1):
        q = i / nr
        for s in range(ns):
            a = 2 * math.pi * s / ns; x = BL * q * k * math.cos(a); y = BW * q * k * math.sin(a) * (1 - .10 * q * math.cos(a))
            if kind == "milk": z = .02 + .42 * (1 - q ** 2.6) ** .5 * (1 if q < 1 else 0) - .02
            else: z = .02 + (.92 if kind == "sugar" else 1.15) * max(0, 1 - q ** 1.5)
            V.append((x, y, z))
    for i in range(nr):
        for s in range(ns): F.append((i * ns + s, i * ns + (s + 1) % ns, (i + 1) * ns + (s + 1) % ns, (i + 1) * ns + s))
    n0 = len(V)
    for i in range(nr + 1):                      # underside follows the bowl
        q = i / nr
        for s in range(ns):
            a = 2 * math.pi * s / ns; x = BL * q * k * math.cos(a); y = BW * q * k * math.sin(a) * (1 - .10 * q * math.cos(a)); V.append((x, y, bowl_z(x, y) + .01))
    for i in range(nr):
        for s in range(ns): F.append((n0 + i * ns + s, n0 + (i + 1) * ns + s, n0 + (i + 1) * ns + (s + 1) % ns, n0 + i * ns + (s + 1) % ns))
    o = mesh("fill_" + kind, V, F, {"milk": CONDENSED, "sugar": SUGAR, "malt": MALT}[kind]())
    w = o.modifiers.new("w", "WELD"); w.merge_threshold = 2e-3
    if kind != "milk": subdiv(o, 1); noise(o, .16 if kind == "sugar" else .30, .16 if kind == "sugar" else .28); noise(o, .07 if kind == "sugar" else .13, .05 if kind == "sugar" else .09, seed=2)
    return o

CONDENSED = lambda: mat("condensed", (.945, .845, .62), rough=.13, sss=.55, sss_r=(1, .72, .38), sss_scale=.35, coat=.5)
def SUGAR():
    m = bpy.data.materials.get("sugar")
    if m: return m
    m = mat("sugar", (.97, .965, .95), rough=.35, sss=.3, sss_r=(1, .95, .9), sss_scale=.12); add_bump(m, 26, .9, 2, .05, kind="voronoi"); return m

def tin_condensed(with_spoon=True):
    lab = mat("cond_label", (.9, .9, .9), rough=.36, coat=.25); image_over(lab, "tin_condensed.png", (.9, .9, .9), du=.3333)
    st = steel("tinplate", .22, (.80, .79, .76)); R, H = 3.85, 8.0
    parts = [lathe("label", [(R, .42), (R, H - .42)], lab), lathe("bot", [(0, .12), (R - .25, .12), (R - .1, 0), (R + .1, .05), (R + .13, .25), (R, .43)], st),
             lathe("rim", [(R, H - .43), (R + .13, H - .26), (R + .12, H - .03), (R - .06, H), (R - .16, H - .12), (R - .18, H - .5), (R - .18, 3)], st)]
    s = lathe("milk", [(0, H - 1.15), (2, H - 1.14), (3.2, H - 1.10), (R - .17, H - .98)], CONDENSED(), seg=120); subdiv(s, 1); noise(s, .22, 1.7, "Z", 5); parts.append(s)
    lip = tube("drip", [(-1.7, -3.36, H - .06), (-1.74, -3.72, H - .5), (-1.76, -3.88, H - 1.3), (-1.75, -3.90, H - 2.2)], .3, CONDENSED(), radii=[1.3, 1.0, .85, 1.25]); parts.append(lip)
    if with_spoon:
        sp = group("sp", spoon()); sp.rotation_euler = (0, -math.radians(56), math.radians(12)); sp.location = (-.3, .2, H - 2.0); parts.append(sp)
    return parts

def MALT():
    """Milo-style powder: dark, dull, crumbly, with paler flecks of malt."""
    m = bpy.data.materials.get("malt")
    if m: return m
    m = mat("malt", (.20, .085, .036), rough=.95); n, l = m.node_tree.nodes, m.node_tree.links
    co = n.new("ShaderNodeTexCoord"); no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 6.5; no.inputs["Detail"].default_value = 6
    r = n.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position = .36; e[0].color = (.105, .040, .016, 1); e[1].position = .70; e[1].color = (.40, .205, .092, 1)
    l.new(co.outputs["Object"], no.inputs["Vector"]); l.new(no.outputs[0], r.inputs[0]); l.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"]); add_bump(m, 16, 1.0, 5, .07); return m

def tin_malt(with_spoon=True):
    lab = mat("malt_label", (.9, .9, .9), rough=.36, coat=.25); image_over(lab, "tin_malt.png", (.9, .9, .9), du=.3333)
    st = steel("tinplate", .22, (.80, .79, .76)); R, H = 4.35, 10.6
    parts = [lathe("label", [(R, .42), (R, H - .42)], lab), lathe("bot", [(0, .12), (R - .25, .12), (R - .1, 0), (R + .1, .05), (R + .13, .25), (R, .43)], st),
             lathe("rim", [(R, H - .43), (R + .13, H - .26), (R + .12, H - .03), (R - .06, H), (R - .16, H - .12), (R - .18, H - .5), (R - .18, 4)], st)]
    s = lathe("powder", spline([(R - .16, H - 1.7), (3.2, H - 1.35), (1.8, H - .95), (.6, H - .75), (0, H - .72)], 10), MALT(), seg=180); subdiv(s, 1); noise(s, .55, 1.5, "Z", 5); noise(s, .20, .22, seed=2); parts.append(s)
    if with_spoon:
        sp = group("sp", spoon()); sp.rotation_euler = (0, -math.radians(56), math.radians(12)); sp.location = (-.2, .1, H - 1.4); parts.append(sp)
    return parts

def malt_mound(R=2.75, H=1.75):
    """The hill on a Milo Dinosaur."""
    s = lathe("mound", spline([(R, 0), (R * .93, H * .20), (R * .70, H * .56), (R * .40, H * .86), (R * .14, H * .99), (0, H)], 12), MALT(), seg=200); subdiv(s, 1); noise(s, .75, 1.1, seed=4); noise(s, .26, .24, seed=2); return s

def sugar_bowl(with_spoon=True):
    wh, bl = chipped("enamel_white", (.90, .90, .86)), enamel("enamel_blue", (.02, .07, .30))
    out = spline([(2.7, 0), (3.1, .1), (3.4, .6), (4.6, 2.6), (5.3, 4.9), (5.45, 5.3)], 8)
    inn = [(max(r - .15, 0), z + .1) for r, z in out][::-1]
    parts = [lathe("sb", [(0, .1)] + out, wh), lathe("sbi", inn, wh)]
    parts.append(lathe("sbr", [(5.38 + .19 * math.cos(a), 5.32 + .19 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 14)], bl))
    h = lathe("heap", spline([(5.2, 4.85), (4.6, 5.2), (3.2, 6.05), (1.6, 6.85), (.5, 7.15), (0, 7.2)], 10), SUGAR(), seg=200); subdiv(h, 1); noise(h, .5, 1.6, seed=1); noise(h, .12, .14, seed=2); parts.append(h)
    if with_spoon:
        sp = group("sp", spoon()); sp.rotation_euler = (0, -math.radians(48), math.radians(14)); sp.location = (.8, -.6, 6.2); parts.append(sp)
    return parts

# ---------------------------------------------------------------- ice
def ice_mat(name="ice", lo=.05, hi=.52, glow=0.0):
    """Clear skin, cloudy heart: glass mixed with a noise-driven milky translucency."""
    m = bpy.data.materials.get(name)
    if m: return m
    m = mat(name, (.95, .985, 1.0), rough=.04, trans=1.0, ior=1.31, emit=((.86, .95, 1.0), glow) if glow else None); add_bump(m, 1.1, .30, 3, .12)
    n, l = m.node_tree.nodes, m.node_tree.links; pr = n["Principled BSDF"]; out = n["Material Output"]
    co = n.new("ShaderNodeTexCoord"); no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = .9; no.inputs["Detail"].default_value = 5
    r = n.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .42; r.inputs["From Max"].default_value = .72; r.inputs["To Min"].default_value = lo; r.inputs["To Max"].default_value = hi
    d = n.new("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = (.93, .97, 1, 1); t = n.new("ShaderNodeBsdfTranslucent"); t.inputs[0].default_value = (.93, .97, 1, 1)
    a = n.new("ShaderNodeAddShader"); mx = n.new("ShaderNodeMixShader")
    l.new(co.outputs["Object"], no.inputs["Vector"]); l.new(no.outputs[0], r.inputs["Value"]); l.new(r.outputs[0], mx.inputs[0])
    l.new(d.outputs[0], a.inputs[0]); l.new(t.outputs[0], a.inputs[1]); l.new(pr.outputs[0], mx.inputs[1]); l.new(a.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
    return m

def cube(seed, size=2.5, m=None):
    r = random.Random(seed); o = box(f"ice{seed}", (size * r.uniform(.92, 1.06), size * r.uniform(.92, 1.06), size * r.uniform(.84, 1.0)), m=m or ice_mat(), bevel=.34, seg=4)
    subdiv(o, 2); noise(o, .16, 1.4, seed=seed)
    return o

def scoop():
    st = steel("scoop_steel", .2, (.80, .80, .79), (8, 1, 1)); L, R, n, m_ = 6.4, 2.55, 30, 22; V, F = [], []
    for i in range(n + 1):
        x = -L * (1 - i / n); grow = 1 + .10 * (1 - i / n)
        for j in range(m_ + 1):
            a = math.pi + math.pi * j / m_; lipcut = .9 * (1 - i / n) ** 3
            V.append((x + (abs(math.cos(a)) ** 2) * lipcut, R * grow * math.cos(a), R * .82 * grow * math.sin(a)))
    for i in range(n):
        for j in range(m_): a = i * (m_ + 1) + j; F.append((a, a + 1, a + m_ + 2, a + m_ + 1))
    b = mesh("trough", V, F, st); s = b.modifiers.new("t", "SOLIDIFY"); s.thickness = .12
    V = [(0, 0, 0)] + [(0, R * math.cos(math.pi + math.pi * j / m_), R * .82 * math.sin(math.pi + math.pi * j / m_)) for j in range(m_ + 1)]
    e = mesh("end", V, [(0, j + 1, j + 2) for j in range(m_)], st, smooth=False); s = e.modifiers.new("t", "SOLIDIFY"); s.thickness = .12
    h = tube("sh", [(0, 0, -.9), (1.2, 0, -.72), (3.4, 0, .1), (6.2, 0, .6), (7.2, 0, .55)], .55, st, radii=[.9, .75, 1, 1.05, .9])
    return [b, e, h]

def ice_bucket():
    st = steel("bucket", .24, (.80, .80, .79)); out = spline([(4.3, 0), (4.6, .1), (4.75, .5), (5.6, 5.6), (5.85, 7.4)], 8)
    parts = [lathe("bk", [(0, .1)] + out, st), lathe("bki", [(max(r - .13, 0), z + .1) for r, z in out][::-1] + [(0, .2)], st),
             lathe("bkr", [(5.8 + .2 * math.cos(a), 7.4 + .2 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 14)], st)]
    r = random.Random(11)
    for i in range(20):
        a = r.uniform(0, 6.28); q = r.uniform(0, 1) ** .6 * 3.5; c = cube(100 + i, 2.35, ice_mat("ice_heap", .22, .72, .16)); c.location = (q * math.cos(a), q * math.sin(a), 6.2 + (3.6 - q) * .55 + r.uniform(-.4, .3)); c.rotation_euler = [r.uniform(0, 6.28) for _ in range(3)]; parts.append(c)
    fl = lathe("fl", [(0, 5.4), (5.4, 5.4)], mat("frostfill", (.86, .93, .95), rough=.5)); parts.append(fl)
    return parts

# ---------------------------------------------------------------- butter, ginger
BUTTER = lambda: mat("butter", (.96, .78, .30), rough=.32, sss=.45, sss_r=(1, .7, .25), sss_scale=.5, coat=.15)
def butter_pat(): o = box("pat", (3.0, 2.7, .95), (0, 0, .48), BUTTER(), .12); subdiv(o, 2); noise(o, .06, .9); return o
def butter_dish(slab=True):
    """slab: with the loose slice you pick up, or without it."""
    foil = steel("foil", .28, (.86, .66, .26)); add_bump(foil, 1.6, .9, 5, .25)
    parts = list(saucer().children)
    b = box("block", (7.4, 4.6, 3.6), (.4, .3, 2.9), BUTTER(), .14); subdiv(b, 2); noise(b, .07, 1.2); parts.append(b)
    f = box("foilw", (4.6, 4.95, 3.9), (2.2, .3, 2.95), foil, .1); subdiv(f, 4, True); noise(f, .22, .7, seed=4); parts.append(f)
    if slab: p = butter_pat(); p.location = (-4.3, -.7, 1.7); p.rotation_euler = (.05, -.28, .35); parts.append(p)
    return parts

def ginger_mat():
    m = bpy.data.materials.get("ginger")
    if m: return m
    m = mat("ginger", (.72, .52, .30), rough=.62, sss=.15, sss_r=(1, .7, .3), sss_scale=.2); add_bump(m, 3.2, .6, 5, .12, (1, 1, 4)); return m
def ginger_slice(seed=0):
    n = 44; r = random.Random(seed); ph = [r.uniform(0, 6.28) for _ in range(4)]
    rad = lambda a: 1.55 + .20 * math.sin(2 * a + ph[0]) + .11 * math.sin(3 * a + ph[1]) + .05 * math.sin(7 * a + ph[2])
    flesh = mat("ginger_in", (.93, .79, .38), rough=.42, sss=.4, sss_r=(1, .8, .35), sss_scale=.3)
    if "bumped" not in flesh: add_bump(flesh, 5, .4, 4, .05); flesh["bumped"] = 1
    V = [(0, 0, .28), (0, 0, 0)]; F = []
    for z in (.28, 0):
        for i in range(n): a = 6.2832 * i / n; V.append((rad(a) * math.cos(a), rad(a) * 1.05 * math.sin(a), z))
    for i in range(n): j = (i + 1) % n; F += [(0, 2 + i, 2 + j), (1, 2 + n + j, 2 + n + i)]
    top = mesh("gs", V, F, flesh); 
    W = [((rad(6.2832 * i / n) + .05) * math.cos(6.2832 * i / n), (rad(6.2832 * i / n) + .05) * 1.05 * math.sin(6.2832 * i / n), z) for z in (-.01, .29) for i in range(n)]
    side = mesh("gk", W, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], ginger_mat())
    return group("gsl", [top, side])
def ginger_pile(taken=()):
    """taken: numbers of the slices that are no longer there."""
    r = random.Random(5); parts = list(saucer().children)
    root = tube("root", [(-1.6, 2.2, 2.6), (.4, 1.6, 3.1), (2.6, 1.8, 2.7), (4.6, 1.0, 2.8)], 1.25, ginger_mat(), radii=[.75, 1.15, 1.0, .7]); subdiv(root, 1); noise(root, .8, 1.6); parts.append(root)
    k = tube("knob", [(1.2, 1.6, 3.2), (1.5, 2.4, 4.3), (1.2, 2.9, 5.2)], .95, ginger_mat(), radii=[1, .95, .7]); subdiv(k, 1); noise(k, .5, 1.3, seed=2); parts.append(k)
    for i, (x, y, z, rx, ry) in enumerate(((-3.0, -1.6, 1.5, .08, -.10), (-1.0, -2.5, 1.55, .25, .05), (1.4, -2.0, 1.6, .2, .1), (-1.9, -.6, 1.95, .1, .2), (3.2, -1.3, 1.5, .15, .22))):
        turn = r.uniform(0, 6)
        if i not in taken: g = ginger_slice(i); g.location = (x, y, z); g.rotation_euler = (rx, ry, turn); parts.append(g)
    return parts
def ginger_hand():
    out = []
    for i, (x, y, z, a, b) in enumerate(((-1.1, 0, 0, .5, .15), (.55, .3, .35, .35, -.35), (.1, -.7, 1.0, .7, .1))):
        g = ginger_slice(i + 7); g.location = (x, y, z); g.rotation_euler = (a, b, i * 1.7); out.append(g)
    return out

def note(turn=-13, w=6.8, h=5.2, lean=15):
    """A folded card standing on the table, a little turned. Its front is blank but for the print: the app writes on it. Origin: on the table, right under the middle of the fold."""
    m = mat("card", (.955, .925, .84), rough=.72, spec=.25, sss=.06); front = mat("card_front", (.955, .925, .84), rough=.70, spec=.28); image_over(front, "note_front.png", (.955, .925, .84), "CLIP"); a = math.radians(lean); nx, ny = 28, 20; out = []
    for side, mt in ((-1, front), (1, m)):
        V, F, UV = [], [], []
        for j in range(ny + 1):
            for i in range(nx + 1):
                s, t = i / nx, j / ny; curl = .16 * (2 * s - 1) ** 2 * (1 - t) ** 1.6 + .05 * math.sin(math.pi * t); V.append(((s - .5) * w, side * ((1 - t) * h * math.sin(a) + curl), t * h * math.cos(a) + .02)); UV.append((s, t))
        for j in range(ny):
            for i in range(nx): q = (j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i); F.append(q if side < 0 else q[::-1])
        o = mesh("panel", V, F, mt, UV); sd = o.modifiers.new("s", "SOLIDIFY"); sd.thickness = .045; sd.offset = 1; out.append(o)
    g = group("note", out); g.rotation_euler = (0, 0, math.radians(turn)); return [g]

if __name__ == "__main__":
    reset(); X = 0; allp = []
    def put(parts, w):
        global X
        g = group("g", parts); g.location = (X, 0, 0); X += w; allp.append(g)
    sp = spoon(); m = spoon_fill("milk")
    put(sp + [m], 17); put(spoon() + [spoon_fill("sugar")], 16); put(tin_condensed(), 14); put(sugar_bowl(), 18); put(ice_bucket(), 14)
    put(butter_dish(), 17); put(ginger_pile(), 14); put(ginger_hand(), 9); put(scoop(), 10); put([cube(3)], 5)
    shoot("test_props", allp, ppu=13)
