import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import random

def sun_only():
    """Parallel light, so a repeating pattern really repeats."""
    for o in list(bpy.data.objects):
        if o.name in ("key", "rim", "fill", "card_l", "card_r", "ground"): bpy.data.objects.remove(o)
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 2.6; l.angle = .18; l.color = (1, .95, .87)
    o = bpy.data.objects.new("sun", l); o.rotation_euler = Vector((58, 62, -58)).to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.collection.objects.link(o)

def window(x0, y0, x1, y1, name, ppu):
    """Exact crop (screen plane, cm), so tiles meet edge to edge."""
    return shoot(name, [], ppu, pad=0, frame=(x0, y0, x1, y1))

def wall(cell=6, t=5.0):
    sun_only(); r = random.Random(7); pal = [(.55, .745, .655), (.57, .765, .67), (.53, .725, .635), (.60, .78, .69)]
    ms = [mat(f"glaze{i}", c, rough=.09, coat=.8) for i, c in enumerate(pal)]
    for m in ms: add_bump(m, .30, .22, 2, .30)
    grout = mat("grout", (.78, .85, .79), rough=.9); proto = []
    for i in range(cell):
        for j in range(cell): proto.append((i, j, r.choice(ms), r.uniform(-.012, .012), r.uniform(-.012, .012)))
    base = {m.name: box("tile", (t - .16, .8, t - .16), (0, 0, 0), m, .13, 3) for m in ms}
    for b in base.values(): b.location = (0, 900, 0)
    for ox in (-1, 0, 1):
        for oz in (-1, 0, 1):
            for i, j, m, a, b in proto:
                o = bpy.data.objects.new("t", base[m.name].data); md = o.modifiers.new("b", "BEVEL"); md.width = .13; md.segments = 3
                o.location = ((i + .5 + ox * cell) * t, 0, (j + .5 + oz * cell) * t); o.rotation_euler = (a, 0, b); bpy.context.scene.collection.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, -.31, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(grout)
    window(0, 0, cell * t, cell * t * CE, "wall", 30)

def strip():
    """Embossed Peranakan tiles, two across."""
    sun_only(); m = mat("pera", (.8, .8, .8), rough=.10, coat=.9); image_over(m, "tile.png", (.9, .88, .8)); n, l = m.node_tree.nodes, m.node_tree.links
    im = [x for x in n if x.type == "TEX_IMAGE"][0]; bw = n.new("ShaderNodeRGBToBW"); bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .55; bp.inputs["Distance"].default_value = .22
    l.new(im.outputs["Color"], bw.inputs[0]); l.new(bw.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], n["Principled BSDF"].inputs["Normal"])
    t = 10.0
    for i in range(-3, 6):
        for j in (-1, 0, 1):
            V, F, UV = [], [], []; k = 14
            for a in range(k + 1):
                for b in range(k + 1):
                    u, v = a / k, b / k; e = min(u, 1 - u, v, 1 - v); d = .28 * max(0, 1 - e / .035) ** 2; V.append((u * (t - .14) + .07, d, v * (t - .14) + .07)); UV.append((u, v))
            for a in range(k):
                for b in range(k): q = a * (k + 1) + b; F.append((q, q + k + 1, q + k + 2, q + 1))
            o = mesh("p", V, F, m, UV); o.location = (i * t, 0, j * t)
    bpy.ops.mesh.primitive_plane_add(size=300, location=(0, .24, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(mat("grout", (.80, .82, .77), rough=.9))
    window(0, 0, 2 * t, t * CE, "strip", 36)

def counter():
    m = mat("marble", (.93, .93, .915), rough=.20, coat=.35); n, l = m.node_tree.nodes, m.node_tree.links; co = n.new("ShaderNodeTexCoord")
    def vein(scale, dist, lo, hi, rot):
        mp = n.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, rot); no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = scale; no.inputs["Detail"].default_value = 9; no.inputs["Roughness"].default_value = .58; no.inputs["Distortion"].default_value = dist
        s = n.new("ShaderNodeMath"); s.operation = "SUBTRACT"; s.inputs[1].default_value = .5; ab = n.new("ShaderNodeMath"); ab.operation = "ABSOLUTE"; r = n.new("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"
        r.inputs["From Min"].default_value = lo; r.inputs["From Max"].default_value = hi; r.inputs["To Min"].default_value = 1; r.inputs["To Max"].default_value = 0
        l.new(co.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], no.inputs["Vector"]); l.new(no.outputs[0], s.inputs[0]); l.new(s.outputs[0], ab.inputs[0]); l.new(ab.outputs[0], r.inputs["Value"]); return r.outputs[0]
    a, b, c = vein(.035, 1.6, .0, .035, .5), vein(.09, 2.2, .0, .022, -.4), vein(.02, .6, .0, .20, .2)
    def mixc(fac, k, A, col):
        mu = n.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = k; l.new(fac, mu.inputs[0]); mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; l.new(mu.outputs[0], mx.inputs["Factor"])
        if isinstance(A, tuple): mx.inputs["A"].default_value = (*A, 1)
        else: l.new(A, mx.inputs["A"])
        mx.inputs["B"].default_value = (*col, 1); return mx.outputs["Result"]
    q = mixc(c, .30, (.93, .93, .915), (.78, .795, .785)); q = mixc(a, .26, q, (.42, .44, .44)); q = mixc(b, .12, q, (.50, .51, .50)); l.new(q, n["Principled BSDF"].inputs["Base Color"])
    g = bpy.data.objects["ground"]; g.hide_render = True
    s = box("slab", (260, 34, 3.2), (0, 0, -1.6), m, .7, 6)
    bpy.ops.mesh.primitive_plane_add(size=300, location=(0, 17.2, 0), rotation=(math.pi / 2, 0, 0)); w = bpy.context.object; w.data.materials.append(mat("wallref", (.56, .75, .66), rough=.3)); w.visible_camera = False
    window(-65, -17 * SE - 3.2 * CE - .1, 65, 17 * SE, "counter", 20)

def shelf():
    m = mat("teakwood", (.23, .105, .045), rough=.34, coat=.35); n, l = m.node_tree.nodes, m.node_tree.links; co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.05, 1.1, 1.1); no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 1.6; no.inputs["Detail"].default_value = 8; no.inputs["Distortion"].default_value = 1.2
    r = n.new("ShaderNodeValToRGB"); e = r.color_ramp.elements; e[0].position = .32; e[0].color = (.105, .042, .018, 1); e[1].position = .70; e[1].color = (.36, .175, .075, 1)
    l.new(co.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], no.inputs["Vector"]); l.new(no.outputs[0], r.inputs[0]); l.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"])
    box("plank", (90, 12, 1.7), (0, 0, -.85), m, .22, 4); g = bpy.data.objects["ground"]; g.hide_render = True
    window(-45.0, -6 * SE - 1.7 * CE - .1, 45.0, 6 * SE + .1, "shelf", 20)

if __name__ == "__main__":
    reset(); {"wall": wall, "strip": strip, "counter": counter, "shelf": shelf}[sys.argv[1]]()
