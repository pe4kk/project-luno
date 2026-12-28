"""Tour 15 (copie de cuire_lumiere.py du tour 11, lit la couette refaite : tmp/c15.json). Tour 11 : lumière d'un ciel couvert venue de la fenêtre (mur z = 0) et renvoyée par la pièce (plafond, murs), cuite
par Cycles (passe diffuse, direct + indirect, sans la couleur) aux sommets de la couette (avec ses nouveaux plis), de
l'oreiller, et occlusion du papier de la suspension.
Usage : python cuire_lumiere.py -- quoi=couette,oreiller samples=384
Sorties : r11/lumiere_<nom>.json (une valeur par sommet soudé)."""
import sys, json, math
import bpy, bmesh
import numpy as np

args = dict(a.split("=") for a in sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else {}
QUOI = args.get("quoi", "couette,oreiller").split(",")
SAMPLES = int(args.get("samples", 384))
REP = args.get("rep", "r15")
B = "/tmp/atelier/agents/blender9/"
ICI = "/tmp/atelier/t16/agents/lit/"

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = False
sc.cycles.sample_clamp_indirect = 0.0
sc.cycles.max_bounces = 6
sc.cycles.diffuse_bounces = 4
sc.cycles.glossy_bounces = 0
sc.cycles.transmission_bounces = 0
sc.world = bpy.data.worlds.new("monde")
sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.0
sc.render.bake.target = "VERTEX_COLORS"
sc.render.bake.margin = 0

def diffus(nom, rgb):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    d = nt.nodes.new("ShaderNodeBsdfDiffuse")
    d.inputs[0].default_value = (*rgb, 1)
    nt.links.new(d.outputs[0], o.inputs[0])
    return m

def emissif(nom, force):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value = (0.92, 0.95, 1.0, 1)
    e.inputs[1].default_value = force
    nt.links.new(e.outputs[0], o.inputs[0])
    return m

def V(x, y, z):  # pièce (y en haut) -> Blender (z en haut)
    return (x, -z, y)

def boite(nom, x0, x1, y0, y1, z0, z1, mat):
    me = bpy.data.meshes.new(nom)
    vs = [V(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me.from_pydata(vs, [], fs)
    me.materials.append(mat)
    ob = bpy.data.objects.new(nom, me)
    sc.collection.objects.link(ob)
    return ob

def plan_z(nom, x0, x1, y0, y1, z, mat):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], [], [(0, 1, 2, 3)])
    me.materials.append(mat)
    ob = bpy.data.objects.new(nom, me)
    sc.collection.objects.link(ob)
    return ob

# ——— pièce : murs blancs, parquet, plafond ; fenêtre ouverte (x 0,42–0,95) et lueur derrière les rideaux ———
mur = diffus("mur", (0.72, 0.71, 0.69))
boite("piece", 0, 2.65, 0, 2.6, 0, 3.45, mur)
boite("parquet", 0, 2.65, -0.01, 0.0, 0, 3.45, diffus("parquet", (0.30, 0.20, 0.12)))
plan_z("fenetre", 0.42, 0.95, 0.80, 2.32, 0.004, emissif("ciel", 6.0))
plan_z("rideaux", 0.95, 2.00, 0.80, 2.32, 0.004, emissif("rideaux", 0.35))
blanc = diffus("laque", (0.80, 0.80, 0.78))
# lit : cadre + matelas (dessus à 0,56), tête de lit haute contre le mur de la porte, pied à hauteur du matelas
boite("lit", 1.69, 2.65, 0.0, 0.555, 1.56, 3.44, blanc)
boite("tete", 1.69, 2.65, 0.0, 0.72, 3.405, 3.44, blanc)
# armoire (côté fenêtre, contre le mur x = 2,65) et bureau : ils cachent une part du jour
boite("armoire", 2.03, 2.65, 0.0, 2.36, 0.0, 0.58, blanc)
boite("bureau", 0.30, 1.95, 0.72, 0.75, 0.0, 0.80, diffus("bois", (0.45, 0.30, 0.18)))

def maillage(nom, P, I, mat):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([V(*p) for p in P], [], [tuple(int(k) for k in t) for t in I])
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(nom, me)
    sc.collection.objects.link(ob)
    return ob

def souder(P, I):
    cle = np.round(np.asarray(P) / 1e-4).astype(np.int64)
    _, premier, inv = np.unique(cle, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    J = inv[np.asarray(I)]
    ok = (J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])
    return np.asarray(P)[premier], J[ok], inv

marine = diffus("marine", (0.020, 0.022, 0.034))
cou_src = json.load(open(ICI + "tmp/" + args.get("entree", "c15") + ".json"))[0]
Pc = np.array(cou_src["pos"]).reshape(-1, 3)
Ic = np.array(cou_src["idx"]).reshape(-1, 3)
Pcs, Ics, inv_c = souder(Pc, Ic)
couette = maillage("couette", Pcs, Ics, marine)
ore_src = json.load(open(B + "ao/oreiller.json"))[0]
Po = np.array(ore_src["pos"]).reshape(-1, 3)
Io = np.array(ore_src["idx"]).reshape(-1, 3)
Pos, Ios, inv_o = souder(Po, Io)
oreiller = maillage("oreiller", Pos, Ios, marine)
print("couette", len(Pcs), "sommets soudés ; oreiller", len(Pos))

def cuire(ob, deux_cotes=False):
    me = ob.data
    at = me.color_attributes.new("L", "FLOAT_COLOR", "POINT")
    me.color_attributes.active_color = at
    for x in bpy.data.objects:
        x.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS")
    at = me.color_attributes["L"]
    a = np.array([sum(at.data[i].color[:3]) / 3 for i in range(len(me.vertices))])
    if deux_cotes:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        at = me.color_attributes["L"]
        me.color_attributes.active_color = at
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS")
        at = me.color_attributes["L"]
        b = np.array([sum(at.data[i].color[:3]) / 3 for i in range(len(me.vertices))])
        print("  deux côtés : gardé le côté retourné pour", int((b > a).sum()), "sommets sur", len(a))
        a = np.maximum(a, b)
    return a

import time
for nom, ob, inv, deux in (("couette", couette, inv_c, False), ("oreiller", oreiller, inv_o, True)):
    if nom not in QUOI:
        continue
    t = time.time()
    L = cuire(ob, deux)
    q = np.percentile(L, [1, 5, 25, 50, 75, 95, 99])
    print(nom, "cuit en %.0f s ; L centiles 1,5,25,50,75,95,99 :" % (time.time() - t), np.round(q, 4))
    json.dump({"L": L.tolist(), "inv": inv.tolist(), "P": np.asarray(ob.data.vertices.values() and Pcs if nom == "couette" else Pos).tolist(),
               "I": (Ics if nom == "couette" else Ios).tolist()}, open(ICI + "tmp/lumiere_" + nom + "_" + args.get("entree", "c15") + ".json", "w"))
