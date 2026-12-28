"""Casque Razer BlackShark V2 Pro (2023), debout sur ses deux oreillettes sur le bureau (pc_caisse).

Géométrie en numpy. Repères :
- oreillette (n, v, t) : n vers l'extérieur (n = 0 à la face du coussinet, contre l'oreille), v vers le haut (grand
  axe de l'ovale), t vers l'avant (côté visage) ;
- casque H (X, Y, Z) : X de l'oreillette droite vers la gauche (la gauche porte le micro), Y en haut, Z vers l'avant ;
- chambre (x, y, z) : T(0,925 ; 0,75 ; 0,425) · Ry(-0,35) · Rx(inclinaison) · H, puis posé sur le plateau.

Cotes (fiche Razer et revues) : coussinet ovale 108 × 83 mm, ouverture 62 × 42 mm, coussinet épais d'environ 24 mm,
hauteur totale ~191 mm. Coques ovales de 104 × 80 mm, 32 mm de profondeur ; arceau de 40 mm de large en haut."""
import math
import numpy as np
from geo import (superellipse, normale_ovale, spline_cr, reechantillonner, surface, capuchon, cadres, balayage,
                 rect_arrondi, Rx, Ry, Rz, lisse01)

P_OV = 2.15
COUS_IN = (0.031, 0.021)
COUS_OUT = (0.054, 0.0415)
EP_COUS = 0.0242
RIM = (0.0505, 0.0388)

# Profil de la coque : (k, n), k = échelle de l'ovale du bord, n = distance à la face du coussinet
PROFIL_COQUE = [(0.55, EP_COUS), (0.90, EP_COUS), (0.985, EP_COUS + 0.0003), (1.0, EP_COUS + 0.0012),
                (1.003, 0.0272), (0.992, 0.0320), (0.962, 0.0385), (0.918, 0.0440), (0.862, 0.0484),
                (0.802, 0.0513), (0.760, 0.0526), (0.738, 0.0534), (0.715, 0.0538), (0.55, 0.0545), (0.30, 0.0550),
                (0.0, 0.0552)]

PARAMS = dict(
    # Tour 17 (superposé à pc_caisse et depuis_porte) : couché en arrière, arceau posé sur le plateau vers la fenêtre
    phi=0.031,                       # pivotement des oreillettes autour de la verticale (même sens pour les deux)
    tau=math.radians(7.5),        # bas des oreillettes rapproché (serrage de l'arceau) : les coussinets se touchent
    a_h=0.0434,                    # demi-écart des pivots du haut des oreillettes
    incl=math.radians(-81.2),
    incl_arceau=math.radians(-20.6),  # l'arceau bascule encore sur ses pivots, jusqu'au plateau
    rot_y=math.radians(25.1),
    pos=(0.7173, 0.752, 0.5648),
    fin_micro=(-0.056, -0.034, 0.083),
)


def profil_coque(nprof=18):
    P = np.array(PROFIL_COQUE)
    # métrique : k en mètres (≈ 0,046 m) pour un pas régulier
    M = np.stack([P[:, 0] * 0.046, P[:, 1]], 1)
    Q = spline_cr(M, 400, ferme=False)
    # pas plus fin vers l'épaule (pli de la plaque) : on rééchantillonne en pondérant la courbure
    d = np.linalg.norm(np.diff(Q, axis=0), axis=1)
    T = np.diff(Q, axis=0) / d[:, None]
    courb = np.concatenate([[0], np.linalg.norm(np.diff(T, axis=0), axis=1), [0]])
    courb = np.convolve(courb, np.ones(9) / 9, mode="same")
    poids = d * (1 + 900 * courb[:-1] / (d + 1e-9) * 0.0012)
    s = np.concatenate([[0], np.cumsum(poids)])
    t = np.linspace(0, s[-1], nprof)
    k = np.interp(t, s, Q[:, 0]) / 0.046
    n = np.interp(t, s, Q[:, 1])
    k[-1] = 0.0
    return k, n


_K, _N = None, None


def coque_point(theta, n):
    """Point de la surface de la coque à l'angle theta et à la profondeur n (sur le flanc), et sa normale."""
    global _K, _N
    if _K is None:
        P = np.array(PROFIL_COQUE)
        M = np.stack([P[:, 0] * 0.046, P[:, 1]], 1)
        Q = spline_cr(M, 600)
        _K, _N = Q[:, 0] / 0.046, Q[:, 1]
    # flanc : n croissant de 0,0255 à ~0,053 sur la partie k décroissante
    i0 = int(np.argmax(_K))
    ks, ns = _K[i0:], _N[i0:]
    k = float(np.interp(n, ns, ks))
    dk = (float(np.interp(n + 1e-4, ns, ks)) - float(np.interp(n - 1e-4, ns, ks))) / 2e-4
    v, t = superellipse(theta, RIM[0] * k, RIM[1] * k, P_OV)
    gv, gt = normale_ovale(v, t, RIM[0] * k, RIM[1] * k, P_OV)
    # normale : radiale dans le plan (gv, gt), inclinée par la pente dk/dn du profil
    rad = np.array([0.0, gv, gt])
    pente = -dk * (math.hypot(v, t) / max(k, 1e-6))   # dr/dn (négatif : le flanc se resserre)
    nrm = rad - pente * np.array([1.0, 0, 0])
    nrm /= np.linalg.norm(nrm)
    return np.array([n, v, t]), nrm


# --------------------------------------------------------------------------------------------- oreillette
def coussinet(NU=72, NS=20, graine=1):
    rng = np.random.default_rng(graine)
    # boucle de la section dans (rho, n) ; rho de l'ovale intérieur (0) à l'extérieur (1)
    S = [(0.50, 0.0000), (0.78, 0.0006), (0.94, 0.0034), (0.995, 0.0085), (1.012, 0.0140), (0.99, 0.0192),
         (0.925, 0.0226), (0.888, EP_COUS), (0.10, EP_COUS), (0.065, 0.0222), (0.022, 0.0160), (0.004, 0.0095),
         (0.03, 0.0036), (0.20, 0.0006)]
    S = np.array(S)
    M = np.stack([S[:, 0] * 0.0215, S[:, 1]], 1)
    Q = spline_cr(M, NS, ferme=True)
    rho, nn = Q[:, 0] / 0.0215, Q[:, 1]
    th = np.arange(NU) / NU * 2 * math.pi
    vi, ti = superellipse(th, *COUS_IN, 2.25)
    vo, to = superellipse(th, *COUS_OUT, P_OV)
    ph1, ph2 = rng.uniform(0, 6.3, 2)
    P = np.zeros((NU, NS, 3))
    for j in range(NS):
        r, n = rho[j], nn[j]
        # fronces du tissu rentré dans l'anneau de fixation (côté coque seulement)
        w = lisse01((n - 0.0165) / 0.006)
        r2 = r + w * (0.022 * np.sin(18 * th + ph1) + 0.010 * np.sin(31 * th + ph2)) * (0.5 + 0.5 * r)
        # mousse un peu irrégulière sur la face (pas un tore parfait)
        n2 = n + (1 - lisse01(n / 0.006)) * 0.00035 * np.sin(5 * th + ph2) * np.sin(math.pi * np.clip(r, 0, 1))
        v = (1 - r2) * vi + r2 * vo
        t = (1 - r2) * ti + r2 * to
        P[:, j] = np.stack([np.full(NU, n2) if np.ndim(n2) == 0 else n2, v, t], 1)
    return surface(P, ferme_u=True, ferme_v=True)


def fond_coussinet(NU=48):
    """Tissu noir tendu au fond de l'ouverture du coussinet (devant le haut-parleur)."""
    th = np.arange(NU) / NU * 2 * math.pi
    ks = [1.04, 0.75, 0.42, 0.12]
    P = np.zeros((NU, len(ks), 3))
    for j, k in enumerate(ks):
        v, t = superellipse(th, COUS_IN[0] * k, COUS_IN[1] * k, 2.25)
        P[:, j] = np.stack([np.full(NU, 0.0195 - 0.0012 * (1 - k * k)), v, t], 1)
    V, F, UV = surface(P, ferme_u=True)
    Vc, Fc, UVc = capuchon(P[:, -1], np.array([0.0183, 0, 0]))
    return assembler([(V, F, UV), (Vc, Fc, UVc)])


def profil_de(pts, nprof):
    """Comme profil_coque, pour une liste de points (k, n) donnée ; le dernier point est gardé tel quel."""
    P = np.array(pts)
    M = np.stack([P[:, 0] * 0.046, P[:, 1]], 1)
    Q = spline_cr(M, 400, ferme=False)
    d = np.linalg.norm(np.diff(Q, axis=0), axis=1)
    T = np.diff(Q, axis=0) / d[:, None]
    courb = np.concatenate([[0], np.linalg.norm(np.diff(T, axis=0), axis=1), [0]])
    courb = np.convolve(courb, np.ones(9) / 9, mode="same")
    poids = d * (1 + 900 * courb[:-1] / (d + 1e-9) * 0.0012)
    s = np.concatenate([[0], np.cumsum(poids)])
    t = np.linspace(0, s[-1], nprof)
    return np.interp(t, s, Q[:, 0]) / 0.046, np.interp(t, s, Q[:, 1])


# Tour 16 (juge A, pc_caisse) : arête en arc sur la coque. Le dôme s'arrête à 73,5 % du rayon, un biseau raide
# (1,2 mm de large, 2 mm de haut) monte jusqu'à la plaque centrale, presque plate ; ses deux arêtes sont vives
# (normales séparées, marquées dans construire_casque.py) et accrochent la lumière en arc.
KA, NA_ = 0.735, 0.0532
KB, NB_ = 0.711, 0.0552


def coque(NU=72):
    dome = [p for p in PROFIL_COQUE if not (p[0] < 0.75 and p[1] > 0.0528)] + [(KA, NA_)]
    k1, n1 = profil_de(dome, 15)
    kp = np.array([KB, 0.64, 0.53, 0.40, 0.27, 0.14])
    np_ = NB_ + 0.0007 * (1 - (kp / KB) ** 2)
    k = np.concatenate([k1, kp])
    n = np.concatenate([n1, np_])
    th = np.arange(NU) / NU * 2 * math.pi
    P = np.zeros((NU, len(k), 3))
    for j in range(len(k)):
        v, t = superellipse(th, RIM[0] * max(k[j], 1e-4), RIM[1] * max(k[j], 1e-4), P_OV)
        P[:, j] = np.stack([np.full(NU, n[j]), v, t], 1)
    V, F, UV = surface(P, ferme_u=True)
    Vc, Fc, UVc = capuchon(P[:, -1], np.array([NB_ + 0.0007, 0, 0]))
    # l'éventail central doit regarder vers l'extérieur (+n)
    return assembler([(V, F, UV), (Vc, Fc, UVc)])


def bouton_rond(theta, n, r, h, cotes=20, crante=False, retrait=0.0015):
    """Petit cylindre posé sur le flanc de la coque (axe selon la normale)."""
    p, nrm = coque_point(theta, n)
    a = np.cross(nrm, [0, 0, 1.0])
    if np.linalg.norm(a) < 1e-3:
        a = np.cross(nrm, [0, 1.0, 0])
    a /= np.linalg.norm(a)
    b = np.cross(nrm, a)
    m = cotes * (2 if crante else 1)
    ang = np.arange(m) / m * 2 * math.pi
    rr = np.full(m, r)
    if crante:
        rr[1::2] = r * 0.93
    anneau = lambda hh, ech: p + nrm * hh + (np.cos(ang)[:, None] * a + np.sin(ang)[:, None] * b) * (rr * ech)[:, None]
    hs = [-retrait, h - 0.0008, h - 0.0001, h]
    echs = [1.0, 1.0, 0.92, 0.7]
    P = np.stack([anneau(hh, e) for hh, e in zip(hs, echs)], 1)
    V, F, UV = surface(P, ferme_u=True)
    Vc, Fc, UVc = capuchon(P[:, -1], p + nrm * h)
    return assembler([(V, F, UV), (Vc, Fc, UVc)])


def fourche(NF=30, demi=math.radians(64)):
    """Fourche en aluminium qui enjambe le haut de la coque (pc_caisse : arc gris clair sur chaque oreillette),
    tenue par deux pivots sur les flancs ; bossage au sommet où entre le curseur."""
    n_f = 0.0335
    larg, ep, off = 0.0105, 0.0026, 0.0016
    sec = rect_arrondi(larg, ep, 0.0011, 3, 2, 0)
    th = np.linspace(-demi, demi, NF)
    P = np.zeros((NF, len(sec), 3))
    for i, a in enumerate(th):
        p, nrm = coque_point(a, n_f)
        ax = np.array([1.0, 0, 0]) - nrm * nrm[0]
        ax /= np.linalg.norm(ax)
        # les bouts s'affinent et se posent sur les pivots
        e = 1.0 - 0.25 * lisse01((abs(a) - (demi - 0.25)) / 0.25)
        P[i] = p + nrm * (off + ep / 2) + sec[:, 0:1] * ax + (sec[:, 1:2] * e) * nrm
    parts = [surface(P, ferme_u=False, ferme_v=True)]
    for a in (-demi, demi):
        parts.append(bouton_rond(a, n_f, 0.0052, off + ep + 0.0006, 14))
    # bossage du sommet : cylindre d'axe t (avant-arrière)
    p, nrm = coque_point(0.0, n_f)
    c = p + nrm * (off + ep + 0.0030)
    parts.append(cylindre(c - np.array([0, 0, 0.0068]), c + np.array([0, 0, 0.0068]), 0.0042, 20, fermer=True))
    return assembler(parts), c


def cylindre(a, b, r, cotes=16, fermer=True, r2=None, nseg=1):
    a, b = np.asarray(a, float), np.asarray(b, float)
    T, N, Bn = cadres(np.stack([a, b]), haut=None)
    N0, B0 = N[0], Bn[0]
    ang = np.arange(cotes) / cotes * 2 * math.pi
    r2 = r if r2 is None else r2
    rings = []
    for f in np.linspace(0, 1, nseg + 1):
        rr = r + f * (r2 - r)
        rings.append(a + f * (b - a) + rr * (np.cos(ang)[:, None] * N0 + np.sin(ang)[:, None] * B0))
    P = np.stack(rings, 1)
    parts = [surface(P, ferme_u=True)]
    if fermer:
        V, F, UV = capuchon(P[:, 0], a)
        F = [f[::-1] for f in F]
        UV = [u[::-1] for u in UV]
        parts.append((V, F, UV))
        parts.append(capuchon(P[:, -1], b))
    return assembler(parts)


def assembler(parts):
    V, F, UV = [], [], []
    base = 0
    for v, f, u in parts:
        V.append(np.asarray(v))
        F.extend([[i + base for i in ff] for ff in f])
        UV.extend(u)
        base += len(v)
    return np.concatenate(V), F, UV


def orienter(part, centre_dedans):
    """Retourne les faces si leur normale moyenne pointe vers `centre_dedans` (fonction point -> bool)."""
    return part


# --------------------------------------------------------------------------------------------- placement
def placement(cote, p=PARAMS):
    """Matrice et translation qui portent l'oreillette (n, v, t) dans le repère casque H, et le point du pivot."""
    _, c = fourche_cache()
    E = np.diag([cote, 1.0, 1.0])
    R = Ry(-p["phi"]) @ Rz(-cote * p["tau"]) @ E
    H = np.array([cote * p["a_h"], 0.0, 0.0])
    # hauteur : centre de l'oreillette à y_c ; le pivot est au-dessus
    y_c = COUS_OUT[0]
    H[1] = y_c + c[1]
    return R, H - R @ c, c


_FOURCHE = None


def fourche_cache():
    global _FOURCHE
    if _FOURCHE is None:
        _FOURCHE = fourche()
    return _FOURCHE


def vers_H(part, cote):
    R, t, _ = placement(cote)
    V, F, UV = part
    V2 = V @ R.T + t
    if cote < 0:  # miroir : on retourne les faces
        F = [f[::-1] for f in F]
        UV = [u[::-1] for u in UV]
    return V2, F, UV


def pivot_H(cote):
    R, t, c = placement(cote)
    return R @ c + t


# --------------------------------------------------------------------------------------------- arceau
def ligne_arceau(n=91, p=PARAMS):
    """Tour 18 : demi-ellipse de 16 cm de large et 10 cm de haut, ajustée sur pc_caisse (bord du haut et du bas de
    l'arceau). Renvoie la ligne moyenne, le bas et le haut de l'embout droit et leur direction."""
    pd = pivot_H(1)
    ye = pd[1] + 0.0432
    B, H = 0.0803, 0.1007
    th = np.linspace(0, math.pi, 181)
    C = np.stack([B * np.cos(th), ye + H * np.sin(th), 0 * th], 1)
    haut_emb = np.array([B - 0.0002, ye + 0.012, 0.0])
    bas_emb = np.array([B * 0.945, ye - 0.030, 0.0])
    d = (haut_emb - bas_emb) / np.linalg.norm(haut_emb - bas_emb)
    return reechantillonner(C, n), bas_emb, haut_emb, d


def section_bandeau(n_bord=4):
    """Section du bandeau en similicuir (x en travers, y vers l'extérieur), largeur 1 (mise à l'échelle) et
    épaisseur réelle ; deux surpiqûres en creux sur le dessus."""
    e = 0.0058
    r = 0.0024
    pts = []
    # dessus, de x = +0,5 à -0,5, avec deux rainures
    xs = [0.5 - 0.06, 0.5 - 0.085, 0.5 - 0.095, 0.5 - 0.105, 0.5 - 0.13, 0.25, 0.0, -0.25]
    xs = xs + [-x for x in xs[::-1][3:]][::-1] if False else xs
    top = [(0.44, 0), (0.415, 0), (0.405, -0.00045), (0.395, 0), (0.37, 0), (0.18, 0), (0.0, 0), (-0.18, 0),
           (-0.37, 0), (-0.395, 0), (-0.405, -0.00045), (-0.415, 0), (-0.44, 0)]
    for x, dy in top:
        pts.append((x, e / 2 + dy))
    return np.array(pts), e, r


def bandeau(C, NU=None):
    """Bandeau (dessus en similicuir surpiqué) : section rectangle arrondi dont la largeur varie."""
    n = len(C)
    T, _, _ = cadres(C)
    Z = np.array([0, 0, 1.0])
    N = np.cross(T, Z)
    N /= np.linalg.norm(N, axis=1)[:, None]
    if np.mean(np.sum(N * (C - np.array([0, C[:, 1].min() - 0.05, 0])), 1)) < 0:
        N = -N
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    u = s / s[-1]
    w = 0.0295 + (0.0400 - 0.0295) * lisse01(np.minimum(u, 1 - u) / 0.33)
    e, r = 0.0058, 0.0024
    # section : rectangle arrondi, rainures de surpiqûre sur le dessus
    def sec(wi):
        a = wi / 2 - r
        b = e / 2 - r
        pts = []
        # dessus (y = +e/2), de x = +a à -a
        for x in [a, a - 0.0009, a - 0.0016, a - 0.0023, a - 0.0045, 0.45 * a, 0.0, -0.45 * a, -a + 0.0045, -a + 0.0023,
                  -a + 0.0016, -a + 0.0009, -a]:
            dy = -0.00042 if abs(abs(x) - (a - 0.0016)) < 1e-6 else 0.0
            pts.append((x, e / 2 + dy))
        for k in range(1, 4):
            t = math.pi / 2 + k * math.pi / 8
            pts.append((-a + r * math.cos(t), b + r * math.sin(t)))
        for k in range(0, 5):
            t = math.pi + k * math.pi / 8
            pts.append((-a + r * math.cos(t), -b + r * math.sin(t)))
        for x in [-0.45 * a, 0.0, 0.45 * a]:
            pts.append((x, -e / 2))
        for k in range(0, 5):
            t = 1.5 * math.pi + k * math.pi / 8
            pts.append((a + r * math.cos(t), -b + r * math.sin(t)))
        for k in range(1, 4):
            t = k * math.pi / 8
            pts.append((a + r * math.cos(t), b + r * math.sin(t)))
        return np.array(pts)
    secs = [sec(wi) for wi in w]
    m = len(secs[0])
    P = np.zeros((n, m, 3))
    for i in range(n):
        P[i] = C[i] + secs[i][:, 0:1] * Z + secs[i][:, 1:2] * N[i]
    V, F, UV = surface(P, ferme_v=True)
    # bouts fermés (cachés dans les embouts)
    V1, F1, U1 = capuchon(P[0], C[0])
    F1 = [f[::-1] for f in F1]
    U1 = [x[::-1] for x in U1]
    V2, F2, U2 = capuchon(P[-1], C[-1])
    return assembler([(V, F, UV), (V1, F1, U1), (V2, F2, U2)]), N, u, w


def coussin_arceau(C, N, u):
    """Coussin rembourré sous le bandeau (tissu), de 15 % à 85 % de la longueur."""
    sel = (u > 0.045) & (u < 0.955)
    Cs, Ns, us = C[sel], N[sel], u[sel]
    Cs = reechantillonner(Cs, 80)
    Ns = reechantillonner(Ns, 80)
    Ns /= np.linalg.norm(Ns, axis=1)[:, None]
    us = np.linspace(us[0], us[-1], 80)
    Z = np.array([0, 0, 1.0])
    e0 = 0.0058
    fin = lisse01((np.minimum(us - us[0], us[-1] - us) ) / 0.10)
    P = []
    for i in range(len(Cs)):
        w = 0.0340 * (0.80 + 0.20 * fin[i])
        h = 0.0068 * (0.25 + 0.75 * fin[i])
        sec = []
        # coussin : dessus plat collé au bandeau, dessous bombé (côté tête)
        for k in range(11):
            a = math.pi * k / 10
            x = 0.5 * w * math.cos(a) * 1.0
            y = -h * math.sin(a) ** 0.6
            sec.append((x, y))
        sec = sec[::-1]
        sec_full = sec + [(-0.48 * w, 0.0003), (0.0, 0.0004), (0.48 * w, 0.0003)]
        sec_full = np.array(sec_full)
        base = Cs[i] - Ns[i] * (e0 / 2 - 0.0004)
        P.append(base + sec_full[:, 0:1] * Z + sec_full[:, 1:2] * Ns[i])
    P = np.array(P)
    V, F, UV = surface(P, ferme_v=True)
    V1, F1, U1 = capuchon(P[0], P[0].mean(0))
    F1 = [f[::-1] for f in F1]
    U1 = [x[::-1] for x in U1]
    V2, F2, U2 = capuchon(P[-1], P[-1].mean(0))
    return assembler([(V, F, UV), (V1, F1, U1), (V2, F2, U2)])


def embout(bas, haut, d):
    """Embout en plastique au bout de l'arceau, où entre le curseur : section rectangle arrondi qui s'affine vers
    le bas."""
    n = 10
    C = np.array([bas + (haut - bas) * f for f in np.linspace(0, 1, n)])
    Z = np.array([0, 0, 1.0])
    Nn = np.cross(d, Z)
    Nn /= np.linalg.norm(Nn)
    if Nn[0] * bas[0] < 0:
        Nn = -Nn
    P = []
    for i, f in enumerate(np.linspace(0, 1, n)):
        g = lisse01(f / 0.6)
        l = 0.0170 + 0.0140 * g
        e = 0.0085 + 0.0068 * g
        sec = rect_arrondi(l, e, 0.0036, 3, 2, 1)
        P.append(C[i] + sec[:, 0:1] * Z + sec[:, 1:2] * Nn)
    P = np.array(P)
    V, F, UV = surface(P, ferme_v=True)
    V1, F1, U1 = capuchon(P[0], C[0] - d * 0.0012)
    F1 = [f[::-1] for f in F1]
    U1 = [x[::-1] for x in U1]
    V2, F2, U2 = capuchon(P[-1], C[-1] + d * 0.001)
    return assembler([(V, F, UV), (V1, F1, U1), (V2, F2, U2)])


def curseur(a, b):
    """Tour 18 (pc_caisse) : un tube épais qui part de la fourche, d'où sort une tige fine jusqu'à l'embout."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    m = a + (b - a) * 0.60
    return assembler([cylindre(a, m, 0.0040, 18, fermer=True), cylindre(m - (b - a) * 0.02, b, 0.0013, 10, fermer=True)])


# --------------------------------------------------------------------------------------------- micro
def micro():
    """Micro amovible branché à l'avant de l'oreillette gauche (pc_caisse) : prise, perche souple qui part vers
    l'avant et se recourbe vers le milieu, bonnette en mousse."""
    th, n0 = PARAMS.get("th_micro", math.radians(108)), 0.0370
    p, nrm = coque_point(th, n0)
    R, t, _ = placement(1)
    pH = R @ p + t
    nH = R @ nrm
    prise_a = pH - nH * 0.002
    prise_b = pH + nH * 0.0095
    prise = cylindre(prise_a, prise_b, 0.0043, 18, fermer=True, r2=0.0039)
    # Tour 17 (pc_caisse) : la perche se recourbe par-dessus les oreillettes, la bonnette tombe devant l'autre
    fin = np.array(PARAMS["fin_micro"])
    d_ = fin - prise_b
    ctrl = [prise_b - nH * 0.001, prise_b + nH * 0.010, prise_b + nH * 0.024 + d_ * 0.12, prise_b + d_ * 0.52 + nH * 0.026,
            prise_b + d_ * 0.82 + nH * 0.016, fin]
    C = spline_cr(np.array(ctrl), 48)
    T, N, Bn = cadres(C)
    ang = np.arange(10) / 10 * 2 * math.pi
    r = 0.0024
    P = np.array([C[i] + r * (np.cos(ang)[:, None] * N[i] + np.sin(ang)[:, None] * Bn[i]) for i in range(len(C))])
    perche = surface(P, ferme_v=True)
    tf = T[-1]
    capsule = cylindre(C[-1] - tf * 0.002, C[-1] + tf * 0.016, 0.0046, 16, fermer=True)
    # bonnette : ellipsoïde un peu irrégulier autour de la capsule
    centre = C[-1] + tf * 0.0145
    a_ax, b_ax = 0.0215, 0.0165
    nu, nv = 26, 16
    uu = np.arange(nu) / nu * 2 * math.pi
    vv = np.linspace(0.0, math.pi, nv)
    rng = np.random.default_rng(3)
    ph = rng.uniform(0, 6.3, 4)
    Pm = np.zeros((nu, nv, 3))
    Nf, Bf = N[-1], Bn[-1]
    for j, v in enumerate(vv):
        for i, uang in enumerate(uu):
            k = 1 + 0.025 * math.sin(3 * uang + ph[0]) * math.sin(v) + 0.02 * math.sin(2 * v + ph[1]) + 0.015 * math.sin(5 * uang + 2 * v + ph[2])
            x = -math.cos(v) * a_ax
            rr = math.sin(v) * b_ax * k
            Pm[i, j] = centre + tf * x * (1 + 0.04 * math.sin(v)) + rr * (math.cos(uang) * Nf + math.sin(uang) * Bf)
    Vm, Fm, Um = surface(Pm, ferme_u=True)
    # les pôles sont des anneaux de rayon nul : faces dégénérées supprimées plus tard par Blender (fusion)
    return prise, perche, capsule, (Vm, Fm, Um)


# --------------------------------------------------------------------------------------------- tout
ARCEAU = set()


def pencher_arceau(part, p=PARAMS):
    V, F, UV = part
    c = pivot_H(1)
    R = Rx(p["incl_arceau"])
    o = np.array([0.0, c[1], c[2]])
    return (V - o) @ R.T + o, F, UV

def construire(p=PARAMS):
    ARCEAU.clear()
    parts = {"coque": [], "coussin": [], "arceau": [], "metal": [], "mousse": []}
    four, _ = fourche_cache()
    for cote in (1, -1):
        parts["coussin"].append(vers_H(coussinet(graine=2 if cote > 0 else 5), cote))
        parts["coque"].append(vers_H(fond_coussinet(), cote))
        parts["coque"].append(vers_H(coque(), cote))
        parts["metal"].append(vers_H(four, cote))
        if cote > 0:
            # oreillette gauche : molette du volume (crantée) à l'arrière, bouton marche, prise USB-C
            parts["coque"].append(vers_H(bouton_rond(math.radians(232), 0.0405, 0.0068, 0.0042, 22, crante=True), cote))
            parts["coque"].append(vers_H(bouton_rond(math.radians(256), 0.0470, 0.0032, 0.0014, 14), cote))
        else:
            parts["coque"].append(vers_H(bouton_rond(math.radians(246), 0.0450, 0.0040, 0.0013, 16), cote))
    C, bas, haut, d = ligne_arceau()
    band, N, u, w = bandeau(C)
    parts["arceau"].append(band)
    ARCEAU.add(id(band))
    ca = coussin_arceau(C, N, u)
    ARCEAU.add(id(ca))
    parts["coussin"].append(ca)
    for cote in (1, -1):
        m = np.diag([cote, 1, 1])
        b2, h2, d2 = m @ bas, m @ haut, m @ d
        E = embout(b2, h2, d2)
        if cote < 0:
            E = (E[0], [f[::-1] for f in E[1]], [x[::-1] for x in E[2]])
        parts["coque"].append(E)
        ARCEAU.add(id(E))
        pv = pivot_H(cote)
        cu = curseur(pv, m @ np.array([haut[0] - 0.004, haut[1] - 0.006, 0.0]))
        ARCEAU.add(id(cu))
        parts["metal"].append(cu)
    prise, perche, capsule, mousse = micro()
    parts["coque"] += [prise, perche, capsule]
    for k in parts:
        parts[k] = [pencher_arceau(x) if id(x) in ARCEAU else x for x in parts[k]]
    parts["mousse"].append(mousse)
    # repère casque -> chambre
    M = Ry(p["rot_y"]) @ Rx(p["incl"])
    out = {}
    for k, lst in parts.items():
        out[k] = [(V @ M.T + np.array(p["pos"]), F, UV) for V, F, UV in lst]
    # posé sur le plateau
    ymin = min(V[:, 1].min() for lst in out.values() for V, F, UV in lst)
    dy = p["pos"][1] - ymin + 0.0003
    globals()['DY'] = dy
    for k in out:
        out[k] = [(V + np.array([0, dy, 0]), F, UV) for V, F, UV in out[k]]
    return out


if __name__ == "__main__":
    out = construire()
    tot = 0
    allV = []
    for k, lst in out.items():
        nt = sum(sum(len(f) - 2 for f in F) for V, F, UV in lst)
        tot += nt
        Vk = np.concatenate([V for V, F, UV in lst])
        allV.append(Vk)
        print(k, "triangles", nt, "boîte", Vk.min(0).round(3), Vk.max(0).round(3))
    A = np.concatenate(allV)
    print("total", tot, A.min(0).round(4), A.max(0).round(4), (A.max(0) - A.min(0)).round(3))


def dans_oreillette(Pts, cote, marge=0.0):
    """Points (repère H) à l'intérieur du volume de l'oreillette `cote` (coussinet + coque, approché)."""
    R, t, _ = placement(cote)
    L = (Pts - t) @ R          # vers (n, v, t) (R orthogonale, E inclus)
    n, v, tt = L[:, 0], L[:, 1], L[:, 2]
    # rayon de l'ovale à la profondeur n
    P = np.array(PROFIL_COQUE)
    kk = np.where(n < EP_COUS, 1.04, np.interp(n, P[4:, 1], P[4:, 0]))
    av, at = RIM[0] * kk + marge, RIM[1] * kk + marge
    f = np.abs(v / av) ** P_OV + np.abs(tt / at) ** P_OV
    return (n > -marge) & (n < 0.0559 + marge) & (f < 1)


def verifier():
    """Interpénétrations entre les oreillettes, le micro et l'arceau (repère H, avant la mise en place)."""
    p = PARAMS
    four, _ = fourche_cache()
    cup = {}
    for cote in (1, -1):
        Vs = [vers_H(coussinet(), cote)[0], vers_H(coque(), cote)[0]]
        cup[cote] = np.concatenate(Vs)
    for cote in (1, -1):
        k = dans_oreillette(cup[cote], -cote, 0.0).sum()
        print("oreillette", cote, "dans l'autre :", int(k))
    prise, perche, capsule, mousse = micro()
    for nom, part in (("perche", perche), ("mousse", mousse), ("capsule", capsule)):
        for cote in (1, -1):
            k = dans_oreillette(part[0], cote, 0.001).sum()
            if k:
                print(nom, "dans l'oreillette", cote, ":", int(k))
    C, bas, haut, d = ligne_arceau()
    band, N, u, w = bandeau(C)
    band = pencher_arceau(band)
    for cote in (1, -1):
        k = dans_oreillette(band[0], cote, 0.001).sum()
        if k:
            print("arceau dans l'oreillette", cote, ":", int(k))
