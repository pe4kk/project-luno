"""Relief des plis (npz, sommets Blender) -> un par sommet du glb (même ordre que tmp/<nom>.json), d'après la position."""
import sys, json, numpy as np
ICI = "/tmp/atelier/t16/agents/lit/tmp/"
nom = sys.argv[1]
z = np.load(ICI + (sys.argv[2] if len(sys.argv) > 2 else "couette15") + "_champ.npz")
d = json.load(open(ICI + nom + ".json"))[0]
P = np.array(d["pos"]).reshape(-1, 3)
cle = lambda Q: [tuple(r) for r in np.round(Q / 2e-5).astype(np.int64)]
table = dict(zip(cle(z["pos"]), z["champ"]))
ch = np.array([table.get(k, np.nan) for k in cle(P)])
print("sommets", len(P), "sans correspondance", int(np.isnan(ch).sum()), "champ min %.4f max %.4f" % (np.nanmin(ch), np.nanmax(ch)))
np.save(ICI + "champ_" + nom + ".npy", np.nan_to_num(ch))
