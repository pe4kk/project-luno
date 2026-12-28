"""Oreiller rangé, tour 6 : oreiller en plumes dans sa taie, posé à plat contre la tête de lit, un peu enfoncé.

Bombé au centre (15 cm au-dessus du drap), aminci vers la couture, côtés rentrés et coins pincés en oreilles,
dessous aplati sur le matelas, plis de la taie qui partent des coins et petites fronces le long de la couture,
passepoil sur la couture, et à l'ouverture (côté chambre) le bout de la taie qui dépasse à plat avec son ourlet.
Matériau « taie », UV en mètres, coordonnées de la chambre."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import *

ARGS = dict(W=0.615, D=0.378, cx=2.168, zmax=3.399, ymat=0.5605, sink=0.004, Ht=0.108, Hb=0.075, q=0.72, m=1.85,
            ds=0.012, dl=0.019, seam0=0.011, seam1=0.024, nu=84, nv=56, plis=1.0, passe=0.0026, lip=0.034,
            graine=5, sortie="oreiller6", apercu=1, vues="objet_oreiller,proche_rabat", couette="")
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=")
    ARGS[k] = type(ARGS[k])(v)
A = ARGS
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(A["graine"])
nu, nv = A["nu"], A["nv"]

def lisse(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)

def pas_bords(n, p=0.8):
    s = np.linspace(-1, 1, n + 1)
    return np.sign(s) * np.abs(np.sin(s * np.pi / 2)) ** p
U, V = np.meshgrid(pas_bords(nu), pas_bords(nv))     # u : en travers du lit (x), v : +1 contre la tête de lit
cz = A["zmax"] - A["D"] / 2
W2, D2 = A["W"] / 2, A["D"] / 2
X = A["cx"] + U * W2 - A["ds"] * U * (1 - V * V)
Z = cz + V * D2 - A["dl"] * V * (1 - U * U)
# couture : basse aux oreilles, un peu relevée au milieu des côtés (le ventre du dessous l'écarte du drap)
ys = A["ymat"] + A["seam0"] + A["seam1"] * (1 - U * U * V * V)
# bombé décentré (plus de plumes d'un côté), qui s'aminci vers la couture ; coins pincés (produit nul)
Uc, Vc = U - 0.07 * (1 - U * U), V + 0.05 * (1 - V * V)
g = ((1 - np.abs(Uc) ** A["m"]) * (1 - np.abs(Vc) ** A["m"])).clip(0) ** A["q"]
# plumes : bosses de 10 à 15 cm, quelques mm
def bruit(lam, n=6):
    h = np.zeros(U.shape)
    for _ in range(n):
        ang = rng.uniform(0, np.pi); ph = rng.uniform(0, 2 * np.pi); l = lam * rng.uniform(0.8, 1.25)
        h += np.cos(2 * np.pi * (math.cos(ang) * (X - A["cx"]) + math.sin(ang) * (Z - cz)) / l + ph)
    return h / math.sqrt(n / 2)
plumes = np.clip(bruit(0.13, 8), -1.8, 1.8) / 1.8
# dos contre la tête de lit : le dôme y est un peu aplati
dos = lisse((V - 0.55) / 0.45)
Ht = A["Ht"] * (1 - 0.10 * dos)
yt = ys + Ht * g * (1 + 0.05 * plumes)
yb = np.maximum(A["ymat"] - A["sink"], ys - A["Hb"] * g * (1 + 0.03 * plumes))
# ——— plis de la taie ———
h = np.zeros(U.shape)
hb = np.zeros(U.shape)
Xl, Zl = X - A["cx"], Z - cz
coins = [(-1, -1), (1, -1), (-1, 1), (1, 1)]
for su, sv in coins:
    px, pz = su * W2, sv * D2
    dx, dz = Xl - px, Zl - pz
    r = np.hypot(dx, dz)
    th = np.arctan2(-sv * dz, -su * dx)           # 0 le long du côté u, pi/2 le long du côté v ; diagonale pi/4
    n_plis = rng.integers(2, 4)
    for k in range(n_plis):
        a0 = math.pi / 4 + rng.uniform(-0.45, 0.45)
        L = rng.uniform(0.06, 0.12)
        larg = rng.uniform(0.006, 0.010)
        amp = rng.uniform(0.0026, 0.0045) * (1 if k % 2 == 0 else -0.8)
        q_ = r * np.sin(th - a0)
        le = np.clip(r / L, 0, 1)
        f = np.exp(-(q_ / (larg * (0.5 + 0.8 * le))) ** 2) * (1 - le) ** 1.3 * lisse(r / 0.012) * (np.cos(th - a0) > 0)
        h += amp * f
        hb += 0.6 * amp * f
# fronces le long de la couture des grands côtés (devant surtout)
for sv, nfr in ((-1, 6), (1, 3)):
    xs_ = np.sort(rng.uniform(-W2 + 0.07, W2 - 0.07, nfr))
    for x0 in xs_:
        L = rng.uniform(0.03, 0.06)
        dist = (sv * D2 - Zl) * sv                 # distance à la couture, vers l'intérieur
        f = np.exp(-((Xl - x0 - 0.15 * dist * rng.uniform(-1, 1)) / 0.007) ** 2) * np.clip(1 - dist / L, 0, 1) ** 1.5 * (dist > 0)
        h += rng.uniform(0.0012, 0.0022) * f
# le relief s'éteint sur la couture
bord = lisse(np.minimum.reduce([1 - np.abs(U), 1 - np.abs(V)]) / 0.04)
yt = yt + A["plis"] * h * bord
yb = np.maximum(A["ymat"] - A["sink"], yb - A["plis"] * hb * bord)
haut = np.stack([X, yt, Z], -1)
bas = np.stack([X, yb, Z], -1)
bas[0, :] = haut[0, :]; bas[-1, :] = haut[-1, :]; bas[:, 0] = haut[:, 0]; bas[:, -1] = haut[:, -1]
# ——— maillage : dessus, dessous (le tour est partagé) ———
idh = np.arange((nv + 1) * (nu + 1)).reshape(nv + 1, nu + 1)
Vv = list(haut.reshape(-1, 3))
idb = np.full((nv + 1, nu + 1), -1)
for j in range(nv + 1):
    for i in range(nu + 1):
        if i in (0, nu) or j in (0, nv):
            idb[j, i] = idh[j, i]
        else:
            idb[j, i] = len(Vv); Vv.append(bas[j, i])
Vv = np.array(Vv)
F, Uv = [], []
for j in range(nv):
    for i in range(nu):
        q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
        F.append([idh[p] for p in q]); Uv.append([(haut[p][0], haut[p][2]) for p in q])
        F.append([idb[p] for p in q[::-1]]); Uv.append([(bas[p][0] + 1.0, bas[p][2]) for p in q[::-1]])
morceaux = [(np.array([B(*p) for p in Vv]), F, Uv, 0)]
# passepoil sur la couture
tour = [idh[0, i] for i in range(nu)] + [idh[j, nu] for j in range(nv)] + [idh[nv, i] for i in range(nu, 0, -1)] + [idh[j, 0] for j in range(nv, 0, -1)]
couture = lisser_ligne(Vv[tour], 1, ferme=True)
cb = np.array([B(*p) for p in couture])
pv2, pf2, pu2 = tube(cb, A["passe"], 6, ferme=True)
morceaux.append((pv2, pf2, pu2, 0))
# ——— le bout de la taie qui dépasse à l'ouverture (côté chambre, u = -1) : deux épaisseurs de tissu à plat ———
if A["lip"] > 0:
    jj = np.arange(nv + 1)
    bordP = haut[jj, 0]                                # la couture côté chambre, de v=-1 à v=+1
    n_l, n_w = nv, 8
    pts = np.zeros((n_w + 1, n_l + 1, 3))
    for a in range(n_w + 1):
        f = a / n_w
        for b in range(n_l + 1):
            p = bordP[b].copy()
            vb = V[b, 0]
            larg = A["lip"] * (1 - 0.55 * vb ** 6) * (1 + 0.12 * math.sin(vb * 5.0 + 0.8))
            p[0] -= larg * f
            # le tissu descend de la couture au drap, puis reste à plat, avec une ondulation douce
            p[1] = (A["ymat"] + 0.0025) + (p[1] - A["ymat"] - 0.0025) * (1 - lisse(f / 0.55)) + 0.0025 * math.sin(vb * 9 + 1.3) * f
            p[2] += 0.006 * vb * f
            pts[a, b] = p
    e_l = 0.0022
    nrm = np.array([0, 1.0, 0])
    top = pts + nrm * e_l / 2
    bot = pts - nrm * e_l / 2
    bot[..., 1] = np.maximum(bot[..., 1], A["ymat"] - A["sink"])
    vl = np.concatenate([top.reshape(-1, 3), bot.reshape(-1, 3)])
    off = (n_w + 1) * (n_l + 1)
    idl = np.arange(off).reshape(n_w + 1, n_l + 1)
    fl, ul = [], []
    for a in range(n_w):
        for b in range(n_l):
            q = [idl[a, b], idl[a, b + 1], idl[a + 1, b + 1], idl[a + 1, b]]
            fl.append(q); ul.append([(pts.reshape(-1, 3)[x][0], pts.reshape(-1, 3)[x][2]) for x in q])
            fl.append([x + off for x in q[::-1]]); ul.append([(pts.reshape(-1, 3)[x][0] + 1, pts.reshape(-1, 3)[x][2]) for x in q[::-1]])
    # bord libre (a = n_w) et petits côtés : fermés
    for b in range(n_l):
        q = [idl[n_w, b], idl[n_w, b + 1], idl[n_w, b + 1] + off, idl[n_w, b] + off]
        fl.append(q); ul.append([(0, 0), (0.01, 0), (0.01, 0.002), (0, 0.002)])
    for b in (0, n_l):
        for a in range(n_w):
            q = [idl[a, b], idl[a + 1, b], idl[a + 1, b] + off, idl[a, b] + off]
            fl.append(q); ul.append([(0, 0), (0.01, 0), (0.01, 0.002), (0, 0.002)])
    morceaux.append((np.array([B(*p) for p in vl]), fl, ul, 0))
    # piqûre de l'ourlet, à 1,8 cm du bord libre
    a_p = int(round(n_w * (1 - 0.018 / A["lip"])))
    lp = top[a_p, 2:-2].copy(); lp[:, 1] += 0.0004
    hv, hf, hu = tube(lisser_ligne(np.array([B(*p) for p in lp]), 1), 0.0009, 4)
    morceaux.append((hv, hf, hu, 0))
reset()
couleur_materiau("taie", "#3d4357", 0.92)
fin = objet_final("oreiller", morceaux, ["taie"])
bm = bmesh.new(); bm.from_mesh(fin.data)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(fin.data); bm.free()
print("triangles oreiller :", triangles(fin))
Cf = np.array([CH(v.co) for v in fin.data.vertices])
print("boîte chambre min", Cf.min(0).round(3), "max", Cf.max(0).round(3), "hauteur sur le drap", round(Cf[:, 1].max() - A["ymat"], 3))
exporter([fin], f"{OUT}/out/{A['sortie']}_brut.glb")
if A["apercu"]:
    import rendu
    obs = obstacles(plaid=False)
    if A["couette"]:
        bpy.ops.import_scene.gltf(filepath=A["couette"])
    rendu.preparer([])
    for o_ in bpy.data.objects:
        if o_.type == "MESH" and (o_.name.startswith("couette") or o_.name.startswith("oreiller")):
            for i, m in enumerate(o_.data.materials):
                o_.data.materials[i] = rendu.materiau("bleu_r", rendu.srgb("#30364a"), 0.92, 0.15)
    for v in A["vues"].split(","):
        rendu.rendre(f"{OUT}/apercus/{A['sortie']}_{v}.png", v, 960, 540)
print("fini")
