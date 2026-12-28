"""Occlusion ambiante des plis de la couette et de l'oreiller, cuite par Cycles dans une couleur de sommet.
Usage : python cuire_ao.py -- distance=0.12 samples=96
Sortie : ao/<nom>_ao.json (une valeur brute par sommet du glb d'origine, dans son ordre), par appariement des positions.
"""
import sys, json, math
import bpy
from mathutils import kdtree, Vector

args = dict(a.split("=") for a in sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else {}
DIST = float(args.get("distance", 0.12))
SAMPLES = int(args.get("samples", 96))
DEPOT = "/home/user/project-luno/public/documents/palais/modeles/"
AO = "/tmp/atelier/agents/blender9/ao/"
NOMS = ["couette", "oreiller"]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
objs = {}
for n in NOMS:
    avant = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=DEPOT + n + ".glb")
    nouveaux = [o for o in bpy.data.objects if o not in avant and o.type == "MESH"]
    assert len(nouveaux) == 1, nouveaux
    objs[n] = nouveaux[0]
    print(n, len(objs[n].data.vertices), "sommets")

sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SAMPLES
if sc.world is None:
    sc.world = bpy.data.worlds.new("monde")
sc.world.light_settings.distance = DIST
sc.render.bake.target = "VERTEX_COLORS"
sc.render.bake.margin = 0

RETOURNER = set(args.get("retourner", "oreiller").split(","))
import bmesh
for n, o in objs.items():
    me = o.data
    # normales recalculées depuis l'ordre des sommets (sans normales personnalisées) ; l'oreiller du dépôt a ses
    # faces à l'envers (normales vers l'intérieur, rendu en DoubleSide) : on les retourne pour la cuisson seulement
    if me.has_custom_normals:
        bpy.context.view_layer.objects.active = o
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    at = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
    me.color_attributes.active_color = at
    for x in bpy.data.objects:
        x.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    vals = [at.data[i].color[0] for i in range(len(me.vertices))]
    if n in RETOURNER:
        # oreiller : sac fermé dont les faces ne sont pas toutes tournées du même côté ; on cuit les deux côtés
        # et on garde le plus ouvert (l'intérieur du sac est toujours noir)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        at = me.color_attributes["ao"]
        me.color_attributes.active_color = at
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        at = me.color_attributes["ao"]
        vals = [max(a, at.data[i].color[0]) for i, a in enumerate(vals)]
    M = o.matrix_world
    kd = kdtree.KDTree(len(me.vertices))
    for i, v in enumerate(me.vertices):
        kd.insert(M @ v.co, i)
    kd.balance()
    src = json.load(open(AO + n + ".json"))[0]
    P = src["pos"]
    out, pire = [], 0.0
    for i in range(len(P) // 3):
        x, y, z = P[3 * i:3 * i + 3]
        co, j, d = kd.find(Vector((x, -z, y)))  # glTF (y en haut) -> Blender (z en haut)
        pire = max(pire, d)
        out.append(vals[j])
    json.dump(out, open(AO + n + "_ao.json", "w"))
    s = sorted(out)
    q = lambda p: round(s[int(p * (len(s) - 1))], 3)
    print(n, "appariement : écart maxi", round(pire * 1000, 3), "mm ; AO brute p1", q(0.01), "p5", q(0.05), "p25", q(0.25), "p50", q(0.5), "p95", q(0.95))
