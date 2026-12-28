"""Tour 11 : ombre des plis et froissures du papier, d'après la géométrie : profondeur de chaque sommet sous la surface
lissée à l'échelle des plis (≈ 1,5 cm). Plat et crêtes à 1, fond des plis vers 0,6. Sortie r11/papier_couleur.json."""
import json, sys, numpy as np
B = "/tmp/atelier/agents/blender9/"
SIG = float(sys.argv[1]) if len(sys.argv) > 1 else 0.015
PC = float(sys.argv[2]) if len(sys.argv) > 2 else 1.5
d = json.load(open(B + "r11/ao_papier.json"))
P = np.array(d["P"]); I = np.array(d["I"]); inv = np.array(d["inv"]); ao = np.array(d["ao"])
n = len(P)
C = np.array([1.325, 2.07, 1.75])
a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
fn = np.cross(b - a, c - a)
N = np.zeros((n, 3))
for k in range(3):
    np.add.at(N, I[:, k], fn)
N /= np.linalg.norm(N, axis=1, keepdims=True)
E = np.unique(np.sort(np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]), 1), axis=0)
lon = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1)
h = np.median(lon)
w = 1.0 / np.maximum(lon, 1e-4)  # poids inverses de la longueur : maillage irrégulier (rangs serrés près du fil)
it = int(round(2.33 * (SIG / h) ** 2))
Q = P.copy()
for _ in range(it):
    acc = np.zeros((n, 3)); ws = np.bincount(E[:, 0], w, n) + np.bincount(E[:, 1], w, n)
    for k in range(3):
        acc[:, k] = np.bincount(E[:, 0], w * Q[E[:, 1], k], n) + np.bincount(E[:, 1], w * Q[E[:, 0], k], n)
    Q = 0.5 * Q + 0.5 * acc / ws[:, None]
dlt = ((P - Q) * N).sum(1)
corps = np.abs(P[:, 1] - C[1]) < 0.17
dlt -= np.median(dlt[corps])
print("arête médiane %.1f mm, %d itérations ; profondeur (mm) centiles 0,5 1 2 5 25 50 75 95 :" % (h * 1000, it),
      np.round(np.percentile(dlt[corps], [0.5, 1, 2, 5, 25, 50, 75, 95]) * 1000, 2))
# seuls les creux les plus profonds s'assombrissent (sinon le papier se couvre de taches) : rien au-dessus du
# PLAT-ième centile de profondeur, 0,6 au PC-ième
PLAT = float(sys.argv[3]) if len(sys.argv) > 3 else 12
d0 = -np.percentile(dlt[corps], PC)
d1 = -np.percentile(dlt[corps], PLAT)
t = np.clip((-dlt - d1) / (d0 - d1), 0, 1)
FOND = float(sys.argv[4]) if len(sys.argv) > 4 else 0.6
cc = 1 - (1 - FOND) * t * t * (3 - 2 * t)
cc[ao < 0.5] = 1.0  # papier caché sous les anneaux
print("début des plis %.2f mm, " % (d1 * 1000) + "fond des plis = %.2f mm sous la surface lissée -> %.2f ; c centiles 1 2 5 10 25 50 :" % (d0 * 1000, FOND),
      np.round(np.percentile(cc[corps], [1, 2, 5, 10, 25, 50]), 3), "; part < 0,9 : %.1f %%" % (100 * (cc < 0.9).mean()))
np.save(B + "r11/papier_c_soude.npy", cc)
json.dump(cc[inv].tolist(), open(B + "r11/papier_couleur.json", "w"))
