"""Tour 16 (agent structure) : 12 tours (pas d'environ 5 cm), hélice penchée jusqu'aux ouvertures, 16 pans verticaux
irréguliers (silhouette un peu polygonale), papier creusé de 3 à 4 mm au milieu de chaque bande, et normales séparées
sur chaque tour du fil (chaque bande a son propre ombré, comme sur depuis_lit). D'après le script du tour 10.

Suspension : boule de papier de riz tendue sur un fil d'acier en hélice, coordonnées de la chambre.

Repère des UV du papier (comme LatheGeometry de Three.js) : x = R sin(2πu), z = R cos(2πu) autour du centre,
u = 0,5 face à la fenêtre (z négatif) ; v = jn de 0 (anneau du bas) à 1 (anneau du haut), jn linéaire en
l'angle t du profil (x, y) = (r sin t, APLAT r cos t).

Hélice (la même fonction doit dessiner le fil dans la texture du site) :
    g(jn, u) = TOURS * (jn + decalage(jn, u)) + u ; le fil passe là où g est entier.
"""
import math
import numpy as np

CENTRE = np.array([2.65 / 2, 2.6 - 0.3 - 0.23, 1.75])
R = 0.23
APLAT = 0.9
R_HAUT = 0.040   # rayon de l'ouverture du haut
R_BAS = 0.047    # rayon de l'ouverture du bas
TOURS = 12
T0 = math.asin(R_HAUT / R)
T1 = math.pi - math.asin(R_BAS / R)
N_U = 128        # segments autour
FRACS = (0.0, 0.075, 0.28, 0.5, 0.72, 0.925)  # rangs d'un tour : serrés près du fil (arête nette), assez entre deux tours pour les froissures
FUSION = ()      # pas de fusion : les rangs du fil sont doublés (une normale par bande)


def decalage(jn, u):
    """Hélice nettement penchée (tour 10) : chaque tour est un cercle incliné d'environ 10° (8 cm d'écart haut-bas à
    l'équateur), à plat contre les anneaux, la pente la plus forte vue de la porte et du lit ; le pas varie selon le côté (3,7 à 5,3 cm), et deux endroits où deux tours
    se rapprochent à 2 cm (à droite sous l'équateur vu de la porte ; à gauche au-dessus, vu du lit) : depuis_lit,
    depuis_porte."""
    jn = np.asarray(jn, float)
    u = np.asarray(u, float)
    # (tour 16 : la pente reste presque entière près des ouvertures, 13° environ ; vu du lit, les tours ne sont plus
    # concentriques autour de l'ouverture du bas, ils la coupent en biais comme sur depuis_lit)
    env = 0.8 + 0.2 * np.sin(np.pi * np.clip(jn, 0, 1)) ** 1.3
    e1 = (u - 0.17 + 0.5) % 1.0 - 0.5
    e2 = (u - 0.80 + 0.5) % 1.0 - 0.5
    return (0.008 * np.sin(jn * 9 + 1.3) + 0.004 * np.sin(jn * 17 + 0.4)
            + env * (0.075 * np.sin(2 * np.pi * u - 0.06) + 0.025 * np.sin(2 * np.pi * u + jn * 5 + 2.0))
            + 0.020 * np.tanh((jn - 0.33) / 0.02) * np.exp(-(e1 / 0.10) ** 2)
            + 0.016 * np.tanh((jn - 0.66) / 0.02) * np.exp(-(e2 / 0.09) ** 2))


def jn_de(f, u, it=40):
    """Hauteur jn du rang f (g = f) à la colonne u, par dichotomie (jn + decalage croît toujours avec jn)."""
    f = np.asarray(f, float)
    u = np.asarray(u, float)
    c = (f - u) / TOURS
    lo = np.full(np.broadcast(c, u).shape, -0.6)
    hi = np.full_like(lo, 1.6)
    for _ in range(it):
        m = (lo + hi) / 2
        dessous = m + decalage(m, u) < c
        lo = np.where(dessous, m, lo)
        hi = np.where(dessous, hi, m)
    return (lo + hi) / 2


def sphere(jn, u):
    """Point de l'ellipsoïde et normale extérieure en (jn, u)."""
    jn = np.asarray(jn, float)
    u = np.asarray(u, float)
    t = T1 - jn * (T1 - T0)
    k = 1 + 0.006 * np.sin(2 * np.pi * u * 2 + jn * 4 + 0.7) + 0.004 * np.sin(2 * np.pi * u * 3 - jn * 7 + 2.1)
    k = 1 + (k - 1) * np.sin(np.pi * np.clip(jn, 0, 1)) ** 0.5
    k = k * pans(jn, u)
    rr = R * np.sin(t) * k
    y = APLAT * R * np.cos(t) * (1 + (k - 1) * 0.5)
    ph = 2 * np.pi * u
    P = np.stack([rr * np.sin(ph), y, rr * np.cos(ph)], -1)
    # normale de l'ellipsoïde x²/R² + y²/(aR)² + z²/R² = 1
    Nn = np.stack([P[..., 0] / R ** 2, P[..., 1] / (APLAT * R) ** 2, P[..., 2] / R ** 2], -1)
    Nn /= np.linalg.norm(Nn, axis=-1, keepdims=True)
    return P, Nn


# Pans verticaux : le papier collé en lés fait 16 pans un peu plats autour de la boule (silhouette polygonale sur
# depuis_lit et c1) ; sommets répartis inégalement, qui dérivent un peu avec la hauteur.
N_PANS = 16
_rs = np.random.RandomState(31)
PANS_U = np.sort((np.arange(N_PANS) + 0.5 + _rs.uniform(-0.28, 0.28, N_PANS)) / N_PANS)
PANS_D = _rs.uniform(0, 6.28, N_PANS)
PANS_F = 0.6   # part du polygone (1 : pans tout plats, 4,4 mm de creux au milieu d'un pan ; 0,8 : silhouette en gemme vue de dessous)


def pans(jn, u):
    jn, u = np.broadcast_arrays(np.asarray(jn, float), np.asarray(u, float))
    ph = 2 * np.pi * u
    # sommets à la hauteur jn (une dérive de ± 0,008 tour)
    A = 2 * np.pi * (PANS_U + 0.008 * np.sin(jn[..., None] * 3.0 + PANS_D))
    A = np.sort(A, axis=-1)
    # sommet précédent et suivant de chaque point
    d = (ph[..., None] - A) % (2 * np.pi)
    i0 = np.argmin(d, axis=-1)
    a0 = np.take_along_axis(A, i0[..., None], -1)[..., 0]
    a1 = np.take_along_axis(A, ((i0 + 1) % N_PANS)[..., None], -1)[..., 0]
    h = (a1 - a0) % (2 * np.pi)
    x = (ph - a0) % (2 * np.pi)
    poly = np.cos(h / 2) / np.cos(x - h / 2)
    return 1 + PANS_F * (poly - 1)


def lisse(a, b, x):
    x = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def ecart_ang(u, u0):
    d = (np.asarray(u) - u0 + 0.5) % 1.0 - 0.5
    return d


def bruit(u, jn, graine):
    """Bruit doux périodique en u (somme de sinus)."""
    rs = np.random.RandomState(graine)
    s = 0
    for k in range(5):
        fu = rs.randint(1, 6)
        fj = rs.uniform(2, 9)
        s = s + np.sin(2 * np.pi * fu * u + fj * jn + rs.uniform(0, 6.28)) / (k + 1.5)
    return s / 1.6


S_J = (T1 - T0) * R  # longueur de méridien par unité de jn (à peu près, l'aplatissement mis à part)


def froissures(U, jv, n=520, graine=11):
    """Papier froissé : des plis courts (4 à 11 cm, 0,8 à 1,6 cm de large), crêtes et creux mêlés, surtout dans le sens
    des méridiens ; plus marqués en bas à gauche vu de la porte et près des ouvertures (depuis_porte)."""
    rs = np.random.RandomState(graine)
    t = T1 - jv * (T1 - T0)
    r = R * np.sin(t)
    off = np.zeros_like(U)
    for _ in range(n):
        u0 = rs.uniform(0, 1)
        j0 = np.arccos(1 - 2 * rs.uniform(0.02, 0.98)) / math.pi  # réparti selon l'aire
        L = rs.uniform(0.022, 0.06)
        w = rs.uniform(0.010, 0.019)
        th = rs.normal(0, 0.6) if rs.uniform() < 0.75 else rs.uniform(-math.pi / 2, math.pi / 2)
        e = (U - u0 + 0.5) % 1.0 - 0.5
        r0 = R * math.sin(T1 - j0 * (T1 - T0))
        dx = e * 2 * math.pi * (0.5 * r + 0.5 * r0)
        dy = (jv - j0) * S_J
        le = dx * math.sin(th) + dy * math.cos(th)
        tr = dx * math.cos(th) - dy * math.sin(th)
        m = (np.abs(le) < L) & (np.abs(tr) < w)
        if not m.any():
            continue
        # région lâche : bas gauche vu de la porte (u ≈ 0,85, sous l'équateur), et près des anneaux
        eg = (u0 - 0.86 + 0.5) % 1.0 - 0.5
        fort = 0.6 + 0.7 * math.exp(-(eg / 0.12) ** 2 - ((j0 - 0.3) / 0.22) ** 2) + 0.35 * math.exp(-(min(j0, 1 - j0) / 0.12) ** 2)
        a = rs.uniform(0.0013, 0.0030) * fort * (1 if rs.uniform() < 0.55 else -1.2)
        prof = np.clip(1 - np.abs(tr) / w, 0, 1) ** 1.7 * np.clip(1 - (le / L) ** 2, 0, 1) ** 1.5
        off = off + a * prof * m
    return 0.0045 * np.tanh(off / 0.0045)


FRACS_B = (0.0, 0.075, 0.28, 0.5, 0.72, 0.925, 1.0)  # rangs d'une bande, du fil au fil suivant (les deux bords compris)


def papier():
    """Une grille par bande (d'un tour du fil au suivant), pour séparer les normales sur chaque fil."""
    us = np.arange(N_U + 1) / N_U
    g0 = TOURS * decalage(0.0, us) + us
    g1 = TOURS * (1 + decalage(1.0, us)) + us
    fmin = math.floor(g0.min()) - 1
    fmax = math.ceil(g1.max()) + 1
    ks = np.arange(fmin, fmax).astype(float)
    fr = np.array(FRACS_B)
    forme = (len(ks), len(fr), N_U + 1)
    K = np.broadcast_to(ks[:, None, None], forme).copy()
    Fg = K + fr[None, :, None]
    U = np.broadcast_to(us[None, None, :], forme).copy()
    jn = jn_de(Fg, U)
    jv = np.clip(jn, 0, 1)
    jlo = np.clip(jn_de(K, U), 0, 1)
    jhi = np.clip(jn_de(K + 1, U), 0, 1)
    w = np.where(jhi - jlo > 1e-9, (jv - jlo) / np.maximum(jhi - jlo, 1e-9), 0.0)
    Plo, Nlo = sphere(jlo, U)
    Phi, Nhi = sphere(jhi, U)
    Pc = Plo + (Phi - Plo) * w[..., None]       # corde : papier tendu d'un tour au suivant
    Nc = Nlo + (Nhi - Nlo) * w[..., None]
    Nc /= np.linalg.norm(Nc, axis=-1, keepdims=True)
    L = np.linalg.norm(Phi - Plo, axis=-1)      # longueur de la corde
    bande = np.sin(np.pi * w)
    # creux entre deux tours (le papier tiré par les deux fils voisins se creuse) : 3 à 4,5 mm au milieu d'une bande de
    # 5 cm (tour 16 ; 2 à 3 mm avant, juge A : « papier creusé de 4 à 6 mm »)
    creux = (0.0036 + 0.0008 * bruit(U, jv, 3) + 0.0004 * np.sin(2 * np.pi * U * 3 + (K - U) * 1.7)) * np.clip(L / 0.05, 0, 1.2)
    off = -creux * bande
    # fronces de l'ouverture : le papier se plisse en se resserrant vers les anneaux
    for bord, d0, a0, nb, gr in ((0.0, 0.09, 0.0034, 27, 5), (1.0, 0.075, 0.0028, 23, 9)):
        d = np.abs(jv - bord)
        env = np.sin(np.pi * np.clip(d / d0, 0, 1)) ** 1.2 * (d < d0)
        ph = 2 * np.pi * nb * U + 1.6 * np.sin(2 * np.pi * U * 3 + gr) + 0.9 * np.sin(2 * np.pi * U * 7 + gr * 2) + 2.5 * d / d0
        amp = 0.55 + 0.45 * bruit(U, d * 3, gr)
        pl = (0.5 + 0.5 * np.cos(ph)) ** 1.5
        off = off - a0 * env * pl * np.clip(amp, 0.15, 1.3) * (0.12 + 0.88 * bande)  # collé au fil sur les tours
    # plis verticaux (raccords et plis du papier), creux étroits qui traversent quelques bandes
    plis = [(0.08, 0.10, 0.62, 0.0026), (0.33, 0.25, 0.85, 0.0022), (0.61, 0.05, 0.55, 0.0028),
            (0.86, 0.35, 0.95, 0.0024), (0.47, 0.55, 0.9, 0.0018), (0.73, 0.12, 0.42, 0.0020),
            (0.20, 0.60, 0.88, 0.0016)]
    for u0, a, b, prof in plis:
        u_c = u0 + 0.006 * np.sin(jv * 11 + u0 * 20)
        e = ecart_ang(U, u_c)
        dans = lisse(a - 0.06, a + 0.02, jv) * (1 - lisse(b - 0.02, b + 0.06, jv))
        off = off - prof * np.exp(-(e / 0.0085) ** 2) * dans * (0.12 + 0.88 * bande)
    # papier lâche, bombé, au milieu de quelques bandes (côté gauche vu de la porte)
    for u0, j0, su, sj, h in ((0.78, 0.58, 0.07, 0.12, 0.0055), (0.36, 0.30, 0.05, 0.08, 0.0035)):
        e = ecart_ang(U, u0)
        off = off + h * np.exp(-(e / su) ** 2 - ((jv - j0) / sj) ** 2) * bande
    # froissures, tenues par le fil (un peu moins fortes : les bandes doivent se lire comme des pans tendus)
    off = off + 0.8 * froissures(U, jv) * (0.12 + 0.88 * bande)
    # bord de l'ouverture : le papier vient sur l'anneau (rien de plus)
    off = off * (1 - (jv <= 0) - (jv >= 1))
    P = Pc + Nc * off[..., None] + CENTRE
    nb_, nr, nc = P.shape[:3]
    # Faces de chaque bande, sans celles qui tombent au-delà d'une ouverture (aire nulle)
    V = P.reshape(-1, 3)
    idx = lambda b, a, c: (b * nr + a) * nc + c
    F, UV, faces_b = [], [], []
    acc = np.zeros_like(P)
    for b in range(nb_):
        for a in range(nr - 1):
            for c in range(nc - 1):
                q = [P[b, a, c], P[b, a, c + 1], P[b, a + 1, c + 1], P[b, a + 1, c]]
                n = np.cross(q[2] - q[0], q[3] - q[1])  # normale de la face (diagonales), sens extérieur
                if np.linalg.norm(n) < 1e-10:
                    continue
                F.append([idx(b, a, c), idx(b, a, c + 1), idx(b, a + 1, c + 1), idx(b, a + 1, c)])
                UV.append([(us[c], jv[b, a, c]), (us[c + 1], jv[b, a, c + 1]), (us[c + 1], jv[b, a + 1, c + 1]), (us[c], jv[b, a + 1, c])])
                for (aa, cc) in ((a, c), (a, c + 1), (a + 1, c + 1), (a + 1, c)):
                    acc[b, aa, cc] += n
    # Normales lisses dans une bande (couture u = 0 / 1 raccordée), séparées d'une bande à l'autre : chaque bande garde
    # son ombré, le fil fait une arête nette
    s_ = acc[:, :, 0] + acc[:, :, -1]
    acc[:, :, 0] = s_
    acc[:, :, -1] = s_
    ln = np.linalg.norm(acc, axis=-1, keepdims=True)
    N = np.where(ln > 1e-12, acc / np.maximum(ln, 1e-12), Nc)
    # sens : vers l'extérieur (comme la sphère)
    signe = np.sign(np.sum(N * Nc, axis=-1, keepdims=True))
    signe[signe == 0] = 1
    N = N * signe
    return V, F, UV, N.reshape(-1, 3), (us, Fg, jv)


def tube(C, r, cotes=4, ferme=False, uv_m=True):
    """Tube de rayon r le long de C (n, 3) ; normales radiales lisses ; UV en mètres."""
    C = np.asarray(C, float)
    n = len(C)
    T = np.zeros_like(C)
    for i in range(n):
        a = C[(i - 1) % n] if (ferme or i > 0) else C[i]
        b = C[(i + 1) % n] if (ferme or i < n - 1) else C[i]
        T[i] = (b - a) / max(np.linalg.norm(b - a), 1e-12)
    ref = np.array([0, 1.0, 0]) if abs(T[0][1]) < 0.9 else np.array([1.0, 0, 0])
    Nn = ref - T[0] * np.dot(ref, T[0])
    Nn /= np.linalg.norm(Nn)
    Ns = [Nn]
    for i in range(1, n):
        v = Ns[-1] - T[i] * np.dot(Ns[-1], T[i])
        Ns.append(v / max(np.linalg.norm(v), 1e-12))
    V, N = [], []
    for i in range(n):
        Bv = np.cross(T[i], Ns[i])
        for c in range(cotes):
            a = 2 * np.pi * (c + 0.5) / cotes
            d = np.cos(a) * Ns[i] + np.sin(a) * Bv
            V.append(C[i] + r * d)
            N.append(d)
    long = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    F, UV = [], []
    m = n if ferme else n - 1
    for i in range(m):
        j = (i + 1) % n
        lj = long[j] if j > i else long[i] + np.linalg.norm(C[j] - C[i])
        for c in range(cotes):
            c2 = (c + 1) % cotes
            F.append([i * cotes + c, i * cotes + c2, j * cotes + c2, j * cotes + c])
            UV.append([(long[i], 2 * np.pi * r * c / cotes), (long[i], 2 * np.pi * r * (c + 1) / cotes),
                       (lj, 2 * np.pi * r * (c + 1) / cotes), (lj, 2 * np.pi * r * c / cotes)])
    return np.array(V), F, UV, np.array(N)


def cylindre(c_bas, h, r_bas, r_haut, n=24, fond=True, toit=True):
    """Cylindre vertical (axe y) de c_bas à c_bas + h, petits chanfreins arrondis, UV en mètres."""
    c = np.asarray(c_bas, float)
    V, N, F, UV = [], [], [], []
    rangs = [(0.0, r_bas * 0.86, -1.0), (0.0, r_bas, -0.3), (h * 0.08, r_bas, 0.0), (h * 0.92, r_haut, 0.0), (h, r_haut, 0.3), (h, r_haut * 0.86, 1.0)]
    for (dy, rr, ny) in rangs:
        for k in range(n + 1):
            th = 2 * np.pi * k / n
            V.append(c + np.array([rr * np.sin(th), dy, rr * np.cos(th)]))
            nn = np.array([np.sin(th) * (1 - abs(ny)), ny, np.cos(th) * (1 - abs(ny))])
            N.append(nn / np.linalg.norm(nn))
    for a in range(len(rangs) - 1):
        for k in range(n):
            i0 = a * (n + 1) + k
            F.append([i0, i0 + 1, i0 + n + 2, i0 + n + 1])
            UV.append([(k / n * 0.2, a * 0.01), ((k + 1) / n * 0.2, a * 0.01), ((k + 1) / n * 0.2, (a + 1) * 0.01), (k / n * 0.2, (a + 1) * 0.01)])
    for (ri, sg, yy) in ((0, -1, 0.0), (len(rangs) - 1, 1, h)):
        if (sg < 0 and not fond) or (sg > 0 and not toit):
            continue
        ce = len(V)
        V.append(c + np.array([0, yy, 0]))
        N.append(np.array([0, sg, 0.0]))
        for k in range(n):
            a_, b_ = ri * (n + 1) + k, ri * (n + 1) + k + 1
            F.append([a_, ce, b_] if sg > 0 else [b_, ce, a_])
            UV.append([(0, 0), (0.01, 0.01), (0.02, 0)])
    V = np.array(V)
    N = np.array(N)
    # sens des faces latérales : vérifier une fois
    p = V[F[2 * n][0]], V[F[2 * n][1]], V[F[2 * n][3]]
    if np.dot(np.cross(p[1] - p[0], p[2] - p[0]), N[F[2 * n][0]]) < 0:
        F = [f[::-1] for f in F]
        UV = [u[::-1] for u in UV]
    return V, F, UV, N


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
    Vp, Fp, Up, Np, (us, fs, jv) = papier()
    out = {"papier": (Vp, Fp, Up, Np)}
    # fil : une seule hélice continue, de l'anneau du haut à celui du bas, 1,5 mm sous le papier
    K_HAUT = math.ceil(float((TOURS * (1 + decalage(1.0, us)) + us).max())) + 1
    th = np.linspace(0, TOURS + 4, int((TOURS + 4) * 26) + 1)
    uu = th - np.floor(th)
    jj = jn_de(K_HAUT - np.floor(th), uu)  # rang entier f = K_HAUT - floor(th), u = th mod 1 : hélice continue
    garde = (jj >= 0) & (jj <= 1)
    i0, i1 = np.argmax(garde), len(garde) - np.argmax(garde[::-1])
    jj, uu = jj[i0:i1], uu[i0:i1]
    jj = np.clip(jj, 0, 1)
    Pf, Nf = sphere(jj, uu)
    Cf = Pf - Nf * 0.0027 + CENTRE
    fil = [tube(Cf, 0.0011, cotes=4)]
    # anneaux des ouvertures (le papier y est replié), fil de 3 mm
    for jb, rr in ((0.0, R_BAS), (1.0, R_HAUT)):
        P0, _ = sphere(jb, 0.0)
        yy = P0[1] + CENTRE[1]
        a = np.linspace(0, 2 * np.pi, 44, endpoint=False)
        C = np.stack([CENTRE[0] + rr * np.sin(a), np.full_like(a, yy), CENTRE[2] + rr * np.cos(a)], -1)
        fil.append(tube(C, 0.0016, cotes=5, ferme=True))
    # écarteur : tige d'acier qui tient la boule ouverte, accrochée aux deux anneaux (vue par l'ouverture du bas)
    Pb, _ = sphere(0.0, 0.3)
    Ph, _ = sphere(1.0, 0.3)
    a = Pb + CENTRE + np.array([0, 0.004, 0])
    b = Ph + CENTRE - np.array([0, 0.004, 0])
    mid = (a + b) / 2
    dirx = np.array([np.sin(2 * np.pi * 0.3), 0, np.cos(2 * np.pi * 0.3)])
    pts = [a, a * 0.6 + mid * 0.4 + dirx * 0.03, mid + dirx * 0.045, b * 0.6 + mid * 0.4 + dirx * 0.03, b]
    from geo import spline_cr
    fil.append(tube(spline_cr(np.array(pts), 40), 0.0012, cotes=4))
    out["fil"] = joindre(fil)
    # douille et cache-piton (plastique blanc)
    Ph0, _ = sphere(1.0, 0.0)
    y_haut = Ph0[1] + CENTRE[1]
    cx, cz = CENTRE[0], CENTRE[2]
    douille = [cylindre((cx, y_haut - 0.085, cz), 0.055, 0.0175, 0.016, n=24),
               cylindre((cx, y_haut - 0.098, cz), 0.014, 0.0145, 0.0165, n=24, toit=False),
               cylindre((cx, 2.6 - 0.024, cz), 0.024, 0.040, 0.036, n=32, toit=False)]
    out["douille"] = joindre(douille)
    # cordon souple de 3,5 mm, du plafond à la douille
    pts = np.array([[cx, 2.6 - 0.024, cz], [cx + 0.004, 2.50, cz + 0.002], [cx + 0.003, (2.5 + y_haut) / 2, cz - 0.002],
                    [cx - 0.002, y_haut + 0.03, cz + 0.001], [cx, y_haut - 0.03, cz]])
    out["cordon"] = tube(spline_cr(pts, 60), 0.00175, cotes=6)
    return out


if __name__ == "__main__":
    o = construire()
    tot = 0
    for k, (V, F, U, N) in o.items():
        t = sum(len(f) - 2 for f in F)
        tot += t
        print(k, len(V), t, V.min(0).round(3), V.max(0).round(3), "nan", np.isnan(V).sum())
    print("total (avant nettoyage)", tot)
