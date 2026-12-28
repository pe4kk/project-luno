s=open('sac.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
def bloc(deb,fin,b):
    global s
    i=s.index(deb); j=s.index(fin,i); s=s[:i]+b+s[j:]
r('POS = np.array([0.46, 0.0, 0.67])\nROT = math.pi + 0.015','# tour 17 : bas du dos mesuré sur pc_caisse, de (0,484 ; 1,211) à (0,644 ; 0,956)\nPOS = np.array([0.572, 0.0, 1.0885])\nROT = -2.132')
r('H = 0.410 ','H = 0.455 ')
r('RB = 0.040','RB = 0.026'); r('RT = 0.080','RT = 0.045')
r('R = 0.030 ','R = 0.026 ')
bloc('def demi_ep(y):','# ——— Contour de la face',''' # (tour 17) le dos est un trapèze plat (30 cm en bas, 21 cm en haut) couché en arrière de 21 degrés ; derrière lui le
# corps, plein, déborde de chaque côté, le plus large à mi-hauteur, et ses épaules tombent en rond.
YK = np.array([0.0, 0.05, 0.12, 0.20, 0.27, 0.33, 0.38, 0.42, 0.455])
HB = np.array([0.150, 0.150, 0.145, 0.135, 0.124, 0.113, 0.104, 0.097, 0.092])    # demi-largeur du dos
HM = np.array([0.150, 0.158, 0.167, 0.177, 0.180, 0.166, 0.138, 0.112, 0.095])    # demi-largeur du corps
ZB = np.array([0.0, 0.018, 0.046, 0.079, 0.108, 0.133, 0.153, 0.168, 0.180])      # plan du dos
EPK = np.array([0.165, 0.176, 0.182, 0.174, 0.158, 0.136, 0.110, 0.082, 0.052])   # épaisseur


def _c(tab, y):
    """Interpolation douce (Catmull-Rom non uniforme)."""
    y = np.clip(np.asarray(y, float), 0, YK[-1])
    m = np.gradient(tab, YK)
    i = np.clip(np.searchsorted(YK, y, side="right") - 1, 0, len(YK) - 2)
    h = YK[i + 1] - YK[i]
    t = (y - YK[i]) / h
    return (2 * t ** 3 - 3 * t ** 2 + 1) * tab[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (-2 * t ** 3 + 3 * t ** 2) * tab[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1]


def milieu(y):
    return _c(ZB, y) + 0.5 * _c(EPK, y)


def deformer(P):
    """Dalle de base (z dans [-T0, T0]) -> sac : largeur, épaisseur et pente selon la hauteur et la profondeur."""
    P = np.asarray(P, float)
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    w = (z + T0) / (2 * T0)
    gonfle = np.sin(np.pi * np.clip(w / 0.62, 0, 1) * 0.5) ** 1.3
    l = _c(HB, y) + (_c(HM, y) - _c(HB, y)) * gonfle
    l = l * (1 - 0.13 * lisse(0.6, 1.0, w))
    # l'épaule côté caisse est plus tombante
    l = l * np.where(x > 0, 1 - 0.17 * lisse(0.17, 0.33, y) * lisse(0.03, 0.25, w) * (1 - lisse(0.40, 0.455, y)), 1.0)
    # dessus bombé d'avant en arrière et d'un côté à l'autre : le haut retombe vers l'avant
    chute = 0.105 * lisse(0.0, 0.95, w) * lisse(0.25, H, y) + 0.060 * (x / W) ** 2 * lisse(0.26, H, y) * lisse(0.0, 0.4, w) + 0.008 * (x / W) ** 2 * lisse(0.38, H, y)
    # (le sac penche aussi un peu de côté, vers la caisse : 4 cm en haut)
    return np.stack([x * l / W + 0.085 * y, y - chute, _c(ZB, y) + w * _c(EPK, y)], axis=-1)


''')
s=s.replace(' # (tour 17) le dos','# (tour 17) le dos')
r('(P - centre), axis=1))','(P - centre), axis=1))')
# plis : moins sur le dos
r('D += -A["plis"] * a * g * ((dos | avant) | (tcoupe < 0.15) | (tcoupe > 0.85))','D += -A["plis"] * a * g * np.where(dos, 0.25, 1.0) * (dos | avant | (tcoupe > 0.7))')
r('# 7. Toile jamais','''# 6 bis. Épaules : deux grands plis mous qui descendent du haut du dos vers le ventre des flancs (pc_caisse)
for s in (-1, 1):
    for y0_, pente, a, w in ((0.36, -0.55, 0.0050, 0.016), (0.30, -0.7, -0.0040, 0.018), (0.255, -0.35, 0.0030, 0.014)):
        cible = y0_ + pente * (tcoupe - 0.3) * 0.18
        D += A["plis"] * a * np.exp(-(((yb - cible) / w) ** 2)) * lisse(0.04, 0.2, tcoupe) * (1 - lisse(0.7, 0.95, tcoupe)) * (PART == 0) * (s * xb > W * 0.6)
# 6 ter. Poches latérales : la toile fait un gradin de 5 mm sous l'ourlet, à 20 cm du sol
YP = 0.196
D += 0.0055 * (1 - lisse(YP - 0.003, YP + 0.003, yb)) * lisse(0.0, 0.05, yb) * lisse(0.16, 0.24, tcoupe) * (1 - lisse(0.84, 0.92, tcoupe)) * (PART == 0) * (np.abs(xb) > W * 0.75)
# 7. Toile jamais''')
# sur_dos : z arrière
r('ny = max(0.0, (y - 0.37) / 0.04)','ny = max(0.0, (y - 0.425) / 0.03)')
# bretelles
r('''def bande(chemin, normales, larg, ep, nsec=16, expo=4.0, bouts=True):''','''def bande(chemin, normales, larg, ep, nsec=16, expo=4.0, bouts=True, sillons=()):''')
r('            V.append(C[i] + Lt[i] * lx[k] * larg[i] / 2 + Nn[i] * ny[k] * ep[i] / 2)','''            creux = 1.0
            if sa[k] > 0:
                for q, prof_, w_ in sillons:
                    creux -= prof_ * math.exp(-(((lx[k] - q) / w_) ** 2))
            V.append(C[i] + Lt[i] * lx[k] * larg[i] / 2 + Nn[i] * ny[k] * creux * ep[i] / 2)''')
r('ctrl = [(s * 0.030, 0.402), (s * 0.034, 0.37), (s * 0.044, 0.31), (s * 0.06, 0.25), (s * 0.077, 0.19), (s * 0.092, 0.135), (s * 0.098, 0.118)]','ctrl = [(s * 0.055, 0.436), (s * 0.056, 0.42), (s * 0.060, 0.37), (s * 0.068, 0.30), (s * 0.078, 0.22), (s * 0.089, 0.14), (s * 0.098, 0.075), (s * 0.101, 0.052)]\n    ctrl = [(x_ + 0.085 * y_, y_) for x_, y_ in ctrl]')
r('larg = 0.058 - 0.01 * t\n','larg = 0.070 - 0.008 * t\n')
r('ep = 0.0105 - 0.003 * t','ep = 0.0135 - 0.004 * t')
r('bretelles.append(bande(pts, nrms, larg, ep, nsec=20, expo=5.0))','bretelles.append(bande(pts, nrms, larg, ep, nsec=44, expo=5.0, sillons=((0.0, 0.5, 0.05), (0.84, 0.45, 0.045), (-0.84, 0.45, 0.045))))')
r('((s * 0.106, 0.095), (s * 0.115, 0.07), (s * 0.122, 0.048), (s * 0.127, 0.034))','((s * 0.112, 0.034), (s * 0.119, 0.026))')
r('p_bas, n_bas = sur_dos(s * 0.128, 0.03, 0.0016)','p_bas, n_bas = sur_dos(s * 0.122, 0.024, 0.0016)')
bloc('        sol = [(s * 0.13, 0.012, zdos0 - 0.006), (s * 0.135','''    else:
        # à gauche''','''        # (tracé relevé sur pc_caisse, dans le repère du sac)
        sol = [(-0.126, 0.011, zdos0 - 0.012), (-0.134, YS, -0.0066), (-0.152, YS, -0.0036), (-0.202, YS, 0.0174), (-0.273, YS, 0.0234), (-0.337, YS, 0.0074), (-0.408, YS, -0.0176), (-0.452, YS, -0.0366)]
''')
bloc('        sol = [(s * 0.13, 0.012, zdos0 - 0.006), (s * 0.138','    chemin = np.vstack(','''        sol = [(0.130, 0.012, zdos0 - 0.012), (0.146, YS, -0.0036), (0.168, YS, -0.0041), (0.188, YS, -0.0146), (0.206, YS, -0.0126), (0.228, YS, -0.0006), (0.251, YS, -0.0076),
               (0.263, YS, -0.0266), (0.254, YS, -0.0466), (0.226, YS, -0.0531), (0.18, YS, -0.0536), (0.105, YS, -0.0546)]
''')
r('pA, nA = sur_dos(s * 0.128, 0.03, 0.0014)','pA, nA = sur_dos(s * 0.128, 0.024, 0.0014)')
# poignée : couchée vers l'arrière, large
r('ztop = milieu(H)\n','ztop = float(_c(ZB, H)) + 0.012\n')
r('anse.append((-0.043 * math.cos(a), H - 0.004 + 0.026 * math.sin(a) ** 0.7, 0.0))','anse.append((0.085 * H - 0.043 * math.cos(a), H - 0.004 + 0.024 * math.sin(a) ** 0.6, 0.0))')
r('cen = np.array([0, yb0, ztop])','cen = np.array([0.085 * H, yb0, ztop])')
r('ang = math.radians(70)','ang = math.radians(-80)')
r('anse_r[:, 1] += (P[:, 1].max() - 0.002) - yb0','anse_r[:, 1] += (P[:, 1].max() - 0.006) - yb0')
# liseré du dos et ourlet des poches
r('# ——— Fermeture éclair sur le soufflet','''# ——— Passepoil cousu tout autour du dos, et ourlet des poches latérales ———
kp = [k for k in range(NU) if True]
Pp = P[np.array(kp) * NT + 1]
Np_ = N1[np.array(kp) * NT + 1]
boucle = np.vstack([Pp, Pp[:1]]) + np.vstack([Np_, Np_[:1]]) * 0.0006
sangles.append(bande(boucle, np.vstack([Np_, Np_[:1]]), 0.0042, 0.0034, nsec=8, expo=2.0, bouts=False))
for cote_ in ("droite", "gauche"):
    k0 = NX if cote_ == "droite" else 2 * NX + NY
    ks_ = [k for k in range(k0, k0 + NY)]
    k_ = min(ks_, key=lambda k: abs(O[k, 1] - YP))
    tt_ = [t for t in range(NT) if 0.2 < Ls[t] / Ls[-1] < 0.88]
    pp = np.array([P[k_ * NT + t] + N1[k_ * NT + t] * 0.0012 for t in tt_])
    nn_ = np.array([N1[k_ * NT + t] for t in tt_])
    sangles.append(bande(pp, nn_, 0.013, 0.0026, nsec=10, expo=6.0))

# ——— Fermeture éclair sur le soufflet''')
r('if O[k, 1] > 0.115:','if O[k, 1] > 0.21:')
r('np.save(os.path.splitext(A["sortie"])[0] + "_P.npy", P)','''np.save(os.path.splitext(A["sortie"])[0] + "_P.npy", P)
np.savez(os.path.splitext(A["sortie"])[0] + "_S.npz", **{o.name: np.stack([np.array([v.co for v in o.data.vertices])[:, 0], np.array([v.co for v in o.data.vertices])[:, 2], -np.array([v.co for v in o.data.vertices])[:, 1]], 1) for o in pieces},
         **{o.name + "_f": np.array([[p.vertices[0], p.vertices[i], p.vertices[i + 1]] for p in o.data.polygons for i in range(1, len(p.vertices) - 1)]) for o in pieces})''')
r('o = np.array([x, y, milieu(y)]) - d * 0.3','o = np.array([x, y, float(_c(ZB, y)) + 0.002]) - d * 0.3')
r('''        for i in range(len(me.vertices)):
            at.data[i].color = (c[i], c[i], c[i], 1.0)''','''        nh = np.array([v.normal.z for v in me.vertices])
        c = c * (1 - 0.28 * lisse(0.25, 0.95, nh))     # dessus x 0,72 (le jour l'éclaire trop)
        # toile un peu bleutée sur les flancs, dos et bretelles d'un noir neutre (pc_caisse)
        teinte = np.tile([0.86, 0.85, 0.80], (len(c), 1))
        if ob is corps:
            nx = np.array([v.normal for v in me.vertices])
            dosn = np.array([math.cos(ROT) * 0 - math.sin(ROT), math.cos(ROT)])
            face_ = -(nx[:, 0] * math.sin(ROT) + -nx[:, 1] * math.cos(ROT))
            k_ = lisse(0.75, 0.92, face_)[:, None]
            teinte = teinte * k_ + np.array([0.90, 0.93, 1.0]) * (1 - k_)
        for i in range(len(me.vertices)):
            at.data[i].color = (c[i] * teinte[i][0], c[i] * teinte[i][1], c[i] * teinte[i][2], 1.0)''')
open('sac17.py','w').write(s)
