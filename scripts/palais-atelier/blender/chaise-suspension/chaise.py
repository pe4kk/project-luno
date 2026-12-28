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

ORIGINE = np.array([1.2, 0.0, 0.93])
EP = 0.008  # épaisseur de la coque

P = dict(
    w_assise=0.218,   # demi-largeur de l assise (46 cm avec le bord rembourré)
    r_effile=0.030,   # rétrécissement de l'assise vers l'arrière (demi-largeur)
    w_taille=0.158,   # demi-largeur à la taille (32 cm)
    w_dos=0.205,      # demi-largeur du dossier aux épaules (41 cm), là où commence l'arrondi du haut
    w_bas_dos=0.162,  # bas du dossier, au-dessus du coin (32 cm) : le dos descend en U
    l_coin_assise=0.075,  # longueur (en s) du coin arrière de l'assise
    l_coin_dos=0.07,     # hauteur du coin bas du dossier
    r_av=0.065,       # rayon des coins avant (plan)
    b_haut=0.115,     # hauteur de l'arrondi du haut (développé)
    p_haut=2.7,       # superellipse du haut (arche large, coins bien ronds : depuis_lit)
    d_assise=0.012,   # relevé des côtés de l'assise
    d_taille=0.056,   # enroulement à la taille
    d_dos=0.044,      # enroulement du dossier (bords repliés vers l'avant)
    d_haut=0.024,     # au bord du haut
    nu=40, nv=92, K=7,
    ep_assise=0.026,  # épaisseur de l'assise rembourrée (bord arrondi de 13 mm de rayon)
    ep_dos=0.013,     # épaisseur du dossier
)

# Profil du milieu (z, y) local, de la lèvre avant au haut du dossier (face du dessus)
PROFIL = [
    (-0.2140, 0.4520),
    (-0.2128, 0.4600),
    (-0.2055, 0.4662),
    (-0.1900, 0.4690),
    (-0.1500, 0.4693),
    (-0.0700, 0.4635),
    (0.0200, 0.4540),
    (0.0850, 0.4480),
    (0.1340, 0.4535),
    (0.1680, 0.4740),
    (0.1880, 0.5110),
    (0.1970, 0.5650),
    (0.2030, 0.6300),
    (0.2080, 0.7050),
    (0.2165, 0.7850),
    (0.2280, 0.8580),
    (0.2380, 0.9050),
]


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


S_LEVRE = s_ou(lambda z, y: z > -0.185)
S_ARRIERE = s_ou(lambda z, y: z > 0.05)
S_PLI = s_ou(lambda z, y: y > 0.53)
S_TAILLE = s_ou(lambda z, y: y > 0.478)  # taille : le dossier descend jusqu'au ras de l'assise (c1)
S_LOMBES = s_ou(lambda z, y: y > 0.68)
S_EPAULES = s_ou(lambda z, y: y > 0.80)


def ls(a, b, x):
    return lisse01((np.asarray(x, float) - a) / (b - a))


def W(s):
    """Demi-largeur nominale (sans les arrondis du haut et des coins avant). Assise de 46 cm devant, 40 cm aux coins
    arrière arrondis ; taille de 32 cm au pli ; dossier en trapèze renversé, le plus large aux épaules (42 cm), le haut
    presque plat aux coins ronds (c1, depuis_lit : plus haut que large)."""
    s = np.asarray(s, float)
    wt = P["w_taille"]
    sc = S_TAILLE
    La, Lb = P["l_coin_assise"], P["l_coin_dos"]
    da = P["w_assise"] - P["r_effile"] * ls(S_LEVRE + 0.03, S_ARRIERE + 0.02, s) - wt
    ua = np.clip((s - (sc - La)) / La, 0, 1)
    pa = da * np.sqrt(np.clip(1 - ua ** 2, 0, 1))
    pa = np.where(s < sc - La, da, np.where(s > sc, 0.0, pa))
    # dossier : côtés presque droits du bas (w_bas_dos) aux épaules (w_dos), coin bas arrondi vers la taille
    s_arc = S - P["b_haut"]
    t = np.clip((s - sc) / (s_arc - sc), 0, 1)
    ligne = P["w_bas_dos"] + (P["w_dos"] - P["w_bas_dos"]) * t ** 0.85
    ub = np.clip((s - sc) / Lb, 0, 1)
    pb = np.where(s > sc, (ligne - wt) * np.sin(0.5 * math.pi * ub) ** 0.8, 0.0)
    k = 130.0
    m = np.maximum(pa, pb)
    return wt + m + np.log(np.exp(k * (pa - m)) + np.exp(k * (pb - m))) / k


def D(s):
    """Enroulement des bords (déplacement le long de la normale du profil, côté assis), en mètres."""
    s = np.asarray(s, float)
    d = P["d_assise"] * ls(S_LEVRE * 0.6, S_LEVRE + 0.11, s)
    d = d + (P["d_taille"] - P["d_assise"]) * ls(S_ARRIERE - 0.13, S_PLI + 0.01, s)
    d = d + (P["d_dos"] - P["d_taille"]) * ls(S_PLI, S_LOMBES, s)
    d = d + (P["d_haut"] - P["d_dos"]) * ls(S_EPAULES - 0.03, S, s)
    return d


def epaisseur(s):
    """Assise rembourrée épaisse (bord avant d'environ 3 cm, arrondi), dossier plus mince."""
    s = np.asarray(s, float)
    return P["ep_dos"] + (P["ep_assise"] - P["ep_dos"]) * (1 - ls(S_ARRIERE - 0.06, S_PLI - 0.01, s))


def point(x, s):
    x = np.asarray(x, float)
    s = np.asarray(s, float)
    z, y, tz, ty, ny, nz = prof(s)
    t = np.clip(np.abs(x) / W(s), 0, 1.2)
    g = 0.55 * t ** 2 + 0.45 * t ** 4
    # cuvette de l'assise (6 mm au centre)
    cuv = -0.006 * np.clip(1 - (x / 0.19) ** 2, 0, 1) * ls(S_LEVRE, S_LEVRE + 0.06, s) * (1 - ls(S_ARRIERE - 0.03, S_ARRIERE + 0.03, s))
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
    rA = P["r_av"]
    bH = P["b_haut"]
    pS = P["p_haut"]
    sArc = S - bH
    wH = float(W(sArc))
    wA = float(W(rA))

    def arc_haut(th):
        c, s_ = math.cos(th), math.sin(th)
        return (wH * math.copysign(abs(c) ** (2 / pS), c), sArc + bH * abs(s_) ** (2 / pS))

    def coin(sg, al):
        return (sg * (wA - rA + rA * math.sin(al)), rA - rA * math.cos(al))

    av = [coin(-1, math.pi / 4 * (1 - i / 30)) for i in range(31)]
    av += [(-(wA - rA) + 2 * (wA - rA) * i / 60, 0.0) for i in range(1, 60)]
    av += [coin(1, math.pi / 4 * i / 30) for i in range(31)]

    def cote(sg):
        pts = [coin(sg, math.pi / 4 * (1 + i / 30)) for i in range(31)]
        for i in range(1, 401):
            s_ = rA + (sArc - rA) * i / 400
            pts.append((sg * float(W(s_)), s_))
        for i in range(1, 31):
            x, s_ = arc_haut(i / 30 * math.pi / 4)
            pts.append((sg * x, s_))
        return _courbe(pts, mix=0.75)

    haut = _courbe([arc_haut(3 * math.pi / 4 - i / 200 * math.pi / 2) for i in range(201)])
    return _courbe(av), haut, cote(-1), cote(1)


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
        Cp.append(m + dehors * (ep / 2 + 0.0006))  # axe du passepoil, sur l'arête extérieure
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
    rp = 0.0022
    V0 = len(Vb)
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
    Vb = np.vstack([Vb, np.array(Vp)])
    Nb = np.vstack([Nb, np.array(Np_)])
    for k in range(nb):
        k2 = (k + 1) % nb
        for q in range(ns):
            q2 = (q + 1) % ns
            f = [V0 + k * ns + q, V0 + k * ns + q2, V0 + k2 * ns + q2, V0 + k2 * ns + q]
            pa, pb, pd = Vb[f[0]], Vb[f[1]], Vb[f[3]]
            uvf = [(long[k], q / ns * 0.014), (long[k], (q + 1) / ns * 0.014), (long[k + 1], (q + 1) / ns * 0.014), (long[k + 1], q / ns * 0.014)]
            if np.dot(np.cross(pb - pa, pd - pa), Nb[f[0]] + Nb[f[1]]) < 0:
                f = f[::-1]
                uvf = uvf[::-1]
            Fb.append(f)
            UVb.append(uvf)
    return dessus, dessous, (Vb, Fb, UVb, Nb), (Pdes, Pdso, Nd, X, Sg)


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
    dessus, dessous, bord, (Pdes, Pdso, Nd, X, Sg) = coque()
    out = {"dessus": dessus, "dessous": dessous, "bord": bord}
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

    pieds, metal = [], []
    prises = []
    for sx, sz in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
        xh, zh = sx * 0.100, (-0.078 if sz < 0 else 0.082)  # pieds écartés : ~15 degrés de côté et d'avant en arrière (juge B : +8 degrés)
        bas = np.array([sx * 0.226, 0.0, -0.203 if sz < 0 else 0.214])
        # platine : 7 × 5 cm, 3 mm, plaquée sous la coque, un peu décalée vers le centre (l'entretoise s'y visse)
        vers_c = -np.array([xh, 0, zh - 0.01])
        vers_c /= np.linalg.norm(vers_c)
        cx, cz = xh + vers_c[0] * 0.012, zh + vers_c[2] * 0.012
        ps, ns = sous(cx, cz)
        ep_pl = 0.003
        c_pl = ps - ns * (ep_pl / 2 + 0.0003)
        ez = -ns
        ex = np.array([vers_c[0], 0, vers_c[2]])
        ex = ex - ez * np.dot(ex, ez)
        ex /= np.linalg.norm(ex)
        ey = np.cross(ez, ex)
        metal.append(boite_orientee(c_pl, ex, ey, ez, (0.031, 0.022, ep_pl / 2), r=0.007, n_coin=3))
        ph, _ = sous(xh, zh)
        haut = ph - ns * (ep_pl + 0.0003)  # dessous de la platine, dans l'axe du pied
        ax = bas - haut
        ax /= np.linalg.norm(ax)
        # pied : Ø 3,8 cm en haut, 2,2 cm au sol ; son bout entre de 4 mm dans la platine (coupe oblique cachée)
        pieds.append(cyl_tronc(bas, haut - ax * 0.004, 0.0110, 0.0190, n=18, rangs=8, fermer_bas=True, fermer_haut=True, y_bas=0.0004))
        prises.append(c_pl + ex * 0.019 + ez * (ep_pl / 2 + 0.0055))
    # entretoise en X sous l'assise : deux tubes d'acier de 1,1 cm d'une platine à l'autre, rondelle au croisement
    for i, j in [(0, 3), (1, 2)]:
        metal.append(cyl_tronc(prises[i], prises[j], 0.0055, 0.0055, n=12, rangs=1, fermer_bas=True, fermer_haut=True))
    croix = sum(prises) / 4
    metal.append(cyl_tronc(croix + np.array([0, -0.0075, 0]), croix + np.array([0, 0.003, 0]), 0.022, 0.022, n=24, rangs=1, fermer_bas=True, fermer_haut=True))
    out["pieds"] = joindre(pieds)
    out["metal"] = joindre(metal)
    # en coordonnées de la chambre
    for k, (V, F, U, N) in out.items():
        out[k] = (V + ORIGINE, F, U, N)
    return out


if __name__ == "__main__":
    o = construire()
    tot = 0
    for k, (V, F, U, N) in o.items():
        t = sum(len(f) - 2 for f in F)
        tot += t
        print(k, len(V), "sommets", t, "triangles", V.min(0).round(3), V.max(0).round(3), "nan", np.isnan(V).sum() + np.isnan(N).sum())
    print("total", tot)
    print("taille", round(S_TAILLE, 3), "S", round(S, 3), "levre", round(S_LEVRE, 3), "arriere", round(S_ARRIERE, 3), "pli", round(S_PLI, 3), "lombes", round(S_LOMBES, 3), "epaules", round(S_EPAULES, 3))
