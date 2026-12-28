"""Élastiques rangés, tour 6 : trois super bandes plates en latex, chacune repliée en boucle plate (quatre tours
d'un ovale allongé de 24 x 8 cm, tours décalés en tuiles, le dernier repasse en travers par-dessus), une demi-torsion
à un bout pour deux d'entre elles ; les trois en éventail sur la moitié avant du tapis plié, la verte dessous.
Hauteurs par carte de hauteur (chaque ruban s'appuie sur ce qui est dessous). UV en mètres, coordonnées de la chambre."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import *

A = dict(ep=0.0009, pas=0.0044, sortie="elastiques6", apercu=1, vues="vp,bas_e,dessus_e,cadre_e", graine=3, sac="")
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("="); A[k] = type(A[k])(v)
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(A["graine"])

# Tapis (groupe « elastiques » du site, en coordonnées de la pièce) : centre, angle, demi-côtés
TC = dict(x=0.27, z=2.58, a=0.1, hx=0.24, hz=0.2)
def monde(lx, lz):
    ca, sa = math.cos(TC["a"]), math.sin(TC["a"])
    return TC["x"] + lx * ca + lz * sa, TC["z"] - lx * sa + lz * ca
def local(x, z):
    ca, sa = math.cos(TC["a"]), math.sin(TC["a"])
    dx, dz = x - TC["x"], z - TC["z"]
    return dx * ca - dz * sa, dx * sa + dz * ca
def tapis(x, z):
    lx, lz = local(x, z)
    dedans = (np.abs(lx - 0.004) < TC["hx"] - 0.006) & (np.abs(lz - 0.003) < TC["hz"] - 0.004)
    return np.where(dedans, 0.0200, np.where((np.abs(lx) < TC["hx"]) & (np.abs(lz) < TC["hz"]), 0.0102, 0.0))

# Bandes : (nom, couleur d'aperçu, largeur, centre local (lx, lz), angle par rapport à l'axe z local (degrés), torsion)
BANDES = [
    dict(nom="vert", col="#8fc9a6", w=0.020, c=(0.078, 0.010), ang=8.0, tors=(3, "B"), L=0.250, E=1.0),
    dict(nom="rose", col="#d08990", w=0.016, c=(0.112, -0.014), ang=-3.0, tors=(3, "A"), L=0.236, E=-1.0),
    dict(nom="violet", col="#9686c2", w=0.013, c=(0.146, 0.006), ang=-13.0, tors=(3, "B"), L=0.244, E=1.2),
]
ep = A["ep"]
g = 0.0015
gx = np.arange(0.0, 0.56, g); gz = np.arange(2.30, 2.88, g)
GX, GZ = np.meshgrid(gx, gz, indexing="ij")
H0 = tapis(GX, GZ)                      # support fixe
Hb = H0.copy()                          # support + bandes déjà posées (autres bandes)

def lisse(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

def stade(R, h, phi):
    """Point d'un stade (demi-largeur R, demi-longueur droite h) à la fraction phi de son périmètre, départ sur le côté
    x = +R près du bout A (z = +h), sens : vers A, tour de A, côté x = -R, tour de B, côté x = +R."""
    P = 4 * h + 2 * math.pi * R
    s = (phi % 1.0) * P
    s0 = 0.15 * 2 * h                    # départ un peu avant le bout A
    s = (s + (2 * h - s0)) % P           # repère : 0 en (R, -h)
    if s < 2 * h:
        return R, -h + s, 0.0, 1.0
    s -= 2 * h
    if s < math.pi * R:
        t = s / R
        return R * math.cos(t), h + R * math.sin(t), -math.sin(t), math.cos(t)
    s -= math.pi * R
    if s < 2 * h:
        return -R, h - s, 0.0, -1.0
    s -= 2 * h
    t = s / R + math.pi
    return R * math.cos(t), -h + R * math.sin(t), -math.sin(t), math.cos(t)

def section(w, ep):
    r = ep / 2; a = w / 2 - r
    pts = [(-a, r), (a, r), (a + r * 0.7071, r * 0.7071), (a + r, 0.0), (a + r * 0.7071, -r * 0.7071), (a, -r), (-a, -r),
           (-a - r * 0.7071, -r * 0.7071), (-a - r, 0.0), (-a - r * 0.7071, r * 0.7071)]
    pts = np.array(pts)
    per = np.linalg.norm(np.roll(pts, -1, 0) - pts, axis=1)
    return pts, np.concatenate([[0], np.cumsum(per)])

def chemin(b):
    """Ligne moyenne d'une bande : 4 tours en tuiles vers l'intérieur, puis le bout du dernier tour repasse en travers
    vers l'extérieur et rejoint le départ. Renvoie x, z (monde), latéral (monde, dans le plan), abscisse de tour tau."""
    w = b["w"]
    De = 0.07 * w                       # décalage d'un tour au suivant (tours presque empilés)
    R0 = w / 2 + 3 * De + 0.0055        # demi-largeur (ligne moyenne) du tour extérieur
    h = b["L"] / 2 - R0                 # bout à bout
    dec = [rng.uniform(-0.13, 0.13) * w for _ in range(4)]   # chaque tour un peu à côté du précédent
    dec.append(dec[0])
    E = abs(b["E"]) * w                 # la boucle de fermeture sort du paquet sur le côté
    taus = []
    t = 0.0
    P0 = 4 * h + 2 * math.pi * R0
    n_tour = int(round(P0 / A["pas"]))
    taus = np.arange(0, 4 * n_tour) / n_tour
    # variations lentes par tour (pas un catalogue)
    var = [(rng.normal(0, 0.0014), rng.normal(0, 0.004), rng.normal(0, 0.0012), rng.normal(0, 0.014)) for _ in range(4)]
    var.append(var[0])
    X, Z, LX, LZ = [], [], [], []
    ca0, sa0 = math.cos(math.radians(b["ang"])), math.sin(math.radians(b["ang"]))
    for tau in taus:
        k = int(tau); f = tau - k
        # retrait : palier par tour, transition sur la fin du tour (côté x = +R, avant le bout A)
        tr = lisse((f - 0.80) / 0.20)
        ins = De * (k + tr) + dec[k] * (1 - tr) + dec[k + 1] * tr
        ins += 0.0011 * math.sin(4 * math.pi * tau + 0.9 * math.sin(math.pi * tau / 2))
        if k == 3:                      # dernier tour : sort du paquet par-dessus, sur le côté
            ins = De * 3 + dec[3] - (De * 3 + dec[3] - dec[0] + E) * lisse((f - 0.70) / 0.24)
        if k == 0:
            ins = ins - E * (1 - lisse(f / 0.16))
        vk = [var[min(k, 4)][i] * (1 - tr) + var[min(k + 1, 4)][i] * tr for i in range(4)]
        R = R0 - ins + vk[0]
        hh = h - 0.55 * ins + vk[1]
        x, z, tx, tz = stade(R, hh, f)
        # légère poire : le bout A un peu plus large que B
        x *= 1 + 0.04 * z / max(h, 1e-6)
        dx, dz = vk[2], vk[2] * 0.7
        rot = vk[3]
        cr, sr = math.cos(rot), math.sin(rot)
        x, z = x * cr - z * sr + dx, x * sr + z * cr + dz
        tx, tz = tx * cr - tz * sr, tx * sr + tz * cr
        # repère de la bande -> tapis (local) -> monde
        lx = b["c"][0] + x * ca0 + z * sa0
        lz = b["c"][1] - x * sa0 + z * ca0
        X.append(lx); Z.append(lz)
    X = np.array(X); Z = np.array(Z)
    W_ = np.array([monde(a, c) for a, c in zip(X, Z)])
    X, Z = W_[:, 0], W_[:, 1]
    # lissage cyclique léger puis tangentes et latéral
    for _ in range(3):
        X = 0.25 * np.roll(X, 1) + 0.5 * X + 0.25 * np.roll(X, -1)
        Z = 0.25 * np.roll(Z, 1) + 0.5 * Z + 0.25 * np.roll(Z, -1)
    Tx, Tz = np.roll(X, -1) - np.roll(X, 1), np.roll(Z, -1) - np.roll(Z, 1)
    n = np.hypot(Tx, Tz); Tx, Tz = Tx / n, Tz / n
    return X, Z, -Tz, Tx, taus, n_tour

def lisse_ferme(y, n):
    k = np.exp(-0.5 * (np.arange(-3 * n, 3 * n + 1) / n) ** 2); k /= k.sum()
    yp = np.concatenate([y[-3 * n:], y, y[:3 * n]])
    return np.convolve(yp, k, mode="same")[3 * n:-3 * n]

def ij(x, z):
    return (np.clip(np.round((x - gx[0]) / g).astype(int), 0, len(gx) - 1),
            np.clip(np.round((z - gz[0]) / g).astype(int), 0, len(gz) - 1))

rubans = {}
for b in BANDES:
    w = b["w"]
    X, Z, Lx, Lz, taus, n_tour = chemin(b)
    m = len(X)
    # torsion : demi-tour du ruban autour de sa ligne moyenne, sur 5 cm, au bout A ou B du tour donné
    alpha = np.zeros(m)
    if b["tors"]:
        tk, bout = b["tors"]
        # fraction du tour au milieu du bout : A vers 0,15·2h/P... on le cherche géométriquement (z local max/min)
        idx = np.arange(tk * n_tour, (tk + 1) * n_tour)
        lzs = np.array([local(X[i], Z[i])[1] for i in idx])
        rel = lzs - b["c"][1]
        i_mil = idx[np.argmax(rel) if bout == "A" else np.argmin(rel)]
        L5 = int(0.065 / A["pas"])
        s_ = (np.arange(m) - i_mil)
        alpha = math.pi * lisse((s_ + L5 / 2) / L5)
        alpha = np.where(np.arange(m) > i_mil + L5, math.pi, alpha)
        alpha = np.where(np.arange(m) < i_mil - L5, 0.0, alpha)
        # le ruban reste retourné jusqu'au bout du chemin ; à la fermeture on décale la section d'un demi-tour
    # hauteurs : pose dans l'ordre du chemin ; un échantillon ignore ce qu'ont posé ses voisins de chemin
    Hown = np.full(H0.shape, -1.0); Wown = np.full(H0.shape, -10 ** 6, dtype=np.int64)
    Hown2 = np.full(H0.shape, -1.0); Wown2 = np.full(H0.shape, -10 ** 6, dtype=np.int64)
    offs = np.linspace(-w / 2, w / 2, 7)
    yc = np.zeros(m); yl = np.zeros(m); yr = np.zeros(m)
    voisin = int(0.06 / A["pas"])
    for i in range(m):
        xs = X[i] + offs * Lx[i]; zs = Z[i] + offs * Lz[i]
        ii, jj = ij(xs, zs)
        base = Hb[ii, jj]
        d1 = np.abs(Wown[ii, jj] - i); d1 = np.minimum(d1, m - d1)
        d2 = np.abs(Wown2[ii, jj] - i); d2 = np.minimum(d2, m - d2)
        own = np.where(d1 > voisin, Hown[ii, jj], np.where(d2 > voisin, Hown2[ii, jj], -1.0))
        sup = np.maximum(base, own)
        ca = abs(math.cos(alpha[i])); sa = abs(math.sin(alpha[i]))
        # bande retournée sur la tranche : elle s'appuie par son bord le plus bas
        yc[i] = sup.max() + sa * w / 2 * 0.92 + ca * ep / 2
        yl[i], yr[i] = sup[:2].max(), sup[-2:].max()
        # écrire le dessus de ce ruban
        top = yc[i] + ca * ep / 2 + sa * w / 2
        for o in np.linspace(-w / 2, w / 2, 9) * max(ca, 0.25):
            for f in (0.0, 0.5):
                xx = X[i] + o * Lx[i] + f * (X[(i + 1) % m] - X[i]); zz = Z[i] + o * Lz[i] + f * (Z[(i + 1) % m] - Z[i])
                a_, c_ = ij(np.array([xx]), np.array([zz]))
                a_, c_ = a_[0], c_[0]
                if top > Hown[a_, c_]:
                    Hown2[a_, c_], Wown2[a_, c_] = Hown[a_, c_], Wown[a_, c_]
                    Hown[a_, c_], Wown[a_, c_] = top, i
                elif top > Hown2[a_, c_]:
                    Hown2[a_, c_], Wown2[a_, c_] = top, i
    ymin = yc.copy()
    y = yc.copy()
    for _ in range(30):
        y = np.maximum(ymin, lisse_ferme(y, 3))
    roll = np.clip(np.arctan2(lisse_ferme(yr - yl, 2), w), -0.2, 0.2) * np.cos(alpha) ** 2
    rubans[b["nom"]] = dict(X=X, Z=Z, Lx=Lx, Lz=Lz, y=y, roll=roll, alpha=alpha, w=w)
    # cette bande devient support des suivantes
    Hb = np.maximum(Hb, Hown)
    print(b["nom"], "points", m, "longueur", round(float(np.sum(np.hypot(np.diff(X), np.diff(Z)))), 3), "haut", round(float(y.max()), 4))

# ——— maillage ———
sc = reset()
morceaux, mats = [], []
for bi, b in enumerate(BANDES):
    r = rubans[b["nom"]]
    pts, sv = section(b["w"], ep)
    ns = len(pts)
    X, Z, Lx, Lz, y, roll, alpha = r["X"], r["Z"], r["Lx"], r["Lz"], r["y"], r["roll"], r["alpha"]
    m = len(X)
    V = []
    for i in range(m):
        lat0 = np.array([Lx[i], 0.0, Lz[i]]); up = np.array([0.0, 1.0, 0.0])
        a = roll[i] + alpha[i]
        lat = lat0 * math.cos(a) + up * math.sin(a)
        nor = -lat0 * math.sin(a) + up * math.cos(a)
        ctr = np.array([X[i], y[i], Z[i]])
        for (pl, pn) in pts:
            V.append(B(*(ctr + pl * lat + pn * nor)))
    su = np.concatenate([[0], np.cumsum(np.hypot(np.diff(X), np.diff(Z)))])
    Ltot = su[-1] + math.hypot(X[0] - X[-1], Z[0] - Z[-1])
    F, U = [], []
    decal = ns // 2 if abs(alpha[-1] - alpha[0]) > 1 else 0     # demi-tour du ruban à la fermeture
    for i in range(m):
        i2 = (i + 1) % m
        u1 = su[i]; u2 = su[i2] if i2 else Ltot
        for j in range(ns):
            j2 = (j + 1) % ns
            if i2 == 0:
                a2, b2 = (j + decal) % ns, (j2 + decal) % ns
            else:
                a2, b2 = j, j2
            F.append([i * ns + j, i * ns + j2, i2 * ns + b2, i2 * ns + a2])
            U.append([(u1, sv[j]), (u1, sv[j + 1]), (u2, sv[j + 1]), (u2, sv[j])])
    morceaux.append((np.array(V), F, U, bi)); mats.append(b["nom"])
for b in BANDES:
    couleur_materiau(b["nom"], b["col"], 0.45)
ob = objet_final("elastiques", morceaux, mats)
bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
print("triangles élastiques", triangles(ob))
C_ = np.array([CH(v.co) for v in ob.data.vertices]); print("boîte élastiques", C_.min(0).round(3), C_.max(0).round(3))
exporter([ob], f"{OUT}/out/{A['sortie']}_brut.glb")
if A["apercu"]:
    import json, rendu
    S = json.load(open(f"{OUT}/tmp/scene.json"))
    def maillage(nom, pos, idx):
        Pp = np.array(pos).reshape(-1, 3)
        Fm = [idx[i:i + 3] for i in range(0, len(idx), 3)] if idx else [[i, i + 1, i + 2] for i in range(0, len(Pp), 3)]
        me = bpy.data.meshes.new(nom); me.from_pydata([B(*p) for p in Pp], [], Fm)
        o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o)
        for p in me.polygons: p.use_smooth = True
        return o
    for mm in S["objets"]["elastiques"]:
        if mm["mat"][0].split("|")[1] == "46474b":
            maillage("tapis", mm["pos"], mm["idx"])
    for k, mm in enumerate(S["objets"]["halteres"]):
        if "disk" in mm["mat"][0] or "handle" in mm["mat"][0]:
            maillage(f"haltere_{k}", mm["pos"], mm["idx"])
    for k, mm in enumerate(S["objets"]["bibliotheque"]):
        maillage(f"biblio_{k}", mm["pos"], mm["idx"])
    if A["sac"]:
        bpy.ops.import_scene.gltf(filepath=A["sac"])
    rendu.preparer([])
    for o in list(sc.objects):
        if o.type != "MESH" or o == ob: continue
        if o.name.startswith("sac"):
            o.data.materials.clear(); o.data.materials.append(rendu.materiau("sac_r", rendu.srgb("#3a3634"), 0.8, 0.4)); continue
        col = {"tapis": "#5a5b60"}.get(o.name, "#26272a" if o.name.startswith("haltere") else "#eeeeea")
        o.data.materials.clear(); o.data.materials.append(rendu.materiau("m_" + o.name, rendu.srgb(col), 0.8, 0.0))
    for i, b in enumerate(BANDES):
        ob.data.materials[i] = rendu.materiau("r_" + b["nom"], rendu.srgb(b["col"]), 0.45, 0.2)
    boite("sol", (-0.5, 1.6), (-0.3, 0.0), (1.8, 3.45), collision=False)
    boite("mur", (-0.3, 0.0), (-0.3, 1.2), (1.8, 3.45), collision=False)
    for o in sc.objects:
        if o.name in ("sol", "mur"):
            o.data.materials.append(rendu.materiau("m_" + o.name, rendu.srgb("#8a5a32" if o.name == "sol" else "#e8e6e1"), 0.7, 0.0))
    rendu.VUES["vp"] = ((1.9, 1.5, 1.2), (0.25, 0.06, 2.60), 19)
    rendu.VUES["bas_e"] = ((0.95, 0.35, 2.35), (0.2, 0.04, 2.62), 40)
    rendu.VUES["dessus_e"] = ((0.32, 0.9, 2.60), (0.27, 0.0, 2.60), 42)
    rendu.VUES["cadre_e"] = ((1.30, 0.95, 2.45), (0.25, 0.05, 2.62), 48)
    for v in A["vues"].split(","):
        rendu.rendre(f"{OUT}/apercus/{A['sortie']}_{v}.png", v, 800, 560)
print("fini")
