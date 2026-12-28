"""Couette du lit fait (tour 17), surface : base17.py (forme mesurée) + plis dessinés d'après lit_cote et vers_porte :
de longues crêtes en travers du lit, qui se rejoignent, passent l'arête et meurent sur la retombée ; le froissé fin
vient d'une vraie simulation de tissu (t1.npz, couette17.py). Sortie : tmp/<sortie>.npz"""
import sys, os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'base17.py')).read())
from scipy.interpolate import RegularGridInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
B2 = dict(haut=1.0, froisse=0.35, nb=1.0, p=2.6)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=")
    if k in A and k not in B2: pass
    if k in ("haut", "froisse", "nb", "p"): B2[k] = float(v)
rl = np.random.default_rng(170)
def ondes(n, lam, r):
    q = [(r.uniform(0, np.pi), r.uniform(0, 6.283), lam * r.uniform(0.7, 1.4)) for _ in range(n)]
    return lambda s, t: sum(np.cos(2 * np.pi * (math.cos(a) * s + math.sin(a) * t) / l + p) for a, p, l in q) / math.sqrt(n / 2)
angle = ondes(8, 0.75, rl); angle2 = ondes(8, 0.22, rl); dens = ondes(8, 0.6, rl)
gx, gy = ondes(10, 0.11, rl), ondes(10, 0.11, rl); fx, fy = ondes(10, 0.035, rl), ondes(10, 0.035, rl)
Sw = S + 0.0075 * gx(S, T) + 0.0016 * fx(S, T); Tw = T + 0.0075 * gy(S, T) + 0.0016 * fy(S, T)
pts = np.stack([Sw.ravel(), Tw.ravel()], -1)
arbre = cKDTree(pts)
W2 = W_top + arc
somme = np.zeros(len(pts))
def crete_pli(s0, t0, sens, L, h, w, biais=0.0, dis=1.0):
    """une crête suivie le long du champ d'orientation (à peu près en travers du lit)"""
    s_, t_ = s0, t0; pas = 0.004; ch = []
    for _ in range(int(L / pas)):
        th = 0.30 * angle(s_, t_) + 0.16 * angle2(s_, t_) + biais
        s_ += sens * pas * math.cos(th); t_ += sens * pas * math.sin(th)
        ch.append((s_, t_, th))
    ch = np.array(ch); n = len(ch)
    u = (np.arange(n) + 0.5) / n
    env = np.sin(np.pi * np.clip(u, 0, 1) ** 0.8) ** 0.6 * (0.8 + 0.2 * np.sin(2 * np.pi * rl.uniform(0.8, 1.8) * u + rl.uniform(0, 6.28)))
    larg = w * (0.75 + 0.5 * u) * (1 + 0.25 * np.sin(2 * np.pi * rl.uniform(1, 2.2) * u + rl.uniform(0, 6.28)))
    port = 4.5 * w
    prox = arbre.query_ball_point(ch[:, :2][::6], port + 0.012)
    sel = np.unique(np.concatenate([np.array(x, int) for x in prox])) if len(prox) else np.array([], int)
    if len(sel) == 0: return
    k = cKDTree(ch[:, :2]).query(pts[sel])[1]
    rel = pts[sel] - ch[k, :2]
    q = -np.sin(ch[k, 2]) * rel[:, 0] + np.cos(ch[k, 2]) * rel[:, 1]
    r = np.linalg.norm(rel, axis=1)
    ww = larg[k] * np.where(q > 0, dis, 1 / dis)
    f = 0.6 * np.exp(-np.abs(r / ww) ** 1.35) + 0.4 * np.exp(-(r / (2.1 * ww)) ** 2)
    f *= h * env[k] * lisse((port + 0.012 - r) / (0.5 * port))
    somme[sel] += np.maximum(f, 0) ** B2["p"]
# grands plis : départ côté mur ou au milieu, vers la chambre ; plus serrés vers le milieu et la tête
n1 = int(17 * B2["nb"])
for i in range(n1):
    t0 = Lg * (0.05 + 0.86 * (i + rl.uniform(0.1, 0.9)) / n1)
    s0 = rl.uniform(0.04, 0.45); L = rl.uniform(0.35, 0.75)
    crete_pli(s0, t0, 1, L, 0.0105 * rl.uniform(0.65, 1.2) * (1 - 0.35 * lisse((t0 - 1.25) / 0.35)), rl.uniform(0.013, 0.020), rl.normal(0, 0.12), rl.uniform(0.75, 1.35))
# plis de la retombée : partent du dessus près de l'arête, descendent en biais et meurent aux deux tiers
n2 = int(15 * B2["nb"])
for i in range(n2):
    t0 = Lg * (0.04 + 0.92 * (i + rl.uniform(0.1, 0.9)) / n2)
    crete_pli(W2 - arc - rl.uniform(0.02, 0.22), t0, 1, rl.uniform(0.26, 0.50), 0.0125 * rl.uniform(0.6, 1.2), rl.uniform(0.012, 0.019), rl.normal(0, 0.28), rl.uniform(0.7, 1.4))
# plis moyens et petits
for n, L0, L1, h, w0, w1, dis in ((70, 0.10, 0.28, 0.0055, 0.007, 0.011, 0.35), (130, 0.05, 0.14, 0.0028, 0.0040, 0.0065, 0.5)):
    k = 0
    while k < int(n * B2["nb"]):
        t0, s0 = rl.uniform(0.02, Lg - 0.03), rl.uniform(0.02, W2 + 0.16)
        if rl.uniform() > np.clip(0.55 + 0.35 * dens(s0, t0) - 0.3 * (t0 > 1.45), 0.08, 1): continue
        crete_pli(s0, t0, rl.choice([-1, 1]), rl.uniform(L0, L1), h * rl.uniform(0.6, 1.3), rl.uniform(w0, w1), rl.normal(0, dis), rl.uniform(0.75, 1.35)); k += 1
# (deuxième version) plis en biais au pied du lit : ils partent du coin côté chambre et du bord du pied, et remontent
for i in range(13):
    if i < 6:
        crete_pli(W2 - arc - 0.03 - 0.02 * i, Lg - rl.uniform(0.03, 0.10), -1, rl.uniform(0.30, 0.60), 0.0135 * rl.uniform(0.7, 1.15), rl.uniform(0.012, 0.018), 0.10 + 0.13 * i + rl.normal(0, 0.05), rl.uniform(0.75, 1.35))
    else:
        crete_pli(rl.uniform(0.06, 0.55), Lg - rl.uniform(0.02, 0.30), 1, rl.uniform(0.22, 0.45), 0.0115 * rl.uniform(0.6, 1.2), rl.uniform(0.010, 0.017), rl.uniform(-0.55, 0.35), rl.uniform(0.75, 1.35))
h = (somme ** (1 / B2["p"])).reshape(S.shape) * B2["haut"]
g_ = gaussian_filter(h, 0.09 / A["pas"]); h = h - 0.75 * g_
# froissé fin simulé
sim = np.load(f"{OUT}/tmp/t1.npz")
r = np.einsum("ijk,ijk->ij", sim["H"] - sim["O"], sim["No"]); r = r - gaussian_filter(r, 5.0); r = np.clip(r, -0.004, 0.004)
frac = np.concatenate([s1 / (W_top + arc), 1 + f2]) ; ns0, ms0 = r.shape
sg = sim["S"][0]; f0 = np.where(sg <= W_top + arc + 1e-9, sg / (W_top + arc), 1 + (sg - W_top - arc) / (sg[-1] - W_top - arc))
I = RegularGridInterpolator((np.linspace(0, 1, ns0), f0), gaussian_filter(r, 0.6), method="cubic", bounds_error=False, fill_value=0)
r2 = I(np.stack([T / Lg, np.repeat(frac[None], ns, 0)], -1))
masque = np.clip(0.65 + 0.45 * dens(S, T), 0.15, 1.2) * (1 - 0.5 * lisse(dp / 0.15))
h = h + B2["froisse"] * r2 * masque
bas = 1 - 0.75 * lisse((dp - 0.12) / 0.14)
h *= (0.15 + 0.85 * lisse(bord / 0.05)) * bas
# fronces très courtes le long de la couture de l'ourlet
db = W_ - S
h += 0.0012 * np.exp(-(db / 0.025) ** 2) * np.sin(2 * np.pi * T / 0.021 + 3 * ondes(6, 0.2, rl)(S, T)) * lisse(db / 0.004) * (dp > 0)
print("relief mm p1/50/99", (np.percentile(h, [1, 50, 99]) * 1000).round(1))
H = O + No * h[..., None]
np.savez(f"{OUT}/tmp/{A['sortie']}.npz", H=H, O=O, P=P, N=N, No=No, S=S, T=T, d=d, dp=dp, e=e, bord=bord, Lg=Lg, Wm=Wm, h=h)
