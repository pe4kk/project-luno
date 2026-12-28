"""Aperçus Cycles : pièce simplifiée (sol, murs blancs, fenêtre en lumière de surface), vues proches des photos."""
import math
import bpy
from mathutils import Vector
from commun import B

VUES = {
    # nom : (oeil, cible, angle vertical en degrés, l, h)
    "dos": ((1.33, 1.40, 2.20), (1.18, 0.60, 0.95), 26, 640, 640),
    "porte": ((0.62, 1.58, 3.07), (1.20, 0.58, 0.95), 22, 640, 640),
    "cote": ((2.45, 0.62, 0.95), (1.20, 0.50, 0.95), 34, 640, 640),
    "c1": ((1.36, 1.30, 1.95), (1.18, 0.62, 0.95), 32, 640, 640),
    "face": ((1.32, 1.05, 0.12), (1.20, 0.55, 0.95), 50, 640, 640),
    "tq": ((0.45, 1.05, 1.85), (1.20, 0.50, 0.95), 34, 640, 640),
    "dessous": ((1.75, 0.14, 1.55), (1.20, 0.40, 0.93), 42, 640, 640),
    "dessus": ((1.20, 2.20, 0.95), (1.20, 0.45, 0.94), 28, 640, 640),
    "ph30": ((0.20, 1.55, 2.68), (1.20, 0.64, 0.95), 21, 640, 600),
    "ph20": ((0.52, 1.55, 2.83), (1.20, 0.64, 0.95), 21, 640, 600),
    "ph40": ((-0.09, 1.55, 2.48), (1.20, 0.64, 0.95), 21, 640, 600),
    # suspension
    "s_objet": ((1.30, 1.45, 2.90), (1.325, 2.02, 1.75), 26, 640, 640),
    "s_porte": ((0.62, 1.58, 3.07), (1.325, 2.07, 1.75), 20, 640, 640),
    "s_lit": ((2.30, 1.08, 3.20), (1.325, 2.07, 1.75), 18, 640, 640),
    "s_cote": ((1.325, 2.07, 0.35), (1.325, 2.07, 1.75), 26, 640, 640),
    "s_dessous": ((1.10, 0.90, 2.10), (1.325, 2.10, 1.75), 24, 640, 640),
    "s_proche": ((1.0, 1.75, 2.35), (1.325, 2.05, 1.75), 30, 640, 640),
}


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def mat(nom, hexa, rough=0.8):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(hexa), 1)
    b.inputs["Roughness"].default_value = rough
    return m


def plan(nom, coins, m):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([B(*c) for c in coins], [], [[0, 1, 2, 3]])
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def rendre(sc, A, OUT, M):
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = A["samples"]
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("monde")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.8, 0.82, 0.86, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.15
    L, Pp, H = 2.65, 3.45, 2.6
    blanc = mat("mur", "#e9e7e2", 0.9)
    plan("sol", [(0, 0, 0), (L, 0, 0), (L, 0, Pp), (0, 0, Pp)], mat("parquet", "#8a5d36", 0.6))
    plan("plafond", [(0, H, 0), (0, H, Pp), (L, H, Pp), (L, H, 0)], blanc)
    plan("mur_f", [(0, 0, 0), (0, H, 0), (L, H, 0), (L, 0, 0)], mat("rideau", "#1b1f2c", 0.9))
    plan("mur_g", [(0, 0, 0), (0, 0, Pp), (0, H, Pp), (0, H, 0)], blanc)
    plan("mur_d", [(L, 0, 0), (L, H, 0), (L, H, Pp), (L, 0, Pp)], blanc)
    ld = bpy.data.lights.new("fenetre", "AREA")
    ld.shape = "RECTANGLE"
    ld.size = 0.9
    ld.size_y = 1.5
    ld.energy = 260
    ld.color = (0.95, 0.97, 1.0)
    lo = bpy.data.objects.new("fenetre", ld)
    sc.collection.objects.link(lo)
    lo.location = B(0.75, 1.45, 0.05)
    d = Vector(B(0.75, 1.45, 2.0)) - lo.location
    lo.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    l2 = bpy.data.lights.new("piece", "AREA")
    l2.size = 2.0
    l2.energy = 60
    o2 = bpy.data.objects.new("piece", l2)
    sc.collection.objects.link(o2)
    o2.location = B(1.6, 2.5, 2.6)
    d = Vector(B(1.2, 0.5, 1.2)) - o2.location
    o2.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cd = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    for v in [x for x in A["vues"].split(",") if x]:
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
