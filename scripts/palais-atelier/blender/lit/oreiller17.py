"""Oreiller 50 x 70 dans sa taie, gonflé (tissu + pression) et posé debout contre la tête de lit (Blender)."""
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import *
A = dict(L=0.70, H=0.50, pas=0.0135, pression=3.0, images=90, masse=0.10, tension=25.0, flex=1.5, tilt=56.0, roulis=3.5, zb=4.235, yb=0.655, xc=1.935, sortie="o1", relache=1.02, coin=0.02)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("="); A[k] = type(A[k])(v)
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(5)
nu, nv = int(round(A["L"] / A["pas"])), int(round(A["H"] / A["pas"]))
u = np.linspace(-A["L"] / 2, A["L"] / 2, nu + 1); v = np.linspace(0, A["H"], nv + 1)
def plat(U, V): return U, V
V_, F, UV = [], [], []
idx = {}
def som(i, j, face):
    bord = i in (0, nu) or j in (0, nv); k = (i, j, 0 if bord else face)
    if k not in idx:
        idx[k] = len(V_); w = 0 if bord else (1 if face == 0 else -1) * (0.012 * math.sin(math.pi * i / nu) ** 0.5 * math.sin(math.pi * j / nv) ** 0.5 + 0.001 * rng.normal())
        V_.append((u[i], v[j], w))
    return idx[k]
for face in (0, 1):
    for j in range(nv):
        for i in range(nu):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if face: q = q[::-1]
            F.append([som(a, b, face) for a, b in q])
            UV.append([((u[a] + A["L"] / 2) + (0.0 if face == 0 else 0.75), v[b]) for a, b in q])
V_ = np.array(V_)
# pose : face 0 vers le pied du lit (-z), penché vers la tête, un peu tourné
t = math.radians(A["tilt"]); r = math.radians(A["roulis"])
x0 = V_[:, 0] * math.cos(r) - (V_[:, 1]) * math.sin(r) * 0.0; y0 = V_[:, 1] + V_[:, 0] * math.sin(r)
X = A["xc"] + x0; Y = A["yb"] + y0 * math.sin(t) + V_[:, 2] * math.cos(t); Z = A["zb"] + y0 * math.cos(t) - V_[:, 2] * math.sin(t)
sc = reset(); obs = obstacles(plaid=False, frot=30.0)
D = np.load(f"{OUT}/tmp/p1.npz"); 
me = bpy.data.meshes.new("oreiller"); me.from_pydata([B(*p) for p in zip(X, Y, Z)], [], F); me.update()
ob = bpy.data.objects.new("oreiller", me); sc.collection.objects.link(ob)
m = ob.modifiers.new("Cloth", "CLOTH"); s = m.settings
s.quality = 8; s.mass = A["masse"]; s.tension_stiffness = s.compression_stiffness = A["tension"]; s.shear_stiffness = 8; s.bending_model = "ANGULAR"; s.bending_stiffness = A["flex"]
s.tension_damping = s.compression_damping = 10; s.shear_damping = 5; s.air_damping = 3; s.use_pressure = True; s.uniform_pressure_force = A["pression"]; s.shrink_min = 1 - A["relache"]
c = m.collision_settings; c.collision_quality = 4; c.distance_min = 0.004; c.friction = 30; c.use_self_collision = False
n = A["images"]; m.point_cache.frame_end = n; sc.frame_end = n; t0 = time.time()
def releve():
    a = coords(ob); return np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1)
av = None
for f in range(1, n + 1):
    sc.frame_set(f)
    if f % 15 == 0:
        P = releve(); print(f, P.min(0).round(3), P.max(0).round(3), "bouge mm", None if av is None else round(float(np.abs(P - av).max() * 1000), 1), round(time.time() - t0), "s", flush=True); av = P
P = releve(); assert np.isfinite(P).all()
np.savez(f"{OUT}/tmp/{A['sortie']}.npz", X=P, F=np.array(F), UV=np.array(UV))
