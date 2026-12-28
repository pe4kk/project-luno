"""Gros pull noir : patron (deux panneaux de corps, deux manches en tube, col) en numpy.

Repère de la chambre : x vers le fond de la penderie (le devant du pull regarde -x), y en haut, z vers la porte.
construire() renvoie :
  repos (n, 3)  : patron à plat (x petit, y = t, z = s), sert de forme de repos (longueurs) ;
  pose  (n, 3)  : pose de départ dans la pièce (corps sur le cintre, manches à l'horizontale, en T) ;
  faces         : quads (indices) ;
  uvf           : UV par coin de face, en mètres (côtes en biais sur le haut du devant, droites ailleurs,
                  plus serrées sur les bords-côtes) ;
  epingles      : sommets de la couture d'épaule posés sur les bras du cintre ;
  zone          : étiquette par sommet (0 devant, 1 dos, 2 manche -z, 3 manche +z, 4 col).
"""
import math
import numpy as np

PX, PZ = 2.16, 1.093  # le cintre du pull noir (chambre-lit.ts : px = xr0 + 0.08, pz = zc - 0.042)

P = dict(
    D=0.29,        # demi-largeur du corps (58 cm)
    L=0.60,        # longueur du corps, du point d'épaule au bas du bord-côte
    pente=0.035,   # chute de l'épaule sur le patron
    nz=48,         # colonnes du corps
    nr=50,         # rangs du corps
    rn_col=9,      # demi-encolure en colonnes (9 * 1,21 cm)
    creux_av=0.075, creux_dos=0.02,
    ka=20,         # profondeur d'emmanchure en rangs (≈ 22,6 cm)
    Ls=0.60,       # longueur de manche (avec le poignet)
    nl=48,
    w_poignet=0.15,  # largeur à plat au-dessus du poignet
    w_cote=0.105,    # largeur du poignet en côtes (resserré)
    h_cote_m=0.07,   # hauteur du poignet
    h_cote=0.06,     # hauteur du bord-côte du bas
    serre=0.90,      # resserrement du bord-côte
    col=0.024,       # hauteur du col
    ncol=2,
    avance=0.25,   # les manches partent un peu vers la chambre (le flambage au dessous de bras part devant)
    pivot=0.3,     # hauteur du pivot des manches (0 = dessus de l épaule, 1 = dessous de bras)
    chute=50.0,    # angle des manches sous l'horizontale au départ
    l_chute=0.45,
    evase=0.0,     # (tour 17) le corps s'élargit de cette fraction entre l'épaule et le bas
    derriere=0,    # (tour 17) 1 : la manche -z passe derrière le corps
    s_fin=0.0,     # (tour 17) la manche +z revient vers le milieu en bas, de cette longueur
    s_fin_g=0.0,
)


def yBras(dz):
    return 1.888 - 0.064 * min(1.0, abs(dz) / 0.2) ** 1.12


def lisse(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def construire(p=P):
    D, L, nz, nr, ka, nl = p["D"], p["L"], int(p["nz"]), int(p["nr"]), int(p["ka"]), int(p["nl"])
    ds = 2 * D / nz
    rn = p["rn_col"] * ds
    S = np.linspace(-D, D, nz + 1)

    def haut(s, creux):
        a = abs(s)
        if a >= rn - 1e-9:
            return -p["pente"] * (a - rn) / (D - rn)
        return -creux * math.sqrt(max(0.0, 1 - (s / rn) ** 2))

    repos, pose, zone = [], [], []
    idx = {}

    def ajouter(cle, r, q, z):
        if cle in idx:
            return idx[cle]
        idx[cle] = len(repos)
        repos.append(r)
        pose.append(q)
        zone.append(z)
        return idx[cle]

    # Pose du haut du corps : la couture d'épaule suit les bras du cintre (fil de 1,75 mm + demi-épaisseur
    # du tricot), puis tombe au-delà de leur bout
    def ytop(s):
        a = abs(s)
        if a <= 0.19:
            return yBras(a) + 0.0045
        t = a - 0.19
        return yBras(0.19) + 0.0045 - 0.33 * t - 1.5 * t * t

    j_cote = nr - round(p["h_cote"] / (L / nr))

    def bosse(u):  # 0 aux coutures, 1 au milieu
        return math.sin(math.pi * min(1.0, max(0.0, u))) ** 0.6

    # ——— Corps : devant (côté -x) et dos ———
    faces, fzone = [], []
    for c, creux in ((0, p["creux_av"]), (1, p["creux_dos"])):
        sg = -1 if c == 0 else 1
        grille = np.zeros((nz + 1, nr + 1), dtype=np.int64)
        for i, s in enumerate(S):
            th = haut(s, creux)
            for j in range(nr + 1):
                t = th + (-L - th) * j / nr
                cote = abs(s) >= D - 1e-9
                epaule = j == 0 and abs(s) >= rn - 1e-9
                couture = epaule or (cote and (j == 0 or j >= ka))
                cle = ("corps", i, j) if couture else ("corps", c, i, j)
                k_serre = (p["serre"] if j >= j_cote else 1.0) * (1 + p["evase"] * min(1.0, max(0.0, -t / L)))
                d_cote = D - abs(s)
                d_haut = abs(t - th)
                b = 0.0 if couture else (1 - math.exp(-d_cote / 0.007)) * (1 - math.exp(-d_haut / 0.007))
                r = (sg * 0.008 * b, t, s * k_serre)
                # pose : colonne posée sous la couture d'épaule
                y = ytop(s) + (t - haut(s, 0.0))
                q = (PX + sg * 0.011 * b, y, PZ + s * k_serre)
                grille[i, j] = ajouter(cle, r, q, c)
        for i in range(nz):
            for j in range(nr):
                a, b_, cc, d = grille[i, j], grille[i + 1, j], grille[i + 1, j + 1], grille[i, j + 1]
                faces.append([a, b_, cc, d] if c == 1 else [a, d, cc, b_])
                fzone.append(c)
        if c == 0:
            g_av = grille
        else:
            g_dos = grille

    # ——— Manches : anneau de 2ka sommets, l'anneau 0 est l'emmanchure ———
    w0 = None
    manches = {}
    for cote, i_bord, zm in ((-1, 0, 2), (1, nz, 3)):
        anneau0 = [g_av[i_bord, j] for j in range(ka + 1)] + [g_dos[i_bord, j] for j in range(ka - 1, 0, -1)]
        n_an = len(anneau0)
        assert n_an == 2 * ka
        t0 = repos[anneau0[0]][1]
        tk = repos[anneau0[ka]][1]
        w0 = t0 - tk
        anneaux = [anneau0]
        Ls, hc = p["Ls"], p["h_cote_m"]
        if cote < 0 and p.get("Ls_g"):
            Ls = p["Ls_g"]
        for k in range(1, nl + 1):
            a = Ls * k / nl
            if a <= Ls - hc:
                w = w0 + (p["w_poignet"] - w0) * (a / (Ls - hc)) ** 0.8
            else:
                w = p["w_cote"]
            tf = t0 - 0.015 * a / Ls
            an = []
            for r in range(n_an):
                if r <= ka:
                    qq, sg = r, -1
                else:
                    qq, sg = n_an - r, 1
                b = 1 - math.exp(-min(qq, ka - qq) * (w / ka) / 0.007)
                t = tf - w * qq / ka
                s = cote * (D + a)
                # (tour 17) corps évasé : l'emmanchure s'écarte vers le bas, la manche la suit au départ
                ec = D * p["evase"] * max(0.0, -t / L) * (1 - lisse(0, 0.12, a))
                rr = (sg * 0.008 * b, t, s + cote * ec)
                # pose : la manche continue l'épaule, puis tourne vers le bas autour du dessous de bras
                # (la forme de repos reste le patron à plat : la simulation rend les longueurs)
                y = ytop(cote * D) + (t - t0) - a * math.tan(math.radians(p.get("pente_manche", 5.0)))
                cz, cy = cote * D, ytop(cote * D) - p["pivot"] * w0
                al = -cote * math.radians(p["chute"]) * lisse(0, p["l_chute"], a)
                dz_, dy_ = s - cz, y - cy
                zz = cz + dz_ * math.cos(al) - dy_ * math.sin(al)
                y = cy + dz_ * math.sin(al) + dy_ * math.cos(al)
                if p.get("pli45"):
                    # manche rabattue devant le côté du corps, puis pliée à 45° depuis le point d'épaule : le dessus
                    # de la manche est le pli en biais (épaule tombante), sans coussin horizontal ; pli arrondi (rc)
                    q = t0 - t
                    arr = p["derriere"] and cote < 0
                    if arr:
                        sg = -sg
                    cy45 = ytop(cote * D)
                    rc = p.get("rc", 0.012)
                    n_ = (a - q) / math.sqrt(2)
                    m_ = (a + q) / math.sqrt(2)
                    o_ = sg * p.get("gap_manche", 0.010) * b  # décalage de la couche (devant / dos du tube)
                    if n_ <= 0:
                        dn, h_, cphi, sphi = n_, 0.0, 1.0, 0.0
                    elif n_ < math.pi * rc:
                        cphi, sphi = math.cos(n_ / rc), math.sin(n_ / rc)
                        dn, h_ = rc * sphi, rc * (1 - cphi)
                    else:
                        dn, h_, cphi, sphi = -(n_ - math.pi * rc), 2 * rc, -1.0, 0.0
                    # les deux couches du tube s'inversent dans le pli (sinon elles se traversent : fronces)
                    dn += o_ * sphi
                    couche45 = o_ * cphi
                    # sous le triangle d'emmanchure, plus rien entre la manche et le corps : elle se recolle au corps
                    h_ *= 1 - lisse(w0, w0 + p.get("l_h", 0.0) + 1e-9, a) if p.get("l_h") else 1.0
                    zpos = D - (m_ + dn) / math.sqrt(2) + p.get("s_out", 0.0) * lisse(0, p.get("l_out", 0.12), a) + ec - (p["s_fin"] if cote > 0 else p["s_fin_g"]) * lisse(0.3, Ls, a)
                    y = cy45 - (m_ - dn) / math.sqrt(2)
                    zz = cote * zpos
                    dedans = max(0.0, D - zpos)
                    dx_ = -p.get("devant", 0.035) * (1 - math.exp(-dedans / p.get("rampe", 0.008))) - h_ - p["avance"] * a * lisse(0, 0.3, a)
                elif p.get("pendante"):
                    # manche qui pend devant le corps : ce qui passe au-dessus du corps est avancé (pas d intersection)
                    dedans = max(0.0, -cote * (zz - cz))
                    dx_ = -p.get("devant", 0.035) * (1 - math.exp(-dedans / p.get("rampe", 0.008))) - p["avance"] * a * lisse(0, 0.3, a)
                else:
                    dx_ = -p["avance"] * a * lisse(0, 0.3, a)
                if p.get("pli45"):
                    qp = (PX + (-1 if arr else 1) * (couche45 + dx_), y, PZ + zz)
                else:
                    qp = (PX + sg * p.get("gap_manche", 0.010) * b + dx_, y, PZ + zz)
                an.append(ajouter(("manche", cote, k, r), rr, qp, zm))
            anneaux.append(an)
        manches[cote] = anneaux
        for k in range(nl):
            A0, A1 = anneaux[k], anneaux[k + 1]
            for r in range(n_an):
                r2 = (r + 1) % n_an
                f = [A0[r], A0[r2], A1[r2], A1[r]]
                faces.append(f if (cote > 0 or P.get("meme_sens")) else f[::-1])
                fzone.append(zm)

    # ——— Col : anneau de l'encolure, monté de ncol rangs ———
    i0, i1 = nz // 2 - int(p["rn_col"]), nz // 2 + int(p["rn_col"])
    encolure = [g_av[i, 0] for i in range(i0, i1 + 1)] + [g_dos[i, 0] for i in range(i1 - 1, i0, -1)]
    anneaux = [encolure]
    col_uv = {}
    if p.get("col_plat"):
        # (tour 16) col rond couché : la bande de côtes part de la couture d'encolure vers l'intérieur de l'ouverture
        # (perpendiculaire à la courbe, dans le plan du vêtement) : au milieu du devant elle monte, sur les côtés elle
        # rentre vers le cou, au dos elle dépasse un peu au-dessus de la couture. Avant, elle montait toute droite (+y)
        # partout : un col montant et étroit (juge B, tour 15). Même construction au repos (plan t, s) et en pose (y, z).
        n_e = len(encolure)

        def directions(Q, yh, zc):
            dirs = []
            for r in range(n_e):
                ta = Q[(r + 1) % n_e] - Q[(r - 1) % n_e]
                ny, nzz = -ta[2], ta[1]
                nn = math.hypot(ny, nzz) or 1.0
                ny, nzz = ny / nn, nzz / nn
                if ny * (yh - Q[r][1]) + nzz * (zc - Q[r][2]) < 0:
                    ny, nzz = -ny, -nzz
                dirs.append((ny, nzz))
            return dirs

        Qp = np.array([pose[v] for v in encolure])
        Qr = np.array([repos[v] for v in encolure])
        # centre visé : à la hauteur des pointes d'épaule de l'encolure (sinon le dos, moins creusé, tournerait vers le bas)
        dr_ = directions(Qr, 0.5 * (Qr[0][1] + Qr[i1 - i0][1]) + 0.01, 0.0)
        larg = [0.0]
        for r in range(1, n_e):
            larg.append(larg[-1] + float(np.linalg.norm(Qr[r] - Qr[r - 1])))
        tour = larg[-1] + float(np.linalg.norm(Qr[0] - Qr[-1]))
        col_uv["tour"] = tour
        for r, v in enumerate(encolure):
            col_uv[v] = (larg[r], 0.0)
        for k in range(1, int(p["ncol"]) + 1):
            f = k / int(p["ncol"])
            h = p["col"] * f
            an = []
            for r, v in enumerate(encolure):
                sg = -1 if r <= (i1 - i0) else 1
                if r in (0, i1 - i0):
                    sg = 0
                # le bord libre se resserre un peu (côtes) : h un peu moindre aux pointes
                rr = (Qr[r][0] + sg * 0.002 * f, Qr[r][1] + dr_[r][0] * h, Qr[r][2] + dr_[r][1] * h)
                # pose : même passage du patron à la pose que le corps (y = ytop(s) + t, z = PZ + s), sinon les
                # longueurs du col au repos et posé ne concordent pas près des pointes d'épaule
                qp = (Qp[r][0] + sg * p.get("col_dx", 0.004) * f, ytop(rr[2]) + rr[1], PZ + rr[2])
                i_ = ajouter(("col", k, r), rr, qp, 4)
                col_uv[i_] = (larg[r], h)
                an.append(i_)
            anneaux.append(an)
    for k in range(1, int(p["ncol"]) + 1) if not p.get("col_plat") else []:
        h = p["col"] * k / p["ncol"]
        an = []
        for r, v in enumerate(encolure):
            rr = repos[v]
            qq = pose[v]
            sg = -1 if r <= (i1 - i0) else 1
            if r in (0, i1 - i0):
                sg = 0
            # le col se resserre un peu (côtes) et s'écarte du cintre de 4 mm
            an.append(ajouter(("col", k, r), (rr[0] + sg * 0.002, rr[1] + h, rr[2] * (1 - 0.04 * k / p["ncol"])),
                              (qq[0] + sg * 0.004 * k / p["ncol"], qq[1] + h, PZ + (qq[2] - PZ) * (1 - 0.04 * k / p["ncol"])), 4))
        anneaux.append(an)
    n_an = len(encolure)
    for k in range(int(p["ncol"])):
        for r in range(n_an):
            r2 = (r + 1) % n_an
            # même sens que le corps (sinon la flexion angulaire tord l encolure)
            faces.append([anneaux[k][r], anneaux[k][r2], anneaux[k + 1][r2], anneaux[k + 1][r]])
            fzone.append(4)

    repos = np.array(repos)
    pose = np.array(pose)
    zone = np.array(zone)

    # Épingles : la couture d'épaule sur les bras du cintre
    epingles = [g_av[i, 0] for i, s in enumerate(S) if rn - 1e-9 <= abs(s) <= p.get("e_epaule", 0.185)]
    # Épingles douces (indice, poids) : le dessous d'emmanchure sur le flanc, puis la manche tenue le long du
    # flanc (bord extérieur, r = 0) à plusieurs hauteurs, et son bord intérieur (r = ka) à deux hauteurs
    douces = []
    if p.get("epingler"):
        Ls_ = p["Ls"]
        for cote, i_bord in ((-1, 0), (1, nz)):
            douces.append((int(g_av[i_bord, ka]), p.get("w_aisselle", 0.7)))
            an = manches[cote]
            for fr in p.get("h_ext", (0.14, 0.33, 0.52, 0.70)):
                k = max(1, min(nl, round(fr * nl)))
                douces.append((int(an[k][0]), p.get("w_ext", 0.7)))
            for fr in p.get("h_int", (0.30, 0.62)):
                k = max(1, min(nl, round(fr * nl)))
                douces.append((int(an[k][ka]), p.get("w_int", 0.4)))
    return dict(col_uv=col_uv, repos=repos, pose=pose, faces=faces, fzone=fzone, zone=zone, epingles=epingles, j_cote=j_cote,
                rn=rn, ds=ds, g_av=g_av, g_dos=g_dos, douces=douces)


# ——— UV en mètres ———
def uv_coins(G, p=P, angle_biais=30.0):
    """UV par coin de face, d'après le patron à plat. La carte de côtes a ses côtes verticales (u en travers) :
    haut du devant en biais (côtes qui descendent vers +z, photo), bas du devant droit, séparé par une couture
    qui monte vers +z ; bords-côtes : côtes 1,6 fois plus serrées."""
    R = G["repos"]
    D, L = p["D"], p["L"]
    out = []
    ca, sa = math.cos(math.radians(angle_biais)), math.sin(math.radians(angle_biais))
    for f, z in zip(G["faces"], G["fzone"]):
        pts = R[f]
        cs = pts[:, 2].mean()
        ct = pts[:, 1].mean()
        coins = []
        for (x, t, s) in pts:
            if z in (0, 1):
                sn = cs / D
                limite = -L * (0.50 if sn < 0.15 else 0.50 - 0.21 * (sn - 0.15) / 0.85)
                if ct < -L + p["h_cote"]:
                    u, v = s * 1.6, t
                elif z == 0 and ct > limite:
                    # côtes en biais : on tourne le repère (u le long de la côte en travers)
                    u, v = s * ca + t * sa, -s * sa + t * ca
                else:
                    u, v = s, t
                if z == 1:
                    u = -u
            elif z in (2, 3):
                # manche : côtes le long de la manche ; u en travers (t), v le long (s)
                cote = 1 if z == 3 else -1
                a = abs(s) - D
                u, v = t, -a * cote
                if a > ((p.get("Ls_g") or p["Ls"]) if cote < 0 else p["Ls"]) - p["h_cote_m"]:
                    u = t * 1.6
            else:
                u, v = s * 1.6, t
            coins.append((u, v))
        if z == 4 and G.get("col_uv"):
            # (tour 16, col couché) u le long de l'encolure, v en travers de la bande ; la face qui ferme l'anneau
            # reprend u un tour plus loin
            cu = G["col_uv"]
            uu = [cu[i][0] for i in f]
            if max(uu) - min(uu) > cu["tour"] / 2:
                uu = [x_ + cu["tour"] if x_ < cu["tour"] / 2 else x_ for x_ in uu]
            coins = [(uu[k] * 1.6, cu[i][1]) for k, i in enumerate(f)]
        out.append(coins)
    return out


if __name__ == "__main__":
    G = construire()
    print("sommets", len(G["repos"]), "faces", len(G["faces"]), "épingles", len(G["epingles"]))
    print("pose min", G["pose"].min(0).round(3), "max", G["pose"].max(0).round(3))
    # longueurs d'arêtes pose / repos
    e = set()
    for f in G["faces"]:
        for a, b in zip(f, f[1:] + f[:1]):
            e.add((min(a, b), max(a, b)))
    e = np.array(sorted(e))
    lr = np.linalg.norm(G["repos"][e[:, 0]] - G["repos"][e[:, 1]], axis=1)
    lp = np.linalg.norm(G["pose"][e[:, 0]] - G["pose"][e[:, 1]], axis=1)
    q = lp / np.maximum(lr, 1e-9)
    print("arêtes", len(e), "repos min/moy/max", lr.min().round(4), lr.mean().round(4), lr.max().round(4))
    print("pose/repos p1 p50 p99 max", np.percentile(q, [1, 50, 99]).round(3), q.max().round(3))
    U = uv_coins(G)
    print("uv ok", len(U))
