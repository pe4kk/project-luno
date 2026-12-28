"""Construit casque.glb (Blender) depuis casque.py et fait des aperçus Cycles.
Arguments après -- : sortie=<nom> apercu=0|1 vues=objet,photo,... ech=1"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from mathutils import Vector
from commun import B, CH, reset, exporter, triangles
import casque as CQ

A = dict(sortie="casque8", apercu=1, vues="objet,photo,face,dessus", ech=1.0, samples=48)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=")
    if k in CQ.PARAMS:
        CQ.PARAMS[k] = math.radians(float(v)) if k in ("phi", "tau") else float(v)
    else:
        A[k] = type(A[k])(v)
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

COULEURS = {  # couleurs plausibles dans le glb (le site pose ses propres matières)
    "coque": ("#232326", 0.62, 0.0),
    "coussin": ("#3b3b40", 0.95, 0.0),
    "arceau": ("#1e1e21", 0.66, 0.0),
    "metal": ("#8e9094", 0.34, 0.9),
    "mousse": ("#1a1a1c", 1.0, 0.0),
}


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def materiau(nom, hexa, rough, metal, sheen=0.0):
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*lin(hexa), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if sheen:
        try:
            b.inputs["Sheen Weight"].default_value = sheen
        except KeyError:
            pass
    return m


def objet(nom, parts):
    V, F, U = [], [], []
    base = 0
    for v, f, u in parts:
        V.extend([B(*x) for x in v])
        F.extend([[i + base for i in ff] for ff in f])
        U.extend(u)
        base += len(v)
    me = bpy.data.meshes.new(nom)
    me.from_pydata(V, [], F)
    uv = me.uv_layers.new(name="UVMap")
    for p, fu in zip(me.polygons, U):
        for li, c in zip(p.loop_indices, fu):
            uv.data[li].uv = c
        p.use_smooth = True
    ob = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(ob)
    # pôles et doublons exacts (bonnette), faces dégénérées
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    if nom == "coque":
        # Tour 16 : arêtes vives du biseau de la plaque (angle entre faces de plus de 25°), normales séparées
        bm = bmesh.new()
        bm.from_mesh(me)
        vives = 0
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(25):
                e.smooth = False
                vives += 1
        bm.to_mesh(me)
        bm.free()
        print("coque : arêtes vives", vives)
    return ob


sc = reset()
out = CQ.construire()
obs = []
for nom, lst in out.items():
    ob = objet(nom, lst)
    h, r, m = COULEURS[nom]
    ob.data.materials.append(materiau(nom, h, r, m))
    obs.append(ob)
    print(nom, "triangles", triangles(ob))
print("total", sum(triangles(o) for o in obs))
os.makedirs(f"{OUT}/out", exist_ok=True)
exporter(obs, f"{OUT}/out/{A['sortie']}_brut.glb")

if A["apercu"]:
    S = json.load(open(f"{OUT}/tmp/scene.json"))

    def maillage(nom, pos, idx, col):
        Pp = np.array(pos).reshape(-1, 3)
        Fm = [idx[i:i + 3] for i in range(0, len(idx), 3)] if idx else [[i, i + 1, i + 2] for i in range(0, len(Pp), 3)]
        me = bpy.data.meshes.new(nom)
        me.from_pydata([B(*p) for p in Pp], [], Fm)
        o = bpy.data.objects.new(nom, me)
        sc.collection.objects.link(o)
        for p in me.polygons:
            p.use_smooth = True
        o.data.materials.append(materiau("m_" + nom, col, 0.6, 0.0))
        return o

    for k in ["bureau", "trousse", "clavier", "ecran", "manette", "classeurs", "casque"]:
        for i, mm in enumerate(S["objets"][k]):
            _, col, typ, tr = mm["mat"][0].split("|")
            if tr == "t" or typ == "MeshBasicMaterial":
                continue
            if k == "casque" and col not in ("f6f6f3", "bdbdb8"):
                continue
            if k == "bureau":
                P = np.array(mm["pos"]).reshape(-1, 3)
                if P[:, 1].max() < 0.70:
                    continue
                col = {"a8917a": "a0703f", "ffffff": "a0703f"}.get(col, col)
            if col == "ffffff":
                col = "dddddd"
            maillage(f"{k}_{i}", mm["pos"], mm["idx"], "#" + col)
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = A["samples"]
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("monde")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.85, 0.87, 0.9, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35
    ld = bpy.data.lights.new("fenetre", "AREA")
    ld.energy = 120
    ld.size = 1.2
    lo = bpy.data.objects.new("fenetre", ld)
    sc.collection.objects.link(lo)
    lo.location = B(0.9, 1.5, -0.3)
    d = Vector(B(0.93, 0.8, 0.45)) - lo.location
    lo.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    l2 = bpy.data.lights.new("piece", "AREA")
    l2.energy = 40
    l2.size = 2.0
    o2 = bpy.data.objects.new("piece", l2)
    sc.collection.objects.link(o2)
    o2.location = B(1.3, 2.4, 1.6)
    d = Vector(B(0.93, 0.8, 0.45)) - o2.location
    o2.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

    VUES = {
        # nom : (oeil, cible, angle vertical en degrés, l, h)
        "objet": ((1.0882, 1.0917, 0.9645), (1.0882 - 0.2711, 1.0917 - 0.4104, 0.9645 - 0.8707), 50, 1000, 496),
        "photo": ((1.2, 1.6, 1.25), (0.93, 0.83, 0.43), 13, 800, 600),
        "face": ((0.70, 0.86, 0.95), (0.925, 0.84, 0.43), 22, 700, 600),
        "dessus": ((0.93, 1.45, 0.44), (0.93, 0.75, 0.44), 20, 700, 600),
        "cote": ((1.45, 0.95, 0.30), (0.93, 0.84, 0.43), 20, 700, 600),
        "arriere": ((0.95, 1.05, -0.05), (0.93, 0.84, 0.43), 25, 700, 600),
        "proche": ((1.05, 0.98, 0.70), (0.93, 0.84, 0.43), 30, 900, 600),
    }
    cd = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    for v in A["vues"].split(","):
        oeil, cible, fov, l, h = VUES[v]
        cd.sensor_fit = "VERTICAL"
        cd.angle = math.radians(fov)
        cd.clip_start = 0.01
        cam.location = B(*oeil)
        d = Vector(B(*cible)) - cam.location
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        sc.render.resolution_x = int(l * A["ech"])
        sc.render.resolution_y = int(h * A["ech"])
        sc.render.filepath = f"{OUT}/apercus/{A['sortie']}_{v}.png"
        bpy.ops.render.render(write_still=True)
print("fini")
