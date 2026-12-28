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
POS = np.array([0.46, 0.0, 0.67])
ROT = math.pi + 0.015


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
H = 0.410          # hauteur
RB = 0.040         # rayon des coins du bas (face)
RT = 0.080         # rayon des coins du haut
T0 = 0.050         # demi-épaisseur de base (avant déformation)
R = 0.030          # arrondi des arêtes entre faces et soufflet


def demi_ep(y):
    """Demi-épaisseur réelle : 4,8 cm en bas (sac tassé), 2,8 cm en haut (vide)."""
    t = np.clip(y / H, 0, 1)
    return 0.048 - 0.020 * t ** 1.4


def milieu(y):
    """Plan moyen : le haut, que rien ne tient, penche vers l'avant (le tréteau)."""
    t = np.clip(y / H, 0, 1)
    return -0.010 + 0.025 * t ** 1.6


def evase(y):
    """Le bas, tassé, s'élargit un peu ; les flancs bombent à peine à mi-hauteur."""
    t = np.clip(y / H, 0, 1)
    return 1 + 0.022 * (1 - t) ** 2 + 0.012 * np.sin(np.pi * t) ** 2


def deformer(P):
    """Dalle de base (z dans [-T0, T0]) -> sac : largeur, épaisseur et pente selon la hauteur (application lisse)."""
    P = np.asarray(P, float)
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    return np.stack([x * evase(y), y, milieu(y) + z * demi_ep(y) / T0], axis=-1)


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
    D += -A["plis"] * a * g * ((dos | avant) | (tcoupe < 0.15) | (tcoupe > 0.85))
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
    ny = max(0.0, (y - 0.37) / 0.04)
    d = np.array([0.0, -0.8 * ny, 1.0])
    d /= np.linalg.norm(d)
    o = np.array([x, y, milieu(y)]) - d * 0.3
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


def bande(chemin, normales, larg, ep, nsec=16, expo=4.0, bouts=True):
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
            V.append(C[i] + Lt[i] * lx[k] * larg[i] / 2 + Nn[i] * ny[k] * ep[i] / 2)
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
    ctrl = [(s * 0.030, 0.402), (s * 0.034, 0.37), (s * 0.044, 0.31), (s * 0.06, 0.25), (s * 0.077, 0.19), (s * 0.092, 0.135), (s * 0.098, 0.118)]
    ctrl = chaikin(np.array([(x, y, 0.0) for x, y in ctrl]), 3)
    ctrl, sl = reechantillonner(ctrl, 0.006)
    t = sl / sl[-1]
    ep = 0.0105 - 0.003 * t
    ep = ep * (0.45 + 0.55 * lisse(0.0, 0.07, t) * (1 - lisse(0.93, 1.0, t)))
    larg = 0.058 - 0.01 * t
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
    bretelles.append(bande(pts, nrms, larg, ep, nsec=20, expo=5.0))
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
    for x, y in ((s * 0.106, 0.095), (s * 0.115, 0.07), (s * 0.122, 0.048), (s * 0.127, 0.034)):
        p, nn = sur_dos(x, y, 0.0016)
        chemin.append(p)
    p_bas, n_bas = sur_dos(s * 0.128, 0.03, 0.0016)
    zdos0 = p_bas[2]
    if s < 0:
        # à droite vue de la pièce (x < 0 ici) : elle file sur 30 cm
        sol = [(s * 0.13, 0.012, zdos0 - 0.006), (s * 0.135, YS, zdos0 - 0.016), (s * 0.15, YS, zdos0 - 0.03), (s * 0.19, YS, zdos0 - 0.043),
               (s * 0.25, YS, zdos0 - 0.05), (s * 0.31, YS, zdos0 - 0.049), (s * 0.37, YS, zdos0 - 0.043), (s * 0.415, YS, zdos0 - 0.037)]
    else:
        # à gauche (côté caisse) : plus courte, elle sort vers la pièce en courbe
        # (la caisse commence à z = 0,82 dans la chambre et la tour finit à x = 0,25 : la sangle reste entre les deux)
        sol = [(s * 0.13, 0.012, zdos0 - 0.006), (s * 0.138, YS, zdos0 - 0.017), (s * 0.155, YS, zdos0 - 0.031), (s * 0.18, YS, zdos0 - 0.043),
               (s * 0.21, YS, zdos0 - 0.052), (s * 0.236, YS, zdos0 - 0.06), (s * 0.252, YS, zdos0 - 0.068)]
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
    pA, nA = sur_dos(s * 0.128, 0.03, 0.0014)
    sangles.append(bande(np.array([pA + np.array([0, 0.012, 0]), pA, pA - np.array([0, 0.012, 0])]), np.tile(-nA, (3, 1)), 0.026, 0.0026, nsec=12, expo=8.0))

# ——— Poignée en sangle sur le dessus, couchée vers le dos ———
ztop = milieu(H)
anse = []
for a in np.linspace(0, math.pi, 31):
    anse.append((-0.043 * math.cos(a), H - 0.004 + 0.026 * math.sin(a) ** 0.7, 0.0))
anse = np.array(anse)
# la boucle (8,6 cm sur 2,6 cm) tombe vers le dos de 70° autour de l'axe x passant par sa base
ang = math.radians(70)
yb0 = H - 0.004
rel = anse[:, 1] - yb0
anse_r = np.stack([anse[:, 0], yb0 + rel * math.cos(ang), ztop - rel * math.sin(ang)], 1)
# rayon sortant de la boucle (dessus de la sangle)
cen = np.array([0, yb0, ztop])
nrm = anse_r - cen
nrm[:, 0] *= 0.3
nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
# posée sur le dessus du sac : les bouts rentrent dans la couture
anse_r[:, 1] += (P[:, 1].max() - 0.002) - yb0
sangles.append(bande(anse_r, nrm, 0.026, 0.0026, nsec=12, expo=8.0))

# ——— Fermeture éclair sur le soufflet : du flanc droit au flanc gauche par le dessus ———
tz = int(round(NT * 0.62))      # un peu vers l'avant du milieu du soufflet
ks = []
for k in range(NU):
    if O[k, 1] > 0.115:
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
        for i in range(len(me.vertices)):
            at.data[i].color = (c[i], c[i], c[i], 1.0)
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

if A["apercu"]:
    sys.path.insert(0, ICI)
    import apercu_sac
    apercu_sac.rendre(os.path.splitext(A["sortie"])[0])
