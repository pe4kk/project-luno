"""Élastiques rangés, tour 8 : rubans de latex de 2 mm d'épaisseur (bords arrondis de 1 mm), trajet lissé par une
spline de 12 points par tour (plus de bosses). Repris du tour 7 : trois super bandes plates en latex, verte et rose de 3 cm de
large, violette de 1,5 cm. Chacune est une boucle fermée posée en anneau double (deux épaisseurs : elle fait deux fois
le tour d'un ovale), avec un seul croisement en X où la bande passe d'un tour à l'autre. Aux bouts serrés de l'ovale,
le latex large ne peut pas se courber à plat : il se relève en cône (bord intérieur levé). Les trois anneaux sont
posés en éventail sur la moitié avant du tapis plié, la verte dessous.

Tout en numpy (pas de bpy) : renvoie, pour chaque bande, les sommets, faces, UV (mètres) dans le repère de la chambre
(x, y haut, z vers la porte). Hauteurs : chaque section est rigide en travers et repose sur ce qui est dessous (tapis,
autres bandes, son propre tour), puis lissage le long de la bande qui ne descend jamais sous l'appui."""
import math
import numpy as np

EP = 0.0020                     # épaisseur du latex (2 mm, bords en demi-cercle de 1 mm)
EPP = EP + 0.0006               # épaisseur utilisée pour poser (marge contre les recouvrements de la grille)
DS = 0.0015                     # pas fin le long de la bande

# Tapis (en coordonnées de la chambre, décalage du groupe compris) : centre, angle, demi-côtés
TC = dict(x=0.27, z=2.58, a=0.1, hx=0.24, hz=0.2)


def monde(lx, lz):
    ca, sa = math.cos(TC["a"]), math.sin(TC["a"])
    return TC["x"] + lx * ca + lz * sa, TC["z"] - lx * sa + lz * ca


def local(x, z):
    ca, sa = math.cos(TC["a"]), math.sin(TC["a"])
    dx, dz = x - TC["x"], z - TC["z"]
    return dx * ca - dz * sa, dx * sa + dz * ca


def hauteur_tapis(x, z):
    """Dessus du tapis plié : couche du haut (0,020) sur presque tout, bord arrondi ; couche du bas (0,0102)."""
    lx, lz = local(x, z)
    ux, uz = np.abs(lx - 0.004), np.abs(lz - 0.003)
    hx2, hz2 = TC["hx"] - 0.006, TC["hz"] - 0.004
    # distance au bord de la couche du haut (négative dedans)
    d = np.maximum(ux - hx2, uz - hz2)
    r = 0.0045
    haut = 0.0151 + 0.0049 * np.sqrt(np.clip(1 - (np.clip(d + r, 0, None) / r) ** 2, 0, 1))
    bas = np.where((np.abs(lx) < TC["hx"]) & (np.abs(lz) < TC["hz"]), 0.0102, 0.0)
    return np.where(d < 0, np.maximum(haut, bas), bas)


def lisse01(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def gauss_ferme(y, sigma_pts):
    if sigma_pts <= 0:
        return y.copy()
    n = int(3 * sigma_pts) + 1
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / sigma_pts) ** 2)
    k /= k.sum()
    yp = np.concatenate([y[-n:], y, y[:n]])
    return np.convolve(yp, k, mode="same")[n:-n]


def stade(L, W, n):
    """Ovale (stade) de longueur L et largeur W (ligne moyenne), n points à pas constant ; départ au milieu du côté
    x = +W/2, sens trigonométrique vu de dessus (x à droite, z en haut). Renvoie x, z."""
    R = W / 2
    h = L / 2 - R
    P = 4 * h + 2 * math.pi * R
    s = np.arange(n) / n * P
    X = np.zeros(n)
    Z = np.zeros(n)
    for i, si in enumerate(s):
        t = (si + h) % P  # 0 en (R, -h)
        if t < 2 * h:
            X[i], Z[i] = R, -h + t
        elif t < 2 * h + math.pi * R:
            a = (t - 2 * h) / R
            X[i], Z[i] = R * math.cos(a), h + R * math.sin(a)
        elif t < 4 * h + math.pi * R:
            X[i], Z[i] = -R, h - (t - 2 * h - math.pi * R)
        else:
            a = (t - 4 * h - math.pi * R) / R + math.pi
            X[i], Z[i] = R * math.cos(a), -h + R * math.sin(a)
    return X, Z, P


def reechantillonner(X, Z, ds):
    """Courbe fermée -> points à pas constant ds."""
    d = np.hypot(np.diff(np.append(X, X[0])), np.diff(np.append(Z, Z[0])))
    s = np.concatenate([[0], np.cumsum(d)])
    P = s[-1]
    n = int(round(P / ds))
    t = np.arange(n) / n * P
    Xa, Za = np.append(X, X[0]), np.append(Z, Z[0])
    return np.interp(t, s, Xa), np.interp(t, s, Za), P


class Champ:
    """Carte de hauteurs fine (1 mm) : pour chaque case, jusqu'à K couches (hauteur du dessus, indice du point qui l'a
    posée, bande). Un point de bande ignore les cases posées par ses voisins le long de la bande (sinon il monterait
    sur lui-même)."""

    def __init__(self, x0, x1, z0, z1, g=0.001, K=4):
        self.g = g
        self.x0, self.z0 = x0, z0
        self.nx = int((x1 - x0) / g) + 2
        self.nz = int((z1 - z0) / g) + 2
        gx = x0 + np.arange(self.nx) * g
        gz = z0 + np.arange(self.nz) * g
        GX, GZ = np.meshgrid(gx, gz, indexing="ij")
        self.base = hauteur_tapis(GX, GZ)
        self.K = K
        self.h = np.full((self.nx, self.nz, K), -1.0)
        self.idx = np.full((self.nx, self.nz, K), -10 ** 7, dtype=np.int64)
        self.bande = np.full((self.nx, self.nz, K), -1, dtype=np.int64)

    def cases(self, x, z):
        i = np.clip(np.round((np.asarray(x) - self.x0) / self.g).astype(int), 0, self.nx - 1)
        j = np.clip(np.round((np.asarray(z) - self.z0) / self.g).astype(int), 0, self.nz - 1)
        return i, j

    def poser(self, x, z, h, idx, bande):
        i, j = self.cases(x, z)
        for a, b, hh in zip(i, j, np.broadcast_to(h, i.shape)):
            col = self.h[a, b]
            if np.any((self.idx[a, b] == idx) & (self.bande[a, b] == bande)):
                k = np.where((self.idx[a, b] == idx) & (self.bande[a, b] == bande))[0][0]
                if hh > col[k]:
                    col[k] = hh
                continue
            k = int(np.argmin(col))
            if hh > col[k]:
                col[k] = hh
                self.idx[a, b, k] = idx
                self.bande[a, b, k] = bande

    def appui(self, x, z, idx, bande, m, excl):
        """Hauteur d'appui (bilinéaire) aux points (x, z) pour le point idx de la bande `bande` (m points, cyclique)."""
        fx = (np.asarray(x) - self.x0) / self.g
        fz = (np.asarray(z) - self.z0) / self.g
        i0 = np.clip(np.floor(fx).astype(int), 0, self.nx - 2)
        j0 = np.clip(np.floor(fz).astype(int), 0, self.nz - 2)
        tx = np.clip(fx - i0, 0, 1)
        tz = np.clip(fz - j0, 0, 1)
        out = np.zeros(len(fx))
        for (di, dj, wgt) in ((0, 0, (1 - tx) * (1 - tz)), (1, 0, tx * (1 - tz)), (0, 1, (1 - tx) * tz), (1, 1, tx * tz)):
            a, b = i0 + di, j0 + dj
            H = self.h[a, b]
            I = self.idx[a, b]
            Bd = self.bande[a, b]
            d = np.abs(I - idx)
            d = np.minimum(d, m - d)
            ok = (Bd != bande) | (d > excl)
            v = np.where(ok, H, -1.0).max(axis=1)
            v = np.maximum(v, self.base[a, b])
            out += wgt * v
        return out


def points_stade(L, W):
    """12 points de contrôle d'un ovale (stade) : 4 sur chaque bout arrondi, 2 sur chaque côté droit."""
    R = W / 2
    h = L / 2 - R
    P = []
    for a in (22.5, 67.5, 112.5, 157.5):              # bout z > 0
        t = math.radians(a)
        P.append((R * math.cos(t), h + R * math.sin(t)))
    for zz in (h / 3, -h / 3):                       # côté x < 0
        P.append((-R, zz))
    for a in (202.5, 247.5, 292.5, 337.5):           # bout z < 0
        t = math.radians(a)
        P.append((R * math.cos(t), -h + R * math.sin(t)))
    for zz in (-h / 3, h / 3):                       # côté x > 0
        P.append((R, zz))
    return np.array(P)


def spline_fermee(P, n_par_seg=60, alpha=0.5):
    """Catmull-Rom centripète fermée par les points P (k, 2)."""
    Q = np.concatenate([P[-1:], P, P[:2]])
    pts = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        t0 = 0.0
        t1 = t0 + max(np.linalg.norm(p1 - p0), 1e-9) ** alpha
        t2 = t1 + max(np.linalg.norm(p2 - p1), 1e-9) ** alpha
        t3 = t2 + max(np.linalg.norm(p3 - p2), 1e-9) ** alpha
        for t in np.linspace(t1, t2, n_par_seg, endpoint=False):
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            pts.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return np.array(pts)


def courbe_bande(b, rng):
    """Ligne moyenne de l'anneau en coordonnées de la chambre, pas DS : spline lisse par 12 points de contrôle (un
    ovale tendu, à peine irrégulier). Renvoie X, Z, P."""
    C = points_stade(b["L"], b["W"])
    # irrégularité douce : chaque point de contrôle bouge de 1,5 mm au plus, vers l'extérieur ou l'intérieur
    nrm = C / np.linalg.norm(C, axis=1)[:, None]
    C = C + nrm * rng.uniform(-0.0015, 0.0015, len(C))[:, None]
    # bout « A » (z > 0) un peu plus large que le bout B : poire légère
    C[:, 0] *= 1 + b.get("poire", 0.04) * C[:, 1] / (b["L"] / 2)
    S = spline_fermee(C)
    X, Z = S[:, 0], S[:, 1]
    a = math.radians(b["ang"])
    lx = b["c"][0] + X * math.cos(a) + Z * math.sin(a)
    lz = b["c"][1] - X * math.sin(a) + Z * math.cos(a)
    Wx, Wz = monde(lx, lz)
    return reechantillonner(Wx, Wz, DS)


def poser_bande(b, bi, champ, rng, verbose=True):
    """Calcule la bande `b` (deux tours d'anneau) posée sur le champ. Renvoie un dict de tableaux par point."""
    w = b["w"]
    Xr, Zr, P = courbe_bande(b, rng)
    nr = len(Xr)
    m = 2 * nr
    # tangente et latéral (vers l'intérieur de l'anneau) dans le plan
    Tx, Tz = np.roll(Xr, -1) - np.roll(Xr, 1), np.roll(Zr, -1) - np.roll(Zr, 1)
    nn = np.hypot(Tx, Tz)
    Tx, Tz = Tx / nn, Tz / nn
    Lx, Lz = -Tz, Tx
    cx, cz = Xr.mean(), Zr.mean()
    if np.mean(Lx * (cx - Xr) + Lz * (cz - Zr)) < 0:
        Lx, Lz = -Lx, -Lz
    # courbure dans le plan (positive vers l'intérieur)
    dT = np.hypot(np.roll(Tx, -1) - np.roll(Tx, 1), np.roll(Tz, -1) - np.roll(Tz, 1)) / (2 * DS)
    kap = gauss_ferme(dT, 0.012 / DS)
    # inclinaison intrinsèque (cône) : bord intérieur levé là où la courbure est forte pour cette largeur
    eps = kap * w / 2
    beta_r = b["beta"] * lisse01((eps - 0.07) / 0.22)
    beta_r = gauss_ferme(beta_r, 0.015 / DS)

    # place du croisement sur l'anneau, et indice de départ du chemin (après le croisement, tour 1)
    ic = int(b["croise"] * nr) % nr
    Ue = b.get("Ue", max(3.4 * w, 0.05))        # longueur de l'« œil » où les deux tours se séparent
    d_lat = b.get("d_oeil", 1.18) * w            # écart du morceau qui sort : un peu plus qu'une largeur
    s_idx = np.arange(m)
    ring = (ic + s_idx) % nr                    # point de l'anneau visité au pas s
    u_desc = np.where(s_idx < nr, s_idx, s_idx - m) * DS       # distance au croisement, morceau qui descend
    u_mont = (s_idx - nr) * DS                                  # morceau qui monte (passage du tour 1 au tour 2)
    # avant le croisement les deux tours sont empilés ; le tour du dessus glisse sur le côté, longe l'autre sur le
    # tapis, puis revient se glisser dessous : l'autre monte dessus, l'ordre des épaisseurs est inversé
    oeil = lambda u: np.where((u > 0) & (u < Ue), np.sin(np.pi * np.clip(u / Ue, 0, 1)) ** 2, 0.0)
    sens = b.get("sens_oeil", 1.0)
    lat = sens * d_lat * oeil(u_desc)
    # petits décalages lents d'un tour à l'autre (pas un catalogue), le tour du dessus un peu vers l'intérieur aux bouts
    th = ring / nr * 2 * math.pi
    tour = (s_idx >= nr).astype(float)
    dec = np.zeros(m)
    for k in (1, 2):
        dec += rng.normal(0, 0.0006) * np.sin(k * th + rng.uniform(0, 6.3)) * (1 + 0.6 * tour)
    dec += tour * 0.0012 * np.sin(beta_r[ring])
    lat = lat + dec
    # le croisement : pas d'inclinaison dans la zone du X (les deux morceaux restent à plat)
    uz = np.minimum(np.abs(u_desc - Ue / 2), np.abs(u_mont - Ue / 2))
    zone = np.exp(-(uz / (0.9 * Ue)) ** 2)
    beta = beta_r[ring] * (1 - zone)

    X = Xr[ring] + lat * Lx[ring]
    Z = Zr[ring] + lat * Lz[ring]
    # latéral et tangente recalculés sur le chemin décalé
    Tx2, Tz2 = np.roll(X, -1) - np.roll(X, 1), np.roll(Z, -1) - np.roll(Z, 1)
    nn = np.hypot(Tx2, Tz2)
    Tx2, Tz2 = Tx2 / nn, Tz2 / nn
    Lx2, Lz2 = -Tz2, Tx2
    sgn = np.sign(Lx2 * Lx[ring] + Lz2 * Lz[ring])
    Lx2, Lz2 = Lx2 * sgn, Lz2 * sgn

    # ordre de pose : on part un peu après le croisement sur le tour 1, le morceau qui descend est posé en dernier
    debut = int(0.5 * Ue / DS)
    ordre = (debut + np.arange(m)) % m
    nl = 9
    ll = np.linspace(-w / 2, w / 2, nl)
    excl = int(max(0.045, 2.6 * w) / DS)

    def placer(gamma, champ_local, y_peint=None):
        yc = np.zeros(m)
        sup_all = np.zeros((m, nl))
        g_raw = np.zeros(m)
        for i in ordre:
            th_ = gamma[i]
            c, s_ = math.cos(th_), math.sin(th_)
            px = X[i] + ll * c * Lx2[i]
            pz = Z[i] + ll * c * Lz2[i]
            sup = champ_local.appui(px, pz, i, bi, m, excl)
            sup_all[i] = sup
            # bas de la section : y = yc + l sin(th) - ep/2 cos(th) >= appui
            yc[i] = np.max(sup - ll * s_ + EPP / 2 * c)
            # pente d'appui en travers (enveloppe convexe vue de dessus : droite qui porte le centre)
            g_raw[i] = pente_appui(ll, sup)
            # poser le dessus de la section (deux sous-pas le long)
            for f in (0.0, 0.5):
                j = (i + 1) % m
                xx = X[i] + f * (X[j] - X[i])
                zz = Z[i] + f * (Z[j] - Z[i])
                lq = np.linspace(-w / 2, w / 2, max(5, int(w * c / 0.0008)))
                yp = yc[i] if y_peint is None else max(yc[i], y_peint[i])
                hh = yp + lq * s_ + EPP / 2 * c
                champ_local.poser(xx + lq * c * Lx2[i], zz + lq * c * Lz2[i], hh, i, bi)
        return yc, sup_all, g_raw

    import copy
    gamma = beta.copy()
    c1 = copy.deepcopy(champ)
    yc, sup_all, g_raw = placer(gamma, c1)
    alpha = gauss_ferme(np.arctan(g_raw), 0.022 / DS)
    alpha = np.clip(alpha, -0.35, 0.5)
    # inclinaison finale : sur un appui penché dans le même sens que le cône, la bande prend la plus forte des deux
    # (le tour du dessus s'emboîte dans celui du dessous) ; penché dans l'autre sens, les deux se compensent
    gamma = np.where(alpha >= 0, np.maximum(alpha, beta), beta + alpha)
    gamma = gauss_ferme(gamma, 0.016 / DS)
    c2 = copy.deepcopy(champ)
    yc, sup_all, _ = placer(gamma, c2)
    y = lisser_hauteurs(yc)
    # le lissage a pu monter des morceaux posés avant : on repose la bande avec ses hauteurs finales, pour que ce
    # qui passe dessus les voie (deux fois suffit)
    for _ in range(3):
        c3 = copy.deepcopy(champ)
        yc2, sup_all, _ = placer(gamma, c3, y_peint=y)
        y = lisser_hauteurs(np.maximum(yc2, y - 0.0002), yc_min=yc2)
    th_tot = gamma
    if verbose:
        print(b["nom"], "points", m, "tour", round(P, 3), "m ; bande", round(2 * P, 3), "m ; haut", round(float(y.max()), 4),
              "incl. max", round(float(np.degrees(beta.max())), 1), "°")
    io = int(0.5 * Ue / DS)
    return dict(yc=yc, sup=sup_all, beta=beta, X=X, Z=Z, Y=y, Lx=Lx2, Lz=Lz2, th=th_tot, w=w, m=m, P=P, oeil=(float(X[io]), float(y[io]), float(Z[io])))


def lisser_hauteurs(yc, yc_min=None):
    """Hauteur du centre le long de la bande : au-dessus de l'appui yc, avec une raideur (pas de pli net) et le
    poids (une portée libre retombe vers le tapis au lieu de faire un pont tendu)."""
    if yc_min is None:
        yc_min = yc
    y = yc.copy()
    for _ in range(320):
        y = np.maximum(yc, gauss_ferme(y, 0.008 / DS) - 0.00009)
    y = gauss_ferme(y, 0.008 / DS)
    for _ in range(60):
        dfc = np.clip(yc_min - y, 0, None)
        if dfc.max() < 0.00012:
            break
        y = y + 1.6 * gauss_ferme(dfc, 0.006 / DS)
    return y


def pente_appui(ll, sup):
    """Pente de la droite d'appui d'une section rigide posée sur les points (ll, sup) : arête de l'enveloppe convexe
    supérieure au-dessus du centre (ll = 0)."""
    pts = list(zip(ll, sup))
    hull = []
    for p in pts:
        while len(hull) >= 2:
            (x1, y1), (x2, y2) = hull[-2], hull[-1]
            if (x2 - x1) * (p[1] - y1) - (y2 - y1) * (p[0] - x1) >= 0:
                hull.pop()
            else:
                break
        hull.append(p)
    for (x1, y1), (x2, y2) in zip(hull[:-1], hull[1:]):
        if x1 <= 0 <= x2:
            return (y2 - y1) / max(x2 - x1, 1e-9)
    return 0.0


def section_profil(w, n_dessus=2, n_bord=3, n_dessous=2):
    """Section arrondie d'une bande de largeur w et d'épaisseur EP : points (latéral, normal) dans l'ordre, en partant
    du bord gauche en haut. Bords en demi-cercles pleins (un seul arrondi par épaisseur)."""
    r = EP / 2
    a = w / 2 - r
    pts = []
    for l in np.linspace(-a, a, n_dessus):
        pts.append((l, r))
    for k in range(1, n_bord + 1):
        t = math.pi / 2 - k * math.pi / (n_bord + 1)
        pts.append((a + r * math.cos(t), r * math.sin(t)))
    for l in np.linspace(a, -a, n_dessous):
        pts.append((l, -r))
    for k in range(1, n_bord + 1):
        t = -math.pi / 2 - k * math.pi / (n_bord + 1)
        pts.append((-a + r * math.cos(t), r * math.sin(t)))
    pts = np.array(pts)
    per = np.linalg.norm(np.roll(pts, -1, 0) - pts, axis=1)
    return pts, np.concatenate([[0], np.cumsum(per)])


def maillage(r, tol=0.00020, pas_max=0.012, n_dessus=2):
    """Sommets / faces / UV d'une bande, en ne gardant que les points utiles le long (écart < tol)."""
    X, Z, Y, Lx, Lz, th, w, m = r["X"], r["Z"], r["Y"], r["Lx"], r["Lz"], r["th"], r["w"], r["m"]
    pts, sv = section_profil(w, n_dessus=n_dessus)
    ns = len(pts)
    C = np.stack([X, Y, Z], 1)
    # tangente 3D
    T = np.roll(C, -1, 0) - np.roll(C, 1, 0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    L0 = np.stack([Lx, np.zeros(m), Lz], 1)
    U = np.array([0.0, 1.0, 0.0])
    c, s = np.cos(th)[:, None], np.sin(th)[:, None]
    Lb = L0 * c + U[None] * s
    Lb -= T * np.sum(Lb * T, 1)[:, None]
    Lb /= np.linalg.norm(Lb, axis=1)[:, None]
    Nb = np.cross(Lb, T)
    if np.mean(Nb[:, 1]) < 0:
        Nb = -Nb
    S = C[:, None, :] + pts[None, :, 0:1] * Lb[:, None, :] + pts[None, :, 1:2] * Nb[:, None, :]   # (m, ns, 3)
    # choix des points gardés (glouton)
    garde = [0]
    k = 0
    pmax = int(pas_max / DS)
    while True:
        j = k + 1
        meilleur = j
        while j <= k + pmax and j < m:
            # tous les points entre k et j proches de l'interpolation ?
            idx = np.arange(k + 1, j)
            if len(idx):
                t = ((idx - k) / (j - k))[:, None, None]
                interp = S[k][None] * (1 - t) + S[j][None] * t
                if np.max(np.linalg.norm(S[idx] - interp, axis=2)) > tol:
                    break
            meilleur = j
            j += 1
        k = meilleur
        if k >= m - 1:
            break
        garde.append(k)
    # fermeture : vérifier le dernier segment vers 0
    garde = np.array(garde)
    Sg = S[garde]
    su = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    Ltot = su[-1] + np.linalg.norm(C[0] - C[-1])
    V = Sg.reshape(-1, 3)
    F, UV = [], []
    ng = len(garde)
    for a in range(ng):
        b2 = (a + 1) % ng
        u1 = su[garde[a]]
        u2 = su[garde[b2]] if b2 else Ltot
        for j in range(ns):
            j2 = (j + 1) % ns
            F.append([a * ns + j, a * ns + j2, b2 * ns + j2, b2 * ns + j])
            UV.append([(u1, sv[j]), (u1, sv[j + 1]), (u2, sv[j + 1]), (u2, sv[j])])
    return V, F, UV, ng


BANDES = [
    # ordre de pose : la violette d'abord (devant, dessous), la rose au fond, la verte par-dessus au milieu
    dict(nom="violet", col="#a898d2", w=0.015, L=0.278, W=0.072, c=(0.162, 0.010), ang=-8.0, beta=math.radians(7), croise=0.85, poire=0.03, sens_oeil=1.0, d_oeil=1.1, Ue=0.075),
    dict(nom="rose", col="#e39aa1", w=0.029, L=0.274, W=0.102, c=(0.0865, 0.037), ang=-2.5, beta=math.radians(10), croise=0.47, poire=0.05, sens_oeil=1.0, d_oeil=1.15),
    dict(nom="vert", col="#a3dcb9", w=0.030, L=0.290, W=0.098, c=(0.1165, -0.006), ang=-2.5, beta=math.radians(10), croise=0.37, poire=-0.04, d_oeil=1.14),
]


def calculer(bandes=BANDES, graine=7, verbose=True):
    rng = np.random.default_rng(graine)
    champ = Champ(0.20, 0.56, 2.33, 2.83)
    res = []
    for bi, b in enumerate(bandes):
        r = poser_bande(b, bi, champ, rng, verbose)
        # cette bande devient appui des suivantes : on pose sa forme finale
        m = r["m"]
        for i in range(m):
            c, s = math.cos(r["th"][i]), math.sin(r["th"][i])
            for f in (0.0, 0.5):
                j = (i + 1) % m
                xx = r["X"][i] + f * (r["X"][j] - r["X"][i])
                zz = r["Z"][i] + f * (r["Z"][j] - r["Z"][i])
                lq = np.linspace(-r["w"] / 2, r["w"] / 2, max(5, int(r["w"] * c / 0.0008)))
                hh = r["Y"][i] + lq * s + EPP / 2 * c
                champ.poser(xx + lq * c * r["Lx"][i], zz + lq * c * r["Lz"][i], hh, i, bi)
        res.append(r)
    return res


def verifier_emprise(res):
    """Points hors du tapis libre (sac, bibliothèque, bord du tapis)."""
    for r, b in zip(res, BANDES):
        w = r["w"]
        bad = 0
        for e in (-1, 1):
            x = r["X"] + e * w / 2 * r["Lx"]
            z = r["Z"] + e * w / 2 * r["Lz"]
            lx, lz = local(x, z)
            hors = (lx < -0.016) | (lx > 0.229) | (np.abs(lz - 0.003) > 0.190) | ((x < 0.306) & (z < 2.468))
            bad += int(hors.sum())
        X = np.concatenate([r["X"] + e * w / 2 * r["Lx"] for e in (-1, 1)])
        Z = np.concatenate([r["Z"] + e * w / 2 * r["Lz"] for e in (-1, 1)])
        print(b["nom"], "hors emprise", bad, "x", X.min().round(3), X.max().round(3), "z", Z.min().round(3), Z.max().round(3))


if __name__ == "__main__":
    import time
    t = time.time()
    res = calculer()
    verifier_emprise(res)
    tot = 0
    for r in res:
        V, F, UV, ng = maillage(r)
        tot += 2 * len(F)
        print("  points gardés", ng, "triangles", 2 * len(F))
    print("total triangles", tot, "en", round(time.time() - t, 1), "s")
