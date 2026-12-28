"""Outils de géométrie en numpy : surfaces en grille (fermées ou non) avec UV en mètres, balayages, splines."""
import math
import numpy as np


def superellipse(theta, a_v, a_t, p=2.15):
    """Point d'un ovale (superellipse) : theta = 0 en haut (v+), croît vers l'avant (t+). Renvoie (v, t)."""
    c, s = np.cos(theta), np.sin(theta)
    v = a_v * np.sign(c) * np.abs(c) ** (2 / p)
    t = a_t * np.sign(s) * np.abs(s) ** (2 / p)
    return v, t


def normale_ovale(v, t, a_v, a_t, p=2.15):
    gv = np.sign(v) * np.abs(v / a_v) ** (p - 1) / a_v
    gt = np.sign(t) * np.abs(t / a_t) ** (p - 1) / a_t
    n = np.hypot(gv, gt) + 1e-12
    return gv / n, gt / n


def spline_cr(P, n, ferme=False, alpha=0.5):
    """Catmull-Rom centripète par les points P (k, d), n points à pas d'arc à peu près constant."""
    P = np.asarray(P, float)
    if ferme:
        Q = np.concatenate([P[-1:], P, P[:2]])
    else:
        Q = np.concatenate([2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]])
    pts = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        t0 = 0.0
        t1 = t0 + max(np.linalg.norm(p1 - p0), 1e-9) ** alpha
        t2 = t1 + max(np.linalg.norm(p2 - p1), 1e-9) ** alpha
        t3 = t2 + max(np.linalg.norm(p3 - p2), 1e-9) ** alpha
        for t in np.linspace(t1, t2, 40, endpoint=False):
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            pts.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    if not ferme:
        pts.append(P[-1])
    pts = np.array(pts)
    return reechantillonner(pts, n, ferme)


def reechantillonner(pts, n, ferme=False):
    pts = np.asarray(pts, float)
    Q = np.concatenate([pts, pts[:1]]) if ferme else pts
    d = np.linalg.norm(np.diff(Q, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(d)])
    L = s[-1]
    t = np.arange(n) / n * L if ferme else np.linspace(0, L, n)
    return np.stack([np.interp(t, s, Q[:, k]) for k in range(Q.shape[1])], 1)


def surface(P, ferme_u=False, ferme_v=False):
    """P (nu, nv, 3) -> (V, F, UVf). Quads (a, b, c, d) ; UV par coin de face, en mètres (longueurs d'arc moyennes)."""
    nu, nv = P.shape[0], P.shape[1]
    V = P.reshape(-1, 3)
    idx = lambda i, j: (i % nu) * nv + (j % nv)
    # longueurs d'arc moyennes
    Pu = np.concatenate([P, P[:1]], 0) if ferme_u else P
    du = np.linalg.norm(np.diff(Pu, axis=0), axis=2).mean(1)
    su = np.concatenate([[0], np.cumsum(du)])
    Pv = np.concatenate([P, P[:, :1]], 1) if ferme_v else P
    dv = np.linalg.norm(np.diff(Pv, axis=1), axis=2).mean(0)
    sv = np.concatenate([[0], np.cumsum(dv)])
    F, UV = [], []
    mu = nu if ferme_u else nu - 1
    mv = nv if ferme_v else nv - 1
    for i in range(mu):
        for j in range(mv):
            F.append([idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)])
            UV.append([(su[i], sv[j]), (su[i + 1], sv[j]), (su[i + 1], sv[j + 1]), (su[i], sv[j + 1])])
    return V, F, UV


def capuchon(V_anneau, centre, uv_centre=None):
    """Éventail fermant un anneau de points (n, 3) autour d'un centre. Renvoie V, F, UVf (UV planaires en mètres)."""
    n = len(V_anneau)
    V = np.concatenate([V_anneau, [centre]])
    # base locale du plan
    a = V_anneau[0] - centre
    a /= np.linalg.norm(a)
    nrm = np.cross(V_anneau[n // 4] - centre, V_anneau[0] - centre)
    nrm /= np.linalg.norm(nrm) + 1e-12
    b = np.cross(nrm, a)
    uv = lambda p: (float(np.dot(p - centre, a)), float(np.dot(p - centre, b)))
    F, UV = [], []
    for i in range(n):
        j = (i + 1) % n
        F.append([i, j, n])
        UV.append([uv(V[i]), uv(V[j]), (0.0, 0.0)])
    return V, F, UV


def cadres(C, haut=None, ferme=False):
    """Repères le long d'une courbe C (n, 3) : tangente T, normale N, binormale Bn (transport parallèle, ou N
    orienté vers `haut` s'il est donné : vecteur (3,) ou tableau (n, 3))."""
    C = np.asarray(C, float)
    n = len(C)
    T = np.zeros_like(C)
    for i in range(n):
        a = C[(i - 1) % n] if (ferme or i > 0) else C[i]
        b = C[(i + 1) % n] if (ferme or i < n - 1) else C[i]
        t = b - a
        T[i] = t / max(np.linalg.norm(t), 1e-12)
    if haut is not None:
        H = np.broadcast_to(np.asarray(haut, float), C.shape)
        N = H - T * np.sum(H * T, 1)[:, None]
        N /= np.linalg.norm(N, axis=1)[:, None]
    else:
        ref = np.array([0, 1.0, 0]) if abs(T[0][1]) < 0.9 else np.array([1.0, 0, 0])
        N0 = ref - T[0] * np.dot(ref, T[0])
        N0 /= np.linalg.norm(N0)
        N = [N0]
        for i in range(1, n):
            v = N[-1] - T[i] * np.dot(N[-1], T[i])
            N.append(v / max(np.linalg.norm(v), 1e-12))
        N = np.array(N)
    Bn = np.cross(T, N)
    return T, N, Bn


def balayage(C, section, haut=None, ferme=False, echelle=None):
    """Balaye une section fermée (m, 2) (coordonnées selon N et Bn) le long de C. echelle (n, 2) facultative."""
    T, N, Bn = cadres(C, haut, ferme)
    n, m = len(C), len(section)
    S = np.asarray(section, float)
    P = np.zeros((n, m, 3))
    for i in range(n):
        sx, sy = (1.0, 1.0) if echelle is None else echelle[i]
        P[i] = C[i] + (S[:, 0:1] * sx) * N[i] + (S[:, 1:2] * sy) * Bn[i]
    return P


def rect_arrondi(l, e, r, n_coin=4, n_cote_l=3, n_cote_e=1):
    """Section rectangle arrondi l (selon x) × e (selon y), rayon r, points dans le sens trigo."""
    r = min(r, l / 2 - 1e-6, e / 2 - 1e-6)
    a, b = l / 2 - r, e / 2 - r
    pts = []
    centres = [(a, b), (-a, b), (-a, -b), (a, -b)]
    for k, (cx, cy) in enumerate(centres):
        a0 = k * math.pi / 2
        for i in range(n_coin + 1):
            t = a0 + i / n_coin * math.pi / 2
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
        # côté suivant (points intermédiaires)
        nx, ny = centres[(k + 1) % 4]
        nside = n_cote_l if k % 2 == 0 else n_cote_e
        p0 = np.array(pts[-1])
        t1 = a0 + math.pi / 2
        p1 = np.array((nx + r * math.cos(t1), ny + r * math.sin(t1)))
        for i in range(1, nside + 1):
            f = i / (nside + 1)
            pts.append(tuple(p0 + f * (p1 - p0)))
    return np.array(pts)


def Rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def Ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def Rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def lisse01(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)
