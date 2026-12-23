import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from cup import saucer
from pourers import enamel
from props import noise, subdiv, BUTTER
import random

# ---------------------------------------------------------------- kopi sock
def sock(kind="kopi"):
    """Cotton filter on a wire ring, stained by years of brewing. Ring centre at origin, bag hangs down, handle to +x."""
    dark, mid, top = ((.055, .022, .010), (.20, .095, .045), (.55, .40, .25)) if kind == "kopi" else ((.30, .085, .018), (.50, .19, .06), (.72, .55, .33))
    m = mat("cloth_" + kind, mid, rough=.92, sheen=.25); n, l = m.node_tree.nodes, m.node_tree.links
    uv = n.new("ShaderNodeUVMap"); sep = n.new("ShaderNodeSeparateXYZ"); no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 1.1; no.inputs["Detail"].default_value = 5
    co = n.new("ShaderNodeTexCoord"); mth = n.new("ShaderNodeMath"); mth.operation = "MULTIPLY_ADD"; mth.inputs[1].default_value = .42; r = n.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
    e[0].position = .16; e[0].color = (*top, 1); e[1].position = .78; e[1].color = (*dark, 1); q = e.new(.42); q.color = (*mid, 1)
    l.new(uv.outputs[0], sep.inputs[0]); l.new(co.outputs["Object"], no.inputs["Vector"]); l.new(no.outputs[0], mth.inputs[0])
    sub = n.new("ShaderNodeMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = .21; l.new(sep.outputs["Y"], sub.inputs[0]); l.new(sub.outputs[0], mth.inputs[2]); l.new(mth.outputs[0], r.inputs[0]); l.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"])
    add_bump(m, 3.0, .35, 4, .10); L, R = 10.8, 3.75; V, F, UV = [], [], []; nr, ns = 46, 160
    for i in range(nr + 1):
        t = i / nr; z = -L * t; base = R * (1 - .10 * t - .42 * t ** 2.4) * (1 - max(0, (t - .86) / .14) ** 2.2) ** .5 if t < 1 else 0
        for s in range(ns + 1):
            a = math.pi / 2 + 2 * math.pi * s / ns; f = 1 + .055 * math.sin(7 * a + 3 * t) * min(1, t * 3) + .035 * math.sin(13 * a - 5 * t) * min(1, t * 2)
            V.append((base * f * math.cos(a), base * f * math.sin(a), z + .12 * math.sin(3 * a) * (1 - t))); UV.append((s / ns, t))
    for i in range(nr):
        for s in range(ns): F.append((i * (ns + 1) + s, i * (ns + 1) + s + 1, (i + 1) * (ns + 1) + s + 1, (i + 1) * (ns + 1) + s))
    b = mesh("sock", V, F, m, UV); so = b.modifiers.new("t", "SOLIDIFY"); so.thickness = .10
    st = steel("wire", .25, (.70, .69, .67))
    ring = tube("ring", [(R * math.cos(a), R * math.sin(a), .02) for a in np.linspace(0, 2 * math.pi, 13)[:-1]], .13, st, cyclic=True)
    hem = tube("hem", [(R * math.cos(a), R * math.sin(a), .0) for a in np.linspace(0, 2 * math.pi, 25)[:-1]], .27, m, cyclic=True)
    for v in hem.data.vertices: pass
    lay = hem.data.uv_layers.new(name="UVMap")
    for d in lay.data: d.uv = (.5, .08)
    h = tube("handle", [(R, 0, .05), (5.4, 0, .5), (7.0, 0, 1.0)], .16, st); g = tube("grip", [(6.6, 0, .88), (8.8, 0, 1.5), (11.6, 0, 2.2)], .48, mat("teak", (.23, .10, .045), rough=.42, coat=.3), radii=[.8, 1.05, .85])
    grounds = lathe("grounds", [(0, -4.6), (2.0, -4.55), (3.15, -4.3)], mat("grounds_" + kind, tuple(min(1, c * 1.7 + .012) for c in dark), rough=.8)); subdiv(grounds, 3); noise(grounds, .55, .32); noise(grounds, .30, 1.6, seed=3)
    return [b, ring, hem, h, g, grounds]

# ---------------------------------------------------------------- ta pau bag
BAG_H = 9.6      # drink fills up to here
def bag_radius(z, a, tied, inset=0.0):
    """Radius of the plastic at height z, angle a."""
    zs = [0, .25, .9, 2.4, 4.6, 6.8, 8.6, 10.2, 11.6, 12.6, 13.2, 13.7, 14.6, 16.2]
    rs = [2.2, 3.1, 3.95, 4.55, 4.72, 4.58, 4.25, 3.45, 2.3, 1.15, .52, .62, 1.75, 2.75] if tied else [2.2, 3.1, 3.95, 4.55, 4.72, 4.58, 4.32, 4.12, 4.05, 4.02, 4.0, 4.0, 4.0, 4.02]
    r = float(np.interp(z, zs, rs)); k = float(np.interp(z, [0, 6, 9, 12.4, 13.4, 14, 16.2], [.02, .02, .035, .20, .16, .22, .30] if tied else [.02, .02, .025, .03, .02, .02, .015]))
    w = math.sin(9 * a + .7 * z) * .6 + math.sin(17 * a - 1.1 * z + 1.3) * .4
    return max(r * (1 + k * w) - inset, .02)

def bag_body(tied, inset, zmax, m, zs=None, cap=False):
    ns = 220; zs = zs if zs is not None else np.concatenate([[0, .06, .15, .3, .5, .75], np.linspace(1, zmax, 60)]); V, F = [], []
    for z in zs:
        for s in range(ns):
            a = 2 * math.pi * s / ns; r = bag_radius(z, a, tied, inset); V.append((r * math.cos(a), r * math.sin(a) * .80, z + (inset if z < .5 else 0)))
    for i in range(len(zs) - 1):
        for s in range(ns): F.append((i * ns + s, i * ns + (s + 1) % ns, (i + 1) * ns + (s + 1) % ns, (i + 1) * ns + s))
    F.append(tuple(range(ns - 1, -1, -1)))
    if cap: F.append(tuple(range((len(zs) - 1) * ns, len(zs) * ns)))
    return mesh("bag", V, F, m)

def plastic():
    """Thin clear film: see-through face on, shiny and pale at grazing angles."""
    m = bpy.data.materials.get("plastic")
    if m: return m
    m = bpy.data.materials.new("plastic"); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear()
    out = n.new("ShaderNodeOutputMaterial"); tr = n.new("ShaderNodeBsdfTransparent"); gl = n.new("ShaderNodeBsdfGlossy"); di = n.new("ShaderNodeBsdfDiffuse"); fr = n.new("ShaderNodeLayerWeight"); m1, m2 = n.new("ShaderNodeMixShader"), n.new("ShaderNodeMixShader")
    gl.inputs["Roughness"].default_value = .07; di.inputs[0].default_value = (.95, .97, .97, 1); fr.inputs[0].default_value = .30
    pw = n.new("ShaderNodeMath"); pw.operation = "MULTIPLY"; pw.inputs[1].default_value = .85; l.new(fr.outputs["Fresnel"], pw.inputs[0])
    fc = n.new("ShaderNodeMath"); fc.operation = "MULTIPLY_ADD"; fc.inputs[1].default_value = .26; fc.inputs[2].default_value = .015; l.new(fr.outputs["Facing"], fc.inputs[0])
    bp = n.new("ShaderNodeBump"); no = n.new("ShaderNodeTexNoise"); co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, .35); no.inputs["Scale"].default_value = 1.0; no.inputs["Detail"].default_value = 4; no.inputs["Distortion"].default_value = .8
    bp.inputs["Strength"].default_value = .55; bp.inputs["Distance"].default_value = .25; l.new(co.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], no.inputs["Vector"]); l.new(no.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], gl.inputs["Normal"])
    l.new(fc.outputs[0], m1.inputs[0]); l.new(tr.outputs[0], m1.inputs[1]); l.new(di.outputs[0], m1.inputs[2]); l.new(pw.outputs[0], m2.inputs[0]); l.new(m1.outputs[0], m2.inputs[1]); l.new(gl.outputs[0], m2.inputs[2]); l.new(m2.outputs[0], out.inputs[0])
    return m

RAFFIA = lambda: mat("raffia", (.86, .10, .20), rough=.34, coat=.2)
def bag_open():
    st = steel("wire", .25, (.70, .69, .67)); zs = np.concatenate([[0, .06, .15, .3, .5, .75], np.linspace(1, 14.6, 66)])
    b = bag_body(False, 0, 14.6, plastic(), zs)
    R = 4.12; ring = tube("ring", [(R * math.cos(a), R * .8 * math.sin(a), 14.2) for a in np.linspace(0, 2 * math.pi, 17)[:-1]], .15, st, cyclic=True)
    cuff = mesh("cuff", *[x for x in cuff_geo()], plastic())
    strs = [tube("s", [(-3.9 * k, -.9, 14.5), (-4.6 * k, -1.2, 12.6), (-4.75 * k, -1.3, 10.4)], .11, RAFFIA()) for k in (1, -1)]
    return [b, ring, cuff] + strs

def cuff_geo():
    ns = 200; V, F = [], []
    for i, (dz, dr) in enumerate(((0, .0), (.32, .10), (.25, .32), (-.4, .42), (-1.4, .40), (-2.2, .46))):
        for s in range(ns):
            a = 2 * math.pi * s / ns; w = 1 + (.012 + .012 * i) * math.sin(11 * a + i * .6); r = (4.02 + dr) * w; V.append((r * math.cos(a), r * .8 * math.sin(a), 14.6 + dz + (.12 * math.sin(5 * a) if i > 3 else 0)))
    for i in range(5):
        for s in range(ns): F.append((i * ns + s, i * ns + (s + 1) % ns, (i + 1) * ns + (s + 1) % ns, (i + 1) * ns + s))
    return V, F

def bag_tied():
    b = bag_body(True, 0, 16.2, plastic(), np.concatenate([[0, .06, .15, .3, .5, .75], np.linspace(1, 16.2, 90)]))
    ra = RAFFIA(); knot = [tube("k", [((.62 + .05 * j) * math.cos(a), (.52 + .04 * j) * math.sin(a), 13.1 + .16 * j) for a in np.linspace(0, 2 * math.pi, 11)[:-1]], .13, ra, cyclic=True) for j in range(3)]
    loop = tube("loop", [(-.45, -.35, 13.3), (-1.9, -.4, 16.6), (-1.9, -.2, 20.2), (0, 0, 22.2), (1.9, .2, 20.2), (1.8, .3, 16.6), (.45, .3, 13.3)], .13, ra)
    tail = [tube("t", [(.3 * s, -.6, 13.2), (1.3 * s, -1.1, 12.2), (1.7 * s, -1.6, 10.9)], .10, ra) for s in (1, -1)]
    return [b, loop] + knot + tail

def straw(length=19, tilt=0, col=(.93, .22, .33)):
    m = mat("straw", (.95, .95, .93), rough=.3, coat=.2); n, l = m.node_tree.nodes, m.node_tree.links
    if "striped" not in m:
        m["striped"] = 1; co = n.new("ShaderNodeTexCoord"); sp = n.new("ShaderNodeSeparateXYZ"); at = n.new("ShaderNodeMath"); at.operation = "ARCTAN2"; md = n.new("ShaderNodeMath"); md.operation = "MULTIPLY_ADD"; md.inputs[1].default_value = .1592
        zz = n.new("ShaderNodeMath"); zz.operation = "MULTIPLY"; zz.inputs[1].default_value = .55; fr = n.new("ShaderNodeMath"); fr.operation = "FRACT"; gt = n.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = .5
        mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs["A"].default_value = (.95, .95, .93, 1); mx.inputs["B"].default_value = (*col, 1)
        l.new(co.outputs["Object"], sp.inputs[0]); l.new(sp.outputs[1], at.inputs[0]); l.new(sp.outputs[0], at.inputs[1]); l.new(at.outputs[0], md.inputs[0]); l.new(sp.outputs[2], zz.inputs[0]); l.new(zz.outputs[0], md.inputs[2]); l.new(md.outputs[0], fr.inputs[0]); l.new(fr.outputs[0], gt.inputs[0]); l.new(gt.outputs[0], mx.inputs["Factor"]); l.new(mx.outputs["Result"], n["Principled BSDF"].inputs["Base Color"])
    r = .36; return [lathe("straw", [(r, 0), (r, length), (r - .05, length), (r - .05, 0)], m, seg=40)]

# ---------------------------------------------------------------- towel
def cloth_mat():
    m = bpy.data.materials.get("towel")
    if m: return m
    m = mat("towel", (.95, .945, .92), rough=.95, sheen=.5); image_over(m, "towel.png", (.95, .945, .92)); add_bump(m, 7, .35, 2, .06, kind="voronoi"); return m
def towel_hang(W=15, H=20):
    """Folded over a rail, front panel facing us."""
    nx, nz = 90, 130; V, F, UV = [], [], []
    for j in range(nz + 1):
        t = j / nz; s = t * (H + 6) - 6
        for i in range(nx + 1):
            u = i / nx; x = (u - .5) * W; fold = .42 * math.sin(u * 9.5 + .6) + .22 * math.sin(u * 21 + 1.4); drop = max(0, s) / H
            if s < -1.3: y, z = 1.3 + .1 * fold, s + 1.3
            elif s < 1.3: a = (s + 1.3) / 2.6 * math.pi; y, z = 1.3 * math.cos(a), 1.3 * math.sin(a)
            else: y, z = -1.3 - .75 * fold * min(1, drop * 1.6) - .5 * drop, -(s - 1.3)
            V.append((x * (1 - .05 * drop) + .12 * math.sin(s * .5), y, z)); UV.append((u, 1 - max(0, s) / H * .62 - .36))
    for j in range(nz):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    o = mesh("towel", V, F, cloth_mat(), UV); so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = .22; return [o]
def towel_bunch():
    n = 150; V, F, UV = [], [], []; r = random.Random(8); w = [(r.uniform(.6, 2.2), r.uniform(.6, 2.2), r.uniform(0, 6.28), r.uniform(.3, 1)) for _ in range(9)]
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = (i / n - .5) * 2, (j / n - .5) * 2; q = min(1, (abs(x) ** 3 + abs(y) ** 3) ** (1 / 3)); h = 0
            for a, b, p, k in w: h += k * (1 - abs(math.sin(a * x * 2.1 + b * y * 1.9 + p + .8 * math.sin(2 * y + p))))
            h = (h / 5.2) ** 1.5 * 3.4 * (1 - q ** 3.2) + .12; sq = 1 - .24 * (1 - q); V.append((x * 6.6 * sq + .45 * math.sin(3 * y), y * 5.2 * sq + .4 * math.sin(4 * x), h)); UV.append((i / n, .1 + .5 * j / n))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1))
    o = mesh("bunch", V, F, cloth_mat(), UV); so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = .2; return [o]

# ---------------------------------------------------------------- kaya toast & eggs
def toast_mat():
    m = bpy.data.materials.get("toast")
    if m: return m
    m = mat("toast", (.62, .33, .12), rough=.85); n, l = m.node_tree.nodes, m.node_tree.links; co = n.new("ShaderNodeTexCoord"); a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = .55; a.inputs["Detail"].default_value = 9; a.inputs["Roughness"].default_value = .68
    r = n.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position = .30; e[0].color = (.17, .065, .02, 1); e[1].position = .74; e[1].color = (.80, .50, .20, 1); q = e.new(.52); q.color = (.52, .245, .075, 1)
    l.new(co.outputs["Object"], a.inputs["Vector"]); l.new(a.outputs[0], r.inputs[0]); l.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"]); add_bump(m, 6, .8, 6, .12); return m
def bite_cutter(name, spots, m, r=1.05):
    """Tooth-shaped hole: a row of upright rounds along the arc of a mouth."""
    objs = []
    for x, y, a, w in spots:
        for k in range(5):
            t = (k - 2) / 2 * .95; bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=r * (.72 + .12 * math.cos(k * 2.1)), depth=9, location=(x + w * math.cos(a + t), y + w * math.sin(a + t), 1.2)); objs.append(bpy.context.object)
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=w * 1.02, depth=9.02, location=(x, y, 1.2)); objs.append(bpy.context.object)
    for o in objs: o.data.materials.append(m); o.name = name; o.hide_render = True; o.visible_camera = False
    return objs

def bitten(parts, spots, crumb, kaya):
    """Real cuts through every layer, each showing its own inside."""
    sets = {"sl": bite_cutter("cs", spots, crumb), "ky": bite_cutter("ck", spots, kaya, 1.0), "bt": bite_cutter("cb", spots, BUTTER(), 1.12)}; sets["cr"] = sets["sl"]
    for p in parts:
        for c in sets[p.name[:2]]:
            md = p.modifiers.new("bite", "BOOLEAN"); md.operation = "DIFFERENCE"; md.solver = "EXACT"; md.object = c
            if hasattr(md, "material_mode"): md.material_mode = "TRANSFER"
        for i in [i for i, q in enumerate(p.modifiers) if q.type == "DISPLACE"][::-1]: p.modifiers.move(i, len(p.modifiers) - 1)   # bite first, roughen after
    return [c for k in ("sl", "ky", "bt") for c in sets[k]]

def crumbs(n=46, seed=3, spread=(4.6, 2.6)):
    r = random.Random(seed); out = []
    for i in range(n):
        s = r.uniform(.05, .17); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(r.gauss(.4, spread[0] * .5), r.gauss(-.2, spread[1] * .5), .92 + s * .4)); o = bpy.context.object; o.scale = (r.uniform(.8, 1.7), r.uniform(.7, 1.3), .7); o.rotation_euler = (0, 0, r.uniform(0, 6)); o.data.materials.append(toast_mat() if i % 3 else mat("crumb", (.90, .74, .47), rough=.95)); out.append(o)
    return out

TOAST_BITES = {1: ([(4.9, -.9, math.pi, 1.7)], []), 2: ([(4.9, -.9, math.pi, 1.7), (2.6, 1.3, math.pi, 2.0), (2.3, -1.6, 2.6, 1.7), (4.6, 1.6, math.pi, 1.7)], []), 3: (None, [(4.9, .6, math.pi, 1.5)]), 4: (None, [(4.9, .6, math.pi, 1.7), (2.3, 1.4, math.pi, 2.1), (1.9, -1.5, 2.6, 2.0), (4.4, -1.5, math.pi, 1.9)])}
def toast_eaten(stage):
    s = saucer(); s.scale = (1.12, 1.12, 1)
    if stage >= 5: return [s] + crumbs()
    top, low = TOAST_BITES[stage]; return [s] + toast_stack(top, low) + (crumbs(8 + 7 * stage, stage) if stage > 1 else [])

def toast_stack(top=(), low=()):
    parts = []; crumb = mat("crumb", (.90, .74, .47), rough=.95); 
    if "b" not in crumb: crumb["b"] = 1; add_bump(crumb, 5.5, 1.0, 6, .18)
    kaya = mat("kaya", (.42, .30, .055), rough=.24, sss=.35, sss_r=(1, .8, .2), sss_scale=.3, coat=.35)
    def one(z, rot, x, y, seed, bites):
        g = []
        for k, dz in ((0, 0), (1, 1.62)):
            s = box("sl", (9.6, 4.3, .86), (0, 0, dz + .43), toast_mat(), .20); subdiv(s, 3, True); noise(s, .16, .9, seed=seed + k); c = box("cr", (9.66, 4.36, .34), (0, 0, dz + .43), crumb, .06); subdiv(c, 3, True); noise(c, .12, .4, seed=seed + k + 5); g += [s, c]
        ky = box("ky", (9.5, 4.25, .34), (0, 0, 1.0), kaya, .14); subdiv(ky, 3, True); noise(ky, .26, .8, seed=seed); g.append(ky)
        b = box("bt", (8.9, 3.75, .50), (.1, -.22, 1.38), BUTTER(), .08); subdiv(b, 2); noise(b, .08, 1.0, seed=seed); g.append(b)
        if bites: g += bitten(g, bites, crumb, kaya)
        e = group("t", g); e.location = (x, y, z); e.rotation_euler = (0, 0, rot); return e
    parts.append(one(.9, .10, -.3, .9, 1, low))
    if top is not None: parts.append(one(3.45, -.16, .2, .4, 4, top))
    return parts
def toast_plate():
    s = saucer(); s.scale = (1.12, 1.12, 1); return [s] + toast_stack()
def eggs(stage=0):
    """0 both eggs, 1 left yolk gone, 2 left egg gone, 3 only a runny bit of white, 4 clean dish with a smear of soy."""
    wh, bl = enamel("enamel_white2", (.92, .92, .88)), enamel("enamel_blue", (.02, .07, .30)); pr = spline([(0, .35), (2.8, .35), (4.4, .75), (5.9, 1.95), (6.5, 2.5)], 8)
    parts = [lathe("dish", pr, wh), lathe("dishu", [(6.5, 2.5), (5.9, 1.75), (4.4, .5), (2.9, 0), (0, .02)], wh), lathe("drim", [(6.5 + .17 * math.cos(a), 2.52 + .17 * math.sin(a)) for a in np.linspace(0, 6.2832, 12)], bl)]
    alb = mat("albumen", (.96, .95, .88), rough=.07, sss=.5, sss_r=(1, .95, .8), sss_scale=.6, coat=.8, alpha=.97); bm = bpy.data.metaballs.new("alb"); bm.resolution = bm.render_resolution = .16; bm.threshold = .5
    blobs = ((-1.9, .3, 1.15, 2.5), (1.8, -.1, 1.15, 2.6), (0, .8, 1.0, 2.6), (-.2, -1.6, .95, 2.2), (3.2, 1.0, 1.0, 1.7), (-3.4, -.7, 1.0, 1.7), (.2, 2.2, .95, 1.8))
    blobs = {0: blobs, 1: ((-2.3, 1.1, .95, 1.9), (-3.3, -.8, .9, 1.5)) + blobs[1:5] + blobs[6:], 2: (blobs[1], (.5, .9, .9, 1.7), blobs[4], (.9, -1.4, .9, 1.7)), 3: ((2.2, .9, .8, 1.7), (1.0, -1.2, .78, 1.4), (3.2, -.2, .8, 1.3)), 4: ()}[stage]
    for x, y, z, r in blobs: e = bm.elements.new(); e.co = (x, y, z); e.radius = r; e.type = "ELLIPSOID"; e.size_x, e.size_y, e.size_z = 1, 1, .42
    if not blobs: e = bm.elements.new(); e.co = (3.4, 1.6, .6); e.radius = .5
    mo = bpy.data.objects.new("alb", bm); bpy.context.scene.collection.objects.link(mo); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(mo.evaluated_get(dg)); bpy.data.objects.remove(mo); a = bpy.data.objects.new("albm", me); bpy.context.scene.collection.objects.link(a); me.materials.clear(); me.materials.append(alb)
    for p in me.polygons: p.use_smooth = True
    subdiv(a, 1); noise(a, .22, 1.3); parts.append(a)
    yk = mat("yolk", (.98, .42, .025), rough=.08, sss=.5, sss_r=(1, .45, .08), sss_scale=.7, coat=.9)
    for x, y in {0: ((-1.9, .1), (1.85, -.25)), 1: ((1.85, -.25),), 2: ((1.85, -.25),)}.get(stage, ()): bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.45, location=(x, y, 1.62)); o = bpy.context.object; o.scale = (1, .98, .62); [setattr(p, "use_smooth", True) for p in o.data.polygons]; o.data.materials.append(yk); noise(o, .10, 1.4); parts.append(o)
    if stage in (1, 2, 3, 4):   # yolk runs when you break it
        for x, y, sx, sy in (((-2.0, -.3, 1.5, .8), (-1.0, .4, .7, .5)) if stage < 3 else ((1.4, -.4, 1.3, .7), (2.4, .5, .6, .4), (-1.2, .1, .8, .3))): bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1, location=(x, y, .80 if stage > 2 else 1.02)); o = bpy.context.object; o.scale = (sx, sy, .10); [setattr(p, "use_smooth", True) for p in o.data.polygons]; o.data.materials.append(yk); noise(o, .16, .8, seed=stage); parts.append(o)
    soy = mat("soy", (.030, .008, .003), rough=.05, coat=.9); r = random.Random(2)
    drops = ((.1, -.4, 1.72, .72), (.75, -1.5, 1.52, .55), (-.5, .7, 1.66, .5), (-1.1, -1.35, 1.55, .42), (2.6, 1.05, 1.62, .36), (.2, -1.0, 1.66, .5))
    drops = {0: drops, 1: drops, 2: ((.6, -1.3, 1.30, .60), (2.6, 1.05, 1.55, .36), (-1.4, -.6, .74, .7), (-.2, .4, .92, .5)), 3: ((.2, -.6, .76, .9), (-1.6, .3, .74, .5), (1.6, -1.4, .95, .4)), 4: ((.1, -.4, .72, .9), (-1.6, .5, .74, .45), (1.7, .9, .78, .35))}[stage]
    for x, y, z, s in drops: bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=s, location=(x, y, z)); o = bpy.context.object; o.scale = (1.35, .95, .12); [setattr(p, "use_smooth", True) for p in o.data.polygons]; o.data.materials.append(soy); noise(o, .10, .8); parts.append(o)
    pep = mat("pepper", (.42, .36, .28), rough=.9)
    for i in range(70 if stage < 2 else 34): x, y = r.gauss(-.2 if stage < 2 else 1.4 if stage < 4 else 0, 1.5), r.gauss(0, 1.0); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r.uniform(.028, .06), location=(x, y, (2.05 if stage < 3 else 1.05 if stage < 4 else .80) - .10 * (x * x + y * y) ** .5 + (.42 if stage < 2 and min((x + 1.9) ** 2 + y * y, (x - 1.85) ** 2 + (y + .25) ** 2) < 1.2 else 0))); o = bpy.context.object; o.data.materials.append(pep); parts.append(o)
    return parts

if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "a"; reset(); X = 0; allp = []
    def put(parts, w, z=0):
        global X
        g = group("g", parts); g.location = (X, 0, z); X += w; allp.append(g)
    if which == "a": put(sock(), 19, 12); put(sock("teh"), 19, 12); put(towel_hang(), 17, 18); put(towel_bunch(), 15); put(toast_plate(), 17); put(eggs(), 12)
    else:
        from props import ice_bucket, cube, scoop
        bpy.context.scene.cycles.transmission_bounces = 18; bpy.context.scene.cycles.max_bounces = 20; bpy.context.scene.cycles.transparent_max_bounces = 32
        put(bag_open(), 12); put(bag_tied(), 9); put(straw(), 8); put(ice_bucket(), 11); put([cube(3)], 5, 2); put([cube(5)], 5, 2)
    shoot("test_soft_" + which, allp, ppu=15)
