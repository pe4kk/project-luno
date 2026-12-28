"""Couette du lit fait, tour 17 : vrai lit (x 1,471-2,434 ; z 2,415-4,475 ; matelas à 0,62), retombée mesurée sur
vers_lit / vers_porte / depuis_porte, plis par vraie simulation : une housse un peu plus grande que le garnissage
(patron à plat agrandi et déformé), cousue sur ses bords, se froisse en flambant sur le corps de la couette."""
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import *
A = dict(XW=2.424, ZH=4.205, ZFIN=2.452, y0=0.6225, xe=1.553, Rs=0.088, Rw=0.04, xwe=2.385, e0=0.036, e_ar=0.046, e_fl=0.026,
         pas=0.009, eps=0.02, def_=0.03, images=70, masse=0.15, tension=15.0, comp=15.0, cisail=5.0, flex=0.4, frot=8.0, graine=17,
         garn=0.004, larges=0.005, drapes=1.0, sortie="c17", amort=5.0, grav=1.0, eps_f=0.02)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("="); A[k] = type(A[k])(v)
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(A["graine"])
lisse = lambda x: (lambda c: c * c * (3 - 2 * c))(np.clip(x, 0, 1))
y0, R = A["y0"], A["Rs"]
arc = R * math.pi / 2
W_top = A["XW"] - A["xe"]
Lg = A["ZH"] - A["ZFIN"]
# ourlet mesuré (z, y) ; un peu adouci près de la tête (lit fait)
HZ = [2.40, 2.45, 2.52, 2.68, 2.93, 3.25, 3.61, 3.97, 4.21]
HY = [0.195, 0.200, 0.222, 0.246, 0.232, 0.214, 0.250, 0.318, 0.385]
tv = np.linspace(0, Lg, int(round(Lg / A["pas"])) + 1)
from numpy import interp
zz = A["ZH"] - tv
hem = interp(zz, HZ, HY)
noy = np.exp(-0.5 * (np.arange(-12, 13) / 5) ** 2); noy /= noy.sum()
hem = np.convolve(np.pad(hem, 12, mode="edge"), noy, "valid")
ret = y0 - R - hem                       # longueur droite de la retombée
n1 = int(round((W_top + arc) / A["pas"])); n2 = int(round(ret.mean() / A["pas"]))
s1 = np.linspace(0, W_top + arc, n1 + 1)
f2 = np.linspace(0, 1, n2 + 1)[1:]
S = np.concatenate([np.repeat(s1[None], len(tv), 0), (W_top + arc) + f2[None] * ret[:, None]], 1)
T = np.repeat(tv[:, None], S.shape[1], 1)
ns, ms = S.shape
Wm = S.max(); W_ = S[:, -1:]
print("grille", ns, ms, "nappe", round(Wm, 3), round(Lg, 3))
def bruit(lam, n=8, r=rng):
    h = np.zeros(S.shape)
    for _ in range(n):
        ang = r.uniform(0, np.pi); ph = r.uniform(0, 2 * np.pi); l = lam * r.uniform(0.75, 1.3)
        h += np.cos(2 * np.pi * (math.cos(ang) * S + math.sin(ang) * T) / l + ph)
    return h / math.sqrt(n / 2)
# ——— dessous ———
xf = A["XW"] - S; Z = A["ZH"] - T
d = np.maximum(0.0, A["xe"] - xf)
phi = np.minimum(d, arc) / R
dp = np.maximum(0.0, d - arc)
X = np.maximum(xf, A["xe"]) - R * np.sin(phi)
Y = y0 - R + R * np.cos(phi) - dp
ow = np.maximum(0.0, X - A["xwe"]); pw = np.minimum(ow / A["Rw"], 1.3)
X = np.where(ow > 0, A["xwe"] + A["Rw"] * np.sin(pw), X); Y = np.where(ow > 0, Y - A["Rw"] * (1 - np.cos(pw)), Y)
# le bout du pied plonge entre le matelas arrondi et le panneau ; tête : posé sur le matelas
zm = 2.505
Y = Y - np.where(Z < zm, 0.055 - np.sqrt(np.maximum(0, 0.055 ** 2 - (zm - np.minimum(Z, zm)) ** 2)), 0) * (1 - lisse(d / 0.05)) * 0.75
Z = Z - 0.022 * lisse(dp / 0.2) * lisse((T - (Lg - 0.25)) / 0.25)
P = np.stack([X, Y, Z], -1)
def normales(P):
    n = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return -n if n[ns // 2, ms // 4, 1] < 0 else n
N = normales(P)
# grands drapés de la retombée : centre z, demi-largeur, amplitude, penche
D = np.zeros(S.shape); prof = lisse(dp / 0.22) ** 1.1
for zc, hw, amp, pen in [(2.56, 0.085, 0.020, 0.03), (2.80, 0.07, 0.013, -0.02), (3.05, 0.10, 0.022, 0.03), (3.42, 0.09, 0.016, -0.02), (3.66, 0.07, 0.012, 0.03), (3.98, 0.09, 0.018, 0.02)]:
    t = (Z - zc - pen * prof) / hw
    D += amp * (np.where(np.abs(t) < 1, np.cos(t * np.pi / 2) ** 2, 0) - 0.2 * np.exp(-((np.abs(t) - 1.2) / 0.38) ** 2))
D = (D * A["drapes"] + 0.002) * prof * (dp > 0)
P = P + N * D[..., None]
N = normales(P)
for _ in range(6):
    Q = np.pad(N, ((1, 1), (1, 1), (0, 0)), mode="edge")
    N = (4 * N + Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) / 8
    N /= np.linalg.norm(N, axis=2, keepdims=True)
bord = np.minimum.reduce([S, W_ - S, T, Lg - T])
e = A["e0"] + (A["e_ar"] - A["e0"]) * np.exp(-((d - 0.5 * arc) / (0.8 * arc)) ** 2) * (d > -0.08)
e = e + (A["e_fl"] - A["e0"]) * lisse((dp - 0.02) / 0.10)
dessus = 1 - lisse(d / 0.08)
e = e + dessus * (A["garn"] * np.clip(bruit(0.24, 10), -1.7, 1.7) + A["larges"] * bruit(0.6, 6)) * lisse(bord / 0.12)
e = e * (0.30 + 0.70 * np.sqrt(lisse(bord / 0.07)))       # s'amincit vers la couture, ronde
O = P + N * e[..., None]
No = normales(O)
# ——— simulation de la housse ———
p0 = np.stack([S, T], -1)
def champ_u(lam, n, amp):
    """déplacement du patron, de gradient ~ amp"""
    U = np.zeros(S.shape + (2,))
    for _ in range(n):
        ang = rng.uniform(0, np.pi); ph = rng.uniform(0, 6.28); l = lam * rng.uniform(0.7, 1.4); dr = rng.normal(size=2); dr /= np.linalg.norm(dr)
        U += np.sin(2 * np.pi * (math.cos(ang) * S + math.sin(ang) * T) / l + ph)[..., None] * dr * amp * l / (2 * np.pi)
    return U / math.sqrt(n / 2)
eps = A["eps"] + (A["eps_f"] - A["eps"]) * lisse(d / 0.15)
Rep = np.zeros(S.shape + (3,))
Rep[..., 0] = np.concatenate([np.zeros((ns, 1)), np.cumsum((1 + (eps[:, 1:] + eps[:, :-1]) / 2) * np.diff(S, axis=1), 1)], 1)
Rep[..., 2] = np.concatenate([np.zeros((1, ms)), np.cumsum((1 + (eps[1:] + eps[:-1]) / 2) * np.diff(T, axis=0), 0)], 0)
Rep[..., [0, 2]] += champ_u(0.75, 7, A["def_"]) + champ_u(0.35, 8, A["def_"] * 0.6)
sc = reset()
def nappe(nom, G):
    idx = np.arange(ns * ms).reshape(ns, ms)
    F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(nom)
    g = G.reshape(-1, 3)
    me.from_pydata(np.stack([g[:, 0], -g[:, 2], g[:, 1]], -1).tolist(), [], F.tolist())
    ob = bpy.data.objects.new(nom, me); sc.collection.objects.link(ob); return ob
corps = nappe("corps", O - No * 0.006)
me = corps.data
if CH(me.polygons[(ns // 2) * (ms - 1) + ms // 4].normal)[1] < 0:
    me.flip_normals()
corps.modifiers.new("Collision", "COLLISION")
corps.collision.thickness_outer = 0.003; corps.collision.thickness_inner = 0.02
corps.collision.cloth_friction = A["frot"]; corps.collision.damping = 0.3
bruit0 = 0.0012 * rng.normal(size=S.shape) + 0.0015 * bruit(0.05, 14)
housse = nappe("housse", O + No * ((bruit0 + 0.001) * lisse(bord / 0.03))[..., None])
housse.shape_key_add(name="Basis"); kr = housse.shape_key_add(name="repos"); kr.value = 0
g = Rep.reshape(-1, 3); kr.data.foreach_set("co", np.stack([g[:, 0], -g[:, 2], g[:, 1]], -1).astype(np.float32).ravel())
vg = housse.vertex_groups.new(name="ep")
idx = np.arange(ns * ms).reshape(ns, ms)
brd = np.unique(np.concatenate([idx[0], idx[-1], idx[:, 0], idx[:, -1]]))
vg.add([int(i) for i in brd], 1.0, "REPLACE")
m = housse.modifiers.new("Cloth", "CLOTH"); s = m.settings
s.quality = 6; s.mass = A["masse"]; s.air_damping = 1.0
s.tension_stiffness = A["tension"]; s.compression_stiffness = A["comp"]; s.shear_stiffness = A["cisail"]
s.bending_model = "ANGULAR"; s.bending_stiffness = A["flex"]
s.tension_damping = s.compression_damping = s.shear_damping = A["amort"]; s.bending_damping = 0.5
s.rest_shape_key = kr; s.vertex_group_mass = "ep"; s.effector_weights.gravity = A["grav"]
c = m.collision_settings; c.use_collision = True; c.collision_quality = 2; c.distance_min = 0.002; c.use_self_collision = False; c.friction = A["frot"]
n = A["images"]; m.point_cache.frame_start = 1; m.point_cache.frame_end = n; sc.frame_end = n
t0 = time.time()
def releve():
    v = coords(housse); return np.stack([v[:, 0], v[:, 2], -v[:, 1]], -1).reshape(ns, ms, 3)
for f in range(1, n + 1):
    sc.frame_set(f)
    if f % 10 == 0:
        H = releve(); h = np.einsum("ijk,ijk->ij", H - O, No)
        print(f, "relief p1/50/99/max mm", (np.percentile(h, [1, 50, 99, 100]) * 1000).round(1), round(time.time() - t0), "s", flush=True)
H = releve()
assert np.isfinite(H).all()
np.savez(f"{OUT}/tmp/{A['sortie']}.npz", H=H, O=O, P=P, N=N, No=No, S=S, T=T, d=d, dp=dp, e=e, bord=bord, Lg=Lg, Wm=Wm)
print("écrit", A["sortie"])
