"""Tour 12 : sur le dessus de la couette, petit froissé égal atténué de moitié, puis 7 longs plis doux (30 à 60 cm,
3 à 6 mm de creux) en biais depuis l'oreiller vers le pied, pas tous parallèles. La retombée (tour 11) ne bouge pas.
Entrée r11/couette_plis.json (géométrie du tour 11) ; sortie r12/couette_plis.json."""
import json, sys, numpy as np
GROS = float(sys.argv[1]) if len(sys.argv) > 1 else 0.10
B = "/tmp/atelier/agents/blender9/"
src = json.load(open(B + "ao/couette.json"))[0]
pl = json.load(open(B + "r11/couette_plis.json"))
P0 = np.array(pl["pos"]).reshape(-1, 3)
N0 = np.array(pl["nor"]).reshape(-1, 3)
soude = np.array(pl["soude"])
I = np.array(src["idx"]).reshape(-1, 3)
ns = soude.max() + 1

def lisse(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def normales(Q):
    a, b, c = Q[I[:, 0]], Q[I[:, 1]], Q[I[:, 2]]
    fn = np.cross(b - a, c - a)
    acc = np.zeros((ns, 3))
    for k in range(3):
        np.add.at(acc, soude[I[:, k]], fn)
    n = acc[soude]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

x, y, z = P0[:, 0], P0[:, 1], P0[:, 2]
w_dessus = lisse(0.75, 0.92, N0[:, 1]) * (y > 0.57)

# ——— 1. petit froissé du dessus : écart à un plan local pondéré (régression linéaire, σ = GROS) sur les sommets du dessus,
# séparément pour le dessus et le rabat (3,5 cm plus haut). Les sommets sont espacés de 1,9 cm : pas de grille.
bosse = np.zeros(len(P0))
bord = np.zeros(len(P0))
for dom in ((1.40, 2.70), (2.705, 3.05)):
    sel = np.where((N0[:, 1] > 0.8) & (y > 0.57) & (z >= dom[0]) & (z < dom[1]))[0]
    X = np.stack([x[sel], z[sel]], 1)
    Y = y[sel]
    for i0 in range(0, len(sel), 800):
        Xi = X[i0:i0 + 800]
        d = Xi[:, None, :] - X[None]
        wgt = np.exp(-0.5 * (d ** 2).sum(2) / GROS ** 2)
        # régression y ≈ a + b·dx + c·dz autour de chaque sommet
        S0 = wgt.sum(1); Sx = (wgt * d[..., 0]).sum(1); Sz = (wgt * d[..., 1]).sum(1)
        Sxx = (wgt * d[..., 0] ** 2).sum(1); Szz = (wgt * d[..., 1] ** 2).sum(1); Sxz = (wgt * d[..., 0] * d[..., 1]).sum(1)
        Sy = (wgt * Y).sum(1); Syx = (wgt * Y * d[..., 0]).sum(1); Syz = (wgt * Y * d[..., 1]).sum(1)
        M = np.stack([np.stack([S0, Sx, Sz], 1), np.stack([Sx, Sxx, Sxz], 1), np.stack([Sz, Sxz, Szz], 1)], 1)
        r = np.stack([Sy, Syx, Syz], 1)
        coef = np.linalg.solve(M + np.eye(3) * 1e-9, r[..., None])[..., 0]
        ii = sel[i0:i0 + 800]
        bosse[ii] = y[ii] - coef[:, 0]
        # part du disque de rayon GROS couverte (1 au milieu, ~0,5 au bord) : on épargne les bords
        bord[ii] = S0
    bord[sel] /= np.percentile(bord[sel], 95)
wb = lisse(0.6, 0.85, bord)
print("petit froissé du dessus : écart-type %.1f mm (1–99e centiles %.1f / %.1f mm)" % (
    bosse[w_dessus > 0.5].std() * 1000, *(np.percentile(bosse[w_dessus > 0.5], [1, 99]) * 1000)))
ATT = float(sys.argv[2]) if len(sys.argv) > 2 else 0.6
RIDE = float(sys.argv[3]) if len(sys.argv) > 3 else 0.7
delta = -ATT * bosse * w_dessus * wb

# ——— 2. longs plis : courbe de Bézier (tête -> pied), creux en gaussienne avec deux épaules douces ———
# (tête x, z), (pied x, z), cambrure (m, perpendiculaire), creux (m), demi-largeur (m)
PLIS = [
    ((2.29, 2.92), (2.04, 2.38), 0.025, 0.0055, 0.032),
    ((2.06, 2.86), (1.82, 2.34), -0.020, 0.0045, 0.030),
    ((2.52, 2.68), (2.40, 2.18), 0.015, 0.0060, 0.035),
    ((2.24, 2.40), (1.93, 1.96), -0.030, 0.0050, 0.034),
    ((2.49, 2.16), (2.28, 1.64), 0.020, 0.0050, 0.036),
    ((1.97, 2.12), (1.81, 1.80), 0.012, 0.0030, 0.026),
    ((2.21, 1.92), (2.09, 1.55), -0.015, 0.0035, 0.028),
]
xz = np.stack([x, z], 1)
champ = np.zeros(len(P0))
for (a, b, camb, creux, w) in PLIS:
    A, Bp = np.array(a), np.array(b)
    d = Bp - A
    L = np.linalg.norm(d)
    perp = np.array([-d[1], d[0]]) / L
    Cp = (A + Bp) / 2 + perp * camb
    s = np.linspace(0, 1, 80)[:, None]
    courbe = (1 - s) ** 2 * A + 2 * (1 - s) * s * Cp + s ** 2 * Bp
    dist = np.linalg.norm(xz[:, None, :] - courbe[None], axis=2)
    k = dist.argmin(1)
    dmin = dist[np.arange(len(P0)), k]
    sv = s[k, 0]
    # distance signée : un côté du pli est le creux, l'autre un bourrelet doux (le tissu repoussé), comme un vrai pli
    tg = 2 * (1 - s[k]) * (Cp - A) + 2 * s[k] * (Bp - Cp)
    rel = xz - courbe[k]
    signe = np.sign(tg[:, 0] * rel[:, 1] - tg[:, 1] * rel[:, 0] + 1e-12)
    t = signe * dmin / (1.3 * w)
    prof = -np.exp(-((t + 0.45) / 0.75) ** 2) + RIDE * np.exp(-((t - 0.75) / 0.7) ** 2)
    effile = np.sin(np.pi * np.clip(sv, 0, 1)) ** 0.7
    # au-delà des bouts, rien (la courbe la plus proche est un bout : on éteint en douceur)
    bout = np.where((k == 0) | (k == len(s) - 1), np.exp(-(dmin / (0.6 * w)) ** 2), 1.0)
    champ += creux * prof * effile * bout
    print("pli %.2f m de long, creux %.1f mm, angle avec z %.0f°" % (L, creux * 1000, np.degrees(np.arctan2(abs(d[0]), abs(d[1])))))
delta += champ * w_dessus * float(__import__("os").environ.get("PLIS", "1"))
Q = P0 + delta[:, None] * N0
dep = np.abs(delta)
print("dessus : déplacement max %.1f mm, sommets touchés (> 0,2 mm) %d" % (dep.max() * 1000, (dep > 2e-4).sum()))
# normales : celles du modèle (lisses), tournées de ce que le déplacement change aux normales recalculées
# (recalculer tout le dessus donnait un grain à l'échelle des triangles, 1,9 cm)
dN = normales(Q) - normales(P0)
N = N0 + dN
N /= np.linalg.norm(N, axis=1, keepdims=True)
assert np.isfinite(Q).all() and np.isfinite(N).all()
import os
os.makedirs(B + "r12", exist_ok=True)
np.save(B + "r12/champ_plis.npy", champ * w_dessus)
json.dump({"pos": Q.ravel().tolist(), "nor": N.ravel().tolist(), "soude": soude.tolist()}, open(B + "r12/couette_plis.json", "w"))
print("bbox", Q.min(0).round(3), Q.max(0).round(3))
