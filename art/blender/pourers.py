import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh

def enamel(name, color): return mat(name, color, rough=.14, coat=.8)

def chipped(name, color, trim=None):
    """Old enamelware: glossy colour with a few black chips."""
    m = bpy.data.materials.get(name)
    if m: return m
    m = mat(name, color, rough=.16, coat=.7); n, l = m.node_tree.nodes, m.node_tree.links
    co = n.new("ShaderNodeTexCoord"); a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = .55; a.inputs["Detail"].default_value = 6; a.inputs["Roughness"].default_value = .62
    r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .725; r.color_ramp.elements[0].color = (*color, 1); r.color_ramp.elements[1].position = .74; r.color_ramp.elements[1].color = (.03, .03, .035, 1)
    l.new(co.outputs["Object"], a.inputs["Vector"]); l.new(a.outputs[0], r.inputs[0]); l.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"])
    return m

def fluid(name, color): return mat(name, color, rough=.04, spec=.6, coat=.3)

def vessel(name, outer, wall, m, m_in=None, rim_bead=.16):
    """Open pot: outer profile, inner offset by wall, rolled rim."""
    inner = [(max(r - wall, 0), z + (wall if i == 0 or r < 1e-6 else 0)) for i, (r, z) in enumerate(outer)]
    inner = [(r, max(z, outer[0][1] + wall)) for r, z in inner]
    top = outer[-1]
    o = lathe(name + "_o", outer, m); i = lathe(name + "_i", inner[::-1], m_in or m)
    bead = [(top[0] - wall / 2 + (rim_bead + wall / 2) * math.cos(a), top[1] + rim_bead * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 14)]
    b = lathe(name + "_r", bead, m)
    return [o, i, b], inner

def contents(name, inner, theta, level_world, m, inset=.02):
    """Liquid inside a tilted pot: the solid interior cut flat by the horizontal, so it stays level as the pot tips."""
    top = inner[-1]
    solid = lathe(name, [(0, inner[0][1])] + [(max(r - inset, 0), z) for r, z in inner if r > 0] + [(0, top[1])], m, seg=96)
    bm = bmesh.new(); bm.from_mesh(solid.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    R = Matrix.Rotation(-theta, 4, "Y"); up = R.inverted().to_3x3() @ Vector((0, 0, 1))
    co = up * level_world
    res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=up, clear_outer=True)
    ed = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
    if ed:
        f = bmesh.ops.contextual_create(bm, geom=ed)["faces"]
        for x in f: x.smooth = False
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(solid.data); bm.free()
    for md in list(solid.modifiers): solid.modifiers.remove(md)
    return solid

def kopi_pot():
    st, dark = steel(), steel("steel_in", .32, (.42, .40, .38))
    outer = [(0, 0)] + spline([(4.2, 0), (4.62, .12), (4.72, .5), (4.62, 6), (4.45, 12.6)], 8)
    parts, inner = vessel("pot", outer, .14, st, dark)
    for z in (2.2, 10.6):                          # pressed ribs
        r = float(np.interp(z, [p[1] for p in outer[1:]], [p[0] for p in outer[1:]]))
        parts.append(lathe("rib", [(r + .1 * math.sin(a), z + .22 * math.cos(a)) for a in np.linspace(0, math.pi, 9)], st))
    path = [(-4.0, 0, 2.7), (-5.6, 0, 3.6), (-7.3, 0, 6.4), (-8.9, 0, 10.0), (-10.4, 0, 12.7)]
    parts.append(tube("spout", path, 1, st, radii=[1.55, 1.18, .82, .62, .5], squash=(.92, .92)))
    parts.append(tube("lip", [(-10.28, 0, 12.5), (-10.5, 0, 12.86)], .54, st)); parts.append(tube("hole", [(-10.4, 0, 12.7), (-10.52, 0, 12.9)], .40, mat("hole", (.02, .012, .008), rough=.6)))
    parts.append(tube("grip", [(4.2, 0, 11.6), (5.6, 0, 11.9), (7.35, 0, 11.4), (7.75, 0, 9.4), (7.45, 0, 6.6), (6.5, 0, 4.4), (4.4, 0, 3.7)], 1, st, squash=(.16, .62)))
    return parts, inner, (-10.55, 0, 12.95)

def teh_pot():
    wh, bl = chipped("enamel_white", (.90, .90, .86)), enamel("enamel_blue", (.02, .07, .30))
    outer = [(0, 0)] + spline([(3.9, 0), (4.5, .15), (4.95, 1.4), (5.1, 4.2), (4.7, 7.8), (4.05, 10.2), (4.1, 10.9)], 8)
    parts, inner = vessel("tpot", outer, .16, wh, wh)
    parts[2].data.materials.clear(); parts[2].data.materials.append(bl)
    path = [(-4.3, 0, 2.4), (-6.0, 0, 3.4), (-7.4, 0, 6.0), (-8.6, 0, 9.0), (-10.0, 0, 11.0)]
    parts.append(tube("spout", path, 1, wh, radii=[1.7, 1.25, .84, .64, .52], squash=(.95, .95)))
    parts.append(tube("lip", [(-9.75, 0, 10.72), (-10.12, 0, 11.18)], .57, bl)); parts.append(tube("hole", [(-10.0, 0, 11.0), (-10.14, 0, 11.21)], .41, mat("hole", (.02, .012, .008), rough=.6)))
    parts.append(tube("grip", [(3.9, 0, 9.8), (5.5, 0, 10.3), (7.4, 0, 9.6), (7.8, 0, 7.4), (7.1, 0, 4.6), (4.8, 0, 3.0)], 1, bl, squash=(.17, .6)))
    parts.append(lathe("band", [(4.55 + .1, .12), (4.72, .3), (4.86, .62), (4.80, .66), (4.6, .3)], bl))
    return parts, inner, (-10.16, 0, 11.24)

def kettle():
    mi, mi_in = enamel("enamel_mint", (.27, .62, .50)), enamel("enamel_mint_in", (.80, .84, .80))
    gold, black = steel("brass", .2, (.80, .56, .24)), mat("bakelite", (.03, .022, .02), rough=.22, coat=.5)
    outer = [(0, 0)] + spline([(4.6, 0), (5.35, .2), (5.95, 1.6), (6.0, 3.6), (5.1, 6.2), (3.7, 7.8), (3.25, 8.2)], 8)
    parts, inner = vessel("ket", outer, .16, mi, mi_in, .12)
    parts.append(lathe("lid", spline([(3.35, 8.15), (3.2, 8.42), (2.4, 8.85), (1.2, 9.2), (0, 9.3)], 8), mi))
    parts.append(lathe("knob", spline([(0, 10.55), (.55, 10.5), (.78, 10.1), (.5, 9.6), (.35, 9.2)], 6), black))
    path = [(-5.2, 0, 2.6), (-6.7, 0, 3.4), (-7.7, 0, 5.2), (-8.5, 0, 7.0), (-9.7, 0, 8.1)]
    parts.append(tube("spout", path, 1, mi, radii=[1.75, 1.3, .92, .7, .58], squash=(.98, .98)))
    parts.append(tube("lip", [(-9.45, 0, 7.92), (-9.84, 0, 8.22)], .62, gold)); parts.append(tube("hole", [(-9.7, 0, 8.1), (-9.86, 0, 8.24)], .45, mat("hole", (.02, .012, .008), rough=.6)))
    parts.append(tube("bail", [(-4.7, 0, 6.9), (-4.9, 0, 9.6), (-3.1, 0, 12.6), (0, 0, 13.6), (3.1, 0, 12.6), (4.9, 0, 9.6), (4.7, 0, 6.9)], 1, gold, squash=(.20, .34)))
    parts.append(tube("wood", [(-2.3, 0, 13.12), (0, 0, 13.6), (2.3, 0, 13.12)], .62, black))
    deco = mat("ket_deco", (.27, .62, .50), rough=.14, coat=.8)
    return parts, inner, (-9.9, 0, 8.27)

def evap_tin():
    lab = mat("evap_label", (.9, .9, .9), rough=.34, coat=.25); image_over(lab, "tin_evap.png", (.9, .9, .9), du=.3333)
    st, milk = steel("tinplate", .22, (.80, .79, .76)), mat("milk", (.93, .885, .78), rough=.2, sss=.4, sss_scale=.4)
    R, H = 3.75, 10.2
    parts = [lathe("label", [(R, .42), (R, H - .42)], lab), lathe("bot", [(0, .12), (R - .25, .12), (R - .1, 0), (R + .1, .05), (R + .13, .25), (R, .43)], st),
             lathe("top", [(R, H - .43), (R + .13, H - .26), (R + .12, H - .03), (R - .06, H), (R - .2, H - .1), (R - .3, H - .34), (R - .9, H - .34), (R - 1.0, H - .28), (R - 1.1, H - .34), (0, H - .34)], st)]
    for sx, big in ((-1, 1.0), (1, .62)):             # two punched holes
        v = [(sx * (R - .42), 0, H - .315), (sx * (R - 1.3 * big - .3), .52 * big, H - .315), (sx * (R - 1.3 * big - .3), -.52 * big, H - .315)]
        parts.append(mesh("hole", v, [(0, 1, 2)], milk if sx < 0 else mat("hole", (.02, .012, .008), rough=.6)))
        f = [(sx * (R - 1.3 * big - .3), .52 * big, H - .33), (sx * (R - 1.3 * big - .3), -.52 * big, H - .33), (sx * (R - .95), 0, H - 1.0)]
    return parts, None, (-(R + .12), 0, H - .02)

def tarik_mug():
    st, dark = steel(), steel("steel_in", .32, (.42, .40, .38))
    outer = [(0, 0)] + spline([(3.6, 0), (4.0, .12), (4.12, .5), (4.2, 5), (4.35, 9.6)], 8)
    parts, inner = vessel("jug", outer, .13, st, st)
    parts.append(tube("grip", [(4.1, 0, 8.6), (5.5, 0, 8.9), (6.9, 0, 8.3), (7.15, 0, 6.2), (6.6, 0, 3.8), (4.9, 0, 2.6), (4.0, 0, 2.6)], 1, st, squash=(.15, .56)))
    return parts, inner, (-4.55, 0, 9.78)

if __name__ == "__main__":
    reset()
    X = 0; allp = []
    for f, col, lev in ((kopi_pot, (.035, .014, .006), 10.6), (teh_pot, (.32, .075, .012), 8.6), (kettle, None, 0), (evap_tin, None, 0), (tarik_mug, (.36, .19, .09), 7)):
        parts, inner, tip = f()
        if col: parts.append(contents("liq", inner, 0, lev, fluid("f" + f.__name__, col)))
        g = group(f.__name__, parts); g.location = (X, 0, 0); X += 21 if f is not evap_tin else 13; allp.append(g)
    shoot("test_pourers", allp, ppu=17)
