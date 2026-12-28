"""Aperçu Cycles d'une couette simulée (npz) et, s'il existe, de l'oreiller : python3 voir17.py -- c17 vues"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from commun import *
import rendu
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
a = sys.argv[sys.argv.index("--") + 1:]
nom = a[0]; vues = a[1].split(","); ore = a[2] if len(a) > 2 else ""
rendu.VUES.update(vl=((0.227, 1.3, 0.655), (1.75, 0.5, 3.35), 62), vp=((1.77, 1.55, 0.88), (1.85, 0.5, 3.5), 62), dp=((0.24, 1.61, 4.1), (1.9, 0.5, 3.1), 70),
    lc=((0.95, 1.25, 2.9), (2.0, 0.5, 3.3), 75), pres=((1.3, 1.1, 2.6), (1.9, 0.55, 3.2), 55), ore=((1.2, 1.15, 3.3), (1.95, 0.72, 4.3), 45))
sc = reset(); obs = obstacles(plaid=False); rendu.preparer([])
for o in list(bpy.data.objects):
    if o.type == "LIGHT": bpy.data.objects.remove(o)
def lampe(nom, e, t, ty, pos, cible):
    l = bpy.data.lights.new(nom, "AREA"); l.energy = e; l.shape = "RECTANGLE"; l.size = t; l.size_y = ty; o = bpy.data.objects.new(nom, l); sc.collection.objects.link(o)
    o.location = B(*pos); rendu.viser(o, B(*cible))
lampe("fen", 60, 0.6, 1.5, (0.8, 1.55, 0.03), (1.0, 1.2, 2.0)); lampe("plaf", 12, 2.2, 4.0, (1.2, 2.47, 2.2), (1.2, 0, 2.2))
boite("armoire", (1.973, 2.434), (0, 2.36), (0.914, 2.40), collision=False)
def poser(nom, V, F, coul):
    me = bpy.data.meshes.new(nom); me.from_pydata([B(*p) for p in V], [], [list(map(int, f)) for f in F]); 
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(nom, me); sc.collection.objects.link(ob); me.materials.append(rendu.materiau(nom + "_m", rendu.srgb(coul), 0.95, 0.1)); return ob
if nom != "-":
    d = np.load(f"{OUT}/tmp/{nom}.npz"); H = d["H"]; ns, ms = H.shape[:2]
    idx = np.arange(ns * ms).reshape(ns, ms); F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    ob = poser("couette", H.reshape(-1, 3), F, "#30364a"); mo = ob.modifiers.new("s", "SUBSURF"); mo.levels = mo.render_levels = 1
if ore:
    q = np.load(f"{OUT}/tmp/{ore}.npz", allow_pickle=True); ob = poser("oreiller", q["X"], q["F"], "#2a2f42"); mo = ob.modifiers.new("s", "SUBSURF"); mo.levels = mo.render_levels = 1
bpy.context.scene.view_settings.view_transform = "Standard"; bpy.context.scene.view_settings.exposure = 0.6
bpy.context.scene.cycles.samples = 48
for v in vues: rendu.rendre(f"{OUT}/ap/{nom if nom != '-' else ore}_{v}.png", v, 960, 720)
