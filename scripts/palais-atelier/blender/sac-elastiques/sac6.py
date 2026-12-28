"""Sac des élastiques, tour 6 : pochette à cordon en toile noire, couchée à plat sur la moitié arrière du tapis plié,
le long du mur. Corps un peu rempli (5 cm), couture et passepoil sur trois côtés, haut froncé par le cordon (plis qui
convergent vers le col), col froncé, cordon double avec son arrêt de cordon, bouts noués posés sur le tapis.
Matériau « sac », UV en mètres, coordonnées de la chambre."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import *

A = dict(nu=56, nv=64, H=0.046, graine=8, sortie="sac6", apercu=1, elast="")
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("="); A[k] = type(A[k])(v)
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(A["graine"])
TC = dict(x=0.27, z=2.58, a=0.1)
def monde(lx, lz):
    ca, sa = math.cos(TC["a"]), math.sin(TC["a"])
    return TC["x"] + lx * ca + lz * sa, TC["z"] - lx * sa + lz * ca
def lisse(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
Y0 = 0.0200                     # dessus du tapis
# repère du sac (local au tapis) : p en travers (lx), q en long (lz)
PC, Q0, Q1 = -0.129, -0.135, 0.140        # centre en travers, fond, col
HW = 0.099
QG0, QG1 = 0.050, Q1                      # zone froncée
nu, nv = A["nu"], A["nv"]
def pas_bords(n, p=0.85):
    s = np.linspace(-1, 1, n + 1)
    return np.sign(s) * np.abs(np.sin(s * np.pi / 2)) ** p
Uu, Vv = np.meshgrid(pas_bords(nu), np.linspace(0, 1, nv + 1) ** 0.95)
Q = Q0 + Vv * (Q1 - Q0)
fr = lisse((Q - QG0) / (QG1 - QG0))
hw = HW * (1 + 0.025 * np.sin(np.pi * Vv)) * (1 - 0.70 * fr ** 0.8)
P_ = PC + Uu * hw * (1 - 0.06 * (1 - np.abs(Uu)) * 0)
# coins du fond un peu pincés (comme un oreiller) : le fond rentre de 6 mm au milieu
Q = Q - (-0.006) * (1 - Uu ** 2) * (Vv < 0.02) * 0
Q = np.where(Vv < 1e-9, Q0 + 0.006 * (1 - Uu ** 2), Q)
# hauteur : bombé, aminci vers les coutures, s'affaisse vers le col
rho = 2 * Vv - 1
g = ((1 - np.abs(Uu) ** 2.0).clip(0) * (1 - np.abs(rho) ** 2.4).clip(0)) ** 0.62
def bruit(lam, n=6):
    h = np.zeros(Uu.shape)
    for _ in range(n):
        ang = rng.uniform(0, np.pi); ph = rng.uniform(0, 2 * np.pi); l = lam * rng.uniform(0.8, 1.25)
        h += np.cos(2 * np.pi * (math.cos(ang) * (P_ - PC) + math.sin(ang) * Q) / l + ph)
    return h / math.sqrt(n / 2)
bosses = np.clip(bruit(0.09, 7), -1.8, 1.8) / 1.8           # ce qu'il y a dedans
H = A["H"] * (1 - 0.55 * fr) * (1 + 0.12 * bosses) * (1 - 0.18 * lisse((Vv - 0.0) / 0.3) * 0 + 0.0)
# un peu plus haut côté mur (le contenu a glissé contre la plinthe)
H = H * (1 + 0.10 * (-Uu))
ys = Y0 + 0.007 + 0.006 * (1 - fr)                            # couture un peu décollée du tapis
yt = ys + H * g
yb = np.maximum(Y0 - 0.001, ys - 0.030 * g)
# plis : fronces qui convergent vers le col (le long de q), plus forts près du col
plis = np.zeros(Uu.shape)
n_fr = 7
ph = rng.uniform(0, 2 * np.pi, 3)
fr_amp = 0.0075 * lisse((Q - 0.005) / (QG1 - 0.005)) ** 1.3
plis += fr_amp * np.cos(np.pi * n_fr / 2 * Uu * (1 + 0.08 * np.sin(4 * Vv + ph[0])) + ph[1])
# deux ou trois plis en travers du corps (toile souple)
for q0_, a_, d_ in ((-0.06, 0.35, 0.0035), (0.0, -0.25, 0.0030), (-0.105, 0.1, 0.0022)):
    t_ = (Q - q0_) * math.cos(a_) - (P_ - PC) * math.sin(a_)
    plis += -d_ * np.exp(-(t_ / 0.010) ** 2) * (1 - np.abs(Uu) ** 4) + 0.4 * d_ * np.exp(-((np.abs(t_) - 0.02) / 0.010) ** 2) * (1 - np.abs(Uu) ** 4)
plis += 0.0018 * np.clip(bruit(0.04, 8), -2, 2) / 2         # petit froissé de la toile
bord = lisse(np.minimum(1 - np.abs(Uu), np.minimum(Vv, 1 - Vv)) / 0.05)
yt = yt + plis * bord * (0.4 + 0.6 * g)
yb = np.maximum(Y0 - 0.001, yb - 0.4 * plis * bord * g)
def vers_monde(p, q, y):
    x, z = monde(p, q)
    return np.stack([x, y, z], -1)
haut = vers_monde(P_, Q, yt)
bas = vers_monde(P_, Q, yb)
bas[0, :] = haut[0, :]; bas[-1, :] = haut[-1, :]; bas[:, 0] = haut[:, 0]; bas[:, -1] = haut[:, -1]
idh = np.arange((nv + 1) * (nu + 1)).reshape(nv + 1, nu + 1)
V = list(haut.reshape(-1, 3))
idb = np.full((nv + 1, nu + 1), -1)
for j in range(nv + 1):
    for i in range(nu + 1):
        if i in (0, nu) or j in (0, nv):
            idb[j, i] = idh[j, i]
        else:
            idb[j, i] = len(V); V.append(bas[j, i])
V = np.array(V)
F, Uv = [], []
for j in range(nv):
    for i in range(nu):
        q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
        F.append([idh[p] for p in q]); Uv.append([(P_[p], Q[p]) for p in q])
        F.append([idb[p] for p in q[::-1]]); Uv.append([(P_[p] + 1.0, Q[p]) for p in q[::-1]])
morceaux = [(np.array([B(*p) for p in V]), F, Uv, 0)]
# passepoil sur les deux côtés et le fond (pas sur le col)
cote_a = [idh[j, 0] for j in range(nv, -1, -1)]
fond = [idh[0, i] for i in range(1, nu + 1)]
cote_b = [idh[j, nu] for j in range(1, nv + 1)]
ligne = V[cote_a + fond + cote_b]
ligne = lisser_ligne(ligne, 1)
pv, pf, pu = tube(np.array([B(*p) for p in ligne]), 0.0018, 6)
morceaux.append((pv, pf, pu, 0))
# col froncé : boudin en travers, plissé (la coulisse serrée sur le cordon)
qn = Q1 + 0.004
yc = Y0 + 0.0125
nlong, ntour = 28, 24
cv, cf, cu = [], [], []
Lc = 0.060
for a in range(nlong + 1):
    s = (a / nlong - 0.5) * Lc
    taille = 1 - 0.55 * (2 * a / nlong - 1) ** 4            # bouts du boudin plus fins
    for b in range(ntour):
        th = 2 * math.pi * b / ntour
        r = 0.0115 * taille * (1 + 0.22 * math.cos(9 * th + 6.0 * s / Lc * 2 * math.pi * 0.5 + 0.7) + 0.08 * math.cos(3 * th + 1.1))
        p_ = PC + s
        q_ = qn + r * math.cos(th) * 0.8
        y_ = max(Y0 + 0.0008, yc + r * math.sin(th))
        cv.append(vers_monde(np.array(p_), np.array(q_), np.array(y_)))
for a in range(nlong):
    for b in range(ntour):
        b2 = (b + 1) % ntour
        cf.append([a * ntour + b, a * ntour + b2, (a + 1) * ntour + b2, (a + 1) * ntour + b])
        cu.append([(a * 0.002, b * 0.003), (a * 0.002, (b + 1) * 0.003), ((a + 1) * 0.002, (b + 1) * 0.003), ((a + 1) * 0.002, b * 0.003)])
nb_ = len(cv)
for a, c in ((0, 0), (nlong, 1)):                          # bouts fermés en éventail
    cv.append(np.mean([cv[a * ntour + b] for b in range(ntour)], axis=0))
    for b in range(ntour):
        b2 = (b + 1) % ntour
        cf.append([a * ntour + b2, a * ntour + b, len(cv) - 1] if c == 0 else [a * ntour + b, a * ntour + b2, len(cv) - 1])
        cu.append([(0, 0), (0.003, 0), (0.0015, 0.003)])
morceaux.append((np.array([B(*p) for p in cv]), cf, cu, 0))
# cordon : deux brins qui sortent du col, passent dans l'arrêt de cordon, puis les deux bouts noués sur le tapis
rc = 0.0021
def brin(pts_local):
    P = []
    for (p, q, y) in pts_local:
        P.append(vers_monde(np.array(p), np.array(q), np.array(y)))
    P = lisser_ligne(np.array(P), 3)
    return P
y_t = Y0 + rc
stop_q = Q1 + 0.036
brins = []
for k, sgn in enumerate((-1, 1)):
    pts = [(PC + sgn * 0.004, qn + 0.006, yc + 0.002), (PC + sgn * 0.003, qn + 0.016, yc - 0.002),
           (PC + sgn * 0.0025, stop_q - 0.012, Y0 + 0.0075), (PC + sgn * 0.0025, stop_q + 0.012, Y0 + 0.0072),
           (PC + 0.012 + sgn * 0.004, stop_q + 0.030, y_t + 0.0005), (PC + 0.040 + sgn * 0.006, stop_q + 0.040 - 0.004 * sgn, y_t),
           (PC + 0.075 + sgn * 0.010, stop_q + 0.030 - 0.010 * sgn, y_t), (PC + 0.098 + sgn * 0.016, stop_q + 0.008 - 0.016 * sgn, y_t)]
    P = brin(pts)
    brins.append(P)
    v_, f_, u_ = tube(np.array([B(*p) for p in P]), rc, 7)
    morceaux.append((v_, f_, u_, 0))
    # nœud au bout
    bout = P[-1]
    nv_, nf_, nuv = [], [], []
    for a in range(7):
        ph_ = math.pi * a / 6
        for b in range(10):
            th = 2 * math.pi * b / 10
            r = 0.0042
            nv_.append(bout + np.array([r * math.sin(ph_) * math.cos(th), max(-r * 0.75, r * math.cos(ph_)) * 0.85, r * math.sin(ph_) * math.sin(th) * 1.15]))
    for a in range(6):
        for b in range(10):
            b2 = (b + 1) % 10
            nf_.append([a * 10 + b, a * 10 + b2, (a + 1) * 10 + b2, (a + 1) * 10 + b]); nuv.append([(0, 0), (0.002, 0), (0.002, 0.002), (0, 0.002)])
    morceaux.append((np.array([B(*p) for p in nv_]), nf_, nuv, 0))
# arrêt de cordon : petit cylindre aux bouts arrondis, couché sur le tapis, traversé par les deux brins
sv_, sf_, su_ = [], [], []
Ls, Rs = 0.021, 0.0068
na, nt = 12, 16
for a in range(na + 1):
    t = a / na
    s = (t - 0.5) * Ls
    r = Rs * math.sqrt(max(0.0, 1 - (2 * t - 1) ** 8)) if a not in (0, na) else 0.0
    r = max(r, 0.0)
    for b in range(nt):
        th = 2 * math.pi * b / nt
        p_ = PC + 0.0 + r * math.cos(th) * 1.0
        q_ = stop_q + s
        y_ = Y0 + Rs * 0.98 + r * math.sin(th)
        sv_.append(vers_monde(np.array(p_), np.array(q_), np.array(y_)))
for a in range(na):
    for b in range(nt):
        b2 = (b + 1) % nt
        sf_.append([a * nt + b, a * nt + b2, (a + 1) * nt + b2, (a + 1) * nt + b]); su_.append([(0, 0), (0.002, 0), (0.002, 0.002), (0, 0.002)])
morceaux.append((np.array([B(*p) for p in sv_]), sf_, su_, 0))
reset()
couleur_materiau("sac", "#3a3634", 0.85)
ob = objet_final("sac", morceaux, ["sac"])
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(ob.data); bm.free()
print("triangles sac", triangles(ob))
C_ = np.array([CH(v.co) for v in ob.data.vertices]); print("boîte sac", C_.min(0).round(3), C_.max(0).round(3))
exporter([ob], f"{OUT}/out/{A['sortie']}_brut.glb")
print("fini export")
