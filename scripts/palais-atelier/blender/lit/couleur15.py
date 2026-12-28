"""Tour 15 (copie du script du tour 11, fichiers de t16/agents/lit/tmp). Tour 11 : lumière cuite -> modelé c (crêtes 1,25, plat 1, creux 0,55), stocké c / 1,25 dans COLOR_0.
python3 lumiere_vers_couleur.py <nom> [sigma_m=0.10] [p_haut=99] [p_bas=1]"""
import sys, json, numpy as np
B = "/tmp/atelier/agents/blender9/"
nom = sys.argv[1]
SIG = float(sys.argv[2]) if len(sys.argv) > 2 else 0.10
PH = float(sys.argv[3]) if len(sys.argv) > 3 else 99
PB = float(sys.argv[4]) if len(sys.argv) > 4 else 1
# BRUT > 0 : on garde aussi la lumière à grande échelle (le haut du bombé de l'oreiller), adoucie par l'exposant BRUT
BRUT = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
PASSES = int(sys.argv[6]) if len(sys.argv) > 6 else 2
import os
REP = os.environ.get("REP", "r11")
PLANCHER = float(os.environ.get("PLANCHER", "0.55"))  # creux de la retombée (normale y < 0,3)
G_DESSUS = float(os.environ.get("G_DESSUS", "1"))
G_RETOMBEE = float(os.environ.get("G_RETOMBEE", "1"))
ICI = "/tmp/atelier/t16/agents/lit/tmp/"
d = json.load(open(ICI + f"lumiere_couette_{nom}.json"))
L = np.array(d["L"]); P = np.array(d["P"]); I = np.array(d["I"]); inv = np.array(d["inv"])
n = len(P)
# normales des sommets soudés (aire), arêtes
a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
fn = np.cross(b - a, c - a)
N = np.zeros((n, 3))
for k in range(3):
    np.add.at(N, I[:, k], fn)
N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
E = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]])
E = np.unique(np.sort(E, 1), axis=0)
lon = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1)
h = np.median(lon)
med = np.median(L[L > 1e-4])
vis = np.clip((L / med - 0.12) / 0.25, 0, 1)
print(nom, "sommets", n, "arête médiane %.1f mm" % (h * 1000), "visibles (>0,37 méd.)", int((vis >= 1).sum()))

def diffuser(x, w, it):
    i, j = E[:, 0], E[:, 1]
    for _ in range(it):
        s = np.bincount(i, w * x[j], n) + np.bincount(j, w * x[i], n)
        ws = np.bincount(i, w, n) + np.bincount(j, w, n)
        x = (x + s) / (1 + ws)
    return x

# bruit de la cuisson : deux passes de moyenne sur les sommets visibles voisins, même orientation
wn = np.clip((N[E[:, 0]] * N[E[:, 1]]).sum(1), 0, 1)
w_vis = vis[E[:, 0]] * vis[E[:, 1]]
Ld = diffuser(L, w_vis * wn ** 4, PASSES)
# référence : la même lumière lissée à l'échelle des grands plis (diffusion ~ sigma), sans franchir les bords
hv = np.median(lon[w_vis >= 1])
it = int(round(2.33 * (SIG / hv) ** 2))
print("arête médiane des visibles %.1f mm" % (hv * 1000))
# grands pans (dessus, flanc côté chambre, pied, bout, dessous, côté mur), d'après la normale lissée à l'échelle des
# plis : la référence ne passe pas d'un pan à l'autre (sinon le dessus, plus clair, assombrit le haut de la retombée)
Ns = N * vis[:, None]
for _ in range(int(round(2.33 * (0.08 / hv) ** 2))):
    i, j = E[:, 0], E[:, 1]
    acc = Ns.copy()
    for k in range(3):
        acc[:, k] += np.bincount(i, w_vis * Ns[j, k], n) + np.bincount(j, w_vis * Ns[i, k], n)
    Ns = acc / np.maximum(np.linalg.norm(acc, axis=1, keepdims=True), 1e-9)
Ns = np.where(np.linalg.norm(Ns, axis=1, keepdims=True) > 0.5, Ns, N)
DIRS = np.array([[0, 1, 0], [-1, 0, 0], [0, 0, -1], [0, 0, 1], [0, -1, 0], [1, 0, 0]], float)
lg = 14.0 * Ns @ DIRS.T
m = np.exp(lg - lg.max(1, keepdims=True))
m /= m.sum(1, keepdims=True)
meme = (m[E[:, 0]] * m[E[:, 1]]).sum(1)
poids = w_vis * wn ** 2 * meme
# la lumière selon l'orientation, dans cette pièce : harmoniques sphériques d'ordre 2 ajustées sur les sommets visibles
def sh(n):
    x_, y_, z_ = n[:, 0], n[:, 1], n[:, 2]
    return np.stack([np.ones_like(x_), x_, y_, z_, x_ * y_, y_ * z_, x_ * z_, x_ * x_ - z_ * z_, 3 * y_ * y_ - 1], 1)
v1 = vis >= 1
coef, *_ = np.linalg.lstsq(sh(N[v1]), Ld[v1], rcond=None)
E_vrai = np.maximum(sh(N) @ coef, 0.05 * med)
E_lisse = np.maximum(sh(Ns) @ coef, 0.05 * med)
print("modèle directionnel : explique %.0f %% de la variance des visibles" % (100 * (1 - np.var(Ld[v1] - E_vrai[v1]) / np.var(Ld[v1]))))
# q : ce que l'orientation à grande échelle n'explique pas (occlusion, orientation des plis) ; lissé, puis rapport
# (tour 15) sur la retombée, l'orientation est retirée à toutes les échelles (normale vraie) : les drapés y sont
# éclairés en direct par le site, et leur flanc tourné vers la tête de lit sortait deux fois assombri (taches
# sombres régulières le long de l'ourlet)
ret0 = np.clip((0.45 - Ns[:, 1]) / 0.2, 0, 1)
ret0 = ret0 * ret0 * (3 - 2 * ret0)
q = Ld / (E_lisse * (1 - ret0) + E_vrai * ret0)
num = diffuser(q * vis, poids, it)
den = diffuser(vis.astype(float), poids, it)
qref = num / np.maximum(den, 1e-6)
r = q / np.maximum(qref, 1e-6)
if BRUT > 0:
    r = np.maximum(Ld / med, 1e-3) ** BRUT
v = vis >= 1
r = r / np.median(r[v])
p_hi, p_lo = np.percentile(r[v], PH), np.percentile(r[v], PB)
print("itérations %d ; r (visibles) centiles 1,5,50,95,99 :" % it, np.round(np.percentile(r[v], [1, 5, 50, 95, 99]), 3))
g_hi = 0.25 / max(p_hi - 1, 1e-3)
g_lo = 0.45 / max(1 - p_lo, 1e-3)
# retombée : normale (lissée à l'échelle des plis) dont y < 0,3, avec un passage doux sur l'arrondi du bord
ret = lisse_n = np.clip((0.45 - Ns[:, 1]) / 0.2, 0, 1)
ret = ret * ret * (3 - 2 * ret)
# tournée vers la chambre (flanc côté chambre ou pied) : jamais cachée, même au fond d'un creux
vers_chambre = np.clip((-np.minimum(Ns[:, 0], Ns[:, 2]) - 0.2) / 0.3, 0, 1) * ret
g_creux = g_lo * (1 - ret) + g_lo * (1 - PLANCHER) / 0.45 * ret  # p1 -> 0,55 sur le dessus, -> PLANCHER sur la retombée
cv = np.where(r > 1, 1 + (r - 1) * g_hi, 1 + (r - 1) * g_creux)
cv = np.clip(cv, 0.5, 1.25)
cv = np.maximum(cv, 0.5 * (1 - ret) + PLANCHER * ret)
cv = cv * (G_DESSUS * (1 - ret) + G_RETOMBEE * ret)
# au-dessus de 1, genou doux vers 1,25 (l'ordre des crêtes est gardé, rien n'est aplati net)
# (sur la retombée seulement, où le gain dépasse 1 ; le dessus garde ses crêtes du tour 11)
genou = np.where(cv > 1, 1 + 0.25 * (1 - np.exp(-(cv - 1) / 0.25)), cv)
cv = np.clip(cv * (1 - ret) + genou * ret if G_RETOMBEE > 1 else cv, 0.5, 1.25)
vis_c = np.maximum(vis, vers_chambre)
cc = vis_c * cv + (1 - vis_c) * 0.5
ok = (vis >= 1) & (Ns[:, 1] > 0.8)
okr = (vis_c >= 1) & (Ns[:, 1] < 0.3) & (np.minimum(Ns[:, 0], Ns[:, 2]) < -0.5)
print("dessus : c médiane %.3f, p5 %.3f ; retombée côté chambre : médiane %.3f, p5 %.3f, min %.3f" % (
    np.median(cc[ok]), np.percentile(cc[ok], 5), np.median(cc[okr]), np.percentile(cc[okr], 5), cc[okr].min()))
print("gains : crêtes ×%.2f, creux ×%.2f" % (g_hi, g_lo))
print("c (visibles) centiles 1,5,25,50,75,95,99 :", np.round(np.percentile(cc[v], [1, 5, 25, 50, 75, 95, 99]), 3))
co = cc[inv]
if os.environ.get("CHAMP"):
    # ombre de cavité des longs plis du dessus (comme une carte de cavité) : creux assombri, bourrelet à peine éclairci
    ch = np.load(os.environ["CHAMP"]) / 0.005
    k_creux, k_ride = float(os.environ.get("K_CREUX", "0.22")), float(os.environ.get("K_RIDE", "0.05"))
    co = np.clip(co * np.where(ch < 0, 1 + k_creux * ch, 1 + k_ride * ch), 0.5, 1.25)
    print("cavité des plis : facteur min %.3f max %.3f" % ((1 + k_creux * ch.clip(max=0)).min(), (1 + k_ride * ch.clip(min=0)).max()))
json.dump((co / 1.25).tolist(), open(ICI + f"couleur_{nom}.json", "w"))
np.save(ICI + f"c_soude_{nom}.npy", cc)
print("écrit " + REP + "/%s_couleur.json (%d valeurs, c/1,25 de %.3f à %.3f)" % (nom, len(co), (co / 1.25).min(), (co / 1.25).max()))
