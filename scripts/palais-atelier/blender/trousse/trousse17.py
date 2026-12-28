"""Trousse en feutrine rouge (pc_caisse, c1), fermée, posée sur le bureau : modèle déjà à sa place.
Fond plat de 6,4 x 20 cm, flancs en pente jusqu'à la fermeture, bouts pincés (panneaux en trapèze qui se
referment sous le bout du zip, plis en éventail), un pli en long creusé de 6 mm de part et d'autre du zip,
plis mous au hasard, fermeture à dents, curseur et tirette.
Ombre des plis (occlusion ambiante, Cycles) cuite en couleur de sommet sur le corps (maillage dense).
Usage : python3 trousse.py -- sortie=/chemin/trousse_brut.glb [samples=128] [distance=0.03] [apercu=1]
"""
import sys, os, math
import numpy as np
import bpy, bmesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

A = dict(sortie="/tmp/atelier/t17/agents/bureau/blender/trousse/out/trousse17_brut.glb",
         samples=128, distance=0.03, apercu=1, nu=200, nv=84, cuire=1, creux=0.0042, s_creux=0.017, sig_creux=0.0042, grands=1.0, roule=0.0025, plis=1.0, k_ao=0.55, g_ao=1.0)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=", 1)
    A[k] = type(A[k])(v)
print(A, flush=True)

# Place sur le bureau (comme la trousse dessinée de chambre-bureau.ts) : repère de la chambre, y en haut
# tour 17 (pc_caisse) : bout avant du fond mesuré de (0,489 ; 0,566) à (0,577 ; 0,537), axe vers la fenêtre
POS = np.array([0.519, 0.752, 0.474])
ROT = math.radians(98.5)  # rotation.y de three.js


def vers_chambre(p):
    """Local (x long, y haut, z vers l'avant du bureau) -> chambre (rotation y de three.js puis translation)."""
    c, s = math.cos(ROT), math.sin(ROT)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    return np.stack([x * c + z * s + POS[0], y + POS[1], -x * s + z * c + POS[2]], axis=-1)


def B(P):
    """Chambre -> Blender (x, -z, y)."""
    return np.stack([P[..., 0], -P[..., 2], P[..., 1]], axis=-1)


lisse = lambda a, b, t: (lambda x: x * x * (3 - 2 * x))(np.clip((t - a) / (b - a), 0, 1))

# ——— Profil de la coupe (demi-largeur w, hauteur y), du milieu du fond jusqu'à l'arête du zip ———
L = 0.160
H = 0.077
CTRL = np.array([
    [0.000, 0.0000], [0.012, 0.0000], [0.026, 0.0000], [0.034, 0.0006], [0.0398, 0.0040],
    [0.0436, 0.0105], [0.0452, 0.0190], [0.0434, 0.0310], [0.0386, 0.0435], [0.0312, 0.0555],
    [0.0226, 0.0655], [0.0136, 0.0722], [0.0060, 0.0757], [0.0000, H],
])


def catmull(P, n):
    """Catmull-Rom centripète échantillonnée finement, puis rééchantillonnée à abscisse curviligne régulière."""
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        for t in np.linspace(0, 1, 40, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(P[-1])
    out = np.array(out)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))])
    return out, s


prof, sprof = catmull(CTRL, 0)
S = sprof[-1]
# Rangs de la coupe : peu sur le fond (caché sur le bureau), serrés sur les flancs
s_fond = 0.026
rangs = np.concatenate([np.linspace(0, s_fond, 7, endpoint=False), np.linspace(s_fond, S, A["nv"])])
NV = len(rangs)
W = np.interp(rangs, sprof, prof[:, 0])
Yp = np.interp(rangs, sprof, prof[:, 1])
W[0] = 0.0
W[-1] = 0.0

# ——— Contour vu de dessus à chaque hauteur : rectangle aux coins arrondis ———
NU = A["nu"]
# fractions de u : demi-flanc avant droit, coin, bout droit, coin, flanc arrière, coin, bout gauche, coin, demi-flanc avant gauche
F = np.array([0.16, 0.04, 0.10, 0.04, 0.32, 0.04, 0.10, 0.04, 0.16])
F = F / F.sum()
bornes = np.concatenate([[0], np.cumsum(F)])


def demi_longueur(yn):
    """Bouts en pente : 10 cm au ras du bureau, bombés de 4 mm à mi-hauteur, 8,6 cm sous le zip."""
    return L / 2 + 0.004 * np.sin(np.pi * np.clip(yn * 1.1, 0, 1)) - 0.0035 * (1 - lisse(0, 0.12, yn)) - 0.014 * lisse(0.45, 1, yn) ** 1.4


def contour(u, w, hl):
    """Point (x, z) du contour pour u dans [0, 1) ; w demi-largeur, hl demi-longueur."""
    rc = 0.4 * w
    a = hl - rc
    b = w - rc
    k = np.searchsorted(bornes, u, side="right") - 1
    k = min(k, 8)
    t = (u - bornes[k]) / F[k]
    if k == 0:
        return t * a, w
    if k == 1:
        th = t * np.pi / 2
        return a + rc * np.sin(th), b + rc * np.cos(th)
    if k == 2:
        return hl, b - 2 * b * t
    if k == 3:
        th = t * np.pi / 2
        return a + rc * np.cos(th), -b - rc * np.sin(th)
    if k == 4:
        return a - 2 * a * t, -w
    if k == 5:
        th = t * np.pi / 2
        return -a - rc * np.sin(th), -b - rc * np.cos(th)
    if k == 6:
        return -hl, -b + 2 * b * t
    if k == 7:
        th = t * np.pi / 2
        return -a - rc * np.cos(th), b + rc * np.sin(th)
    return -a + a * t, w


us = np.arange(NU) / NU
P = np.zeros((NV, NU, 3))
for j in range(NV):
    yn = Yp[j] / H
    hl = demi_longueur(yn)
    for i, u in enumerate(us):
        x, z = contour(u, W[j], hl)
        P[j, i] = (x, Yp[j], z)

# Abscisse curviligne de la coupe (v des UV, en mètres) et position sur la coupe
SV = rangs.copy()
YN = (Yp / H)[:, None] * np.ones((1, NU))
X0 = P[..., 0].copy()
Z0 = P[..., 2].copy()


def normales(Q):
    du = np.roll(Q, -1, axis=1) - np.roll(Q, 1, axis=1)
    dv = np.zeros_like(Q)
    dv[1:-1] = Q[2:] - Q[:-2]
    dv[0] = Q[1] - Q[0]
    dv[-1] = Q[-1] - Q[-2]
    n = np.cross(dv, du)
    # vers l'extérieur
    c = Q - np.array([0, H * 0.4, 0])
    sgn = np.sign(np.sum(n * c, axis=-1, keepdims=True))
    sgn[sgn == 0] = 1
    n = n * sgn
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)


N0 = normales(P)
# rangs dégénérés (fond, arête) : normale verticale
N0[0] = (0, -1, 0)
N0[-1] = (0, 1, 0)

rng = np.random.default_rng(7)
X, Yv, Z = X0, P[..., 1], Z0
AX = np.abs(X)
cote = np.sign(Z0 + 1e-9)
# distance au bout (le long de x) et proximité du bout du zip
hl_haut = demi_longueur(1.0)
d_bout = (L / 2 - AX)          # 0 au bout
pres_bout = 1 - lisse(0.0, 0.05, d_bout)

D = np.zeros((NV, NU))
# 1. Pli en long de part et d'autre du zip : creux de 6 mm à ~1,1 cm sous l'arête (le long de la coupe),
#    bourrelet de 1,5 mm juste au-dessus, contre le ruban ; plus doux vers les bouts, un peu irrégulier
s_arete = SV[-1]
dist_arete = (s_arete - SV)[:, None]
ondule = 1 + 0.18 * np.sin(X * 47 + cote * 1.3) + 0.1 * np.sin(X * 113 + 0.4 + cote)
le_long = (1 - 0.75 * pres_bout) * ondule
D += -A["creux"] * np.exp(-((dist_arete - A["s_creux"]) / A["sig_creux"]) ** 2) * le_long
D += A["roule"] * np.exp(-((dist_arete - 0.0068) / 0.0026) ** 2) * (1 - 0.5 * pres_bout)
# 2. Ventre des flancs qui pousse en bas (tissu mou, trousse pleine), plus marqué au milieu
D += 0.0022 * np.exp(-((YN - 0.3) / 0.22) ** 2) * (1 - pres_bout) * (np.abs(Z0) > 0.5 * W[:, None])

# 3. Plis mous au hasard sur les flancs et les bouts : creux et bourrelets allongés, orientés vers le bout du
#    zip le plus proche (le tissu se rassemble sous le pincement), plus nombreux vers les bouts
def ajouter_pli(cx, cy, cs, ang, long, larg, amp, sur_cote):
    """Pli gaussien allongé, en coordonnées (x le long, hauteur) d'un flanc (cote = +1 ou -1)."""
    m = (cote == sur_cote) & (np.abs(Z0) > 0.25 * W[:, None] + 1e-4)
    dx = X - cx
    dy = Yv - cy
    par = dx * np.cos(ang) + dy * np.sin(ang)
    perp = -dx * np.sin(ang) + dy * np.cos(ang)
    return amp * np.exp(-(perp / larg) ** 2 - (par / long) ** 2) * m


plis = []
for sur_cote in (1, -1):
    for k in range(13):
        vers_bout = 1 if rng.random() > 0.5 else -1
        bord = rng.random() ** 0.7          # 0 au milieu, 1 au bout
        cx = vers_bout * (0.015 + 0.055 * bord)
        cy = H * (0.25 + 0.55 * rng.random())
        # direction vers le bout du zip (x = ±hl_haut, y = H), bruitée
        cible = np.array([vers_bout * hl_haut, H])
        ang = math.atan2(cible[1] - cy, cible[0] - cx) + rng.normal(0, 0.35)
        long = 0.014 + 0.03 * rng.random()
        larg = 0.0035 + 0.003 * rng.random()
        amp = (1 if rng.random() > 0.45 else -1) * (0.0018 + 0.002 * rng.random()) * (0.6 + 0.6 * bord)
        D += A["plis"] * ajouter_pli(cx, cy, sur_cote, ang, long, larg, amp, sur_cote)
    # deux plis couchés en bas, là où le flanc s'affaisse
    for k in range(2):
        cx = (rng.random() - 0.5) * 0.08
        D += A["plis"] * ajouter_pli(cx, H * 0.2, sur_cote, rng.normal(0, 0.12), 0.03, 0.004, -0.0012, sur_cote)

# 3 bis. Deux grands plis en creux sur le flanc avant (pc_caisse : un long pli part du milieu, sous le zip, et
#    descend vers le bout gauche ; un autre, plus court, près du bout droit), et un sur le flanc arrière
D += A["grands"] * ajouter_pli(-0.025, 0.040, 1, math.atan2(0.030, -0.055), 0.05, 0.0045, -0.003, 1)
D += A["grands"] * ajouter_pli(0.062, 0.036, 1, math.atan2(0.03, 0.02), 0.025, 0.004, -0.0024, 1)
D += A["grands"] * ajouter_pli(0.01, 0.038, -1, math.atan2(0.03, 0.05), 0.04, 0.0045, -0.0025, -1)

# 4. Bouts pincés : sous le bout du zip, le panneau du bout se creuse et fait trois plis en éventail
for sgn in (1, -1):
    sur_bout = (np.sign(X0) == sgn) & (AX > L / 2 - 0.035)
    # coordonnées sur le panneau du bout : angle depuis le bout du zip, distance
    dy = H - Yv
    r = np.hypot(Z0, dy)
    th = np.arctan2(Z0, dy + 1e-9)
    env = lisse(0.004, 0.012, r) * (1 - lisse(0.035, 0.06, r)) * lisse(L / 2 - 0.035, L / 2 - 0.012, AX)
    fan = np.zeros_like(r)
    for th_k, a_k in ((-0.75, 0.0014), (-0.3, -0.0018), (0.12, 0.0016), (0.55, -0.0016), (0.95, 0.0012)):
        fan += a_k * np.exp(-((th - th_k * (1 if sgn > 0 else -1)) / 0.16) ** 2)
    D += A["plis"] * fan * env * sur_bout
    # creux du pincement, juste sous le bout du zip
    D += -0.0035 * np.exp(-((r - 0.012) / 0.008) ** 2) * lisse(L / 2 - 0.03, L / 2 - 0.008, AX) * sur_bout * (np.abs(Z0) < 0.6 * W[:, None] + 0.004)


# pas de déplacement sur le fond (posé à plat) ni sur l'arête (cousue au ruban)
D *= lisse(0.004, 0.012, Yv) * (1 - lisse(0.0012, 0.0002, dist_arete))
Q = P + N0 * D[..., None]

# 6. Affaissement : arête basse de 3 mm au milieu, flancs qui s'élargissent un peu en bas, zip qui ondule
mil = np.cos(np.clip(X0 / (L / 2), -1, 1) * np.pi / 2)
Q[..., 1] -= 0.003 * mil * YN ** 2
Q[..., 2] += 0.0009 * np.sin(X0 * 33 + 0.6) * YN ** 4
Q[..., 1] = np.maximum(Q[..., 1], 0.0)
# fond parfaitement à plat
Q[0:3, :, 1] = 0.0

# ——— Fermeture : ruban, dents, curseur, tirette, le long de l'arête finale ———
arete = Q[-1]
# l'arête est le rang du haut (ligne dégénérée parcourue deux fois) : on garde le côté avant, trié en x
ordre = np.argsort(arete[:, 0])
xs_ = arete[ordre, 0]
ys_ = arete[ordre, 1]
zs_ = arete[ordre, 2]
def sur_arete(x):
    return np.array([x, np.interp(x, xs_, ys_), np.interp(x, xs_, zs_)])

xz0, xz1 = -hl_haut + 0.002, hl_haut - 0.002
nz = 90
ligne = np.array([sur_arete(x) for x in np.linspace(xz0, xz1, nz)])


def ruban(ligne, larg, ep, dy=0.0):
    """Bande arrondie (section en demi-ellipse aplatie) le long de la ligne ; renvoie verts, faces, uv."""
    n = len(ligne)
    T = np.gradient(ligne, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    up = np.array([0, 1.0, 0])
    Nl = np.cross(T, up)
    Nl /= np.linalg.norm(Nl, axis=1, keepdims=True)
    Up = np.cross(Nl, T)
    sec = []
    m = 10
    for k in range(m + 1):
        a = np.pi * k / m
        sec.append((np.cos(a) * larg / 2, max(np.sin(a), 0.0) * ep))
    sec += [(-larg / 2 * 0.98, -0.0008), (larg / 2 * 0.98, -0.0008)]
    V = []
    for i in range(n):
        for (sx, sy) in sec:
            V.append(ligne[i] + Nl[i] * sx + Up[i] * (sy + dy))
    ns = len(sec)
    Fc, Uv = [], []
    long = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ligne, axis=0), axis=1))])
    for i in range(n - 1):
        for k in range(ns):
            k2 = (k + 1) % ns
            Fc.append([i * ns + k, i * ns + k2, (i + 1) * ns + k2, (i + 1) * ns + k])
            Uv.append([(long[i], k / ns * 0.02), (long[i], k2 / ns * 0.02), (long[i + 1], k2 / ns * 0.02), (long[i + 1], k / ns * 0.02)])
    # bouchons
    for i, rev in ((0, True), (n - 1, False)):
        f = [i * ns + k for k in range(ns)]
        Fc.append(f[::-1] if rev else f)
        Uv.append([(0.0, 0.0)] * ns)
    return np.array(V), Fc, Uv, T, Nl, Up


rv, rf, ru, T_, N_, U_ = ruban(ligne, 0.0095, 0.0016, dy=-0.0004)

# dents : petits pavés arrondis en quinconce, au sommet du ruban (pas de 2,0 mm, dents de 1,3 mm)
def pave(c, ax, ay, az, dx, dy, dz):
    V, Fc = [], []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                V.append(c + ax * sx * dx + ay * sy * dy + az * sz * dz)
    quads = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    return np.array(V), quads


dv_, df_, du_ = [], [], []
pas = 0.0020
long_z = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ligne, axis=0), axis=1))])
nd = int(long_z[-1] / pas)
for k in range(nd):
    sk = (k + 0.5) * pas
    i = min(np.searchsorted(long_z, sk) - 1, nz - 2)
    i = max(i, 0)
    f = (sk - long_z[i]) / max(long_z[i + 1] - long_z[i], 1e-9)
    c = ligne[i] * (1 - f) + ligne[i + 1] * f
    t = T_[i]; nl = N_[i]; up = U_[i]
    alt = 1 if k % 2 else -1
    c = c + up * 0.0016 + nl * alt * 0.0006
    v, q = pave(c, t, up, nl, 0.00062, 0.00055, 0.0019)
    # flancs du pavé un peu rentrés en haut (dent bombée)
    v = v.copy()
    for vi in range(8):
        if np.dot(v[vi] - c, up) > 0:
            v[vi] -= (v[vi] - c - up * np.dot(v[vi] - c, up)) * 0.25
    base = len(dv_) * 0
    dv_.append(v)
    df_.append(q)

# curseur : à 2,2 cm du bout gauche, à cheval sur le ruban
xc = xz0 + 0.022
cC = sur_arete(xc)
cv, cq = [], []
ic = int(np.clip(np.searchsorted(ligne[:, 0], xc), 1, nz - 2))
tC, nC, uC = T_[ic], N_[ic], U_[ic]

# tirette : sangle noire qui part du curseur et pend sur le flanc avant
def sangle(points, larg, ep):
    pts = np.array(points)
    # lissage de Chaikin
    for _ in range(3):
        Qn = [pts[0]]
        for a, b in zip(pts[:-1], pts[1:]):
            Qn += [0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b]
        Qn.append(pts[-1])
        pts = np.array(Qn)
    T = np.gradient(pts, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    lat = np.cross(T, np.array([0, 1.0, 0.0]))
    lat = np.where(np.linalg.norm(lat, axis=1, keepdims=True) < 1e-6, np.array([1.0, 0, 0]), lat)
    lat /= np.linalg.norm(lat, axis=1, keepdims=True)
    # la sangle est à plat contre le flanc : sa largeur suit x
    lat = np.tile(np.array([1.0, 0, 0]), (len(pts), 1))
    nrm = np.cross(lat, T)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
    V = []
    for i in range(len(pts)):
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            V.append(pts[i] + lat[i] * sx * larg / 2 + nrm[i] * sy * ep / 2)
    Fc = []
    for i in range(len(pts) - 1):
        for k in range(4):
            k2 = (k + 1) % 4
            Fc.append([i * 4 + k, i * 4 + k2, (i + 1) * 4 + k2, (i + 1) * 4 + k])
    Fc.append([3, 2, 1, 0])
    n = len(pts) - 1
    Fc.append([n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3])
    return np.array(V), Fc


# point du flanc avant à la hauteur y, au x du curseur (premier croisement en partant de l'arête)
def flanc_avant(x, y):
    # rang dont la hauteur au milieu de l'avant est la plus proche, puis sommet de l'avant le plus proche en x
    j = int(np.argmin(np.abs(Q[:, 0, 1] - y)))
    i = int(np.argmin(np.abs(Q[j, :, 0] - x) + 10 * (Q[j, :, 2] < 0)))
    return Q[j, i]


p_haut = cC + uC * 0.004 + nC * 0.002
pts_t = [p_haut]
for y in (0.070, 0.064, 0.057, 0.050):
    p = flanc_avant(xc - 0.002, y)
    n_out = np.array([0, 0, 1.0])
    pts_t.append(p + n_out * 0.0022)
tv_, tf_ = sangle(pts_t, 0.0085, 0.0016)

# ——— Blender : objets, matériaux, cuisson de l'ombre des plis ———
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def materiau(nom, rgb=(0.5, 0.5, 0.5)):
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom)
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb, 1)
    return m


def objet(nom, Vl, faces, uvs, mats, mat_idx=None, lisser=True):
    me = bpy.data.meshes.new(nom)
    Vb = B(vers_chambre(np.asarray(Vl)))
    me.from_pydata([tuple(v) for v in Vb], [], faces)
    me.validate()
    uvl = me.uv_layers.new(name="UVMap")
    for fi, p in enumerate(me.polygons):
        p.use_smooth = lisser
        for k, li in enumerate(p.loop_indices):
            uvl.data[li].uv = uvs[fi][k]
        if mat_idx is not None:
            p.material_index = mat_idx[fi]
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(nom, me)
    sc.collection.objects.link(ob)
    return ob


# corps : grille (NV x NU), u périodique ; UV en mètres (u : longueur du contour depuis le milieu de l'avant)
Vc = Q.reshape(-1, 3)
faces, uvs = [], []
# longueur du contour par rang (pour u en mètres)
Lu = np.zeros((NV, NU + 1))
for j in range(NV):
    seg = np.linalg.norm(np.diff(np.vstack([P[j], P[j][:1]]), axis=0), axis=1)
    Lu[j, 1:] = np.cumsum(seg)
# au fond et à l'arête le contour dégénère : u reprend celui du rang voisin
for j in (0, NV - 1):
    Lu[j] = Lu[1] if j == 0 else Lu[NV - 2]
# centré sur l'avant : u de -P/2 à P/2 (la couture des UV est au milieu de l'arrière, contre le classeur)
for j in range(NV):
    Lu[j] -= 0.0
for j in range(NV - 1):
    for i in range(NU):
        i2 = (i + 1) % NU
        a, b, c, d = j * NU + i, j * NU + i2, (j + 1) * NU + i2, (j + 1) * NU + i
        faces.append([a, b, c, d])
        uvs.append([(Lu[j, i], SV[j]), (Lu[j, i + 1], SV[j]), (Lu[j + 1, i + 1], SV[j + 1]), (Lu[j + 1, i], SV[j + 1])])
m_feutrine = materiau("feutrine", (0.62, 0.12, 0.14))
corps = objet("trousse", Vc, faces, uvs, [m_feutrine])
# soude les rangs dégénérés (fond et arête) : sinon des sommets superposés gardent des normales opposées
bm = bmesh.new()
bm.from_mesh(corps.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(corps.data)
bm.free()
for p in corps.data.polygons:
    p.use_smooth = True

m_zip = materiau("zip", (0.02, 0.02, 0.02))
m_curseur = materiau("curseur", (0.3, 0.3, 0.3))
m_tirette = materiau("tirette", (0.01, 0.01, 0.01))
zip_ob = objet("zip", rv, rf, ru, [m_zip])
# dents dans le même objet que le ruban (matériau du zip)
Vd = np.vstack(dv_)
Fd = []
for k, q in enumerate(df_):
    Fd += [[k * 8 + x for x in f] for f in q]
dents_ob = objet("dents", Vd, Fd, [[(0, 0)] * 4] * len(Fd), [m_zip], lisser=False)
# curseur : pavé arrondi (biseau) à cheval sur le ruban, plus une languette
bmC = bmesh.new()
bmesh.ops.create_cube(bmC, size=1.0)
cvs = []
for v in bmC.verts:
    lx, ly, lz = v.co.x, v.co.y, v.co.z
    p = cC + tC * lx * 0.016 + nC * ly * 0.0105 + uC * (lz * 0.0058 + 0.0025)
    v.co = tuple(B(vers_chambre(p)))
bmesh.ops.bevel(bmC, geom=list(bmC.edges), offset=0.0016, segments=3, affect="EDGES", profile=0.5)
meC = bpy.data.meshes.new("curseur")
bmC.to_mesh(meC)
bmC.free()
meC.uv_layers.new(name="UVMap")
meC.materials.append(m_curseur)
curseur_ob = bpy.data.objects.new("curseur", meC)
sc.collection.objects.link(curseur_ob)
for p in meC.polygons:
    p.use_smooth = True
tir_ob = objet("tirette", tv_, tf_, [[(0, 0)] * 4] * len(tf_), [m_tirette])

# ——— Cuisson de l'occlusion ambiante sur le corps (le bureau et le zip font de l'ombre) ———
if A["cuire"]:
    plan = bpy.data.meshes.new("bureau")
    cz = vers_chambre(np.array([0.0, 0.0, 0.0]))
    e = 0.3
    pts = [B(np.array([cz[0] - e, POS[1], cz[2] - e])), B(np.array([cz[0] + e, POS[1], cz[2] - e])), B(np.array([cz[0] + e, POS[1], cz[2] + e])), B(np.array([cz[0] - e, POS[1], cz[2] + e]))]
    plan.from_pydata([tuple(p) for p in pts], [], [[0, 1, 2, 3]])
    plan_ob = bpy.data.objects.new("bureau", plan)
    sc.collection.objects.link(plan_ob)
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = A["samples"]
    sc.world = bpy.data.worlds.new("monde")
    sc.world.light_settings.distance = A["distance"]
    sc.render.bake.target = "VERTEX_COLORS"
    sc.render.bake.margin = 0
    me = corps.data
    at = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
    me.color_attributes.active_color = at
    for x in bpy.data.objects:
        x.select_set(False)
    corps.select_set(True)
    bpy.context.view_layer.objects.active = corps
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    at = me.color_attributes["ao"]
    ao = np.array([at.data[i].color[0] for i in range(len(me.vertices))])
    hauteur = np.array([v.co.z for v in me.vertices]) - POS[1]
    vis = hauteur > 0.004
    st = lambda a: [round(float(np.percentile(a, q)), 3) for q in (1, 5, 10, 25, 50, 75, 90, 99)]
    print("AO brute (flancs)", st(ao[vis]), flush=True)
    # ombre des plis : 1 - k (1 - ao)^g, sur les flancs ; valeur gardée telle quelle (≤ 1)
    c = 1 - A["k_ao"] * (1 - np.clip(ao, 0, 1)) ** A["g_ao"]
    c = np.clip(c, 0.35, 1.0)
    print("couleur stockée (flancs)", st(c[vis]), flush=True)
    for i in range(len(me.vertices)):
        at.data[i].color = (c[i], c[i], c[i], 1.0)
    bpy.data.objects.remove(plan_ob, do_unlink=True)

# un seul objet par matériau : dents fondues avec le ruban
for x in bpy.data.objects:
    x.select_set(False)
zip_ob.select_set(True)
dents_ob.select_set(True)
bpy.context.view_layer.objects.active = zip_ob
bpy.ops.object.join()

for o in bpy.data.objects:
    if o.type != "MESH" or o == corps:
        continue
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
for x in bpy.data.objects:
    x.select_set(True)
bpy.context.view_layer.objects.active = corps
bpy.ops.export_scene.gltf(filepath=A["sortie"], export_format="GLB", use_selection=True, export_yup=True,
                          export_normals=True, export_texcoords=True, export_vertex_color="ACTIVE",
                          export_all_vertex_colors=False, export_materials="EXPORT", export_apply=True)
tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
print("écrit", A["sortie"], "triangles", tri, "sommets corps", len(corps.data.vertices), flush=True)
np.save(os.path.splitext(A["sortie"])[0] + "_Q.npy", Q)

if A["apercu"]:
    import apercu_trousse
    apercu_trousse.rendre(os.path.splitext(A["sortie"])[0], POS)
