"""Chaise : coque en polypropylène d'un seul tenant (8 mm), quatre pieds en hêtre, platines et entretoise.
Géométrie en numpy, coordonnées de la chambre (x vers l'armoire, y en haut, z vers la porte).
La chaise regarde −z (le bureau). Repère local : origine au sol sous le centre, ajouté à ORIGINE.

construire() -> dict nom de matériau -> (V (n,3), F liste de faces, UV par coin de face, N (n,3) normales par sommet)
UV : dessus / dessous en (u, v), u = 0 à gauche (x < 0) à 1 à droite, v = 0 au bord avant de l'assise,
1 en haut du dossier ; bord, pieds, metal en mètres.
"""
import math
import numpy as np
from geo import spline_cr, lisse01

ORIGINE = np.array([1.082, 0.0, 1.02])  # centre des pieds mesuré sur depuis_porte (tour 17)
import os, json
_F = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "forme17.json")))
P = dict(nu=40, nv=88, K=8, ep_assise=0.026, ep_dos=0.019)
PROFIL = [tuple(p) for p in _F["profil"]]
LARGEURS = np.array(_F["largeurs"])  # (v, demi-largeur) hors bord arrondi


def _profil(n=3000):
    C = spline_cr(np.array(PROFIL), n, ferme=False)
    d = np.linalg.norm(np.diff(C, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(d)])
    return C, s


C_PROF, S_PROF = _profil()
S = S_PROF[-1]


def prof(s):
    """Point (z, y), tangente (tz, ty) et normale côté assis (nz, ny) au point d'abscisse s (vectorisé)."""
    s = np.clip(np.asarray(s, float), 0, S)
    z = np.interp(s, S_PROF, C_PROF[:, 0])
    y = np.interp(s, S_PROF, C_PROF[:, 1])
    h = 1e-3
    s0 = np.clip(s - h, 0, S)
    s1 = np.clip(s + h, 0, S)
    tz = np.interp(s1, S_PROF, C_PROF[:, 0]) - np.interp(s0, S_PROF, C_PROF[:, 0])
    ty = np.interp(s1, S_PROF, C_PROF[:, 1]) - np.interp(s0, S_PROF, C_PROF[:, 1])
    l = np.hypot(tz, ty) + 1e-12
    tz, ty = tz / l, ty / l
    # normale = (ny, nz) = (tz, -ty) : vers le haut sur l'assise, vers l'avant (−z) sur le dossier
    return z, y, tz, ty, tz, -ty


def s_ou(cond_fn):
    """Première abscisse où la condition sur (z, y) devient vraie."""
    for i in range(len(S_PROF)):
        if cond_fn(C_PROF[i, 0], C_PROF[i, 1]):
            return S_PROF[i]
    return S


S_ARRIERE = s_ou(lambda z, y: z > 0.05)
S_PLI = s_ou(lambda z, y: y > 0.53)


def ls(a, b, x):
    return lisse01((np.asarray(x, float) - a) / (b - a))


def W(s):
    """Demi-largeur (tour 17) : l'assise et le dossier ne font qu'une seule nappe, sans taille ; la plus large au
    tiers bas du dossier, puis de plus en plus étroite vers le haut (œuf)."""
    v = np.clip(np.asarray(s, float) / S, 0, 1)
    xk, yk = LARGEURS[:, 0], LARGEURS[:, 1]
    h = np.diff(xk)
    m = np.gradient(yk, xk)
    i = np.clip(np.searchsorted(xk, v, side="right") - 1, 0, len(xk) - 2)
    t = (v - xk[i]) / h[i]
    return (2 * t ** 3 - 3 * t ** 2 + 1) * yk[i] + (t ** 3 - 2 * t ** 2 + t) * h[i] * m[i] + (-2 * t ** 3 + 3 * t ** 2) * yk[i + 1] + (t ** 3 - t ** 2) * h[i] * m[i + 1]


def D(s):
    """Enroulement des bords vers la personne assise (mètres)."""
    v = np.asarray(s, float) / S
    d0, d1, d2, d3 = _F["D"]
    return d0 + (d1 - d0) * ls(.2, .52, v) + (d2 - d1) * ls(.48, .68, v) + (d3 - d2) * ls(.7, 1, v)


def epaisseur(s):
    v = np.asarray(s, float) / S
    return P["ep_dos"] + (P["ep_assise"] - P["ep_dos"]) * (1 - ls(.3, .6, v))


def point(x, s):
    x = np.asarray(x, float)
    s = np.asarray(s, float)
    z, y, tz, ty, ny, nz = prof(s)
    t = np.clip(np.abs(x) / W(s), 0, 1.2)
    g = 0.55 * t ** 2 + 0.45 * t ** 4
    # cuvette de l'assise (6 mm au centre)
    cuv = -0.005 * np.clip(1 - (x / 0.19) ** 2, 0, 1) ** 2 * ls(0.05, 0.16, s) * (1 - ls(S_ARRIERE - 0.03, S_ARRIERE + 0.03, s))
    off = D(s) * g + cuv
    return np.stack([x, y + ny * off, z + nz * off], -1)


def normale(x, s):
    h = 1e-4
    dx = point(x + h, s) - point(x - h, s)
    s0 = np.clip(s - h, 0, S)
    s1 = np.clip(s + h, 0, S)
    ds = point(x, s1) - point(x, s0)
    n = np.cross(dx, ds)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    # côté assis : même sens que la normale du profil
    _, _, _, _, ny, nz = prof(s)
    sg = np.sign(n[..., 1] * ny + n[..., 2] * nz)
    return n * sg[..., None]


# ——— contour développé (x, s) et carreau de Coons ———
def _courbe(pts, mix=None):
    pts = np.asarray(pts, float)
    d = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    if mix is not None:  # paramètre : mix de |Δs| et de la longueur
        d = mix * np.abs(np.diff(pts[:, 1])) + (1 - mix) * d
    c = np.concatenate([[0], np.cumsum(d)])
    tot = c[-1]

    def f(t):
        t = np.clip(np.asarray(t, float), 0, 1) * tot
        return np.stack([np.interp(t, c, pts[:, 0]), np.interp(t, c, pts[:, 1])], -1)
    return f


def contour():
    rA, pA = _F["avant"]
    bH, pS = _F["haut"]
    sArc = S - bH
    wH = float(W(sArc))
    wA = float(W(rA))

    def arc_haut(th):
        c, s_ = math.cos(th), math.sin(th)
        return (wH * math.copysign(abs(c) ** (2 / pS), c), sArc + bH * abs(s_) ** (2 / pS))

    def arc_avant(th):  # th = 0 à droite, pi/2 au milieu du bord avant
        c, s_ = math.cos(th), math.sin(th)
        return (wA * math.copysign(abs(c) ** (2 / pA), c), rA - rA * abs(s_) ** (2 / pA))

    av = _courbe([arc_avant(3 * math.pi / 4 - i / 200 * math.pi / 2) for i in range(201)])

    def cote(sg):
        pts = []
        for i in range(61):
            x, s_ = arc_avant(math.pi / 4 * (1 - i / 60))
            pts.append((sg * x, s_))
        for i in range(1, 400):
            s_ = rA + (sArc - rA) * i / 400
            pts.append((sg * float(W(s_)), s_))
        for i in range(0, 61):
            x, s_ = arc_haut(i / 60 * math.pi / 4)
            pts.append((sg * x, s_))
        return _courbe(pts, mix=0.6)

    haut = _courbe([arc_haut(3 * math.pi / 4 - i / 200 * math.pi / 2) for i in range(201)])
    return av, haut, cote(-1), cote(1)


def coons(u, v, bas, haut, gauche, droite):
    B, H, G, Dr = bas(u), haut(u), gauche(v), droite(v)
    b0, b1, h0, h1 = bas(0.0), bas(1.0), haut(0.0), haut(1.0)
    uu = np.asarray(u)[..., None]
    vv = np.asarray(v)[..., None]
    return (1 - vv) * B + vv * H + (1 - uu) * G + uu * Dr - ((1 - uu) * (1 - vv) * b0 + uu * (1 - vv) * b1 + (1 - uu) * vv * h0 + uu * vv * h1)


def coque():
    nu, nv, K = P["nu"], P["nv"], P["K"]
    bas, haut, gauche, droite = contour()
    us = np.linspace(0, 1, nu + 1)
    # rangs un peu resserrés vers la lèvre avant et au pli de la taille
    t = np.linspace(0, 1, nv + 1)
    vs = t + 0.018 * np.sin(2 * np.pi * t) * 0  # (uniforme en s : 8 mm entre deux rangs)
    U, Vv = np.meshgrid(us, vs)  # (nv+1, nu+1)
    XS = coons(U, Vv, bas, haut, gauche, droite)
    X, Sg = XS[..., 0], XS[..., 1]
    Pd = point(X, Sg)
    Nd = normale(X, Sg)
    # repli exact sur l'axe : x = 0 au milieu
    Pdes = Pd
    T = epaisseur(Sg)
    Pdso = Pd - T[..., None] * Nd
    l = nu + 1
    idx = lambda j, i: j * l + i

    def nappe(Pg, Ng, inverse):
        V = Pg.reshape(-1, 3)
        N = Ng.reshape(-1, 3)
        F, UV = [], []
        for j in range(nv):
            for i in range(nu):
                q = [idx(j, i), idx(j, i + 1), idx(j + 1, i + 1), idx(j + 1, i)]
                uvq = [(us[i], vs[j]), (us[i + 1], vs[j]), (us[i + 1], vs[j + 1]), (us[i], vs[j + 1])]
                if inverse:
                    q = q[::-1]
                    uvq = uvq[::-1]
                F.append(q)
                UV.append(uvq)
        return V, F, UV, N

    # orientation : le dessus doit avoir sa normale géométrique du côté assis
    a = Pdes[nv // 4, nu // 2]
    e1 = Pdes[nv // 4, nu // 2 + 1] - a
    e2 = Pdes[nv // 4 + 1, nu // 2] - a
    inv = np.dot(np.cross(e1, e2), Nd[nv // 4, nu // 2]) < 0
    dessus = nappe(Pdes, Nd, inv)
    dessous = nappe(Pdso, -Nd, not inv)

    # bord : demi-tube de rayon EP/2 tout autour
    tour = [(0, i, 1, 0) for i in range(nu + 1)]
    tour += [(j, nu, 0, -1) for j in range(1, nv + 1)]
    tour += [(nv, i, -1, 0) for i in range(nu - 1, -1, -1)]
    tour += [(j, 0, 0, 1) for j in range(nv - 1, 0, -1)]
    nb = len(tour)
    Vb, Nb = [], []
    Cp, Tp = [], []
    long = [0.0]
    for k, (j, i, dj, di) in enumerate(tour):
        a = Pdes[j, i]
        n = Nd[j, i]
        jp, ip = tour[(k + 1) % nb][:2]
        jm, im = tour[(k - 1) % nb][:2]
        tg = Pdes[jp, ip] - Pdes[jm, im]
        dedans = Pdes[j + dj, i + di] - a
        if (i in (0, nu)) and (j in (0, nv)):
            dedans = dedans + (Pdes[j + (1 if j == 0 else -1), i] - a) + (Pdes[j, i + (1 if i == 0 else -1)] - a)
        dehors = np.cross(tg, n)
        dehors /= np.linalg.norm(dehors)
        if np.dot(dehors, dedans) > 0:
            dehors = -dehors
        dehors = dehors - n * np.dot(dehors, n)
        dehors /= np.linalg.norm(dehors)
        ep = float(T[j, i])
        m = a - n * ep / 2
        for q in range(K + 1):
            th = q / K * math.pi
            nn = n * math.cos(th) + dehors * math.sin(th)
            Vb.append(m + nn * ep / 2)
            Nb.append(nn)
        th = math.pi * 0.86  # couture du revêtement : filet au dos du bord (pc_caisse : trait sombre net)
        nn = n * math.cos(th) + dehors * math.sin(th)
        Cp.append(m + nn * (ep / 2 + 0.0002))
        Tp.append(tg)
        if k:
            jq, iq = tour[k - 1][:2]
            long.append(long[-1] + np.linalg.norm(Pdes[j, i] - Pdes[jq, iq]))
    long.append(long[-1] + np.linalg.norm(Pdes[tour[0][0], tour[0][1]] - Pdes[tour[-1][0], tour[-1][1]]))
    Vb = np.array(Vb)
    Nb = np.array(Nb)
    Fb, UVb = [], []
    for k in range(nb):
        k2 = (k + 1) % nb
        for q in range(K):
            a_, b_ = k * (K + 1) + q, k * (K + 1) + q + 1
            c_, d_ = k2 * (K + 1) + q + 1, k2 * (K + 1) + q
            f = [a_, b_, c_, d_]
            w0 = q / K * math.pi * 0.01
            w1 = (q + 1) / K * math.pi * 0.01
            uvf = [(long[k], w0), (long[k], w1), (long[k + 1], w1), (long[k + 1], w0)]
            # orientation : normale géométrique vers l'extérieur
            pa, pb, pd = Vb[a_], Vb[b_], Vb[d_]
            if np.dot(np.cross(pb - pa, pd - pa), Nb[a_] + Nb[b_]) < 0:
                f = f[::-1]
                uvf = uvf[::-1]
            Fb.append(f)
            UVb.append(uvf)
    # passepoil (couture du revêtement) : petit tube fermé le long de l'arête extérieure
    Cp = np.array(Cp)
    ns = 5
    rp = 0.0011
    V0 = 0
    Fc, UVc = [], []
    Vp, Np_ = [], []
    for k in range(nb):
        tg = Cp[(k + 1) % nb] - Cp[(k - 1) % nb]
        tg /= np.linalg.norm(tg)
        j, i = tour[k][:2]
        n = Nd[j, i] - tg * np.dot(Nd[j, i], tg)
        n /= np.linalg.norm(n)
        b = np.cross(tg, n)
        for q in range(ns):
            a_ = 2 * math.pi * q / ns
            d = n * math.cos(a_) + b * math.sin(a_)
            Vp.append(Cp[k] + d * rp)
            Np_.append(d)
    Vc, Nc = np.array(Vp), np.array(Np_)
    for k in range(nb):
        k2 = (k + 1) % nb
        for q in range(ns):
            q2 = (q + 1) % ns
            f = [V0 + k * ns + q, V0 + k * ns + q2, V0 + k2 * ns + q2, V0 + k2 * ns + q]
            pa, pb, pd = Vc[f[0]], Vc[f[1]], Vc[f[3]]
            uvf = [(long[k], q / ns * 0.014), (long[k], (q + 1) / ns * 0.014), (long[k + 1], (q + 1) / ns * 0.014), (long[k + 1], q / ns * 0.014)]
            if np.dot(np.cross(pb - pa, pd - pa), Nc[f[0]] + Nc[f[1]]) < 0:
                f = f[::-1]
                uvf = uvf[::-1]
            Fc.append(f)
            UVc.append(uvf)
    return dessus, dessous, (Vb, Fb, UVb, Nb), (Vc, Fc, UVc, Nc), (Pdes, Pdso, Nd, X, Sg)


# ——— pieds, platines, entretoise ———
def cyl_tronc(a, b, ra, rb, n=16, rangs=6, fermer_bas=True, fermer_haut=False, y_bas=None):
    """Tronc de cône de a (rayon ra) à b (rayon rb), UV en mètres, normales lisses (pente comprise).
    y_bas : le bas est coupé par le plan horizontal y = y_bas (pied posé à plat sur le sol)."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    ax = b - a
    L = np.linalg.norm(ax)
    t = ax / L
    ref = np.array([1.0, 0, 0]) if abs(t[0]) < 0.9 else np.array([0, 0, 1.0])
    e1 = np.cross(t, ref)
    e1 /= np.linalg.norm(e1)
    e2 = np.cross(t, e1)
    V, N = [], []
    pente = (ra - rb) / L
    f0 = np.zeros(n + 1)
    if y_bas is not None:
        for k in range(n + 1):
            th = 2 * math.pi * k / n
            d = math.cos(th) * e1 + math.sin(th) * e2
            f0[k] = (y_bas - a[1] - d[1] * ra) / (ax[1] + d[1] * (rb - ra))
    for r_ in range(rangs + 1):
        for k in range(n + 1):
            f = f0[k] + (1 - f0[k]) * r_ / rangs
            c = a + ax * f
            rr = ra + (rb - ra) * f
            th = 2 * math.pi * k / n
            d = math.cos(th) * e1 + math.sin(th) * e2
            V.append(c + d * rr)
            nn = d + t * pente
            N.append(nn / np.linalg.norm(nn))
    F, UV = [], []
    rm = (ra + rb) / 2
    for r_ in range(rangs):
        for k in range(n):
            i0 = r_ * (n + 1) + k
            f = [i0, i0 + 1, i0 + n + 2, i0 + n + 1]
            uvf = [(2 * math.pi * rm * k / n, L * r_ / rangs), (2 * math.pi * rm * (k + 1) / n, L * r_ / rangs),
                   (2 * math.pi * rm * (k + 1) / n, L * (r_ + 1) / rangs), (2 * math.pi * rm * k / n, L * (r_ + 1) / rangs)]
            F.append(f)
            UV.append(uvf)
    V = list(V)
    N = list(N)
    for fin, (c, rr, sg) in enumerate([(a, ra, -1), (b, rb, 1)]):
        if (fin == 0 and not fermer_bas) or (fin == 1 and not fermer_haut):
            continue
        # petit chanfrein arrondi (2 rangs) puis disque
        base = len(V)
        rang0 = 0 if fin == 0 else rangs * (n + 1)
        bord_ = np.array(V[rang0:rang0 + n + 1])
        cc = bord_[:-1].mean(0)
        nc = np.array([0, -1.0, 0]) if (fin == 0 and y_bas is not None) else t * sg
        for k in range(n + 1):
            V.append(cc + (bord_[k] - cc) * 0.8)
            N.append(nc)
        centre = len(V)
        V.append(cc)
        N.append(nc)
        for k in range(n):
            f = [rang0 + k, rang0 + k + 1, base + k + 1, base + k]
            uvf = [(0, 0), (0.01, 0), (0.01, 0.003), (0, 0.003)]
            if sg < 0:
                f = f[::-1]
                uvf = uvf[::-1]
            F.append(f)
            UV.append(uvf)
            f2 = [base + k, base + k + 1, centre]
            uv2 = [(0, 0), (0.005, 0), (0.0025, 0.004)]
            if sg < 0:
                f2 = f2[::-1]
                uv2 = uv2[::-1]
            F.append(f2)
            UV.append(uv2)
    return np.array(V), F, UV, np.array(N)


def boite_orientee(c, ex, ey, ez, demi, r=0.0015, n_coin=2):
    """Pavé centré en c, axes ex ey ez (unitaires), demi-tailles (a, b, h), arêtes verticales arrondies.
    UV planaires en mètres. Normales : celles des faces (le site lisse ou non)."""
    a_, b_, h_ = demi
    # contour arrondi dans le plan (ex, ey)
    pts = []
    for k, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        cx, cy = sx * (a_ - r), sy * (b_ - r)
        a0 = k * math.pi / 2
        for i in range(n_coin + 1):
            th = a0 + i / n_coin * math.pi / 2
            pts.append((cx + r * math.cos(th), cy + r * math.sin(th), math.cos(th), math.sin(th)))
    m = len(pts)
    V, N, F, UV = [], [], [], []
    for sz in (-1, 1):
        for (x, y, nx, ny) in pts:
            V.append(c + ex * x + ey * y + ez * sz * h_)
            N.append(ex * nx + ey * ny)
    # côtés
    for i in range(m):
        j = (i + 1) % m
        F.append([i, j, m + j, m + i])
        UV.append([(0, 0), (0.01, 0), (0.01, 2 * h_), (0, 2 * h_)])
    # dessus / dessous (éventail), sommets séparés pour des normales plates
    for sz in (-1, 1):
        base = len(V)
        for (x, y, nx, ny) in pts:
            V.append(c + ex * x + ey * y + ez * sz * h_)
            N.append(ez * sz)
        V.append(c + ez * sz * h_)
        N.append(ez * sz)
        ce = base + m
        for i in range(m):
            j = (i + 1) % m
            f = [base + i, base + j, ce] if sz > 0 else [base + j, base + i, ce]
            p = pts[i]
            q = pts[j]
            uvf = [(p[0], p[1]), (q[0], q[1]), (0, 0)] if sz > 0 else [(q[0], q[1]), (p[0], p[1]), (0, 0)]
            F.append(f)
            UV.append(uvf)
    return np.array(V), F, UV, np.array(N)


def joindre(parts):
    V, F, U, N = [], [], [], []
    base = 0
    for v, f, u, n in parts:
        V.append(np.asarray(v))
        N.append(np.asarray(n))
        F.extend([[i + base for i in ff] for ff in f])
        U.extend(u)
        base += len(v)
    return np.concatenate(V), F, U, np.concatenate(N)


def construire():
    dessus, dessous, bord, couture, (Pdes, Pdso, Nd, X, Sg) = coque()
    out = {"dessus": dessus, "dessous": dessous, "bord": bord, "couture": couture}
    # recherche du dessous de l'assise au-dessus d'un point (x, z) : dans la grille, point le plus proche en (x, z)
    # parmi les rangs de l'assise (normale presque verticale)
    G = Pdso.reshape(-1, 3)
    Ng = Nd.reshape(-1, 3)
    assise = Ng[:, 1] > 0.85

    def sous(x, z):
        d = (G[:, 0] - x) ** 2 + (G[:, 2] - z) ** 2
        d[~assise] = 1e9
        k = int(np.argmin(d))
        # interpolation fine : plan tangent au point le plus proche
        p0, n0 = G[k], Ng[k]
        # y du plan tangent en (x, z) : n·(p - p0) = 0
        y = p0[1] - (n0[0] * (x - p0[0]) + n0[2] * (z - p0[2])) / n0[1]
        return np.array([x, y, z]), n0

    # Pieds mesurés sur depuis_porte (tour 17) : ±20,6 × ±21,4 cm au sol, têtes à ±14,3 cm et −12,5 / +16,7 cm à
    # 40 cm de haut ; bois fin, conique, et une patte de bois horizontale vers le centre, vissée sous la coque.
    pieds = []
    G2 = Pdso.reshape(-1, 3)
    for sx, sz in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
        bas = np.array([sx * 0.206, 0.0, -0.214 if sz < 0 else 0.214])
        h40 = np.array([sx * 0.143, 0.40, -0.125 if sz < 0 else 0.167])
        ax = (h40 - bas) / np.linalg.norm(h40 - bas)
        # le pied entre dans la coque : on avance le long de l'axe jusqu'au dessous
        t = 0.34
        while t < 0.62:
            p = bas + ax * t
            d = (G2[:, 0] - p[0]) ** 2 + (G2[:, 2] - p[2]) ** 2
            k = int(np.argmin(np.where(G2[:, 1] < 0.56, d, 9)))
            if G2[k, 1] <= p[1]:
                break
            t += 0.002
        haut = bas + ax * (t + 0.004)
        pieds.append(cyl_tronc(bas + ax * 0.012, haut, 0.0088, 0.0142, n=20, rangs=8, fermer_bas=True, fermer_haut=True))
        # patte : planche de hêtre de 2,6 cm de haut au pied, effilée vers le centre
        vers = np.array([-sx * 0.86, 0, -sz * 0.5])
        vers /= np.linalg.norm(vers)
        yp = haut[1] - 0.016
        base = bas + ax * (yp / ax[1])
        ez = np.array([0, 1.0, 0])
        ey = np.cross(ez, vers)
        L = 0.075
        c = base + vers * (L / 2)
        pieds.append(boite_orientee(c, vers, ey, ez, (L / 2, 0.011, 0.009), r=0.004, n_coin=3))
    out["pieds"] = joindre(pieds)
    # en coordonnées de la chambre
    for k, (V, F, U, N) in out.items():
        out[k] = (V + ORIGINE + (np.zeros(3) if k == "pieds" else np.array([0.006, 0, 0])), F, U, N)
    return out


if __name__ == "__main__":
    o = construire()
    tot = 0
    for k, (V, F, U, N) in o.items():
        t = sum(len(f) - 2 for f in F)
        tot += t
        print(k, len(V), "sommets", t, "triangles", V.min(0).round(3), V.max(0).round(3), "nan", np.isnan(V).sum() + np.isnan(N).sum())
    print("total", tot)
    print("S", round(S, 3), "arriere v", round(S_ARRIERE / S, 3), "pli v", round(S_PLI / S, 3))
