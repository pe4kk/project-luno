"""Couette (tour 17) : npz de plis17.py -> maillage fermé, décimé, ombre des plis cuite dans une texture, glb.
Usage : python3 maille17.py -- npz=p1 sortie=c17 ratio=0.17"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import *
A = dict(npz="p1", sortie="c17", ratio=0.17, bas=8, cuire=1, taille=1024, ech=64, oreiller="")
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("="); A[k] = type(A[k])(v)
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = np.load(f"{OUT}/tmp/{A['npz']}.npz")
haut, P, S, T, d = D["H"], D["P"], D["S"], D["T"], D["d"]; Lg, Wm = float(D["Lg"]), float(D["Wm"])
ns, ms = S.shape
N = haut - P; N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
champ = np.zeros(S.shape); dessous = P
# ——— Maillage (grille du dessus fine, dessous lâche, couture ronde entre les deux) ———
k = A["bas"]
def sous_indices(n, k):
    ix = list(range(0, n, k))
    if ix[-1] != n - 1:
        if n - 1 - ix[-1] < k / 2 and len(ix) > 1:
            ix[-1] = n - 1
        else:
            ix.append(n - 1)
    return ix
jb, ib = sous_indices(ns, k), sous_indices(ms, k)
idx_h = np.arange(ns * ms).reshape(ns, ms)
V = [haut.reshape(-1, 3)]
CH_ = [champ.reshape(-1)]
F, U = [], []
for j in range(ns - 1):
    for i in range(ms - 1):
        q = [idx_h[j, i], idx_h[j, i + 1], idx_h[j + 1, i + 1], idx_h[j + 1, i]]
        F.append(q); U.append([(S.flat[x], T.flat[x]) for x in q])
base = ns * ms
Dd = dessous[np.ix_(jb, ib)]
nb_, mb_ = Dd.shape[:2]
idx_b = base + np.arange(nb_ * mb_).reshape(nb_, mb_)
V.append(Dd.reshape(-1, 3)); CH_.append(np.zeros(nb_ * mb_))
Sb, Tb = S[np.ix_(jb, ib)], T[np.ix_(jb, ib)]
for j in range(nb_ - 1):
    for i in range(mb_ - 1):
        q = [idx_b[j, i], idx_b[j + 1, i], idx_b[j + 1, i + 1], idx_b[j, i + 1]]
        F.append(q); U.append([(Sb.flat[x - base] + 0.0, Tb.flat[x - base]) for x in q])
base += nb_ * mb_
tour = [(0, i) for i in range(ms - 1)] + [(j, ms - 1) for j in range(ns - 1)] + \
       [(ns - 1, i) for i in range(ms - 1, 0, -1)] + [(j, 0) for j in range(ns - 1, 0, -1)]
tour_b = [(0, i) for i in range(mb_ - 1)] + [(j, mb_ - 1) for j in range(nb_ - 1)] + \
         [(nb_ - 1, i) for i in range(mb_ - 1, 0, -1)] + [(j, 0) for j in range(nb_ - 1, 0, -1)]
pos_tour = {c: n for n, c in enumerate(tour)}
pos_b = [pos_tour[(jb[j], ib[i])] for (j, i) in tour_b]
nt = len(tour)
uvt = [(S[j, i], T[j, i]) for j, i in tour]
Ct = np.array([P[j, i] for j, i in tour])
Ht = np.array([haut[j, i] for j, i in tour])
Nt = np.array([N[j, i] for j, i in tour])
tang = np.roll(Ct, -1, 0) - np.roll(Ct, 1, 0)
o = np.cross(tang, Nt)
o /= np.linalg.norm(o, axis=1, keepdims=True)
if np.mean(np.sum(o * (Ct - P[ns // 2, ms // 4]), 1)) < 0:
    o = -o
et = np.einsum("ij,ij->i", Ht - Ct, Nt)
centre_b = Ct + Nt * (et / 2)[:, None]
r = et / 2
angles = [math.radians(a) for a in (62, 32, 0, -32, -62)]
long_c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Ct, axis=0), axis=1))])
lignes = [[idx_h[j, i] for j, i in tour]]
for a in angles:
    pts = centre_b + r[:, None] * (math.sin(a) * Nt + math.cos(a) * o * 1.08)
    lignes.append(list(range(base, base + nt)))
    V.append(pts); CH_.append(np.zeros(nt))
    base += nt
vth = [math.pi / 2] + angles
rr = 0.02
for L0, L1, t0_, t1_ in zip(lignes[:-1], lignes[1:], vth[:-1], vth[1:]):
    for kk in range(nt):
        k2 = (kk + 1) % nt
        uk2 = long_c[k2] if k2 else long_c[-1] + np.linalg.norm(Ct[0] - Ct[-1])
        F.append([L0[kk], L0[k2], L1[k2], L1[kk]])
        U.append([uvt[kk], uvt[k2], uvt[k2], uvt[kk]])
Ld = lignes[-1]
cb = [idx_b[j, i] for j, i in tour_b]
nbt = len(cb)
ta, tb_ = rr * angles[-1], rr * (-math.pi / 2)
for m in range(nbt):
    a0, a1 = pos_b[m], pos_b[(m + 1) % nbt]
    if a1 <= a0:
        a1 += nt
    for kk in range(a0, a1):
        k0, k1 = kk % nt, (kk + 1) % nt
        u0, u1 = long_c[k0], (long_c[k1] if k1 else long_c[-1])
        if kk < a1 - 1:
            F.append([Ld[k0], Ld[k1], cb[m]]); U.append([uvt[k0], uvt[k1], uvt[pos_b[m]]])
        else:
            F.append([Ld[k0], Ld[k1], cb[(m + 1) % nbt], cb[m]])
            U.append([uvt[k0], uvt[k1], uvt[pos_b[(m + 1) % nbt]], uvt[pos_b[m]]])
Vt = np.concatenate(V)
champ_v = np.concatenate(CH_)
xm, kc = 2.4305, 0.004
Vt[:, 0] = xm - kc * np.logaddexp(0, (xm - Vt[:, 0]) / kc)
Vb = np.array([B(*p) for p in Vt])

reset()
couleur_materiau("couette", "#3b4052", 0.92)
ob = objet_final("couette", [(Vb, F, U, 0)], ["couette"])
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(ob.data); bm.free(); ob.data.update()
print("avant décimation", triangles(ob))
mo = ob.modifiers.new("dec", "DECIMATE"); mo.decimate_type = "COLLAPSE"; mo.ratio = A["ratio"]; mo.use_collapse_triangulate = True
bpy.context.view_layer.objects.active = ob
bpy.ops.object.modifier_apply(modifier="dec")
C_ = np.array([CH(v.co) for v in ob.data.vertices])
print("triangles", triangles(ob), "sommets", len(ob.data.vertices), "boîte", C_.min(0).round(3), C_.max(0).round(3))
from mathutils.bvhtree import BVHTree
from mathutils import Vector
obs = obstacles(plaid=False); dg = bpy.context.evaluated_depsgraph_get()
for passe in range(2):
    for k_, o_ in obs.items():
        arbre = BVHTree.FromObject(o_, dg); n_in = 0; pmax = 0
        for v in ob.data.vertices:
            p = v.co.copy(); nh = 0
            for _ in range(8):
                r_ = arbre.ray_cast(p, Vector((0.013, 0.021, 1)).normalized())
                if r_[0] is None: break
                nh += 1; p = r_[0] + Vector((0, 0, 1e-5))
            if nh % 2:
                loc, nrm, _, dist = arbre.find_nearest(v.co); pmax = max(pmax, dist); n_in += 1; v.co = (loc + nrm.normalized() * 0.0012) if dist < 0.03 else v.co
        if n_in: print("passe", passe, "dedans", k_, n_in, "max %.1f mm" % (pmax * 1000))
ob.data.update()
exporter([ob], f"{OUT}/out/{A['sortie']}_brut.glb")
if A["cuire"]:
    import cuisson17
    cuisson17.cuire_nappe(haut, S / Wm, T / Lg, f"{OUT}/tmp/{A['sortie']}", A["taille"], A["ech"], (Vb, F), A["oreiller"], OUT)
