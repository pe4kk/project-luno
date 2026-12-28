"""Pose d'une photo : position, orientation, focale (+ distorsion k1) d'après des points connus de la pièce.
Points marqués libre=True : contrôle seulement (pas utilisés dans l'ajustement)."""
import numpy as np, json, sys
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R
def projeter(p, X, W, H, k=True):
    C, r, f, k1 = p[:3], p[3:6], p[6], (p[7] if k else 0)
    M = R.from_rotvec(r).as_matrix()          # monde -> caméra (x droite, y bas, z devant)
    Y = (np.asarray(X) - C) @ M.T
    u, v = Y[:, 0] / Y[:, 2], Y[:, 1] / Y[:, 2]
    r2 = u*u + v*v; d = 1 + k1 * r2
    return np.c_[W/2 + f*W*u*d, H/2 + f*W*v*d], Y[:, 2]
def ajuster(pts, W, H, C0, cible, f0=0.75, distorsion=False, poids=None):
    X = np.array([p[1] for p in pts], float); U = np.array([p[2] for p in pts], float)
    w = np.array([p[3] if len(p) > 3 else 1 for p in pts], float)
    av = np.array(cible, float) - C0; av /= np.linalg.norm(av)
    dr = np.cross(av, [0,1,0]); dr /= np.linalg.norm(dr); bas = np.cross(av, dr)
    r0 = R.from_matrix(np.array([dr, bas, av])).as_rotvec()
    p0 = np.r_[C0, r0, f0, 0]
    def res(p):
        if not distorsion: p = np.r_[p[:7], 0]
        P, z = projeter(p, X, W, H); e = (P - U) * w[:, None]
        e[z < 0.05] = 1e4
        return np.r_[e.ravel(), (p[6]-0.75)*50]
    s = least_squares(res, p0, loss='soft_l1', f_scale=8, x_scale=[.1,.1,.1,.05,.05,.05,.05,.05], max_nfev=4000)
    p = s.x if distorsion else np.r_[s.x[:7], 0]
    P, z = projeter(p, X, W, H)
    return p, P, U
def rapport(nom, pts, W, H, C0, cible, **k):
    p, P, U = ajuster(pts, W, H, np.array(C0, float), cible, **k)
    print(f'== {nom}  C = {np.round(p[:3],3)}  f = {p[6]*W:.0f} px ({p[6]*36:.1f} mm éq. horizontal, fov vertical {2*np.degrees(np.arctan(H/2/(p[6]*W))):.1f}°) k1={p[7]:.3f}')
    for q, a, b in zip(pts, P, U):
        e = a - b; print(f'  {q[0]:32s} photo ({b[0]:6.0f},{b[1]:6.0f})  3D ({a[0]:6.0f},{a[1]:6.0f})  écart {e[0]:+6.1f} {e[1]:+6.1f}  {np.hypot(*e):5.1f}{"" if len(q)<4 or q[3]>0 else "  (contrôle)"}')
    return p
