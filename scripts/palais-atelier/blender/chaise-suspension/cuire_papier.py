"""Tour 11 : occlusion des plis et froissures du papier de la suspension (côté extérieur), cuite par Cycles aux
sommets soudés du papier. Usage : python cuire_papier.py -- distance=0.012 samples=256
Sortie : r11/ao_papier.json (valeurs par sommet soudé + correspondance inv)."""
import sys, json, time
import bpy
import numpy as np
args = dict(a.split("=") for a in sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else {}
DIST = float(args.get("distance", 0.012))
SAMPLES = int(args.get("samples", 256))
B = "/tmp/atelier/agents/blender9/"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = False
sc.world = bpy.data.worlds.new("monde")
sc.world.light_settings.distance = DIST
sc.render.bake.target = "VERTEX_COLORS"
sc.render.bake.margin = 0
V = lambda p: (p[0], -p[2], p[1])
prims = json.load(open(B + "tmp/susp_repo.json"))
obs = {}
for pr in prims:
    P = np.array(pr["pos"]).reshape(-1, 3)
    I = np.array(pr["idx"]).reshape(-1, 3)
    cle = np.round(P / 2e-5).astype(np.int64)
    _, premier, inv = np.unique(cle, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    J = inv[I]
    ok = (J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])
    me = bpy.data.meshes.new(pr["mat"])
    me.from_pydata([V(p) for p in P[premier]], [], [tuple(int(k) for k in t) for t in J[ok]])
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(pr["mat"], me)
    sc.collection.objects.link(ob)
    obs[pr["mat"]] = (ob, inv, P[premier], J[ok])
    print(pr["mat"], len(P), "->", len(premier), "sommets soudés")
ob, inv, Ps, Js = obs["papier"]
me = ob.data
# normales : vers l'extérieur de la boule ?
cen = np.array([1.325, 2.07, 1.75])
nrm = np.array([list(v.normal) for v in me.vertices])
pos = np.array([list(v.co) for v in me.vertices])
cb = np.array(V(cen))
dehors = ((pos - cb) * nrm).sum(1)
print("normales vers l'extérieur :", round(float((dehors > 0).mean()) * 100, 1), "%")
at = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
me.color_attributes.active_color = at
for x in bpy.data.objects:
    x.select_set(False)
ob.select_set(True)
bpy.context.view_layer.objects.active = ob
t = time.time()
bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
at = me.color_attributes["ao"]
ao = np.array([at.data[i].color[0] for i in range(len(me.vertices))])
print("cuit en %.0f s ; AO centiles 0,5 1 5 25 50 :" % (time.time() - t), np.round(np.percentile(ao, [0.5, 1, 5, 25, 50]), 3))
json.dump({"ao": ao.tolist(), "inv": inv.tolist(), "P": Ps.tolist(), "I": Js.tolist()}, open(B + "r11/ao_papier.json", "w"))
