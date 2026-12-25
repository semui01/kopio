"""Every sprite in the app. usage: render_all.py list | <shard> <of> | name name ...
Origin of each sprite is where the object meets the counter (vessels, props) or its pivot (tools)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit, cup, vessels, pourers, props, soft, env, random
from pourers import fluid, contents

JOBS = {}
def job(f, name=None): JOBS[name or f.__name__] = f; return f
def spp(n): bpy.context.scene.cycles.samples = 16 if QUICK else n
def deep():
    c = bpy.context.scene.cycles; c.transmission_bounces = 16; c.max_bounces = 18; c.transparent_max_bounces = 32
def white(): return mat("white", (.86, .86, .86), rough=.30, sss=.0, coat=.15)
def rot(objs, th): g = group("g", objs); g.rotation_euler = (0, -math.radians(th), 0); return g
def tilt(p, th): a = math.radians(th); return (p[0] * math.cos(a) - p[2] * math.sin(a), p[1], p[0] * math.sin(a) + p[2] * math.cos(a))

# ---- vessels (48 px/cm) -------------------------------------------------------
def _cup():
    c = cup.kopi_cup(); c.location = (0, 0, .62); return c
@job
def saucer(): reset(); shoot("saucer", [cup.saucer()], 48)
@job
def kopicup(): reset(); shoot("kopicup", [_cup()], 48)
@job
def sh_cup(): reset(); shadow_shot("sh_cup", [cup.saucer(), _cup()])
def _classic():
    c = cup.classic_cup(); c.location = (0, 0, .62); return c
@job
def saucer_classic(): reset(); shoot("saucer_classic", [cup.classic_saucer()], 48)
@job
def cup_classic(): reset(); shoot("cup_classic", [_classic()], 48)
@job
def sh_classic(): reset(); shadow_shot("sh_classic", [cup.classic_saucer(), _classic()])
for nm, make, prof, lev in (("mug", vessels.mug, vessels.MUG_IN, 8.6), ("tall", vessels.tall, vessels.TALL_IN, 13.6)):
    def a(nm=nm, make=make): reset(); deep(); spp(120); shoot(nm, [make()], 48)
    def c(nm=nm, make=make): reset(); deep(); shadow_shot("sh_" + nm, [make()])
    def d(nm=nm, make=make, prof=prof):
        """Only what the front of a full glass mirrors: a black drink inside, added over the real one as light."""
        reset(); deep(); spp(90); q = vessels.liquid([(r + .012 if r > .5 else r, z - .006) for r, z in prof], prof[-1][1] - .05, mat("black", (0, 0, 0), rough=1, spec=0)); shoot(nm + "_full", [make(), q], 48)
    job(a, nm); job(c, "sh_" + nm); job(d, nm + "_full")
@job
def bag_open(): reset(); deep(); spp(110); shoot("bag_open", soft.bag_open(), 48)
@job
def bag_tied(): reset(); deep(); spp(110); shoot("bag_tied", soft.bag_tied(), 48)
@job
def bag_shade():
    reset(); zs = np.concatenate([[0, .06, .15, .3, .5, .75], np.linspace(1, 9.6, 40)])
    shoot("bag_shade", [soft.bag_body(False, .05, 9.6, white(), zs, cap=True)], 48)
@job
def sh_bag(): reset(); shadow_shot("sh_bag", [soft.bag_body(False, .05, 9.6, white(), None, cap=True)])
# ---- pourers: tilt frames, pivot = tip --------------------------------------------
LIQ = dict(kopi=(.030, .012, .005), teh=(.36, .085, .012), jug=(.36, .19, .09))
def pour_frame(nm, make, th, ppu=36, h0=0, col=None):
    reset(); in_hand(); spp(26); parts, inner, tip = make(); T = tilt(tip, th)
    if col: parts.append(contents("liq", inner, math.radians(th), min(h0 * math.cos(math.radians(th)), T[2] + .35), fluid("f" + nm, col)))
    shoot(f"{nm}_{th:02d}", [rot(parts, th)], ppu, points=dict(tip=T))
for nm, make, ths, h0, col in (("kopi", pourers.kopi_pot, range(0, 43, 6), 10.6, LIQ["kopi"]), ("teh", pourers.teh_pot, range(0, 43, 6), 8.9, LIQ["teh"]), ("water", pourers.kettle, range(0, 37, 6), 0, None),
                               ("evap", pourers.evap_tin, range(0, 73, 9), 0, None), ("jug", pourers.tarik_mug, range(0, 73, 9), 7.4, LIQ["jug"])):
    for th in ths: job(lambda nm=nm, make=make, th=th, h0=h0, col=col: pour_frame(nm, make, th, h0=h0, col=col), f"{nm}_{th:02d}")

# ---- spoon and scoop -----------------------------------------------------------------
for th in range(0, 81, 8):
    def f(th=th): reset(); in_hand(); spp(28); shoot(f"spoon_{th:02d}", [rot(props.spoon(), th)], 44, points=dict(tip=tilt((-2.3, 0, 0), th)))
    job(f, f"spoon_{th:02d}")
for kind in ("milk", "sugar", "malt"):
    for th in range(0, 57, 8):
        def f(th=th, kind=kind):
            reset(); in_hand(); spp(28); shoot(f"spoon{kind}_{th:02d}", [rot(props.spoon() + [props.spoon_fill(kind)], th)], 44, points=dict(tip=tilt((-2.3, 0, 0), th)))
        job(f, f"spoon{kind}_{th:02d}")
def scoop_ice(n=5):
    r = random.Random(4); out = []
    for i, (x, y, z) in enumerate(((-4.6, -.3, -.55), (-2.0, .35, -.5), (-3.3, .2, 1.35), (-1.1, -.5, 1.0), (-5.3, .2, 1.2))[:n]):
        c = props.cube(40 + i, 2.35, props.ice_mat("ice_heap", .16, .62, .08)); c.location = (x, y, z); c.rotation_euler = [r.uniform(-.5, .5) for _ in range(3)]; out.append(c)
    return out
for th in range(0, 57, 8):
    def f(th=th): reset(); in_hand(); spp(28); shoot(f"scoop_{th:02d}", [rot(props.scoop(), th)], 40, points=dict(tip=tilt((-6.2, 0, -1.4), th)))
    job(f, f"scoop_{th:02d}")
for th in range(0, 33, 8):
    def f(th=th): reset(); in_hand(); deep(); spp(34); shoot(f"scoopice_{th:02d}", [rot(props.scoop() + scoop_ice(), th)], 40, points=dict(tip=tilt((-6.2, 0, -1.4), th)))
    job(f, f"scoopice_{th:02d}")
for i in range(6):
    def f(i=i):
        reset(); in_hand(); deep(); r = random.Random(60 + i); c = props.cube(20 + i, 2.4, props.ice_mat("icef", .10, .58, .05)); c.rotation_euler = [r.uniform(-.7, .7) for _ in range(3)]; shoot(f"ice{i}", [c], 48)
    job(f, f"ice{i}")

# ---- held or dropped one-piece things -----------------------------------------------------
@job
def butterpat(): reset(); shoot("butterpat", [props.butter_pat()], 48)
@job
def gingerbits(): reset(); shoot("gingerbits", props.ginger_hand(), 48)
@job
def towelhand(): reset(); spp(28); shoot("towelhand", soft.towel_bunch(), 36)
@job
def straw(): reset(); shoot("straw", soft.straw(20), 48)
@job
def sock_kopi(): reset(); in_hand(); shoot("sock_kopi", soft.sock("kopi"), 36)
@job
def sock_teh(): reset(); in_hand(); shoot("sock_teh", soft.sock("teh"), 36)
@job
def toast(): reset(); shoot("toast", soft.toast_plate(), 40)
@job
def eggs(): reset(); shoot("eggs", soft.eggs(), 40)
for i in range(1, 6): job(lambda i=i: (reset(), spp(40), shoot(f"toast{i}", soft.toast_eaten(i), 40)), f"toast{i}")
for i in range(1, 5): job(lambda i=i: (reset(), spp(40), shoot(f"eggs{i}", soft.eggs(i), 40)), f"eggs{i}")
@job
def mound(): reset(); spp(40); shoot("mound", [props.malt_mound()], 48)
@job
def sh_plate(): reset(); shadow_shot("sh_plate", soft.toast_plate())

# ---- shelf portraits, contact shadow baked in ------------------------------------------------
def shelf_shot(nm, objs, ppu=26, glassy=False):
    if glassy: deep()
    spp(34); g = bpy.data.objects["ground"]; g.visible_camera = True; g.is_shadow_catcher = True
    shoot("s_" + nm, objs, ppu, shadow=False, pad=1.1)
def spoon_mug(n=3):
    wh, bl = pourers.chipped("enamel_white", (.90, .90, .86)), pourers.enamel("enamel_blue", (.02, .07, .30))
    outer = [(0, 0)] + spline([(3.3, 0), (3.6, .1), (3.68, .5), (3.72, 7.4)], 8); parts, inner = pourers.vessel("em", outer, .14, wh, wh); parts[2].data.materials.clear(); parts[2].data.materials.append(bl)
    parts.append(tube("grip", [(3.6, 0, 6.4), (4.9, 0, 6.7), (6.0, 0, 6.0), (6.0, 0, 3.6), (5.0, 0, 2.2), (3.5, 0, 2.0)], 1, bl, squash=(.15, .5)))
    for i, (x, y, a, b) in enumerate(((-1.3, .7, 80, 2.15), (1.2, .5, 78, .95), (.1, -.5, 84, 1.6))[:n]):
        s = group("s", props.spoon()); s.location = (x, y, 1.6); s.rotation_euler = (0, -math.radians(a), b); parts.append(s)
    return parts
def filled_bag():
    c = mat("kopi_susu", (.36, .165, .062), rough=.25, coat=.3); zs = np.concatenate([[0, .06, .15, .3, .5, .75], np.linspace(1, 8.6, 40)])
    st = soft.straw(15); s = group("st", st); s.location = (1.0, .2, 7.0); s.rotation_euler = (0, math.radians(13), 0)
    return soft.bag_tied() + [soft.bag_body(True, .10, 8.6, c, zs, cap=True), s]
def lit_straw(l):
    st = soft.straw(l); n, k = bpy.data.materials["straw"].node_tree.nodes, bpy.data.materials["straw"].node_tree.links; b = n["Principled BSDF"]
    k.new([x for x in n if x.type == "MIX"][0].outputs["Result"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .62; return st
def tall_straw():
    st = group("st", lit_straw(18)); st.location = (-.9, .2, 1.8); st.rotation_euler = (0, math.radians(8), 0); return [vessels.tall(), st]
def bucket_scoop():
    s = group("sc", props.scoop()); s.location = (1.2, -.6, 9.4); s.rotation_euler = (0, -math.radians(38), math.radians(12)); return props.ice_bucket() + [s]
SHELF = dict(cup=(lambda: [cup.saucer(), _cup()], 0), classic=(lambda: [cup.classic_saucer(), _classic()], 0), mug=(lambda: [vessels.mug()], 1), tall=(tall_straw, 1), bag=(filled_bag, 1),
             condensed=(lambda: props.tin_condensed(True), 0), condensed_x=(lambda: props.tin_condensed(False), 0), milo=(lambda: props.tin_malt(True), 0), milo_x=(lambda: props.tin_malt(False), 0), sugar=(lambda: props.sugar_bowl(True), 0), sugar_x=(lambda: props.sugar_bowl(False), 0),
             evap=(lambda: pourers.evap_tin()[0], 0), ice=(bucket_scoop, 1), ice_x=(props.ice_bucket, 1), butter=(props.butter_dish, 0), butter_x=(lambda: props.butter_dish(False), 0), ginger=(props.ginger_pile, 0), ginger_x=(lambda: props.ginger_pile((0, 1, 3)), 0),   # _x: what stays on the shelf once you have taken something
             water=(lambda: pourers.kettle()[0], 0), spoon=(lambda: spoon_mug(3), 0), spoon_x=(lambda: spoon_mug(2), 0), jug=(lambda: pourers.tarik_mug()[0], 0), toast=(soft.toast_plate, 0), eggs=(soft.eggs, 0))
for nm, (mk, gl) in SHELF.items():
    def f(nm=nm, mk=mk, gl=gl): reset(); shelf_shot(nm, mk(), glassy=gl)
    job(f, "s_" + nm)
job(lambda: (reset(), shelf_shot("note", props.note(), ppu=44)), "s_note")   # the card on the friend's table
def s_pot(nm, make, h0, col):
    reset(); parts, inner, tip = make(); parts.append(contents("liq", inner, 0, h0, fluid("f" + nm, col))); shelf_shot(nm, parts)
job(lambda: s_pot("kopi", pourers.kopi_pot, 10.6, LIQ["kopi"]), "s_kopi"); job(lambda: s_pot("teh", pourers.teh_pot, 8.9, LIQ["teh"]), "s_teh")
def towel_rail(nm, hung):
    reset(); in_hand(-60); spp(28); r = tube("rail", [(-10, 0, 0), (0, 0, 0), (10, 0, 0)], .55, mat("teak", (.23, .10, .045), rough=.42, coat=.3)); shoot(nm, (soft.towel_hang() if hung else []) + [r], 26)
job(lambda: towel_rail("s_towel", True), "s_towel"); job(lambda: towel_rail("s_towel_x", False), "s_towel_x")
for k in ("wall", "strip", "counter", "shelf"): job(lambda k=k: (reset(), spp(24), getattr(env, k)()), "env_" + k)

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "list": print("\n".join(JOBS)); sys.exit()
    names = list(JOBS)[int(a[0])::int(a[1])] if a[0].isdigit() else a
    for n in names:
        out = n[4:] if n.startswith("env_") else n
        if os.environ.get("SKIP") == "1" and os.path.exists(os.path.join(RAW, out + ".png")): continue
        try: JOBS[n]()
        except Exception as e: import traceback; traceback.print_exc(); print("[fail]", n, e, flush=True)
    print("[done]", len(names), flush=True)
