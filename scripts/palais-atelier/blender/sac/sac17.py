"""Sac à dos noir (pc_caisse), debout par terre devant le tréteau de gauche, vu de dos depuis la pièce : modèle
déjà à sa place (coordonnées de la chambre).

Corps : dalle aux arêtes arrondies dont la face est un rectangle de 30 x 41 cm (coins du bas de 4 cm, du haut de
8 cm, haut plat), soufflet tout autour ; dos rembourré bombé de 5 mm ; le sac est vide : plus mince en haut (6 cm)
qu'en bas (10 cm), haut penché vers le tréteau, plis mous (éventail sous la poignée, plis couchés au bas des
flancs, plis en travers du haut). Bretelles rembourrées couchées sur le dos, boucle de réglage, sangle qui
descend jusqu'au parquet : à droite (vue de la pièce) elle file sur 30 cm, à gauche elle est plus courte.
Poignée en sangle sur le dessus, fermeture éclair sur le soufflet, poche avant.
Ombre des plis et du contact (occlusion ambiante, Cycles) cuite en couleur de sommet sur chaque pièce.

Repère local du sac (comme chambre-bureau.ts) : x en travers, y en haut, z de l'avant (+) ; le dos est en z < 0.
Placement dans la chambre : rotation y de pi + 0,015 (three.js), puis translation (0,5 ; 0 ; 0,67).
UV en mètres divisés par deux (une unité UV = 2 m).
Usage : python3 sac.py -- sortie=/chemin/sac_brut.glb [samples=128] [distance=0.06] [apercu=1] [cuire=1]
"""
import sys, os, math
import numpy as np
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ICI = os.path.dirname(os.path.abspath(__file__))
A = dict(sortie=os.path.join(ICI, "out", "sac_brut.glb"), samples=128, distance=0.06, cuire=1, apercu=1, pas=0.005,
         k_ao=0.6, g_ao=1.0, plis=1.0)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=", 1)
    A[k] = type(A[k])(v)
print(A, flush=True)

# 4 cm à gauche du tréteau (pc_caisse : son pied avant se voit à droite du sac)
# tour 17 : bas du dos mesuré sur pc_caisse, de (0,484 ; 1,211) à (0,644 ; 0,956)
POS = np.array([0.572, 0.0, 1.0885])
ROT = -2.132


def vers_chambre(p):
    c, s = math.cos(ROT), math.sin(ROT)
    p = np.asarray(p, float)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    return np.stack([x * c + z * s + POS[0], y + POS[1], -x * s + z * c + POS[2]], axis=-1)


def B(P):
    """Chambre -> Blender (x, -z, y)."""
    P = np.asarray(P, float)
    return np.stack([P[..., 0], -P[..., 2], P[..., 1]], axis=-1)


def lisse(a, b, t):
    x = np.clip((np.asarray(t, float) - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


# ——— Dimensions ———
W = 0.150          # demi-largeur de la face
H = 0.455          # hauteur
RB = 0.026         # rayon des coins du bas (face)
RT = 0.045         # rayon des coins du haut
T0 = 0.050         # demi-épaisseur de base (avant déformation)
R = 0.026          # arrondi des arêtes entre faces et soufflet


# (tour 17) le dos est un trapèze plat (30 cm en bas, 21 cm en haut) couché en arrière de 21 degrés ; derrière lui le
# corps, plein, déborde de chaque côté, le plus large à mi-hauteur, et ses épaules tombent en rond.
YK = np.array([0.0, 0.05, 0.12, 0.20, 0.27, 0.33, 0.38, 0.42, 0.455])
HB = np.array([0.150, 0.150, 0.145, 0.135, 0.124, 0.113, 0.104, 0.097, 0.092])    # demi-largeur du dos
HM = np.array([0.150, 0.158, 0.167, 0.177, 0.180, 0.166, 0.138, 0.112, 0.095])    # demi-largeur du corps
ZB = np.array([0.0, 0.018, 0.046, 0.079, 0.108, 0.133, 0.153, 0.168, 0.180])      # plan du dos
EPK = np.array([0.165, 0.176, 0.182, 0.174, 0.158, 0.136, 0.110, 0.082, 0.052])   # épaisseur


def _c(tab, y):
    """Interpolation douce (Catmull-Rom non uniforme)."""
    y = np.clip(np.asarray(y, float), 0, YK[-1])
    m = np.gradient(tab, YK)
    i = np.clip(np.searchsorted(YK, y, side="right") - 1, 0, len(YK) - 2)
    h = YK[i + 1] - YK[i]
    t = (y - YK[i]) / h
    return (2 * t ** 3 - 3 * t ** 2 + 1) * tab[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (-2 * t ** 3 + 3 * t ** 2) * tab[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1]


def milieu(y):
    return _c(ZB, y) + 0.5 * _c(EPK, y)


def deformer(P):
    """Dalle de base (z dans [-T0, T0]) -> sac : largeur, épaisseur et pente selon la hauteur et la profondeur."""
    P = np.asarray(P, float)
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    w = (z + T0) / (2 * T0)
    gonfle = np.sin(np.pi * np.clip(w / 0.62, 0, 1) * 0.5) ** 1.3
    l = _c(HB, y) + (_c(HM, y) - _c(HB, y)) * gonfle
    l = l * (1 - 0.13 * lisse(0.6, 1.0, w))
    # l'épaule côté caisse est plus tombante
    l = l * np.where(x > 0, 1 - 0.17 * lisse(0.17, 0.33, y) * lisse(0.03, 0.25, w) * (1 - lisse(0.40, 0.455, y)), 1.0)
    # dessus bombé d'avant en arrière et d'un côté à l'autre : le haut retombe vers l'avant
    chute = 0.105 * lisse(0.0, 0.95, w) * lisse(0.25, H, y) + 0.060 * (x / W) ** 2 * lisse(0.26, H, y) * lisse(0.0, 0.4, w) + 0.008 * (x / W) ** 2 * lisse(0.38, H, y)
    # (le sac penche aussi un peu de côté, vers la caisse : 4 cm en haut)
    return np.stack([x * l / W + 0.085 * y, y - chute, _c(ZB, y) + w * _c(EPK, y)], axis=-1)


# ——— Contour de la face, en quatre côtés coupés au milieu des coins (45°), parcouru dans le sens direct ———
def arc(cx, cy, r, a0, a1, n=64):
    a = np.linspace(a0, a1, n)
    return np.stack([cx + r * np.cos(a), cy + r * np.sin(a)], 1)


def ligne(p, q, n=32):
    t = np.linspace(0, 1, n)[:, None]
    return np.asarray(p) * (1 - t) + np.asarray(q) * t


def morceaux_cote(nom, w=W, h=H, rb=RB, rt=RT):
    d = math.radians
    if nom == "bas":
        return [arc(-w + rb, rb, rb, d(225), d(270)), ligne((-w + rb, 0), (w - rb, 0)), arc(w - rb, rb, rb, d(270), d(315))]
    if nom == "droite":
        return [arc(w - rb, rb, rb, d(315), d(360)), ligne((w, rb), (w, h - rt)), arc(w - rt, h - rt, rt, 0, d(45))]
    if nom == "haut":
        return [arc(w - rt, h - rt, rt, d(45), d(90)), ligne((w - rt, h), (-w + rt, h)), arc(-w + rt, h - rt, rt, d(90), d(135))]
    return [arc(-w + rt, h - rt, rt, d(135), d(180)), ligne((-w, h - rt), (-w, rb)), arc(-w + rb, rb, rb, d(180), d(225))]


def echantillonner(nom, n):
    """n + 1 points du côté, à pas régulier, et la normale sortante (2D) en chacun."""
    P = np.vstack(morceaux_cote(nom))
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    keep = np.concatenate([[True], np.diff(s) > 1e-9])
    P, s = P[keep], s[keep]
    t = np.linspace(0, s[-1], n + 1)
    Q = np.stack([np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])], 1)
    # normale : tangente tournée de -90° (contour direct)
    dP = np.gradient(P, s, axis=0)
    Tq = np.stack([np.interp(t, s, dP[:, 0]), np.interp(t, s, dP[:, 1])], 1)
    Tq /= np.linalg.norm(Tq, axis=1, keepdims=True)
    Nq = np.stack([Tq[:, 1], -Tq[:, 0]], 1)
    return Q, Nq, s[-1]


def longueur(nom):
    P = np.vstack(morceaux_cote(nom))
    return float(np.sum(np.linalg.norm(np.diff(P, axis=0), axis=1)))


pas = A["pas"]
NX = int(round((longueur("bas") + longueur("haut")) / 2 / pas))
NY = int(round(longueur("droite") / pas))
NU = 2 * NX + 2 * NY
cotes = {}
for nom, n in (("bas", NX), ("droite", NY), ("haut", NX), ("gauche", NY)):
    cotes[nom] = echantillonner(nom, n)
# anneau du contour (NU points, sans répéter les coins)
O = np.vstack([cotes["bas"][0][:-1], cotes["droite"][0][:-1], cotes["haut"][0][:-1], cotes["gauche"][0][:-1]])
NO = np.vstack([cotes["bas"][1][:-1], cotes["droite"][1][:-1], cotes["haut"][1][:-1], cotes["gauche"][1][:-1]])
NO /= np.linalg.norm(NO, axis=1, keepdims=True)
Oi = O - R * NO                         # contour des faces (rentré de l'arrondi)
Lk = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([O, O[:1]]), axis=0), axis=1))])
PERIM = Lk[-1]
print("NX", NX, "NY", NY, "NU", NU, "périmètre", round(PERIM, 3), flush=True)

# ——— Coupe du soufflet : du bord du dos au bord de l'avant (quart de cercle, droit, quart de cercle) ———
NA = 9      # segments par quart de cercle
NG = 8      # segments du droit
sec = []    # (décalage vers l'extérieur, z de base)
for i in range(NA + 1):
    p = (math.pi / 2) * i / NA
    sec.append((R * math.sin(p), -T0 + R - R * math.cos(p)))
for i in range(1, NG + 1):
    sec.append((R, -T0 + R + (2 * (T0 - R)) * i / NG))
for i in range(1, NA + 1):
    p = (math.pi / 2) * i / NA
    sec.append((R * math.cos(p), T0 - R + R * math.sin(p)))
sec = np.array(sec)
NT = len(sec)
Ls = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(sec, axis=0), axis=1))])

# Sommets du soufflet : (NU, NT)
Vb = np.zeros((NU, NT, 3))
for t in range(NT):
    off, z = sec[t]
    Vb[:, t, 0:2] = Oi + NO * off
    Vb[:, t, 2] = z


# ——— Faces (carreau de Coons sur le contour rentré) ———
def bord(nom):
    n = NX if nom in ("bas", "haut") else NY
    Q, Nq, _ = cotes[nom]
    return Q - R * Nq


Bc = bord("bas")                    # gauche -> droite
Rc = bord("droite")                 # bas -> haut
Tc = bord("haut")[::-1]             # gauche -> droite
Lc = bord("gauche")[::-1]           # bas -> haut
U = np.linspace(0, 1, NX + 1)
Vv = np.linspace(0, 1, NY + 1)
F2 = np.zeros((NX + 1, NY + 1, 2))
for i, u in enumerate(U):
    for j, v in enumerate(Vv):
        F2[i, j] = ((1 - v) * Bc[i] + v * Tc[i] + (1 - u) * Lc[j] + u * Rc[j]
                    - ((1 - u) * (1 - v) * Bc[0] + u * (1 - v) * Bc[-1] + (1 - u) * v * Tc[0] + u * v * Tc[-1]))


def k_bord(i, j):
    """Indice de l'anneau du contour pour un point du bord du carreau (i, j)."""
    if j == 0:
        return i % NU
    if i == NX:
        return (NX + j) % NU
    if j == NY:
        return (NX + NY + (NX - i)) % NU
    if i == 0:
        return (2 * NX + NY + (NY - j)) % NU
    return None


# ——— Assemblage : sommets de base (dalle), puis indices ———
verts = [Vb.reshape(-1, 3)]
part = [np.zeros(NU * NT, int)]          # 0 soufflet, 1 dos, 2 avant
kk = [np.repeat(np.arange(NU), NT)]
tt = [np.tile(np.arange(NT), NU)]
ui_ = [np.full(NU * NT, -1.0)]
vj_ = [np.full(NU * NT, -1.0)]
idx_face = {}
base = NU * NT
for face, zf, tb in ((1, -T0, 0), (2, T0, NT - 1)):
    pts, ks, ts, us_, vs_ = [], [], [], [], []
    for i in range(NX + 1):
        for j in range(NY + 1):
            kb = k_bord(i, j)
            if kb is not None:
                idx_face[(face, i, j)] = kb * NT + tb
            else:
                idx_face[(face, i, j)] = base + len(pts)
                pts.append((F2[i, j, 0], F2[i, j, 1], zf))
                us_.append(U[i])
                vs_.append(Vv[j])
    verts.append(np.array(pts))
    part.append(np.full(len(pts), face))
    kk.append(np.full(len(pts), -1))
    tt.append(np.full(len(pts), -1))
    ui_.append(np.array(us_))
    vj_.append(np.array(vs_))
    base += len(pts)
V0 = np.vstack(verts)
PART = np.concatenate(part)
KK = np.concatenate(kk)
TT = np.concatenate(tt)
UI = np.concatenate(ui_)
VJ = np.concatenate(vj_)
# les sommets du bord des faces appartiennent au soufflet : on note aussi leur face (pour le rembourrage, nul au bord)

faces, fpart = [], []
for k in range(NU):
    k2 = (k + 1) % NU
    for t in range(NT - 1):
        faces.append([k * NT + t, k2 * NT + t, k2 * NT + t + 1, k * NT + t + 1])
        fpart.append(0)
for face in (1, 2):
    for i in range(NX):
        for j in range(NY):
            q = [idx_face[(face, i, j)], idx_face[(face, i + 1, j)], idx_face[(face, i + 1, j + 1)], idx_face[(face, i, j + 1)]]
            # le dos regarde vers -z : sens inverse
            faces.append(q[::-1] if face == 1 else q)
            fpart.append(face)

# ——— Déformation, puis plis (déplacement le long de la normale) ———
P = deformer(V0)
xb, yb, zb_ = V0[:, 0], V0[:, 1], V0[:, 2]   # coordonnées de base
X, Y, Z = P[:, 0], P[:, 1], P[:, 2]


def normales_sommets(P, faces):
    n = np.zeros_like(P)
    F = np.array(faces)
    for a, b, c in ((0, 1, 2), (0, 2, 3)):
        fn = np.cross(P[F[:, b]] - P[F[:, a]], P[F[:, c]] - P[F[:, a]])
        for col in (a, b, c):
            np.add.at(n, F[:, col], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


N0 = normales_sommets(P, faces)
# vers l'extérieur : le centre du sac est intérieur
centre = np.array([0.0, H * 0.45, milieu(H * 0.45)])
sgn = np.sign(np.sum(N0 * (P - centre), axis=1))
print("normales sortantes", round(float(np.mean(sgn > 0)), 4), flush=True)

rng = np.random.default_rng(31)
D = np.zeros(len(P))
dos = (PART == 1)
avant = (PART == 2)
# position dans la coupe du soufflet (0 au bord du dos, 1 au bord de l'avant) ; -1 hors soufflet
tcoupe = np.where(PART == 0, Ls[np.clip(TT, 0, NT - 1)] / Ls[-1], np.where(dos, 0.0, 1.0))

# 1. Dos rembourré : bombé de 5 mm au milieu, nul (et à pente nulle) au bord
dist_bord = np.minimum.reduce([UI * (2 * W), (1 - UI) * (2 * W), VJ * H, (1 - VJ) * H])
D += np.where(dos, 0.005 * lisse(0.0, 0.07, dist_bord), 0.0)
# 2. Avant : poche plate cousue (bas), toile vide qui s'affaisse au-dessus
poche = lisse(-0.125, -0.105, xb) * (1 - lisse(0.105, 0.125, xb)) * lisse(0.035, 0.055, yb) * (1 - lisse(0.205, 0.225, yb))
D += np.where(avant, 0.007 * poche - 0.006 * np.exp(-((yb - 0.29) / 0.05) ** 2) * (1 - (xb / W) ** 2), 0.0)
# 3. Plis en éventail sous la poignée, sur le dos et l'avant (le haut vide est tiré par la poignée)
PLIS = [(-0.075, -0.45, 0.0024, 0.011, 0.17), (-0.048, -0.28, -0.0018, 0.012, 0.2), (-0.018, -0.1, 0.0026, 0.009, 0.13),
        (0.004, 0.04, -0.0016, 0.011, 0.22), (0.028, 0.17, 0.0026, 0.009, 0.15), (0.054, 0.33, -0.0018, 0.012, 0.21),
        (0.08, 0.5, 0.0022, 0.01, 0.17)]
for x0, pente, a, w, y0 in PLIS:
    g = np.exp(-(((xb - x0 - pente * (H - yb)) / w) ** 2)) * lisse(y0, 0.36, yb) * (1 - lisse(0.385, 0.405, yb))
    D += -A["plis"] * a * g * np.where(dos, 0.25, 1.0) * (dos | avant | (tcoupe > 0.7))
# 4. Bas des flancs tassé : plis couchés sur le soufflet et le bord des faces (côtés seulement)
flanc = lisse(W - 0.05, W - 0.02, np.abs(xb))
for yk, a, w, pente in ((0.045, 0.0026, 0.009, 0.08), (0.078, -0.0022, 0.01, -0.06), (0.112, 0.0024, 0.011, 0.1), (0.152, -0.0016, 0.012, 0.0)):
    D += A["plis"] * a * np.exp(-(((yb - yk - pente * zb_ * np.sign(xb + 1e-9)) / w) ** 2)) * flanc * lisse(0.01, 0.03, yb)
# 5. Haut : plis en travers du soufflet (le dessus se froisse quand le sac est vide)
haut = lisse(H - 0.05, H - 0.02, yb) * (1 - lisse(W - RT + 0.01, W - RT + 0.04, np.abs(xb)))
for xk, a, w in ((-0.052, 0.0022, 0.008), (-0.018, -0.0026, 0.009), (0.022, 0.002, 0.008), (0.058, -0.0022, 0.01)):
    D += A["plis"] * a * np.exp(-(((xb - xk - 0.15 * zb_) / w) ** 2)) * haut * (PART == 0)
# 6. Coins du haut : un pli en biais de chaque côté (la toile tombe vers l'épaule)
for s in (-1, 1):
    d_ = (s * xb - (W - 0.055)) * 0.7 + (yb - (H - 0.06)) * 0.7
    D += A["plis"] * -0.0022 * np.exp(-((d_ / 0.01) ** 2)) * np.exp(-((s * xb - (W - 0.05)) ** 2 + (yb - (H - 0.055)) ** 2) / 0.03 ** 2)
# 6 bis. Épaules : deux grands plis mous qui descendent du haut du dos vers le ventre des flancs (pc_caisse)
for s in (-1, 1):
    for y0_, pente, a, w in ((0.36, -0.55, 0.0050, 0.016), (0.30, -0.7, -0.0040, 0.018), (0.255, -0.35, 0.0030, 0.014)):
        cible = y0_ + pente * (tcoupe - 0.3) * 0.18
        D += A["plis"] * a * np.exp(-(((yb - cible) / w) ** 2)) * lisse(0.04, 0.2, tcoupe) * (1 - lisse(0.7, 0.95, tcoupe)) * (PART == 0) * (s * xb > W * 0.6)
# 6 ter. Poches latérales : la toile fait un gradin de 5 mm sous l'ourlet, à 20 cm du sol
YP = 0.196
D += 0.0055 * (1 - lisse(YP - 0.003, YP + 0.003, yb)) * lisse(0.0, 0.05, yb) * lisse(0.16, 0.24, tcoupe) * (1 - lisse(0.84, 0.92, tcoupe)) * (PART == 0) * (np.abs(xb) > W * 0.75)
# 7. Toile jamais tout à fait tendue : ondulation lente, au hasard
ph = rng.uniform(0, 6.3, 6)
D += 0.0009 * np.sin(xb * 41 + yb * 13 + ph[0]) * np.sin(yb * 29 - zb_ * 19 + ph[1]) + 0.0006 * np.sin(xb * 83 - yb * 57 + ph[2])
# rien au ras du sol (le fond reste à plat)
D *= lisse(0.006, 0.025, Y)
P = P + N0 * D[:, None]
P[:, 1] = np.maximum(P[:, 1], 0.0)
N1 = normales_sommets(P, faces)

# ——— Pièces posées sur le dos : lancer de rayons sur le corps ———
bvh = BVHTree.FromPolygons([tuple(p) for p in P], faces, all_triangles=False)


def sur_dos(x, y, ecart):
    """Point du dos sous (x, y) et sa normale ; `ecart` : décalage vers l'extérieur."""
    ny = max(0.0, (y - 0.425) / 0.03)
    d = np.array([0.0, -0.8 * ny, 1.0])
    d /= np.linalg.norm(d)
    o = np.array([x, y, float(_c(ZB, y)) + 0.002]) - d * 0.3
    loc, nrm, _, _ = bvh.ray_cast(Vector(o), Vector(d), 1.0)
    if loc is None:
        raise RuntimeError(f"pas de dos sous {x, y}")
    n = np.array(nrm)
    if n[2] > 0:
        n = -n
    return np.array(loc) + n * ecart, n


def chaikin(P, fois=3):
    P = np.asarray(P, float)
    for _ in range(fois):
        Q = [P[0]]
        for a, b in zip(P[:-1], P[1:]):
            Q += [0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b]
        Q.append(P[-1])
        P = np.array(Q)
    return P


def reechantillonner(P, pas_):
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    n = max(2, int(math.ceil(s[-1] / pas_)) + 1)
    t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, P[:, c]) for c in range(3)], 1), t


def bande(chemin, normales, larg, ep, nsec=16, expo=4.0, bouts=True, sillons=()):
    """Bande à section en super-ellipse (|l/a|^expo + |n/b|^2 = 1) le long du chemin ; `normales` donne le
    dessus de la bande en chaque point ; larg et ep : tableaux (ou nombres). Renvoie sommets, faces, uv (m)."""
    C = np.asarray(chemin, float)
    n = len(C)
    larg = np.broadcast_to(np.asarray(larg, float), (n,))
    ep = np.broadcast_to(np.asarray(ep, float), (n,))
    Tg = np.gradient(C, axis=0)
    Tg /= np.linalg.norm(Tg, axis=1, keepdims=True)
    Nn = np.asarray(normales, float)
    Nn = Nn - Tg * np.sum(Nn * Tg, axis=1, keepdims=True)
    Nn /= np.linalg.norm(Nn, axis=1, keepdims=True)
    Lt = np.cross(Nn, Tg)
    ang = np.linspace(0, 2 * math.pi, nsec, endpoint=False)
    ca, sa = np.cos(ang), np.sin(ang)
    lx = np.sign(ca) * np.abs(ca) ** (2 / expo)
    ny = np.sign(sa) * np.abs(sa) ** (2 / 2)
    V = []
    for i in range(n):
        for k in range(nsec):
            creux = 1.0
            if sa[k] > 0:
                for q, prof_, w_ in sillons:
                    creux -= prof_ * math.exp(-(((lx[k] - q) / w_) ** 2))
            V.append(C[i] + Lt[i] * lx[k] * larg[i] / 2 + Nn[i] * ny[k] * creux * ep[i] / 2)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    # u en travers (m) : périmètre de la section (largeur x 2 environ), v le long de la bande
    per = np.arange(nsec + 1) / nsec * 2.0
    Fc, Uv = [], []
    for i in range(n - 1):
        for k in range(nsec):
            k2 = (k + 1) % nsec
            Fc.append([i * nsec + k, (i + 1) * nsec + k, (i + 1) * nsec + k2, i * nsec + k2])
            wa, wb = larg[i], larg[i + 1]
            Uv.append([(per[k] * wa, s[i]), (per[k] * wb, s[i + 1]), (per[k + 1] * wb, s[i + 1]), (per[k + 1] * wa, s[i])])
    if bouts:
        V.append(C[0])
        V.append(C[-1])
        c0, c1 = len(V) - 2, len(V) - 1
        for k in range(nsec):
            k2 = (k + 1) % nsec
            Fc.append([c0, k2, k])
            Uv.append([(0, 0), (0.001, 0), (0, 0.001)])
            Fc.append([c1, (n - 1) * nsec + k, (n - 1) * nsec + k2])
            Uv.append([(0, 0), (0.001, 0), (0, 0.001)])
    return np.array(V), Fc, Uv


def pave(c, ax, ay, az, dx, dy, dz):
    V = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                V.append(c + ax * sx * dx + ay * sy * dy + az * sz * dz)
    quads = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    return np.array(V), quads


bretelles, sangles, plastiques = [], [], []
YS = 0.0012   # demi-épaisseur des sangles couchées
for s in (-1, 1):
    # Bretelle rembourrée : du haut (contre la poignée) jusqu'à 12 cm du sol, elle s'écarte en descendant
    ctrl = [(s * 0.055, 0.436), (s * 0.056, 0.42), (s * 0.060, 0.37), (s * 0.068, 0.30), (s * 0.078, 0.22), (s * 0.089, 0.14), (s * 0.098, 0.075), (s * 0.101, 0.052)]
    ctrl = [(x_ + 0.085 * y_, y_) for x_, y_ in ctrl]
    ctrl = chaikin(np.array([(x, y, 0.0) for x, y in ctrl]), 3)
    ctrl, sl = reechantillonner(ctrl, 0.006)
    t = sl / sl[-1]
    ep = 0.0135 - 0.004 * t
    ep = ep * (0.45 + 0.55 * lisse(0.0, 0.07, t) * (1 - lisse(0.93, 1.0, t)))
    larg = 0.070 - 0.008 * t
    pts, nrms = [], []
    for (x, y, _), e in zip(ctrl, ep):
        p, nn = sur_dos(x, y, e / 2 + 0.0006)
        pts.append(p)
        nrms.append(nn)         # dessus de la bande : vers l'extérieur du dos (z < 0)
    pts = np.array(pts)
    # léger lissage du chemin (les facettes du corps)
    for _ in range(2):
        pts[1:-1] = 0.5 * pts[1:-1] + 0.25 * (pts[:-2] + pts[2:])
    nrms = np.array(nrms)
    bretelles.append(bande(pts, nrms, larg, ep, nsec=44, expo=5.0, sillons=((0.0, 0.5, 0.05), (0.84, 0.45, 0.045), (-0.84, 0.45, 0.045))))
    bout = pts[-1]
    nb = nrms[-1]
    tg = pts[-1] - pts[-3]
    tg /= np.linalg.norm(tg)
    lt = np.cross(nb, tg)
    # Boucle de réglage (échelle en plastique) au bout de la bretelle
    cB = bout + tg * 0.012 + nb * 0.001
    plastiques.append(pave(cB, lt, tg, nb, 0.017, 0.011, 0.0028))
    # Sangle : de la boucle jusqu'au bas du dos, puis au parquet, puis en courbe sur le parquet
    chemin = [cB + tg * 0.004]
    for x, y in ((s * 0.112, 0.034), (s * 0.119, 0.026)):
        p, nn = sur_dos(x, y, 0.0016)
        chemin.append(p)
    p_bas, n_bas = sur_dos(s * 0.122, 0.024, 0.0016)
    zdos0 = p_bas[2]
    if s < 0:
        # à droite vue de la pièce (x < 0 ici) : elle file sur 30 cm
        # (tracé relevé sur pc_caisse, dans le repère du sac)
        sol = [(-0.126, 0.011, zdos0 - 0.012), (-0.134, YS, -0.0066), (-0.152, YS, -0.0036), (-0.202, YS, 0.0174), (-0.273, YS, 0.0234), (-0.337, YS, 0.0074), (-0.408, YS, -0.0176), (-0.452, YS, -0.0366)]
    else:
        # à gauche (côté caisse) : plus courte, elle sort vers la pièce en courbe
        # (la caisse commence à z = 0,82 dans la chambre et la tour finit à x = 0,25 : la sangle reste entre les deux)
        sol = [(0.130, 0.012, zdos0 - 0.012), (0.146, YS, -0.0036), (0.168, YS, -0.0041), (0.188, YS, -0.0146), (0.206, YS, -0.0126), (0.228, YS, -0.0006), (0.251, YS, -0.0076),
               (0.263, YS, -0.0266), (0.254, YS, -0.0466), (0.226, YS, -0.0531), (0.18, YS, -0.0536), (0.105, YS, -0.0546)]
    chemin = np.vstack([np.array(chemin), np.array(sol)])
    chemin = chaikin(chemin, 3)
    chemin, _ = reechantillonner(chemin, 0.004)
    chemin[:, 1] = np.maximum(chemin[:, 1], YS)
    # dessus de la sangle : vers l'extérieur du dos tant qu'elle est sur le dos, vers le haut au sol
    au_sol = lisse(0.02, 0.004, chemin[:, 1])
    nrm = np.stack([np.zeros(len(chemin)), au_sol, -(1 - au_sol)], 1)
    sangles.append(bande(chemin, nrm, 0.025, 0.0024, nsec=12, expo=8.0))
    # Embout du bout libre (plastique), couché
    fin = chemin[-1]
    dF = chemin[-1] - chemin[-4]
    dF /= np.linalg.norm(dF)
    lF = np.cross(np.array([0, 1.0, 0]), dF)
    plastiques.append(pave(fin + dF * 0.002 + np.array([0, 0.0012, 0]), lF, dF, np.array([0, 1.0, 0]), 0.0135, 0.008, 0.0026))
    # Attache cousue au coin du bas (languette de sangle)
    pA, nA = sur_dos(s * 0.128, 0.024, 0.0014)
    sangles.append(bande(np.array([pA + np.array([0, 0.012, 0]), pA, pA - np.array([0, 0.012, 0])]), np.tile(-nA, (3, 1)), 0.026, 0.0026, nsec=12, expo=8.0))

# ——— Poignée en sangle sur le dessus, couchée vers le dos ———
ztop = float(_c(ZB, H)) + 0.012
anse = []
for a in np.linspace(0, math.pi, 31):
    anse.append((0.085 * H - 0.043 * math.cos(a), H - 0.004 + 0.024 * math.sin(a) ** 0.6, 0.0))
anse = np.array(anse)
# la boucle (8,6 cm sur 2,6 cm) tombe vers le dos de 70° autour de l'axe x passant par sa base
ang = math.radians(-80)
yb0 = H - 0.004
rel = anse[:, 1] - yb0
anse_r = np.stack([anse[:, 0], yb0 + rel * math.cos(ang), ztop - rel * math.sin(ang)], 1)
# rayon sortant de la boucle (dessus de la sangle)
cen = np.array([0.085 * H, yb0, ztop])
nrm = anse_r - cen
nrm[:, 0] *= 0.3
nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
# posée sur le dessus du sac : les bouts rentrent dans la couture
anse_r[:, 1] += (P[:, 1].max() - 0.006) - yb0
sangles.append(bande(anse_r, nrm, 0.026, 0.0026, nsec=12, expo=8.0))

# ——— Passepoil cousu tout autour du dos, et ourlet des poches latérales ———
kp = [k for k in range(NU) if True]
Pp = P[np.array(kp) * NT + 1]
Np_ = N1[np.array(kp) * NT + 1]
boucle = np.vstack([Pp, Pp[:1]]) + np.vstack([Np_, Np_[:1]]) * 0.0006
sangles.append(bande(boucle, np.vstack([Np_, Np_[:1]]), 0.0042, 0.0034, nsec=8, expo=2.0, bouts=False))
for cote_ in ("droite", "gauche"):
    k0 = NX if cote_ == "droite" else 2 * NX + NY
    ks_ = [k for k in range(k0, k0 + NY)]
    k_ = min(ks_, key=lambda k: abs(O[k, 1] - YP))
    tt_ = [t for t in range(NT) if 0.2 < Ls[t] / Ls[-1] < 0.88]
    pp = np.array([P[k_ * NT + t] + N1[k_ * NT + t] * 0.0012 for t in tt_])
    nn_ = np.array([N1[k_ * NT + t] for t in tt_])
    sangles.append(bande(pp, nn_, 0.013, 0.0026, nsec=10, expo=6.0))

# ——— Fermeture éclair sur le soufflet : du flanc droit au flanc gauche par le dessus ———
tz = int(round(NT * 0.62))      # un peu vers l'avant du milieu du soufflet
ks = []
for k in range(NU):
    if O[k, 1] > 0.21:
        ks.append(k)
ks = np.array(ks)
# les k sont contigus sauf au passage de NU à 0 (il n'y en a pas : le bas est en début d'anneau)
zp = P[ks * NT + tz] + N1[ks * NT + tz] * 0.0008
zn = N1[ks * NT + tz]
zipper = bande(zp, zn, 0.008, 0.0018, nsec=10, expo=6.0)
metal = []
for kc in (ks[len(ks) // 2 - 6], ks[len(ks) // 2 + 6]):
    c = P[kc * NT + tz] + N1[kc * NT + tz] * 0.003
    tg = P[(kc + 1) * NT + tz] - P[(kc - 1) * NT + tz]
    tg /= np.linalg.norm(tg)
    nn = N1[kc * NT + tz]
    lt = np.cross(nn, tg)
    metal.append(pave(c, tg, lt, nn, 0.009, 0.0055, 0.002))
    # tirette en sangle qui pend sur l'avant
    tir = np.array([c + nn * 0.001, c + nn * 0.002 + np.array([0, -0.008, 0.012]), c + np.array([0, -0.022, 0.02])])
    sangles.append(bande(chaikin(tir, 2), np.tile(nn, (len(chaikin(tir, 2)), 1)), 0.01, 0.002, nsec=8, expo=6.0))

# ——— Blender ———
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def materiau(nom, rgb=(0.5, 0.5, 0.5)):
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom)
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb, 1)
    return m


def objet(nom, Vl, faces_, uvs, mat, lisser=True, souder=True):
    me = bpy.data.meshes.new(nom)
    Vbl = B(vers_chambre(np.asarray(Vl)))
    me.from_pydata([tuple(v) for v in Vbl], [], faces_)
    me.validate()
    uvl = me.uv_layers.new(name="UVMap")
    for fi, p in enumerate(me.polygons):
        p.use_smooth = lisser
        if uvs is not None:
            # UV en mètres divisés par deux (une unité = 2 m) : tout tient dans [0, 1], la quantification les garde
            for k, li in enumerate(p.loop_indices):
                uvl.data[li].uv = (uvs[fi][k][0] * 0.5, uvs[fi][k][1] * 0.5)
    me.materials.append(mat)
    ob = bpy.data.objects.new(nom, me)
    sc.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    if souder:
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = lisser
    return ob


def reunir(morceaux):
    V, F, Uv = [], [], []
    base_ = 0
    for v, f, u in morceaux:
        V.append(np.asarray(v))
        F += [[i + base_ for i in ff] for ff in f]
        Uv += u if u is not None else [[(0, 0)] * len(ff) for ff in f]
        base_ += len(v)
    return np.vstack(V), F, Uv


# corps : UV en mètres ; soufflet (u le long du contour, v le long de la coupe), faces à plat (x, y)
uvs = []
for fi, f in enumerate(faces):
    pf = fpart[fi]
    if pf == 0:
        kf = [KK[v] for v in f]
        seam = max(kf) - min(kf) > 1
        uvs.append([((PERIM if (seam and KK[v] == 0) else Lk[KK[v]]), Ls[TT[v]]) for v in f])
    elif pf == 1:
        uvs.append([(-X[v] + 0.6, Y[v]) for v in f])
    else:
        uvs.append([(X[v] + 0.6, Y[v]) for v in f])
m_toile = materiau("toile", (0.02, 0.02, 0.022))
corps = objet("sac", P, faces, uvs, m_toile, souder=False)
# (couleurs toutes différentes : la déduplication de gltf-transform fondrait des matériaux identiques)
m_bret = materiau("bretelle", (0.021, 0.02, 0.022))
ob_bret = objet("bretelles", *reunir(bretelles), m_bret)
m_sangle = materiau("sangle", (0.01, 0.01, 0.012))
ob_sangle = objet("sangles", *reunir(sangles), m_sangle)
m_plast = materiau("plastique", (0.011, 0.01, 0.01))
ob_plast = objet("plastiques", *reunir([(v, f, None) for v, f in plastiques]), m_plast, lisser=False)
m_zip = materiau("zip", (0.03, 0.03, 0.033))
ob_zip = objet("zip", *zipper, m_zip)
m_metal = materiau("metal", (0.3, 0.3, 0.32))
ob_metal = objet("curseurs", *reunir([(v, f, None) for v, f in metal]), m_metal, lisser=False)
pieces = [corps, ob_bret, ob_sangle, ob_plast, ob_zip, ob_metal]

# ——— Cuisson de l'occlusion ambiante (le parquet fait de l'ombre) ———
if A["cuire"]:
    plan = bpy.data.meshes.new("parquet")
    e = 0.6
    c0 = vers_chambre(np.array([0.0, 0.0, 0.0]))
    pts = [B(np.array([c0[0] + dx, 0.0, c0[2] + dz])) for dx, dz in ((-e, -e), (e, -e), (e, e), (-e, e))]
    plan.from_pydata([tuple(p) for p in pts], [], [[0, 1, 2, 3]])
    plan_ob = bpy.data.objects.new("parquet", plan)
    sc.collection.objects.link(plan_ob)
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = A["samples"]
    sc.world = bpy.data.worlds.new("monde")
    sc.world.light_settings.distance = A["distance"]
    sc.render.bake.target = "VERTEX_COLORS"
    sc.render.bake.margin = 0
    st = lambda a: [round(float(np.percentile(a, q)), 3) for q in (1, 5, 10, 25, 50, 75, 90, 99)]
    for ob in (corps, ob_bret, ob_sangle):
        me = ob.data
        at = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
        me.color_attributes.active_color = at
        for x in bpy.data.objects:
            x.select_set(False)
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        at = me.color_attributes["ao"]
        ao = np.array([at.data[i].color[0] for i in range(len(me.vertices))])
        c = 1 - A["k_ao"] * (1 - np.clip(ao, 0, 1)) ** A["g_ao"]
        c = np.clip(c, 0.35, 1.0)
        print(ob.name, "AO", st(ao), "couleur", st(c), flush=True)
        nh = np.array([v.normal.z for v in me.vertices])
        c = c * (1 - 0.28 * lisse(0.25, 0.95, nh))     # dessus x 0,72 (le jour l'éclaire trop)
        # toile un peu bleutée sur les flancs, dos et bretelles d'un noir neutre (pc_caisse)
        teinte = np.tile([0.86, 0.85, 0.80], (len(c), 1))
        if ob is corps:
            nx = np.array([v.normal for v in me.vertices])
            dosn = np.array([math.cos(ROT) * 0 - math.sin(ROT), math.cos(ROT)])
            face_ = -(nx[:, 0] * math.sin(ROT) + -nx[:, 1] * math.cos(ROT))
            k_ = lisse(0.75, 0.92, face_)[:, None]
            teinte = teinte * k_ + np.array([0.90, 0.93, 1.0]) * (1 - k_)
        for i in range(len(me.vertices)):
            at.data[i].color = (c[i] * teinte[i][0], c[i] * teinte[i][1], c[i] * teinte[i][2], 1.0)
    bpy.data.objects.remove(plan_ob, do_unlink=True)

for x in bpy.data.objects:
    x.select_set(x in pieces)
bpy.context.view_layer.objects.active = corps
bpy.ops.export_scene.gltf(filepath=A["sortie"], export_format="GLB", use_selection=True, export_yup=True,
                          export_normals=True, export_texcoords=True, export_vertex_color="ACTIVE",
                          export_all_vertex_colors=False, export_materials="EXPORT", export_apply=True)
tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in pieces)
print("écrit", A["sortie"], "triangles", tri, "sommets corps", len(corps.data.vertices), flush=True)
# boîte dans la chambre
toutes = np.vstack([np.array([v.co for v in o.data.vertices]) for o in pieces])
ch = np.stack([toutes[:, 0], toutes[:, 2], -toutes[:, 1]], 1)
print("boîte chambre", ch.min(0).round(4), ch.max(0).round(4), flush=True)
np.save(os.path.splitext(A["sortie"])[0] + "_P.npy", P)
np.savez(os.path.splitext(A["sortie"])[0] + "_S.npz", **{o.name: np.stack([np.array([v.co for v in o.data.vertices])[:, 0], np.array([v.co for v in o.data.vertices])[:, 2], -np.array([v.co for v in o.data.vertices])[:, 1]], 1) for o in pieces},
         **{o.name + "_f": np.array([[p.vertices[0], p.vertices[i], p.vertices[i + 1]] for p in o.data.polygons for i in range(1, len(p.vertices) - 1)]) for o in pieces})

if A["apercu"]:
    sys.path.insert(0, ICI)
    import apercu_sac
    apercu_sac.rendre(os.path.splitext(A["sortie"])[0])
