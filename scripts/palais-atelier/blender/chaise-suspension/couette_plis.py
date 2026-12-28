"""Tour 11 : grands plis verticaux sur la retombée côté chambre de la couette (x ≈ 1,61), petites bosses atténuées.
Entrée : ao/couette.json (glb du dépôt, positions monde). Sortie : r11/couette_plis.json (positions, normales monde)."""
import json, sys, numpy as np
B = "/tmp/atelier/agents/blender9"
d = json.load(open(f"{B}/ao/couette.json"))[0]
P = np.array(d["pos"]).reshape(-1, 3)
N0 = np.array(d["nor"]).reshape(-1, 3)
I = np.array(d["idx"]).reshape(-1, 3)
nv = len(P)

def lisse(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

# ——— soudure des doublons (coutures d'UV) ———
cle = np.round(P / 1e-4).astype(np.int64)
_, soude, _ = np.unique(cle, axis=0, return_inverse=True, return_counts=True)
soude = soude.ravel()
ns = soude.max() + 1

def normales(Q):
    a, b, c = Q[I[:, 0]], Q[I[:, 1]], Q[I[:, 2]]
    fn = np.cross(b - a, c - a)  # aire × 2, pondère
    acc = np.zeros((ns, 3))
    for k in range(3):
        np.add.at(acc, soude[I[:, k]], fn)
    n = acc[soude]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

Nre = normales(P)
dots = (Nre * N0).sum(1)
print("normales recalculées / d'origine : médiane %.4f, 1er centile %.3f" % (np.median(dots), np.percentile(dots, 1)))

x, y, z = P[:, 0], P[:, 1], P[:, 2]
# ——— bas de la retombée (ourlet) en fonction de z ———
dr = (x < 1.70) & (y < 0.50)
zb = np.linspace(1.40, 3.02, 82)
ourlet = np.full(len(zb) - 1, np.nan)
for i in range(len(zb) - 1):
    s = dr & (z >= zb[i]) & (z < zb[i + 1])
    if s.sum() > 3:
        ourlet[i] = y[s].min()
zc = 0.5 * (zb[1:] + zb[:-1])
ok = ~np.isnan(ourlet)
ourlet_z = lambda zz: np.interp(zz, zc[ok], ourlet[ok])
print("ourlet : y de %.3f à %.3f (médiane %.3f)" % (np.nanmin(ourlet), np.nanmax(ourlet), np.nanmedian(ourlet)))

# ——— champ des petites bosses (faces verticales de l'extérieur), grille (z, y) au cm ———
pas = 0.01
Z0, Z1, Y0, Y1 = 1.40, 3.04, 0.12, 0.62
W, H = int(round((Z1 - Z0) / pas)), int(round((Y1 - Y0) / pas))
ext = (N0[:, 0] < -0.9) & (x < 1.70) & (y < 0.53)
gi = np.clip(((y[ext] - Y0) / pas).astype(int), 0, H - 1)
gj = np.clip(((z[ext] - Z0) / pas).astype(int), 0, W - 1)
mn = np.full((H, W), np.inf)
np.minimum.at(mn, (gi, gj), x[ext])
pres = np.isfinite(mn)
val = np.where(pres, mn, 0.0)

def flou(a, sig):
    r = int(3 * sig / pas) + 1
    k = np.exp(-0.5 * (np.arange(-r, r + 1) * pas / sig) ** 2)
    k /= k.sum()
    f = lambda v: np.convolve(v, k, mode="full")[r:r + len(v)]
    a = np.apply_along_axis(f, 0, a)
    return np.apply_along_axis(f, 1, a)

def flou_norm(sig):
    return flou(val, sig) / np.maximum(flou(pres.astype(float), sig), 1e-6)

fin = flou_norm(0.012)
gros = flou_norm(0.08)
bosse_g = np.where(flou(pres.astype(float), 0.03) > 0.05, fin - gros, 0.0)

def echant(g, yy, zz):
    fi = np.clip((yy - Y0) / pas - 0.5, 0, H - 1.001)
    fj = np.clip((zz - Z0) / pas - 0.5, 0, W - 1.001)
    i0, j0 = fi.astype(int), fj.astype(int)
    ti, tj = fi - i0, fj - j0
    return (g[i0, j0] * (1 - ti) * (1 - tj) + g[i0 + 1, j0] * ti * (1 - tj)
            + g[i0, j0 + 1] * (1 - ti) * tj + g[i0 + 1, j0 + 1] * ti * tj)

bosse = echant(bosse_g, y, z)
print("petites bosses (faces verticales) : écart-type %.1f mm, 1–99e centiles %.1f / %.1f mm"
      % (bosse[ext].std() * 1000, np.percentile(bosse[ext], 1) * 1000, np.percentile(bosse[ext], 99) * 1000))

# ——— grands plis ———
Y_HAUT = 0.535
hz = ourlet_z(z)
s = np.clip((Y_HAUT - y) / (Y_HAUT - hz), 0, 1)
# centre (m), penche (m sur la hauteur), demi-largeur en haut et en bas (m), amplitude (m), départ (y)
# Couette épaisse (5 à 6 cm) : plis ronds, creux arrondis (jamais d'arête vive), qui partent de l'arête du matelas
# à des hauteurs un peu différentes et s'ouvrent vers le bas.
PLIS = [
    (1.680, -0.025, 0.070, 0.150, 0.042, 0.530),
    (1.960, 0.030, 0.080, 0.165, 0.056, 0.545),
    (2.240, -0.020, 0.070, 0.150, 0.044, 0.515),
    (2.515, 0.030, 0.080, 0.165, 0.053, 0.540),
    (2.785, -0.015, 0.065, 0.135, 0.038, 0.520),
]
D = np.zeros(nv)
for c, pen, h0, h1, a, ys in PLIS:
    sk = np.clip((ys - y) / (ys - hz), 0, 1)
    cc = c + pen * sk
    hh = h0 + (h1 - h0) * sk
    t = np.clip((z - cc) / hh, -1, 1)
    D += a * np.cos(t * np.pi / 2) ** 2 * sk ** 1.2
amp = 1.0

wz = lisse(1.50, 1.62, z) * (1 - lisse(2.93, 3.00, z))
wx = 1 - lisse(1.72, 1.78, x)
D = D * amp * wz * wx

wb = lisse(0.0, 0.04, y - hz) * (1 - lisse(0.51, 0.565, y)) * lisse(1.50, 1.60, z) * (1 - lisse(2.95, 3.01, z)) * wx
Q = P.copy()
Q[:, 0] += -D - 0.75 * wb * bosse
Q[:, 1] += 0.10 * D   # l'ourlet remonte un peu sous les crêtes
dep = np.linalg.norm(Q - P, axis=1)
print("déplacement : max %.1f mm, sommets touchés (> 0,2 mm) %d" % (dep.max() * 1000, (dep > 2e-4).sum()))
# même déplacement pour les doublons soudés (ils l'ont déjà : fonction de la position)
Nn = normales(Q)
w = np.clip(dep / 0.002, 0, 1)[:, None]
N = N0 * (1 - w) + Nn * w
N /= np.linalg.norm(N, axis=1, keepdims=True)
assert np.isfinite(Q).all() and np.isfinite(N).all()
print("bbox", Q.min(0).round(3), Q.max(0).round(3))
json.dump({"pos": Q.ravel().tolist(), "nor": N.ravel().tolist(), "soude": soude.tolist()}, open(f"{B}/r11/couette_plis.json", "w"))
