"""Shared Blender helpers. 1 Blender unit = 1 cm.
Everything is shot by one orthographic camera looking down 30 degrees, so any sprite can be
moved anywhere on screen without its perspective looking wrong."""
import bpy, math, json, os, sys, time
import numpy as np
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "..", "textures", "png")
RAW = os.environ.get("KOPIO_RAW", "/tmp/kopio_raw")
os.makedirs(RAW, exist_ok=True)
ELEV = math.radians(30)
CE, SE = math.cos(ELEV), math.sin(ELEV)
QUICK = os.environ.get("QUICK") == "1"

def proj(v):
    """World point -> screen plane (right, up) in cm."""
    return (v[0], v[2] * CE + v[1] * SE)

# ---------------------------------------------------------------- scene
def reset(exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    c = sc.cycles
    c.device = "CPU"; c.samples = 20 if QUICK else 36
    c.use_adaptive_sampling = True; c.adaptive_threshold = 0.05 if QUICK else 0.03
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = 7; c.diffuse_bounces = 3; c.glossy_bounces = 5; c.transmission_bounces = 7; c.transparent_max_bounces = 16
    c.use_light_tree = True; sc.render.use_persistent_data = True
    c.caustics_reflective = False; c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    sc.render.film_transparent = True
    c.film_transparent_glass = True; c.film_transparent_roughness = .25
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.view_settings.exposure = exposure
    sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("THREADS", "4"))
    world(); lights(); ground()
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"; cam.data.sensor_fit = "HORIZONTAL"; cam.data.clip_end = 2000
    cam.rotation_euler = (math.pi / 2 - ELEV, 0, 0)
    sc.collection.objects.link(cam); sc.camera = cam
    return sc

def world(strength=0.5):
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    n.clear()
    out = n.new("ShaderNodeOutputWorld"); bg = n.new("ShaderNodeBackground"); co = n.new("ShaderNodeTexCoord")
    sep = n.new("ShaderNodeSeparateXYZ"); ramp = n.new("ShaderNodeValToRGB"); mp = n.new("ShaderNodeMapRange")
    mp.inputs["From Min"].default_value = -1; mp.inputs["From Max"].default_value = 1
    e = ramp.color_ramp.elements
    e[0].position = 0.0; e[0].color = (.66, .65, .62, 1)
    e[1].position = 1.0; e[1].color = (1.0, .97, .92, 1)
    for p, col in ((.30, (.58, .57, .54, 1)), (.455, (.24, .225, .21, 1)), (.52, (.50, .53, .51, 1)), (.72, (.86, .88, .86, 1))):
        q = e.new(p); q.color = col
    l.new(co.outputs["Generated"], sep.inputs[0]); l.new(sep.outputs["Z"], mp.inputs["Value"])
    l.new(mp.outputs[0], ramp.inputs[0])
    at = n.new("ShaderNodeMath"); at.operation = "ARCTAN2"; l.new(sep.outputs["Y"], at.inputs[0]); l.new(sep.outputs["X"], at.inputs[1])
    az = n.new("ShaderNodeMapRange"); az.inputs["From Min"].default_value = -math.pi; az.inputs["From Max"].default_value = math.pi; l.new(at.outputs[0], az.inputs["Value"])
    st = n.new("ShaderNodeValToRGB"); st.color_ramp.interpolation = "EASE"; q = st.color_ramp.elements; q[0].position = 0; q[0].color = (1.25,) * 3 + (1,); q[1].position = 1; q[1].color = (1.25,) * 3 + (1,)
    for pos, v in ((.06, .55), (.12, 1.35), (.17, .42), (.235, 1.15), (.29, .60), (.335, 1.45), (.40, .50), (.47, 1.2), (.58, .62), (.70, 1.3), (.80, .5), (.91, 1.1)):
        x = q.new(pos); x.color = (v, v, v, 1)
    lo = n.new("ShaderNodeMapRange"); lo.inputs["From Min"].default_value = .47; lo.inputs["From Max"].default_value = .40; l.new(mp.outputs[0], lo.inputs["Value"])
    mu = n.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "MULTIPLY"; l.new(lo.outputs[0], mu.inputs["Factor"]); l.new(ramp.outputs[0], mu.inputs["A"]); l.new(st.outputs[0], mu.inputs["B"])
    l.new(mu.outputs["Result"], bg.inputs[0]); l.new(bg.outputs[0], out.inputs[0])
    bg.inputs[1].default_value = strength

def emit_plane(name, loc, size, target, color, power, panes=None):
    """Softbox; panes=(cols,rows) draws a window with bars so highlights read as a shopfront window."""
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.name = name
    o.scale = (size[0], size[1], 1); o.location = loc
    d = Vector(target) - Vector(loc); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links
    n.clear(); out = n.new("ShaderNodeOutputMaterial"); em = n.new("ShaderNodeEmission")
    em.inputs[0].default_value = (*color, 1); em.inputs[1].default_value = power
    geo = n.new("ShaderNodeNewGeometry"); tr = n.new("ShaderNodeBsdfTransparent"); mix = n.new("ShaderNodeMixShader")
    l.new(geo.outputs["Backfacing"], mix.inputs[0]); l.new(tr.outputs[0], mix.inputs[2])
    src = em
    if panes:
        co = n.new("ShaderNodeTexCoord"); br = n.new("ShaderNodeTexBrick")
        br.offset = 0; br.inputs["Scale"].default_value = 1
        br.inputs["Brick Width"].default_value = 1 / panes[0]; br.inputs["Row Height"].default_value = 1 / panes[1]
        br.inputs["Mortar Size"].default_value = .022; br.inputs["Mortar Smooth"].default_value = 0
        for k in ("Color1", "Color2"): br.inputs[k].default_value = (1, 1, 1, 1)
        br.inputs["Mortar"].default_value = (.03, .03, .03, 1)
        mul = n.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = power
        l.new(co.outputs["UV"], br.inputs["Vector"]); l.new(br.outputs["Color"], mul.inputs[0]); l.new(mul.outputs[0], em.inputs[1])
    l.new(src.outputs[0], mix.inputs[1]); l.new(mix.outputs[0], out.inputs[0])
    o.data.materials.append(m); o.visible_camera = False; o.visible_shadow = False
    return o

def lights():
    emit_plane("key", (-58, -46, 74), (52, 52), (0, 0, 5), (1.0, .95, .87), 9.0, (3, 3))
    emit_plane("rim", (66, 34, 46), (22, 60), (0, 0, 6), (.88, .95, 1.0), 3.2)
    emit_plane("fill", (44, -80, 26), (60, 34), (0, 0, 5), (1.0, .93, .86), .6)
    # Upright sides seen from above mirror what is below eye level: give them a window and an edge to catch.
    for nm, loc, sz, pw, pn in (("card_l", (-47, -31, -27), (15, 44), 5.5, (1, 3)), ("card_r", (55, 12, -30), (7, 54), 2.6, None)):
        o = emit_plane(nm, loc, sz, (0, 0, 5), (1.0, .98, .95), pw, pn); o.visible_diffuse = False

def ground(color=(.70, .70, .68)):
    """Counter seen only by bounce light and reflections, never by the camera."""
    bpy.ops.mesh.primitive_plane_add(size=400); o = bpy.context.object; o.name = "ground"
    o.data.materials.append(mat("ground", color, rough=.5)); o.visible_camera = False; o.visible_glossy = False; o.visible_transmission = False
    return o

def in_hand(z=-30):
    """For things held in the air: move the counter out of the way so it can't shade them."""
    bpy.data.objects["ground"].location.z = z

# ---------------------------------------------------------------- materials
def mat(name, color=(.8, .8, .8), rough=.4, metal=0.0, coat=0.0, trans=0.0, ior=1.5, sss=0.0, sss_r=(1, .5, .3), sss_scale=.5,
        spec=.5, bump=None, aniso=0.0, alpha=1.0, emit=None, sheen=0.0, coat_rough=.03):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    for k, v in (("Roughness", rough), ("Metallic", metal), ("Coat Weight", coat), ("Coat Roughness", coat_rough), ("Transmission Weight", trans), ("IOR", ior),
                 ("Subsurface Weight", sss), ("Subsurface Scale", sss_scale), ("Specular IOR Level", spec), ("Anisotropic", aniso), ("Alpha", alpha), ("Sheen Weight", sheen)):
        b.inputs[k].default_value = v
    b.inputs["Subsurface Radius"].default_value = sss_r
    if emit: b.inputs["Emission Color"].default_value = (*emit[0], 1); b.inputs["Emission Strength"].default_value = emit[1]
    if bump: add_bump(m, *bump)
    return m

def add_bump(m, scale, strength, detail=3, dist=.05, stretch=None, kind="noise"):
    n, l = m.node_tree.nodes, m.node_tree.links
    co = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping")
    if stretch: mp.inputs["Scale"].default_value = stretch
    if kind == "noise":
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; t.inputs["Detail"].default_value = detail; out = t.outputs[0]
    else:
        t = n.new("ShaderNodeTexVoronoi"); t.inputs["Scale"].default_value = scale; out = t.outputs[0]
    bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = strength; bp.inputs["Distance"].default_value = dist
    l.new(co.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], t.inputs["Vector"]); l.new(out, bp.inputs["Height"])
    l.new(bp.outputs[0], n["Principled BSDF"].inputs["Normal"])
    return bp

def image_over(m, png, base, extend="REPEAT", v_range=None, du=0.0):
    """Printed decoration: PNG with alpha laid over a base colour, by UV."""
    n, l = m.node_tree.nodes, m.node_tree.links
    uv = n.new("ShaderNodeUVMap"); im = n.new("ShaderNodeTexImage"); mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"
    im.image = bpy.data.images.load(os.path.join(TEX, png), check_existing=True); im.extension = extend; im.interpolation = "Cubic"
    src = uv.outputs[0]
    if v_range:
        mp = n.new("ShaderNodeMapping"); lo, hi = v_range
        mp.inputs["Scale"].default_value = (1, 1 / (hi - lo), 1); mp.inputs["Location"].default_value = (du, -lo / (hi - lo), 0)
        l.new(src, mp.inputs[0]); src = mp.outputs[0]
    l.new(src, im.inputs[0]); mx.inputs["A"].default_value = (*base, 1)
    l.new(im.outputs["Color"], mx.inputs["B"]); l.new(im.outputs["Alpha"], mx.inputs["Factor"])
    l.new(mx.outputs["Result"], n["Principled BSDF"].inputs["Base Color"])
    return m

PORC = (.915, .905, .87)
PORCELAIN = lambda: mat("porcelain", PORC, rough=.16, coat=.6)
def steel(name="steel", rough=.17, color=(.78, .775, .76), brushed=(1, 1, 26)):
    m = bpy.data.materials.get(name)
    if m: return m
    m = mat(name, color, rough=rough, metal=1.0)
    add_bump(m, 9, .10, 2, .02, brushed)
    return m

# ---------------------------------------------------------------- geometry
def spline(pts, n=10):
    """Centripetal-ish Catmull-Rom through pts; repeat a point to make a corner."""
    flat = len(pts[0]) == 2
    pts = [Vector((*p, 0)) if flat else Vector(p) for p in pts]; out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        if (b - c).length < 1e-6: continue
        if (a - b).length < 1e-6: a = b - (c - b)
        if (c - d).length < 1e-6: d = c + (c - b)
        for k in range(n):
            t = k / n
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t ** 3))
    out.append(pts[-1])
    return [tuple(p)[:2] if flat else tuple(p) for p in out]

def mesh(name, verts, faces, m=None, uvs=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if uvs is not None:
        lay = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li, vi in zip(poly.loop_indices, poly.vertices): lay.data[li].uv = uvs[vi]
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if m: me.materials.append(m)
    return o

def lathe(name, profile, m=None, seg=160, cap=False, uv_flip=False):
    """Revolve (r,z) points. UV: u round the axis (seam at the back), v along the profile, 0..1."""
    pr = [(max(p[0], 0), p[1]) for p in profile]
    L = [0]
    for a, b in zip(pr, pr[1:]): L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    V, F, UV = [], [], []
    for i, (r, z) in enumerate(pr):
        for s in range(seg + 1):
            a = math.pi / 2 + 2 * math.pi * s / seg       # seam faces away from camera
            V.append((r * math.cos(a), r * math.sin(a), z)); UV.append((s / seg, L[i] / L[-1]))
    w = seg + 1
    for i in range(len(pr) - 1):
        for s in range(seg):
            q = (i * w + s, i * w + s + 1, (i + 1) * w + s + 1, (i + 1) * w + s)
            F.append(q)
    o = mesh(name, V, F, m, UV)
    if cap: pass
    md = o.modifiers.new("weld", "WELD"); md.merge_threshold = 1e-4
    return o

def tube(name, pts, radius, m=None, res=14, radii=None, squash=None, cyclic=False):
    """Sweep a round (or squashed) section along 3D points."""
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.resolution_u = 14
    sp = cu.splines.new("NURBS" if False else "BEZIER"); sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        b = sp.bezier_points[i]; b.co = p; b.handle_left_type = b.handle_right_type = "AUTO"
        b.radius = radii[i] if radii else 1
    sp.use_cyclic_u = cyclic
    if squash:
        prof = bpy.data.curves.new(name + "p", "CURVE"); s2 = prof.splines.new("BEZIER"); s2.bezier_points.add(3)
        for i, (x, y) in enumerate(((radius * squash[0], 0), (0, radius * squash[1]), (-radius * squash[0], 0), (0, -radius * squash[1]))):
            b = s2.bezier_points[i]; b.co = (x, y, 0); b.handle_left_type = b.handle_right_type = "AUTO"
        s2.use_cyclic_u = True; po = bpy.data.objects.new(name + "p", prof); bpy.context.scene.collection.objects.link(po)
        cu.bevel_mode = "OBJECT"; cu.bevel_object = po
    else:
        cu.bevel_depth = radius; cu.bevel_resolution = res
    cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    mo = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(mo)
    me.materials.clear()
    for p in me.polygons: p.use_smooth = True
    if m: me.materials.append(m)
    return mo

def box(name, size, loc=(0, 0, 0), m=None, bevel=.1, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg
    for p in o.data.polygons: p.use_smooth = True
    if m: o.data.materials.append(m)
    return o

def group(name, objs):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    for o in objs: o.parent = e
    return e

def solids(objs):
    out = []
    for o in objs:
        if o.type == "MESH": out.append(o)
        out += solids(o.children)
    return out

# ---------------------------------------------------------------- render
META = {}
def shoot(name, objs, ppu=40, pad=.35, points=None, shadow=False, samples=None, frame=None, only_shadow=False):
    """Render objs cropped to their silhouette. Saves PNG + where the origin and named points land (px)."""
    sc = bpy.context.scene; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = [1e9, 1e9], [-1e9, -1e9]
    for o in solids(objs):
        ev = o.evaluated_get(dg); me = ev.to_mesh(); n = len(me.vertices)
        co = np.empty(n * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
        M = np.array(o.matrix_world); w = co @ M[:3, :3].T + M[:3, 3]
        x, y = w[:, 0], w[:, 2] * CE + w[:, 1] * SE
        lo = [min(lo[0], x.min()), min(lo[1], y.min())]; hi = [max(hi[0], x.max()), max(hi[1], y.max())]
        ev.to_mesh_clear()
    if frame: lo, hi = [frame[0], frame[1]], [frame[2], frame[3]]
    if shadow: lo = [lo[0] - 2, lo[1] - 3]; hi = [hi[0] + 9, hi[1] + 3]
    lo = [lo[0] - pad, lo[1] - pad]; hi = [hi[0] + pad, hi[1] + pad]
    W = max(8, round((hi[0] - lo[0]) * ppu)); H = max(8, round((hi[1] - lo[1]) * ppu))
    cx, cy = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2
    cam = sc.camera; cam.data.ortho_scale = W / ppu
    up = Vector((0, SE, CE)); back = Vector((0, -CE, SE))
    cam.location = Vector((cx, 0, 0)) + up * cy + back * 400
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
    if samples: sc.cycles.samples = samples
    path = os.path.join(RAW, name + ".png"); sc.render.filepath = path
    t = time.time(); bpy.ops.render.render(write_still=True)
    def px(v): x, y = proj(v); return [round((x - cx) * ppu + W / 2, 2), round(H / 2 - (y - cy) * ppu, 2)]
    META[name] = dict(w=W, h=H, ppu=ppu, o=px((0, 0, 0)), pts={k: px(v) for k, v in (points or {}).items()})
    with open(os.path.join(RAW, name + ".json"), "w") as f: json.dump(META[name], f)
    print(f"[shot] {name} {W}x{H} {time.time()-t:.1f}s", flush=True)
    return META[name]

def shadow_shot(name, objs, ppu=22, **kw):
    """Only the soft shadow the objects throw on the counter."""
    g = bpy.data.objects["ground"]; g.visible_camera = True; g.is_shadow_catcher = True
    for o in solids(objs): o.visible_camera = False
    r = shoot(name, objs, ppu, shadow=True, **kw)
    for o in solids(objs): o.visible_camera = True
    g.visible_camera = False; g.is_shadow_catcher = False
    return r

def hug(o, radius_at):
    """Push verts that poke inside a revolved wall back out to it, so handles sit flush."""
    for v in o.data.vertices:
        r = math.hypot(v.co.x, v.co.y); R = radius_at(v.co.z)
        if r < R and r > 1e-6: v.co.x *= R / r; v.co.y *= R / r
    o.data.update()

def interp(profile):
    pr = sorted((z, r) for r, z in profile); Z = [a for a, _ in pr]; R = [b for _, b in pr]
    return lambda z: float(np.interp(z, Z, R))

def hide(objs, on=True):
    for o in solids(objs): o.hide_render = on
