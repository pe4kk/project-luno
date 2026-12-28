"""Couette du lit fait, tour 6 : dessinée (pas simulée), en coordonnées de la chambre.

Nappe (face du dessous) posée sur le matelas, roulée sur le bord côté chambre et sur le pied de lit, retombées qui
s'évasent et ondulent, coin du pied qui pend en pointe ; enveloppe épaisse (3,5 cm de gonflant, garnissage qui ondule
de quelques mm), rabat de 25 cm (double épaisseur, bord libre ondulé), plis doux le long du rabat et du bord côté
mur, bords arrondis. UV en mètres. Export glTF (matériau « couette »)."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import *

ARGS = dict(
    XW=2.628, ZH=2.965, y0=0.5625, xe=1.77, ze=1.572, Rs=0.085, Rf=0.040, Rw=0.05, xwe=2.575,
    hem_s=0.285, hem_f=0.30, flare_s=10.0, flare_f=8.0, e0=0.036, er=0.033, rabat=0.25, marche=0.040,
    garn=0.0019, larges=0.003, moyens=0.002, en=0.04, vagues=0.013, flutes=0.016, pointe=0.07, nez=0.05, creux=1.0, plis=1.0, graine=11,
    fin=0.011, gros=0.019, bas=3, sortie="couette6", apercu=1, vues="objet_lit,objet_oreiller,yeux_lit,proche_rabat", oreiller="",
)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=")
    ARGS[k] = type(ARGS[k])(v)
A = ARGS
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(A["graine"])

# ——— Étendue de la nappe (coordonnées de tissu, en mètres) ———
# s : en travers, 0 au bord côté mur ; t : en long, 0 au pli du rabat (tête).
y0 = A["y0"]
def long_retombee(R, hem, y_haut):
    return R * math.pi / 2 + (y_haut - R - hem)
W_top = A["XW"] - A["xe"]
W = W_top + long_retombee(A["Rs"], A["hem_s"], y0)
L_top = A["ZH"] - A["ze"]
Lg = L_top + long_retombee(A["Rf"], A["hem_f"], y0)
print(f"nappe {W:.3f} x {Lg:.3f} m")

def pas_variable(longueur, zones, fin, gros):
    """Abscisses de 0 à longueur : pas `fin` dans les zones [(a, b)], `gros` ailleurs, transitions douces."""
    xs = [0.0]
    while xs[-1] < longueur - 1e-9:
        x = xs[-1]
        dmin = min([0 if a <= x <= b else min(abs(x - a), abs(x - b)) for a, b in zones] + [1e9])
        k = np.clip(dmin / 0.06, 0, 1)
        xs.append(min(longueur, x + fin + (gros - fin) * k))
    xs = np.array(xs)
    if longueur - xs[-2] < 0.4 * fin:
        xs = np.delete(xs, -2)
    return xs

su = pas_variable(W, [(0, 0.24), (W_top - 0.02, W)], A["fin"], A["gros"])       # bord mur, roulé et retombée
tv = pas_variable(Lg, [(0, A["rabat"] + 0.12), (L_top - 0.03, Lg)], A["fin"], A["gros"])
ms, ns = len(su), len(tv)
S, T = np.meshgrid(su, tv)          # (ns, ms)
print("grille", ns, "x", ms)

# ——— Bruits lisses ———
def bruit(lam, n=8, S_=None, T_=None):
    S_ = S if S_ is None else S_
    T_ = T if T_ is None else T_
    h = np.zeros(S_.shape)
    for _ in range(n):
        ang = rng.uniform(0, np.pi); ph = rng.uniform(0, 2 * np.pi); l = lam * rng.uniform(0.75, 1.3)
        h += np.cos(2 * np.pi * (math.cos(ang) * S_ + math.sin(ang) * T_) / l + ph)
    return h / math.sqrt(n / 2)

def lisse(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)

# ——— Face du dessous : drapé ———
xf = A["XW"] - S                      # position à plat
zf = A["ZH"] - T
ox = np.minimum(0.0, xf - A["xe"])
oz = np.minimum(0.0, zf - A["ze"])
d = np.hypot(ox, oz)
ux = np.where(d > 1e-9, ox / np.maximum(d, 1e-9), 0.0)
uz = np.where(d > 1e-9, oz / np.maximum(d, 1e-9), 0.0)
cos2 = ux * ux                        # 1 côté chambre, 0 au pied
R = A["Rs"] * cos2 + A["Rf"] * (1 - cos2)
flare = np.radians(A["flare_s"] * cos2 + A["flare_f"] * (1 - cos2))
arc = R * np.pi / 2
phi = np.minimum(d, arc) / R
hz = R * np.sin(phi)
yy = y0 - R + R * np.cos(phi)
dp = np.maximum(0.0, d - arc)         # longueur sous le roulé
# retombée qui s'évase : l'angle avec la verticale croît de 0 à `flare` sur 20 cm
xx_ = np.clip(dp / 0.20, 0, 1)
# intégrale de sin(beta(x)) avec beta = flare * lisse(x / 0.2) : approximée par une somme
nb = 24
lat = np.zeros_like(dp); dwn = np.zeros_like(dp)
for k in range(nb):
    x0 = dp * (k + 0.5) / nb
    b = flare * lisse(x0 / 0.20)
    lat += np.sin(b) * dp / nb
    dwn += np.cos(b) * dp / nb
hz = hz + lat
yy = yy - dwn
# le coin du pied pend en pointe vers la diagonale (le surplus de tissu s'y range)
coin = (ox < 0) & (oz < 0)
th = np.arctan2(-oz, -ox)             # 0 côté chambre, pi/2 au pied
w_coin = np.where(coin, np.sin(2 * th) ** 2, 0.0)
prof = lisse(dp / 0.25)
diag = A["pointe"] * w_coin * prof
# cannelures dans le coin (le tissu en trop forme des plis verticaux)
flute = np.where(coin, A["flutes"] * np.cos(th * 9.0 + 0.7) * np.sin(2 * th) ** 0.7 * prof, 0.0)
X = np.maximum(xf, A["xe"]) + ux * hz - diag / math.sqrt(2)
Z = np.maximum(zf, A["ze"]) + uz * hz - diag / math.sqrt(2)
Y = yy
# côté mur : la nappe passe sur le bord arrondi du matelas et plonge un peu vers le mur
ow = np.maximum(0.0, X - A["xwe"])
pw = np.minimum(ow / A["Rw"], np.pi / 2 * 0.85)
X = np.where(ow > 0, A["xwe"] + A["Rw"] * np.sin(pw) + np.maximum(0, ow - A["Rw"] * pw) * 0.3, X)
Y = np.where(ow > 0, Y - A["Rw"] * (1 - np.cos(pw)) - np.maximum(0, ow - A["Rw"] * pw) * 0.9, Y)
P = np.stack([X, Y, Z], -1)

def normales(P):
    du = np.gradient(P, axis=1)
    dv = np.gradient(P, axis=0)
    n = np.cross(dv, du)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    if n[ns // 2, ms // 2, 1] < 0:
        n = -n
    return n

N0 = normales(P)
# ondulations des retombées (rideau) : déplacement horizontal le long de la normale, croît vers le bas
le_long = np.where(cos2 > 0.5, T, S)                  # abscisse le long du bord
amp = lisse(dp / 0.22) ** 1.3
ond = (np.cos(2 * np.pi * le_long / 0.31 + 1.1 + 0.6 * bruit(0.6, 3)) + 0.45 * np.cos(2 * np.pi * le_long / 0.165 + 2.3)) / 1.3
ond = ond * (1 - w_coin) + flute / max(A["vagues"], 1e-6) * w_coin ** 0.5
P = P + N0 * (A["vagues"] * amp * ond)[..., None]
# l'ourlet n'est pas une ligne droite : il remonte un peu là où la retombée gonfle vers dehors
P[..., 1] += 0.010 * amp * np.clip(ond, 0, None) ** 2
N = normales(P)
for _ in range(4):
    Np = np.pad(N, ((1, 1), (1, 1), (0, 0)), mode="edge")
    N = (4 * N + Np[:-2, 1:-1] + Np[2:, 1:-1] + Np[1:-1, :-2] + Np[1:-1, 2:]) / 8
    N /= np.linalg.norm(N, axis=2, keepdims=True)

# ——— Épaisseur ———
dist_bord = np.minimum.reduce([S, W - S, T, Lg - T])
centre = lisse(np.minimum(np.minimum(S, W_top - S), np.minimum(T, L_top - T)) / 0.30)
e = A["e0"] * (1 + A["en"] * np.clip(bruit(0.14, 10), -1.6, 1.6) / 1.6 * (0.5 + 0.5 * centre))
e *= 0.86 + 0.14 * lisse(dist_bord / 0.07)            # le garnissage manque un peu dans la couture
# rabat : bord libre ondulé, marche arrondie, sillon au pied de la marche
r_s = A["rabat"] + 0.010 * np.sin(2 * np.pi * S / 0.47 + 0.6) + 0.006 * np.sin(2 * np.pi * S / 0.19 + 2.0)
tt = (r_s - T) / A["marche"] + 0.5
marche = lisse(tt)
nez = A["nez"] * np.exp(-((T - (r_s - 0.55 * A["marche"])) / (0.42 * A["marche"])) ** 2)
er = A["er"] * (1 + 0.06 * bruit(0.2, 4))
e_tot = e + er * (marche + nez * marche)
sillon = -0.004 * np.exp(-((T - (r_s + 0.55 * A["marche"])) / 0.008) ** 2)

# ——— Relief du dessus ———
h = np.zeros(S.shape)
h += A["garn"] * np.clip(bruit(0.13, 12), -1.8, 1.8) / 1.8 * (0.55 + 0.45 * centre)     # garnissage
h += A["larges"] * bruit(0.40, 6) / 1.4
h += A["moyens"] * bruit(0.22, 6) / 1.4
h += sillon
# plis doux : (s0, t0) départ sur un bord, direction (ds, dt), longueur, profondeur, largeur
plis = [
    # depuis le pli du rabat (tête), vers le pied, à travers le rabat
    (0.16, 0.0, 0.10, 1.0, 0.17, 0.010, 0.016),
    (0.37, 0.0, -0.18, 1.0, 0.13, 0.009, 0.014),
    (0.58, 0.0, 0.05, 1.0, 0.19, 0.011, 0.018),
    (0.76, 0.0, -0.12, 1.0, 0.11, 0.008, 0.013),
    # depuis le bord libre du rabat, sur le corps de la couette
    (0.27, A["rabat"], 0.22, 1.0, 0.13, 0.007, 0.015),
    (0.66, A["rabat"], -0.15, 1.0, 0.10, 0.006, 0.013),
    # depuis le bord côté mur, vers la chambre
    (0.0, 0.47, 1.0, 0.16, 0.18, 0.010, 0.017),
    (0.0, 0.83, 1.0, -0.10, 0.13, 0.008, 0.014),
    (0.0, 1.18, 1.0, 0.22, 0.20, 0.010, 0.016),
]
for s0, t0, ds, dt, Lp, prof_, larg in plis:
    n_ = math.hypot(ds, dt); ds, dt = ds / n_, dt / n_
    courbe = rng.uniform(-0.6, 0.6)
    l = (S - s0) * ds + (T - t0) * dt
    q = -(S - s0) * dt + (T - t0) * ds
    q = q - courbe * (l / Lp) ** 2 * 0.04
    le = np.clip(l / Lp, 0, 1)
    long_ = np.where((l > -0.02) & (l < Lp), lisse((l + 0.02) / 0.04) * (1 - le) ** 1.4, 0.0)
    larg_l = larg * (1 - 0.35 * le)
    trav = -np.exp(-(q / larg_l) ** 2) + 0.32 * np.exp(-((np.abs(q) - 1.9 * larg_l) / larg_l) ** 2)
    h += A["plis"] * prof_ * long_ * trav
# creux longs et doux sur le corps (la main a lissé la couette) : fuseaux sans arête
for s0, t0, ds, dt, Lp, prof_, larg in [(0.12, 0.55, 0.55, 1.0, 0.55, 0.0045, 0.035), (0.30, 1.05, -0.35, 1.0, 0.45, 0.0035, 0.03),
                                         (0.62, 0.42, 0.25, 1.0, 0.50, 0.0040, 0.032)]:
    n_ = math.hypot(ds, dt); ds, dt = ds / n_, dt / n_
    l = (S - s0) * ds + (T - t0) * dt
    q = -(S - s0) * dt + (T - t0) * ds
    le = np.clip(l / Lp, 0, 1)
    long_ = np.where((l > 0) & (l < Lp), np.sin(np.pi * le) ** 1.5, 0.0)
    h += A["creux"] * prof_ * long_ * (-np.exp(-(q / larg) ** 2) + 0.3 * np.exp(-((np.abs(q) - 1.8 * larg) / larg) ** 2))
# le relief s'éteint dans les bords arrondis et ne touche pas la face du dessous
haut = P + N * (e_tot + h * lisse(dist_bord / 0.025))[..., None]
dessous = P.copy()
# un pli creusé ne descend jamais sous 55 % de l'épaisseur
ep = np.einsum("ijk,ijk->ij", haut - dessous, N)
trop = ep < 0.55 * e
haut[trop] = dessous[trop] + N[trop] * (0.55 * e[trop])[..., None]

# ——— Maillage ———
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
F, U = [], []
for j in range(ns - 1):
    for i in range(ms - 1):
        q = [idx_h[j, i], idx_h[j, i + 1], idx_h[j + 1, i + 1], idx_h[j + 1, i]]
        F.append(q); U.append([(S.flat[x], T.flat[x]) for x in q])
base = ns * ms
D = dessous[np.ix_(jb, ib)]
nb_, mb_ = D.shape[:2]
idx_b = base + np.arange(nb_ * mb_).reshape(nb_, mb_)
V.append(D.reshape(-1, 3))
Sb, Tb = S[np.ix_(jb, ib)], T[np.ix_(jb, ib)]
for j in range(nb_ - 1):
    for i in range(mb_ - 1):
        q = [idx_b[j, i], idx_b[j + 1, i], idx_b[j + 1, i + 1], idx_b[j, i + 1]]
        F.append(q); U.append([(Sb.flat[x - base] + 2.0, Tb.flat[x - base]) for x in q])
base += nb_ * mb_
# contour fin (dans le sens j=0, i croissant ; puis i=max ; j=max à rebours ; i=0 à rebours)
tour = [(0, i) for i in range(ms - 1)] + [(j, ms - 1) for j in range(ns - 1)] + \
       [(ns - 1, i) for i in range(ms - 1, 0, -1)] + [(j, 0) for j in range(ns - 1, 0, -1)]
tour_b = [(0, i) for i in range(mb_ - 1)] + [(j, mb_ - 1) for j in range(nb_ - 1)] + \
         [(nb_ - 1, i) for i in range(mb_ - 1, 0, -1)] + [(j, 0) for j in range(nb_ - 1, 0, -1)]
# position de chaque point du contour du dessous dans le contour fin (pour la fermeture en fermeture éclair)
pos_b = []
for (j, i) in tour_b:
    jj, ii = jb[j], ib[i]
    pos_b.append(tour.index((jj, ii)))
nt = len(tour)
Ct = np.array([P[j, i] for j, i in tour])
Ht = np.array([haut[j, i] for j, i in tour])
Nt = np.array([N[j, i] for j, i in tour])
tang = np.roll(Ct, -1, 0) - np.roll(Ct, 1, 0)
o = np.cross(tang, Nt)
o /= np.linalg.norm(o, axis=1, keepdims=True)
if np.mean(np.sum(o * (Ct - P[ns // 2, ms // 2]), 1)) < 0:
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
    V.append(pts)
    base += nt
vth = [math.pi / 2] + angles
rr = 0.02
for L0, L1, t0_, t1_ in zip(lignes[:-1], lignes[1:], vth[:-1], vth[1:]):
    for kk in range(nt):
        k2 = (kk + 1) % nt
        uk2 = long_c[k2] if k2 else long_c[-1] + np.linalg.norm(Ct[0] - Ct[-1])
        F.append([L0[kk], L0[k2], L1[k2], L1[kk]])
        U.append([(long_c[kk], rr * t0_), (uk2, rr * t0_), (uk2, rr * t1_), (long_c[kk], rr * t1_)])
# dernier anneau -> contour du dessous (fermeture éclair)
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
            F.append([Ld[k0], Ld[k1], cb[m]]); U.append([(u0, ta), (u1, ta), (long_c[pos_b[m]], tb_)])
        else:
            F.append([Ld[k0], Ld[k1], cb[(m + 1) % nbt], cb[m]])
            U.append([(u0, ta), (u1, ta), (long_c[pos_b[(m + 1) % nbt]], tb_), (long_c[pos_b[m]], tb_)])
Vt = np.concatenate(V)
# contre le mur : la couette s'écrase en douceur (x <= 2,6465)
xm, kc = 2.6465, 0.004
Vt[:, 0] = xm - kc * np.logaddexp(0, (xm - Vt[:, 0]) / kc)
Vb = np.array([B(*p) for p in Vt])
reset()
couleur_materiau("couette", "#3b4052", 0.92)
ob = objet_final("couette", [(Vb, F, U, 0)], ["couette"])
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(ob.data); bm.free()
ob.data.update()
print("triangles couette :", triangles(ob), "sommets", len(ob.data.vertices))
C_ = np.array([CH(v.co) for v in ob.data.vertices])
print("boîte chambre min", C_.min(0).round(3), "max", C_.max(0).round(3))

# ——— Contrôle : rien dans le lit, les murs, le sol ———
from mathutils.bvhtree import BVHTree
from mathutils import Vector
obs = obstacles(plaid=False)
dg = bpy.context.evaluated_depsgraph_get()
arbres = {k_: BVHTree.FromObject(o_, dg) for k_, o_ in obs.items()}
Vw = [v.co.copy() for v in ob.data.vertices]
def dedans(arbre, v):
    o_ = Vector(v); nh = 0
    for _ in range(10):
        rr_ = arbre.ray_cast(o_, Vector((0, 0, 1)))
        if rr_[0] is None:
            break
        nh += 1; o_ = rr_[0] + Vector((0, 0, 1e-5))
    return nh % 2 == 1
for passe in range(3):
    leve = 0
    for k_, arbre in arbres.items():
        n_in = 0
        for i, v in enumerate(Vw):
            if dedans(arbre, v):
                n_in += 1
                loc, nrm, _, _ = arbre.find_nearest(v)
                Vw[i] = loc + nrm.normalized() * 0.0015; leve += 1
        if passe == 0 or n_in:
            print("passe", passe, k_, "sommets dedans", n_in)
    if leve == 0:
        break
    for i, v in enumerate(ob.data.vertices):
        v.co = Vw[i]
    ob.data.update()
for o_ in obs.values():
    bpy.data.objects.remove(o_)
exporter([ob], f"{OUT}/out/{A['sortie']}_brut.glb")
if not A["apercu"]:
    sys.exit(0)
import rendu
obs = obstacles(plaid=False)
if A["oreiller"]:
    bpy.ops.import_scene.gltf(filepath=A["oreiller"])
rendu.preparer([])
ob.data.materials[0] = rendu.materiau("couette_r", rendu.srgb("#30364a"), 0.92, 0.15)
for o_ in bpy.data.objects:
    if o_.type == "MESH" and o_.name.startswith("oreiller"):
        for i, m in enumerate(o_.data.materials):
            o_.data.materials[i] = rendu.materiau("taie_r", rendu.srgb("#30364a"), 0.92, 0.15)
for v in A["vues"].split(","):
    rendu.rendre(f"{OUT}/apercus/{A['sortie']}_{v}.png", v, 960, 540)
print("fini")
