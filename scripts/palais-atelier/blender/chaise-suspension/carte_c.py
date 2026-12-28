import sys, json, numpy as np
from PIL import Image, ImageDraw
B = "/tmp/atelier/agents/blender9/"
d = json.load(open(B + "r11/lumiere_couette.json"))
P = np.array(d["P"]); I = np.array(d["I"]); c = np.load(B + "r11/couette_c_soude.npy")
a, b, cc = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
fn = np.cross(b - a, cc - a)
def rendre(proj, keep_face, W, H, out):
    im = Image.new("L", (W, H), 0); dr = ImageDraw.Draw(im)
    # peintre : trier par profondeur
    dep = proj(P)[2]
    fd = dep[I].mean(1)
    for f in np.argsort(fd):
        if not keep_face[f]: continue
        pts = [tuple(proj(P[k:k+1])[0][:, 0].tolist() + []) for k in []]
        xs, ys, _ = proj(P[I[f]])
        g = int(np.clip(c[I[f]].mean() / 1.25 * 255, 0, 255))
        dr.polygon(list(zip(xs, ys)), fill=g)
    im.save(out)
# retombée vue de la chambre (-x) : écran (z, y)
s = 700
proj = lambda Q: (( Q[:, 2] - 1.38) * s, (0.66 - Q[:, 1]) * s, -Q[:, 0])
rendre(proj, fn[:, 0] < 0, int(1.66 * s), int(0.52 * s), B + "r11/carte_retombee.png")
# dessus vu d'en haut : écran (z, x)
proj2 = lambda Q: ((Q[:, 2] - 1.38) * 400, (Q[:, 0] - 1.55) * 400, Q[:, 1])
rendre(proj2, fn[:, 1] > 0, int(2.1 * 400), int(1.15 * 400), B + "r11/carte_dessus.png")
