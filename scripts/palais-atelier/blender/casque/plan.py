"""Vue de dessus rapide (PIL) : tapis, sac, coin de la bibliothèque et les bandes (couleur, hauteur en clair/sombre)."""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rubans as B

ECH = 2400  # px par mètre
X0, Z0 = 0.18, 2.33
def px(x, z):
    return ((x - X0) * ECH, (z - Z0) * ECH)

def dessiner(res, chemin):
    im = Image.new("RGB", (int(0.40 * ECH), int(0.52 * ECH)), (150, 110, 70))
    d = ImageDraw.Draw(im)
    # tapis
    coins = [B.monde(sx * B.TC["hx"], sz * B.TC["hz"]) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    d.polygon([px(*c) for c in coins], fill=(60, 60, 64))
    # sac
    sac = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../tmp/sac_pts.npy"))
    for p in sac[::7]:
        x, z = px(p[0], p[2]); d.point((x, z), fill=(20, 20, 20))
    # coin de la bibliothèque
    d.rectangle([px(0.18, 2.33), px(0.306, 2.468)], fill=(235, 235, 230))
    for r, b in zip(res, B.BANDES):
        h = b["col"].lstrip("#")
        col = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)])
        m = r["m"]
        for i in range(m):
            j = (i + 1) % m
            k = 0.55 + 0.45 * np.clip((r["Y"][i] - 0.02) / 0.03, 0, 1)
            c = tuple(int(v) for v in np.clip(col * k, 0, 255))
            ci = math.cos(r["th"][i])
            q = []
            for (ii, e) in ((i, -1), (j, -1), (j, 1), (i, 1)):
                q.append(px(r["X"][ii] + e * r["w"] / 2 * ci * r["Lx"][ii], r["Z"][ii] + e * r["w"] / 2 * ci * r["Lz"][ii]))
            d.polygon(q, fill=c)
    im.save(chemin)

if __name__ == "__main__":
    res = B.calculer(verbose=True)
    B.verifier_emprise(res)
    dessiner(res, sys.argv[1] if len(sys.argv) > 1 else "/tmp/atelier/agents/blender7/apercus/plan.png")
