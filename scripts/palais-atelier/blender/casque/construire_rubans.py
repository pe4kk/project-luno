"""Construit elastiques.glb (Blender) à partir de bandes.py, et fait des aperçus Cycles.
Arguments après -- : sortie=<nom> apercu=0|1 vues=a,b graine=<n>"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from commun import B, CH, reset, objet_final, couleur_materiau, exporter, triangles, boite
import rubans as BD

A = dict(sortie="rubans1", apercu=1, vues="cadre,proche,dessus,vp", graine=7, ech=1)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=")
    A[k] = type(A[k])(v)
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

res = BD.calculer(graine=A["graine"])
BD.verifier_emprise(res)
sc = reset()
morceaux, mats = [], []
for bi, (r, b) in enumerate(zip(res, BD.BANDES)):
    V, F, UV, ng = BD.maillage(r)
    Vb = np.array([B(*v) for v in V])
    morceaux.append((Vb, F, UV, bi))
    mats.append(b["nom"])
    print(b["nom"], "points gardés", ng, "triangles", 2 * len(F))
for b in BD.BANDES:
    couleur_materiau(b["nom"], b["col"], 0.42)
ob = objet_final("elastiques", morceaux, mats)
bm = bmesh.new()
bm.from_mesh(ob.data)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(ob.data)
bm.free()
print("triangles élastiques", triangles(ob))
C_ = np.array([CH(v.co) for v in ob.data.vertices])
print("boîte élastiques", C_.min(0).round(3), C_.max(0).round(3))
os.makedirs(f"{OUT}/out", exist_ok=True)
exporter([ob], f"{OUT}/out/{A['sortie']}_brut.glb")

if A["apercu"]:
    import rendu
    S = json.load(open("/tmp/atelier/agents/blender7/tmp/scene.json"))

    def maillage(nom, pos, idx):
        Pp = np.array(pos).reshape(-1, 3)
        Fm = [idx[i:i + 3] for i in range(0, len(idx), 3)] if idx else [[i, i + 1, i + 2] for i in range(0, len(Pp), 3)]
        me = bpy.data.meshes.new(nom)
        me.from_pydata([B(*p) for p in Pp], [], Fm)
        o = bpy.data.objects.new(nom, me)
        sc.collection.objects.link(o)
        for p in me.polygons:
            p.use_smooth = True
        return o

    for mm in S["objets"]["elastiques"]:
        if mm["mat"][0].split("|")[1] == "46474b":
            maillage("tapis", mm["pos"], mm["idx"])
    for k, mm in enumerate(S["objets"]["halteres"]):
        if "disk" in mm["mat"][0] or "handle" in mm["mat"][0]:
            maillage(f"haltere_{k}", mm["pos"], mm["idx"])
    for k, mm in enumerate(S["objets"]["bibliotheque"]):
        maillage(f"biblio_{k}", mm["pos"], mm["idx"])
    bpy.ops.import_scene.gltf(filepath="/home/user/project-luno/public/documents/palais/modeles/sac-elastiques.glb")
    rendu.preparer([])
    for o in list(sc.objects):
        if o.type != "MESH" or o == ob:
            continue
        if o.name.startswith("sac"):
            o.data.materials.clear()
            o.data.materials.append(rendu.materiau("sac_r", rendu.srgb("#3a3634"), 0.8, 0.4))
            continue
        col = {"tapis": "#5a5b60"}.get(o.name, "#26272a" if o.name.startswith("haltere") else "#eeeeea")
        o.data.materials.clear()
        o.data.materials.append(rendu.materiau("m_" + o.name, rendu.srgb(col), 0.85, 0.0))
    for i, b in enumerate(BD.BANDES):
        m = rendu.materiau("r_" + b["nom"], rendu.srgb(b["col"]), 0.4, 0.0)
        bs = m.node_tree.nodes.get("Principled BSDF")
        try:
            bs.inputs["Coat Weight"].default_value = 0.35
            bs.inputs["Coat Roughness"].default_value = 0.35
        except KeyError:
            pass
        ob.data.materials[i] = m
    boite("sol", (-0.5, 1.6), (-0.3, 0.0), (1.8, 3.45), collision=False)
    boite("mur", (-0.3, 0.0), (-0.3, 1.2), (1.8, 3.45), collision=False)
    for o in sc.objects:
        if o.name in ("sol", "mur"):
            o.data.materials.append(rendu.materiau("m_" + o.name, rendu.srgb("#8a5a32" if o.name == "sol" else "#e8e6e1"), 0.7, 0.0))
    rendu.VUES["vp"] = ((1.9, 1.5, 1.2), (0.25, 0.06, 2.60), 19)
    rendu.VUES["cadre"] = ((1.30, 0.95, 2.45), (0.30, 0.05, 2.62), 40)
    rendu.VUES["proche"] = ((0.80, 0.42, 2.40), (0.38, 0.03, 2.60), 40)
    rendu.VUES["dessus"] = ((0.38, 0.95, 2.585), (0.375, 0.0, 2.58), 30)
    rendu.VUES["bas"] = ((0.75, 0.16, 2.75), (0.38, 0.03, 2.58), 44)
    for r, b in zip(res, BD.BANDES):
        ox, oy, oz = r["oeil"]
        print("oeil", b["nom"], round(ox, 3), round(oz, 3))
        rendu.VUES["oeil_" + b["nom"]] = ((ox + 0.16, 0.16, oz + 0.05), (ox, oy, oz), 32)
        x0, y0, z0 = float(r["X"][0]), float(r["Y"][0]), float(r["Z"][0])
        rendu.VUES["x_" + b["nom"]] = ((x0 + 0.07, y0 + 0.07, z0 + 0.03), (x0, y0, z0), 30)
    for v in A["vues"].split(","):
        rendu.rendre(f"{OUT}/apercus/{A['sortie']}_{v}.png", v, 800 * A["ech"], 560 * A["ech"])
print("fini")
