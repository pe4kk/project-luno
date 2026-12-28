"""Interpénétrations réelles : chaque bande est découpée en petits volumes [bas, haut] sur une grille de 1 mm ; on
mesure le recouvrement vertical entre deux bandes (ou deux morceaux éloignés de la même bande), et le tapis."""
import math, sys
import numpy as np
from collections import defaultdict
import rubans as B


def echantillons(r, frac=0.9, nl=9):
    m = r["m"]
    out = []
    ll = np.linspace(-r["w"] / 2 * frac, r["w"] / 2 * frac, nl)
    for i in range(m):
        c, s = math.cos(r["th"][i]), math.sin(r["th"][i])
        j = (i + 1) % m
        for f in (0.0, 0.5):
            x = r["X"][i] + f * (r["X"][j] - r["X"][i]) + ll * c * r["Lx"][i]
            z = r["Z"][i] + f * (r["Z"][j] - r["Z"][i]) + ll * c * r["Lz"][i]
            y = r["Y"][i] + ll * s
            for a in range(nl):
                out.append((x[a], z[a], y[a] - B.EP / 2 * c, y[a] + B.EP / 2 * c, i))
    return out


def verifier(res, g=0.001, seuil=0.0002, verbose=True):
    grille = defaultdict(list)
    pire_tapis = []
    for bi, r in enumerate(res):
        E = np.array(echantillons(r))
        ht = B.hauteur_tapis(E[:, 0], E[:, 1])
        pire_tapis.append(float((ht - E[:, 2]).max()))
        for (x, z, bas, haut, i) in E:
            grille[(int(round(x / g)), int(round(z / g)))].append((bas, haut, bi, int(i)))
    pires = defaultdict(float)
    lieux = defaultdict(list)
    for k, L in grille.items():
        if len(L) < 2:
            continue
        for a in range(len(L)):
            b1, h1, n1, i1 = L[a]
            for b in range(a + 1, len(L)):
                b2, h2, n2, i2 = L[b]
                if n1 == n2:
                    m = res[n1]["m"]
                    d = abs(i1 - i2)
                    d = min(d, m - d)
                    if d < 60:
                        continue
                ov = min(h1, h2) - max(b1, b2)
                if ov > seuil:
                    cle = tuple(sorted((n1, n2)))
                    pires[cle] = max(pires[cle], ov)
                    lieux[cle].append((k[0] * g, k[1] * g, ov))
    if verbose:
        for bi, r in enumerate(res):
            print(B.BANDES[bi]["nom"], "sous le dessus du tapis (mm)", round(pire_tapis[bi] * 1000, 2))
        if not pires:
            print("aucun recouvrement entre bandes")
        for cle, v in pires.items():
            pts = np.array(lieux[cle])
            print("bandes", [B.BANDES[c]["nom"] for c in cle], "recouvrement max mm", round(v * 1000, 2), "cases", len(pts),
                  "vers x z", pts[pts[:, 2].argmax(), :2].round(3))
    return pires, pire_tapis


if __name__ == "__main__":
    res = B.calculer(verbose=False)
    verifier(res)
