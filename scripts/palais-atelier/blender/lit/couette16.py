"""Couette du lit fait, tour 16 (d'après couette15.py) : dessinée (pas simulée), en coordonnées de la chambre.

Tour 16 (juges du tour 15) : trois plis courts sur le rabat côté chevet, dont deux passent l'arête du matelas
(le rabat du premier plan de yeux-chevet était une masse lisse) ; petits plis nets de percale sur le dessus
(2,5 à 4 mm, crête de 3 à 4 mm) ; retour du rabat aminci à 2 cm sur le flanc (une colonne d'épaisseur égale).
Grille plus fine (4 mm) pour que les crêtes restent nettes.

Tour 15 :

D'après couette6.py (tour 6), refaite pour les juges du tour 14 :
- couette garnie : 4 cm sur le dessus, 5 cm sur l'arête du matelas côté chambre, avant la retombée ;
- longs plis à crête étroite (10 à 14 mm de haut, 40 à 70 cm de long), en biais depuis l'oreiller ;
- retombée côté chambre presque droite, avec deux ou trois grands drapés inégaux (15 à 25 cm) ;
- au pied, la couette s'arrête 3 cm avant le pied de lit (on voit son haut), sauf le coin côté chambre qui pend.
Grille fine (4,5 mm) puis décimation (les sommets restent où la surface tourne). UV en mètres.
Sorties : out/couette15_brut.glb, tmp/champ15.npz (relief des plis par sommet, pour la cuisson)."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import *

ARGS = dict(
    XW=2.628, ZH=2.965, ZFIN=1.62, y0=0.5625, xe=1.77, Rs=0.085, Rw=0.05, xwe=2.575,
    hem_s=0.27, flare_s=9.0, e0=0.040, e_arete=0.052, er=0.030, rabat=0.25, marche=0.040,
    garn=0.0012, larges=0.0035, moyens=0.0018, en=0.03, plis=1.0, drapes=1.0, pend=0.05, graine=15,
    fin=0.004, gros=0.007, bas=4, ratio=0.11, sortie="couette16", apercu=1, amincit=0.35, percale=1.0,
    vues="objet_lit,cote,pied,yeux_lit", oreiller="",
)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=")
    ARGS[k] = type(ARGS[k])(v)
A = ARGS
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(A["graine"])

# ——— Étendue de la nappe (coordonnées de tissu, en mètres) ———
# s : en travers, 0 au bord côté mur ; t : en long, 0 au pli du rabat (tête), Lg au bout du pied.
y0 = A["y0"]
W_top = A["XW"] - A["xe"]
long_ret = A["Rs"] * math.pi / 2 + (y0 - A["Rs"] - A["hem_s"])
W = W_top + long_ret
Lg = A["ZH"] - A["ZFIN"]
print(f"nappe {W:.3f} x {Lg:.3f} m (dessus {W_top:.3f}, retombée {long_ret:.3f})")

def pas_variable(longueur, zones, fin, gros):
    xs = [0.0]
    while xs[-1] < longueur - 1e-9:
        x = xs[-1]
        dmin = min([0 if a <= x <= b else min(abs(x - a), abs(x - b)) for a, b in zones] + [1e9])
        k = np.clip(dmin / 0.05, 0, 1)
        xs.append(min(longueur, x + fin + (gros - fin) * k))
    xs = np.array(xs)
    if longueur - xs[-2] < 0.4 * fin:
        xs = np.delete(xs, -2)
    return xs

# fin sur tout le dessus et l'arête (les plis), un peu plus lâche au bas de la retombée
su = pas_variable(W, [(0, W_top + A["Rs"] * 1.8)], A["fin"], A["gros"])
tv = pas_variable(Lg, [(0, Lg)], A["fin"], A["gros"])
ms, ns = len(su), len(tv)
S, T = np.meshgrid(su, tv)
print("grille", ns, "x", ms, "=", ns * ms)

def bruit(lam, n=8):
    h = np.zeros(S.shape)
    for _ in range(n):
        ang = rng.uniform(0, np.pi); ph = rng.uniform(0, 2 * np.pi); l = lam * rng.uniform(0.75, 1.3)
        h += np.cos(2 * np.pi * (math.cos(ang) * S + math.sin(ang) * T) / l + ph)
    return h / math.sqrt(n / 2)

def lisse(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)

# ——— Face du dessous : drapé (roulé sur l'arête côté chambre, plat au pied) ———
xf = A["XW"] - S
zf = A["ZH"] - T
ox = np.minimum(0.0, xf - A["xe"])
d = -ox
R = A["Rs"]
arc = R * np.pi / 2
phi = np.minimum(d, arc) / R
hz = R * np.sin(phi)
yy = y0 - R + R * np.cos(phi)
dp = np.maximum(0.0, d - arc)
flare = math.radians(A["flare_s"])
nb = 24
lat = np.zeros_like(dp); dwn = np.zeros_like(dp)
for k in range(nb):
    x0 = dp * (k + 0.5) / nb
    b = flare * lisse(x0 / 0.20)
    lat += np.sin(b) * dp / nb
    dwn += np.cos(b) * dp / nb
X = np.maximum(xf, A["xe"]) - (hz + lat)
Y = yy - dwn
Z = zf.copy()
# au pied, la retombée pend un peu au-delà du bout du dessus (coin côté chambre, à côté du pied de lit)
w_pied = lisse((T - (Lg - 0.32)) / 0.32)
Z = Z - A["pend"] * lisse(dp / 0.22) * w_pied ** 1.5
# le bout du dessus suit l'arrondi du matelas (rayon 5 cm, bord à z = 1,595)
zm = 1.645
Y = Y - np.where(Z < zm, 0.05 - np.sqrt(np.maximum(0.0, 0.05 ** 2 - (zm - np.minimum(Z, zm)) ** 2)), 0.0) * (dp <= 0)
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
    if n[ns // 2, ms // 4, 1] < 0:
        n = -n
    return n

N0 = normales(P)
# ——— Retombée : deux ou trois grands drapés inégaux, ourlet presque droit ———
# (centre en z, demi-largeur, amplitude vers la chambre, penche sur la hauteur)
DRAPES = [(1.93, 0.13, 0.038, 0.020), (2.47, 0.10, 0.026, -0.014), (2.81, 0.075, 0.014, 0.008)]
prof_d = lisse(dp / 0.20) ** 1.2
D = np.zeros(S.shape)
for zc, hw, amp, pen in DRAPES:
    c = zc + pen * prof_d
    t = (Z - c) / hw
    bosse = np.where(np.abs(t) < 1, np.cos(t * np.pi / 2) ** 2, 0.0)
    flancs = np.exp(-((np.abs(t) - 1.2) / 0.38) ** 2)
    D += amp * (bosse - 0.20 * flancs)
# une ondulation très lente, pour que le panneau ne soit pas plat
D += 0.004 * bruit(0.9, 3) + 0.004
D *= A["drapes"] * prof_d * (dp > 0)
P = P + N0 * D[..., None]
P[..., 1] += 0.12 * np.clip(D, 0, None)          # l'ourlet remonte un peu sous un drapé
N = normales(P)
for _ in range(4):
    Np = np.pad(N, ((1, 1), (1, 1), (0, 0)), mode="edge")
    N = (4 * N + Np[:-2, 1:-1] + Np[2:, 1:-1] + Np[1:-1, :-2] + Np[1:-1, 2:]) / 8
    N /= np.linalg.norm(N, axis=2, keepdims=True)

# ——— Épaisseur : garnie, gonflée sur l'arête du matelas, amincie vers les coutures ———
dist_bord = np.minimum.reduce([S, W - S, T, Lg - T])
centre = lisse(np.minimum(np.minimum(S, W_top - S), np.minimum(T, Lg - T)) / 0.30)
e = A["e0"] * (1 + A["en"] * np.clip(bruit(0.16, 10), -1.6, 1.6) / 1.6 * (0.5 + 0.5 * centre))
# arête côté chambre : le garnissage s'y amasse (5 cm), puis la retombée pend un peu moins épaisse
arete = np.exp(-((d - 0.55 * arc) / (0.75 * arc)) ** 2) * (d > -0.06)
e = e + (A["e_arete"] - A["e0"]) * arete - 0.006 * lisse((dp - 0.04) / 0.12)
e *= 0.80 + 0.20 * lisse(dist_bord / 0.07)
# bout du pied : la couette s'amincit jusqu'à sa couture, posée sur le matelas
e *= 0.45 + 0.55 * lisse((Lg - T) / 0.10) ** 0.8
# rabat : bord libre ondulé, marche arrondie, sillon au pied de la marche
r_s = A["rabat"] + 0.010 * np.sin(2 * np.pi * S / 0.47 + 0.6) + 0.006 * np.sin(2 * np.pi * S / 0.19 + 2.0)
tt = (r_s - T) / A["marche"] + 0.5
marche = lisse(tt)
nez = 0.05 * np.exp(-((T - (r_s - 0.55 * A["marche"])) / (0.42 * A["marche"])) ** 2)
er = A["er"] * (1 + 0.06 * bruit(0.2, 4))
# (tour 16) sur le flanc, le retour du rabat s'amincit (3 cm sur le dessus, 2 cm sur le flanc) : il descendait en
# colonne d'épaisseur égale (juge B)
er = er * (1 - A["amincit"] * lisse((d - 0.3 * arc) / (0.9 * arc)))
e_tot = e + er * (marche + nez * marche)
sillon = -0.004 * np.exp(-((T - (r_s + 0.55 * A["marche"])) / 0.008) ** 2)

# ——— Relief du dessus ———
h = np.zeros(S.shape)
h += A["garn"] * np.clip(bruit(0.13, 12), -1.8, 1.8) / 1.8 * (0.55 + 0.45 * centre)
h += A["larges"] * bruit(0.45, 6) / 1.4
h += A["moyens"] * bruit(0.22, 6) / 1.4
# la retombée ne prend que ses drapés : ce bruit y dessinait de petites vagues le long de l'ourlet
h *= 1 - lisse(dp / 0.05)
h += sillon
# Longs plis en crête étroite : (x, z) de départ (côté oreiller), (x, z) d'arrivée, cambrure (m), hauteur (m),
# demi-largeurs de la crête et de la base, dissymétrie (base plus large d'un côté : le tissu s'y couche)
PLIS = [
    # grands plis depuis le rabat (oreiller), vers le pied et la chambre
    ((2.31, 2.70), (2.04, 2.06), 0.035, 0.014, 0.012, 0.040, 1.3),
    ((2.10, 2.68), (1.86, 2.16), -0.030, 0.012, 0.012, 0.038, 0.8),
    ((2.50, 2.66), (2.40, 2.02), 0.020, 0.012, 0.012, 0.040, 1.25),
    ((2.22, 2.26), (1.93, 1.72), -0.035, 0.013, 0.012, 0.040, 0.8),
    ((2.52, 2.00), (2.32, 1.66), 0.015, 0.010, 0.011, 0.036, 1.2),
    # plis plus doux entre eux, pas tous au même angle
    ((1.98, 2.60), (1.82, 2.30), 0.012, 0.008, 0.014, 0.050, 0.85),
    ((2.04, 1.98), (1.86, 1.68), -0.012, 0.008, 0.014, 0.050, 1.2),
    ((2.42, 2.42), (2.27, 2.05), 0.015, 0.007, 0.014, 0.048, 1.1),
    ((2.56, 2.45), (2.53, 2.15), -0.008, 0.006, 0.013, 0.045, 0.9),
    ((2.40, 1.86), (2.12, 1.67), 0.010, 0.007, 0.014, 0.048, 1.15),
    # depuis l'arête côté chambre, au-dessus des deux grands drapés
    ((1.80, 1.93), (1.99, 2.11), 0.010, 0.008, 0.013, 0.045, 1.0),
    ((1.80, 2.47), (1.96, 2.61), -0.008, 0.007, 0.013, 0.042, 1.0),
    # sur le rabat, deux plis courts
    ((2.43, 2.95), (2.30, 2.74), 0.010, 0.007, 0.011, 0.032, 1.0),
    ((2.12, 2.94), (2.02, 2.76), -0.008, 0.006, 0.011, 0.032, 0.9),
]
# (tour 16) trois plis courts sur le rabat côté chevet (10 à 16 cm, 5 à 7 mm, crête étroite) ; les deux derniers
# passent l'arête du matelas et meurent sur le flanc : c'est le rabat du premier plan de yeux-chevet, qui était une
# masse lisse (juge A). Coordonnées à plat : x < 1,77 est l'arête puis le flanc.
PLIS_RABAT = [
    ((1.97, 2.935), (1.865, 2.815), 0.006, 0.007, 0.0055, 0.022, 1.25),
    ((1.875, 2.945), (1.745, 2.855), -0.005, 0.006, 0.005, 0.020, 0.85),
    ((1.80, 2.83), (1.665, 2.755), 0.004, 0.005, 0.005, 0.020, 1.15),
    # au coin du pli de tête (le premier plan de yeux-chevet) : trois plis qui partent du bord replié, vers le pied
    # (deux seulement : un troisième croisait le deuxième pli du rabat et creusait un point sombre au croisement)
    ((1.925, 2.963), (1.905, 2.885), 0.003, 0.0072, 0.004, 0.020, 1.2),
    ((1.745, 2.958), (1.672, 2.885), 0.003, 0.0072, 0.004, 0.020, 1.1),
]
# (tour 16) petits plis nets de la percale sur le dessus (juge B : « la percale fait de petits plis nets partout ») :
# 2,5 à 4 mm de haut, crête de 3 à 4 mm, 5 à 13 cm de long, surtout en biais comme les grands plis ; plus serrés vers
# la tête. Un lit fait reste lisse au pied. Hasard local (la suite du hasard des grands plis reste la même).
rl = np.random.default_rng(1616)
PERCALE = []
while len(PERCALE) < int(round(24 * A["percale"])):
    zc_ = rl.uniform(1.72, 2.93)
    if rl.uniform() > 0.35 + 0.65 * (zc_ - 1.72) / 1.21:
        continue
    xc_ = rl.uniform(1.86, 2.56)
    ang = rl.normal(-0.55, 0.45) * (1 if rl.uniform() < 0.75 else -1)
    lg_ = rl.uniform(0.05, 0.13)
    dx_, dz_ = math.sin(ang) * lg_ / 2, math.cos(ang) * lg_ / 2
    if min(zc_ - abs(dz_), zc_ + abs(dz_)) < 2.75 and max(zc_ - abs(dz_), zc_ + abs(dz_)) > 2.68:
        continue   # jamais à cheval sur la marche du rabat
    PERCALE.append(((xc_ + dx_, zc_ + dz_), (xc_ - dx_, zc_ - dz_), rl.uniform(-0.008, 0.008), rl.uniform(0.0025, 0.004),
                    rl.uniform(0.0032, 0.004), rl.uniform(0.009, 0.013), rl.uniform(0.8, 1.3)))
xz = np.stack([A["XW"] - S, A["ZH"] - T], -1).reshape(-1, 2)   # position à plat sur le dessus

def champ_pli(a_, b_, camb, haut, w1, w2, dis, rng_, portee=None):
    """Relief d'un pli (par point de xz) ; `portee` : on ne calcule que près du pli (petits plis)."""
    a_, b_ = np.array(a_), np.array(b_)
    dv = b_ - a_
    L = np.linalg.norm(dv)
    perp = np.array([-dv[1], dv[0]]) / L
    cp = (a_ + b_) / 2 + perp * camb
    s_ = np.linspace(0, 1, 120)[:, None]
    courbe = (1 - s_) ** 2 * a_ + 2 * (1 - s_) * s_ * cp + s_ ** 2 * b_
    ph1, ph2 = rng_.uniform(0, 2 * np.pi, 2)
    sortie = np.zeros(len(xz))
    if portee is None:
        sel = np.arange(len(xz))
    else:
        sel = np.nonzero(np.linalg.norm(xz - (a_ + b_) / 2, axis=1) < L / 2 + portee)[0]
    pts = xz[sel]
    # plus proche point de la courbe (par paquets, la grille est grande)
    k = np.empty(len(pts), int); dmin = np.empty(len(pts))
    for i0 in range(0, len(pts), 20000):
        dd = np.linalg.norm(pts[i0:i0 + 20000, None, :] - courbe[None], axis=2)
        k[i0:i0 + 20000] = dd.argmin(1); dmin[i0:i0 + 20000] = dd.min(1)
    u = s_[k, 0]
    tg = 2 * (1 - s_[k]) * (cp - a_) + 2 * s_[k] * (b_ - cp)
    rel = pts - courbe[k]
    signe = np.sign(tg[:, 0] * rel[:, 1] - tg[:, 1] * rel[:, 0] + 1e-12)
    q = dmin
    # le long du pli, la crête s'élargit et s'abaisse par endroits (un pli régulier se lit comme un passepoil)
    mod_l = 1 + 0.45 * np.sin(2 * np.pi * 1.6 * u + ph1)
    mod_h = 0.8 + 0.2 * np.sin(2 * np.pi * 1.1 * u + ph2)
    wc = w1 * mod_l
    wb = np.where(signe > 0, w2 * dis, w2 / dis) * (0.85 + 0.3 * (mod_l - 1) / 0.45 * 0.5 + 0.15)
    prof = 0.55 * np.exp(-(q / wc) ** 2) + 0.45 * np.exp(-(q / wb) ** 2) - 0.25 * np.exp(-((q - 2.0 * wb) / (0.8 * wb)) ** 2)
    env = np.sin(np.pi * np.clip(u, 0, 1)) ** 0.5 * (1 - 0.35 * u) * mod_h
    bout = np.where((k == 0) | (k == len(s_) - 1), np.exp(-(q / (0.5 * w2)) ** 2), 1.0)
    sortie[sel] = haut * prof * env * bout
    print("pli %.2f m, %.1f mm, %.0f° avec le lit" % (L, haut * 1000, np.degrees(np.arctan2(abs(dv[0]), abs(dv[1])))))
    return sortie

champ = np.zeros(len(xz))
for pl in PLIS:
    champ += champ_pli(*pl, rng)
champ_r = np.zeros(len(xz))
for pl in PLIS_RABAT:
    champ_r += champ_pli(*pl, rl, portee=0.06)
champ_p = np.zeros(len(xz))
for pl in PERCALE:
    champ_p += champ_pli(*pl, rl, portee=0.06)
print("petits plis de percale :", len(PERCALE))
champ = champ.reshape(S.shape)
champ_r = champ_r.reshape(S.shape)
champ_p = champ_p.reshape(S.shape)
# les plis restent sur le dessus (pas dans l'arête ni contre le mur)
w_dessus = lisse((S - 0.04) / 0.05) * lisse((W_top - 0.01 - S) / 0.06)
# ceux du rabat passent l'arête et s'éteignent au début du flanc
w_arete = lisse((S - 0.04) / 0.05) * (1 - lisse((dp - 0.01) / 0.07))
champ = champ * w_dessus * A["plis"] + champ_p * w_dessus * A["plis"]
champ_r = champ_r * w_arete * A["plis"]
h += champ
# (les plis du rabat vont jusqu'au bord replié : ils ne s'effacent que dans ses 6 derniers millimètres)
haut = P + N * (e_tot + h * lisse(dist_bord / 0.025) + champ_r * lisse(dist_bord / 0.006))[..., None]
champ = champ + champ_r
dessous = P.copy()
ep = np.einsum("ijk,ijk->ij", haut - dessous, N)
trop = ep < 0.55 * e
haut[trop] = dessous[trop] + N[trop] * (0.55 * e[trop])[..., None]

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
        F.append(q); U.append([(Sb.flat[x - base] + 2.0, Tb.flat[x - base]) for x in q])
base += nb_ * mb_
tour = [(0, i) for i in range(ms - 1)] + [(j, ms - 1) for j in range(ns - 1)] + \
       [(ns - 1, i) for i in range(ms - 1, 0, -1)] + [(j, 0) for j in range(ns - 1, 0, -1)]
tour_b = [(0, i) for i in range(mb_ - 1)] + [(j, mb_ - 1) for j in range(nb_ - 1)] + \
         [(nb_ - 1, i) for i in range(mb_ - 1, 0, -1)] + [(j, 0) for j in range(nb_ - 1, 0, -1)]
pos_tour = {c: n for n, c in enumerate(tour)}
pos_b = [pos_tour[(jb[j], ib[i])] for (j, i) in tour_b]
nt = len(tour)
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
        U.append([(long_c[kk], rr * t0_), (uk2, rr * t0_), (uk2, rr * t1_), (long_c[kk], rr * t1_)])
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
champ_v = np.concatenate(CH_)
xm, kc = 2.6465, 0.004
Vt[:, 0] = xm - kc * np.logaddexp(0, (xm - Vt[:, 0]) / kc)
Vb = np.array([B(*p) for p in Vt])
reset()
couleur_materiau("couette", "#3b4052", 0.92)
ob = objet_final("couette", [(Vb, F, U, 0)], ["couette"])
# relief des plis gardé dans un attribut (suit la décimation) : la cuisson s'en sert pour l'ombre des creux
at = ob.data.attributes.new("champ", "FLOAT", "POINT")
at.data.foreach_set("value", champ_v.astype(np.float32))
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(ob.data); bm.free()
ob.data.update()
print("avant décimation : triangles", triangles(ob), "sommets", len(ob.data.vertices))
if A["ratio"] < 1:
    mo = ob.modifiers.new("dec", "DECIMATE")
    mo.decimate_type = "COLLAPSE"
    mo.ratio = A["ratio"]
    mo.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier="dec")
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
champ_d = np.zeros(len(ob.data.vertices), np.float32)
ob.data.attributes["champ"].data.foreach_get("value", champ_d)
pos_d = np.array([CH(v.co) for v in ob.data.vertices])
np.savez(f"{OUT}/tmp/{A['sortie']}_champ.npz", pos=pos_d, champ=champ_d)
ob.data.attributes.remove(ob.data.attributes["champ"])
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
    rendu.rendre(f"{OUT}/ap/{A['sortie']}_{v}.png", v, 960, 540)
print("fini")
