import numpy as np, itertools
from scipy.optimize import least_squares
from pose import projeter, R
def base(C0, cible, roulis=0):
    av = np.array(cible, float) - C0; av /= np.linalg.norm(av)
    dr = np.cross(av, [0,1,0]); dr /= np.linalg.norm(dr); bas = np.cross(av, dr)
    M = np.array([dr, bas, av]); c, s = np.cos(roulis), np.sin(roulis)
    return R.from_matrix(np.array([[c,-s,0],[s,c,0],[0,0,1]]) @ M).as_rotvec()
def multi(pts, W, H, Cs, cibles, fs=(0.4,0.55,0.75), roulis=(0,), libres=None, Xlibre=None, perte='soft_l1', fx=8, fprior=None):
    """libres : liste (nom, index de points, axe) -> paramètres de géométrie à trouver."""
    X = np.array([p[1] for p in pts], float); U = np.array([p[2] for p in pts], float)
    w = np.array([p[3] if len(p)>3 else 1 for p in pts], float)
    libres = libres or []; n = len(libres)
    def geo(g):
        Y = X.copy()
        for v, (nom, idx, axe) in zip(g, libres): Y[idx, axe] += v
        return Y
    def res(p, loss=True):
        P, z = projeter(np.r_[p[:7], 0], geo(p[7:]), W, H); e = (P-U)*w[:,None]; e[z<0.05] = 3e3
        pr = [ (p[6]-fprior)*400 ] if fprior else []
        return np.r_[e.ravel(), pr, p[7:]*30]
    best = None
    for C0 in Cs:
        for c in cibles:
            for f in fs:
                for ro in roulis:
                    p0 = np.r_[C0, base(np.array(C0,float), c, ro), f, np.zeros(n)]
                    try: s = least_squares(res, p0, max_nfev=300)
                    except Exception: continue
                    s = least_squares(res, s.x, loss=perte, f_scale=fx, max_nfev=600)
                    if s.x[6] < 0.2: continue
                    if best is None or s.cost < best.cost: best = s
    p = best.x; P, z = projeter(np.r_[p[:7],0], geo(p[7:]), W, H)
    return p, P, U, best.cost
def dire(nom, pts, W, H, r, libres=None):
    p, P, U, c = r
    print(f'== {nom}  C={np.round(p[:3],3)} f={p[6]*W:.0f}px ({p[6]*W/np.hypot(W,H)*43.27:.1f} mm éq.) fovV={2*np.degrees(np.arctan(H/2/(p[6]*W))):.1f}° coût={c:.0f}')
    for (n,_,_), v in zip(libres or [], p[7:]): print(f'   géométrie : {n} {v*100:+.1f} cm')
    for q,a,b in zip(pts,P,U):
        e=a-b; print(f'  {q[0]:30s} photo ({b[0]:5.0f},{b[1]:5.0f}) écart {e[0]:+7.1f} {e[1]:+7.1f} {"" if len(q)<4 or q[3]>=1 else f"(poids {q[3]})"}')
