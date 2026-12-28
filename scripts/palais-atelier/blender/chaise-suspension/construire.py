"""Construit un glb (Blender 5.3) depuis chaise.py ou suspension.py, avec normales exactes, puis des aperçus Cycles.
Arguments après -- : modele=chaise|suspension sortie=<nom> apercu=0|1 vues=a,b ech=1 samples=32"""
import sys, os, math, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector
from commun import B, reset, exporter

A = dict(modele="chaise", sortie="", apercu=1, vues="", ech=1.0, samples=32)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=", 1)
    A[k] = type(A[k])(v) if k in A else v
A["sortie"] = A["sortie"] or A["modele"]
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = importlib.import_module(A["modele"])

COULEURS = {
    "dessus": ("#f4f2ec", 0.32, 0.0), "dessous": ("#f1efe9", 0.33, 0.0), "bord": ("#f3f1eb", 0.31, 0.0),
    "pieds": ("#c8b394", 0.55, 0.0), "metal": ("#2a2b2e", 0.4, 0.8), "couture": ("#8f897c", 0.8, 0.0),
    "papier": ("#f3efe6", 0.9, 0.0), "fil": ("#e8e6e0", 0.4, 0.3), "douille": ("#eeede8", 0.5, 0.0), "cordon": ("#f1f0ec", 0.5, 0.0),
}
FUSION = getattr(M, "FUSION", ("dessus", "dessous", "bord"))
if A["modele"].startswith("chaise"): FUSION = ("dessus", "dessous", "bord")


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def materiau(nom):
    hexa, rough, metal = COULEURS[nom]
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*lin(hexa), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if nom in ("dessus", "dessous", "bord"):
        b.inputs["Coat Weight"].default_value = 0.3
        b.inputs["Coat Roughness"].default_value = 0.25
    if nom == "papier":
        try:
            b.inputs["Subsurface Weight"].default_value = 0.0
            b.inputs["Transmission Weight"].default_value = 0.0
        except KeyError:
            pass
    return m


def construire_objet(nom, parts):
    """parts : dict matériau -> (V, F, UV, N). Fusion des sommets confondus du groupe FUSION, normales par sommet."""
    noms = list(parts.keys())
    Vs, Ns, Fs, Us, Ms = [], [], [], [], []
    base = 0
    cles = {}
    for mi, nm in enumerate(noms):
        V, F, U, N = parts[nm]
        V = np.asarray(V, float)
        N = np.full_like(V, np.nan) if N is None else np.asarray(N, float)
        remap = np.arange(len(V)) + base
        if nm in FUSION:
            for i, p in enumerate(V):
                k = tuple(np.round(p * 2e6).astype(np.int64))
                if k in cles:
                    remap[i] = cles[k]
                else:
                    cles[k] = remap[i]
        # renumérotation compacte faite plus bas
        Vs.append(V)
        Ns.append(N)
        for f, u in zip(F, U):
            Fs.append([int(remap[i]) for i in f])
            Us.append(u)
            Ms.append(mi)
        base += len(V)
    V = np.concatenate(Vs)
    N = np.concatenate(Ns)
    utilises = sorted({i for f in Fs for i in f})
    nouv = {o: n for n, o in enumerate(utilises)}
    V = V[utilises]
    N = N[utilises]
    Fs = [[nouv[i] for i in f] for f in Fs]
    # faces dégénérées (sommets répétés après fusion)
    F2, U2, M2 = [], [], []
    for f, u, m in zip(Fs, Us, Ms):
        g, gu = [], []
        for i, uu in zip(f, u):
            if not g or (i != g[-1]):
                g.append(i)
                gu.append(uu)
        if len(g) > 1 and g[0] == g[-1]:
            g.pop()
            gu.pop()
        if len(set(g)) >= 3:
            F2.append(g)
            U2.append(gu)
            M2.append(m)
    # normales lisses calculées (pondérées par l'aire) pour les parties livrées sans normales
    manque = np.isnan(N[:, 0])
    if manque.any():
        acc = np.zeros_like(V)
        for f in F2:
            p = V[f]
            n = np.zeros(3)
            for i in range(1, len(f) - 1):
                n += np.cross(p[i] - p[0], p[i + 1] - p[0])
            for i in f:
                if manque[i]:
                    acc[i] += n
        N[manque] = acc[manque] / np.maximum(np.linalg.norm(acc[manque], axis=1, keepdims=True), 1e-12)
    me = bpy.data.meshes.new(nom)
    me.from_pydata([B(*p) for p in V], [], F2)
    uv = me.uv_layers.new(name="UVMap")
    for p, fu, mi in zip(me.polygons, U2, M2):
        for li, c in zip(p.loop_indices, fu):
            uv.data[li].uv = (c[0], 1.0 - c[1])  # le glTF retourne v : on garde v du modèle dans le fichier
        p.material_index = mi
        p.use_smooth = True
    for nm in noms:
        me.materials.append(materiau(nm))
    Nb = [Vector(B(*n)).normalized() for n in N]
    me.normals_split_custom_set_from_vertices(Nb)
    me.validate(clean_customdata=False)
    ob = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


sc = reset()
parts = M.construire()
ob = construire_objet(A["modele"], parts)
tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
print("triangles", tris, {nm: sum(len(f) - 2 for f in parts[nm][1]) for nm in parts})
os.makedirs(f"{OUT}/out", exist_ok=True)
exporter([ob], f"{OUT}/out/{A['sortie']}_brut.glb")

if A["apercu"]:
    import apercu
    apercu.rendre(sc, A, OUT, M)
print("fini")
