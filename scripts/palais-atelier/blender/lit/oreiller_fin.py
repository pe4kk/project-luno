"""o4.npz -> oreiller lissé, subdivisé, décimé, cuit (face avant) ; glb brut"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np
from commun import *
import cuisson17 as C
A = dict(npz="o4", nappe="p1", sortie="ore17", ratio=0.13, ech=48, larg=640, haut=448, cuire=1)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("="); A[k] = type(A[k])(v)
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
q = np.load(f"{OUT}/tmp/{A['npz']}.npz"); X, F, UV = q["X"], q["F"], q["UV"].copy()
d0 = UV[..., 0] >= 0.74; UV[..., 0] = np.where(d0, UV[..., 0] - UV[..., 0][d0].min(), UV[..., 0] + 0.75)  # la face vers le pied du lit en u 0..0,69
Lu = UV[UV[..., 0] < 0.74][:, 0].max(); Hv = UV[..., 1].max(); print("face avant", Lu, Hv)
reset()
me = bpy.data.meshes.new("oreiller"); me.from_pydata([B(*p) for p in X], [], F.tolist())
uv = me.uv_layers.new(name="UVMap"); uv.data.foreach_set("uv", UV.reshape(-1, 2).astype(np.float32).ravel())
for p in me.polygons: p.use_smooth = True
ob = bpy.data.objects.new("oreiller", me); bpy.context.scene.collection.objects.link(ob)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
print('volume', bm.calc_volume(signed=True), 'bords', sum(1 for e in bm.edges if e.is_boundary), 'faces', len(bm.faces))
if bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
bm.to_mesh(me); bm.free()
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
m = ob.modifiers.new("l", "SMOOTH"); m.factor = 0.5; m.iterations = 2
m = ob.modifiers.new("s", "SUBSURF"); m.levels = 2
for x in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=x.name)
# petits plis (tour 17) : éventails partis des coins pincés, et quelques longs plis doux en travers de la face
rng = np.random.default_rng(1717); me = ob.data; nv = len(me.vertices)
uvs = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uvs); uvs = uvs.reshape(-1, 2); vi = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", vi)
face = uvs[:, 0] < 0.72; Uv = np.full((nv, 2), np.nan); Uv[vi[face]] = uvs[face]; vu = np.isfinite(Uv[:, 0]); u, v = np.nan_to_num(Uv).T
h = np.zeros(nv)
for cx, cy in ((0, 0), (Lu, 0), (0, Hv), (Lu, Hv)):
    dx, dy = np.abs(u - cx), np.abs(v - cy); ro = np.hypot(dx, dy); th = np.arctan2(dy, dx)
    for th0 in np.linspace(0.12, 1.45, 7) + rng.uniform(-0.07, 0.07, 7):
        L_ = rng.uniform(0.09, 0.2); w = 0.0055 + 0.03 * ro; e = np.exp(-(ro / L_) ** 2) * np.clip(ro / 0.03, 0, 1)
        h += rng.uniform(0.0018, 0.0036) * np.exp(-((th - th0 - rng.uniform(-.3, .3) * ro) * ro / w) ** 2) * e
for _ in range(11):
    x0, y0 = rng.uniform(0.1, Lu - 0.1), rng.uniform(0.08, Hv - 0.06); an = rng.uniform(-0.5, 0.5) + (np.pi / 2 if rng.random() < .3 else 0); lo = rng.uniform(0.05, 0.14); w = rng.uniform(0.006, 0.012)
    s_ = (u - x0) * np.cos(an) + (v - y0) * np.sin(an); t_ = -(u - x0) * np.sin(an) + (v - y0) * np.cos(an) + 0.35 * s_ ** 2 / lo * rng.uniform(-1, 1)
    h += rng.uniform(0.0015, 0.0032) * np.exp(-(t_ / w) ** 2 - (s_ / lo) ** 2)
h *= vu * np.clip(np.minimum(np.minimum(u, Lu - u), np.minimum(v, Hv - v)) / 0.012, 0, 1)
N_ = np.array([q_.normal for q_ in me.vertices]); C_ = np.array([q_.co for q_ in me.vertices]) + N_ * h[:, None]; me.vertices.foreach_set("co", C_.astype(np.float32).ravel()); me.update()
print("plis", h.max(), nv)
fin = ob.copy(); fin.data = ob.data.copy(); fin.name = "oreiller_bas"; bpy.context.scene.collection.objects.link(fin)
bpy.context.view_layer.objects.active = fin; ob.select_set(False); fin.select_set(True)
m = fin.modifiers.new("d", "DECIMATE"); m.ratio = A["ratio"]; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier="d")
fin.data.materials.clear(); fin.data.materials.append(bpy.data.materials.new("taie")); print("triangles", triangles(fin), bboite([v.co for v in fin.data.vertices]))
exporter([fin], f"{OUT}/out/{A['sortie']}_brut.glb"); bpy.data.objects.remove(fin)
if A["cuire"]:
    u2 = ob.data.uv_layers[0]; a = np.empty(len(ob.data.loops) * 2, np.float32); u2.data.foreach_get("uv", a); a = a.reshape(-1, 2); a[:, 0] /= Lu; a[:, 1] /= Hv; u2.data.foreach_set("uv", a.ravel())
    ob.data.materials.clear(); ob.data.materials.append(C._mat("taie_c", (0.02, 0.022, 0.034)))
    blanc = C.decor(); obs = obstacles(plaid=False)
    for k, o in list(obs.items()):
        if k in ("sol", "mur_x", "mur_z"): bpy.data.objects.remove(o)
        else: o.data.materials.append(blanc)
    D = np.load(f"{OUT}/tmp/{A['nappe']}.npz"); H = D["H"][::2, ::2]; ns, ms = H.shape[:2]; idx = np.arange(ns * ms).reshape(ns, ms)
    m2 = bpy.data.meshes.new("nap"); m2.from_pydata([B(*p) for p in H.reshape(-1, 3)], [], np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4).tolist()); m2.materials.append(ob.data.materials[0].copy())
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("nap", m2))
    C.cuire_objet(ob, f"{OUT}/tmp/{A['sortie']}", A["larg"], A["haut"], A["ech"])
