"""Aperçus rapides (Workbench) d'un résultat de simulation du pull : face, côté, vue de la photo."""
import sys, os, math
import bpy, bmesh
import numpy as np
from mathutils import Vector


def B(x, y, z):
    return (x, -z, y)


VUES = {
    "face": ((1.05, 1.50, 1.10), (2.17, 1.48, 1.10), 44),
    "photo": ((1.0, 1.62, 0.70), (2.2, 1.42, 1.15), 44),
    "cote": ((1.75, 1.50, 2.0), (2.17, 1.48, 1.10), 44),
    "dessus": ((2.10, 2.60, 1.10), (2.16, 1.50, 1.10), 50),
}


def maillage(nom, V, F, couleur):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([B(*p) for p in V], [], [list(map(int, f)) for f in F])
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    mat = bpy.data.materials.new(nom)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*couleur, 1)
    bsdf.inputs["Roughness"].default_value = 0.8
    me.materials.append(mat)
    return o


def boite(nom, x, y, z, couleur):
    V = [(x[i], y[j], z[k]) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    return maillage(nom, V, F, couleur)


def rendre_npz(chemin, prefixe, vues=("face", "photo", "cote"), cle="X", decor=True, autres=None):
    d = np.load(chemin)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("monde")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (1, 1, 1, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.25
    ld = bpy.data.lights.new("fenetre", "AREA")
    ld.size = 1.2
    ld.energy = 30
    lo = bpy.data.objects.new("fenetre", ld)
    sc.collection.objects.link(lo)
    lo.location = B(0.9, 1.9, 0.6)
    dv = Vector(B(2.16, 1.5, 1.1)) - lo.location
    lo.rotation_euler = dv.to_track_quat("-Z", "Y").to_euler()
    zone = d["fzone"]
    cols = {0: (0.18, 0.18, 0.2), 1: (0.12, 0.12, 0.14), 2: (0.3, 0.22, 0.2), 3: (0.2, 0.22, 0.3), 4: (0.35, 0.35, 0.35)}
    X = d[cle]
    F = d["faces"]
    for z in np.unique(zone):
        maillage(f"z{z}", X, F[zone == z], cols[int(z)])
    if autres:
        for nom, (V, Fa, col) in autres.items():
            maillage(nom, V, Fa, col)
    if decor:
        boite("cloison", (2.06, 2.64), (0.76, 2.0), (0.75, 0.77), (0.85, 0.85, 0.83))
        boite("fond", (2.636, 2.64), (0.76, 2.0), (0.77, 1.48), (0.8, 0.8, 0.78))
        boite("creme", (2.19, 2.27), (1.0, 1.92), (0.99, 1.43), (0.9, 0.86, 0.78))
        boite("etagere", (2.06, 2.64), (0.76, 0.778), (0.77, 1.48), (0.85, 0.85, 0.83))
        boite("tringle", (2.08, 2.62), (1.92, 1.94), (1.125, 1.145), (0.7, 0.7, 0.72))
    cd = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    os.makedirs(os.path.dirname(prefixe), exist_ok=True)
    for v in vues:
        oeil, cible, fov = VUES[v]
        cd.sensor_fit = "VERTICAL"
        cd.angle = math.radians(fov)
        cd.clip_start = 0.01
        cam.location = B(*oeil)
        dvec = Vector(B(*cible)) - cam.location
        cam.rotation_euler = dvec.to_track_quat("-Z", "Y").to_euler()
        sc.render.resolution_x = 560
        sc.render.resolution_y = 640
        sc.render.filepath = f"{prefixe}_{v}.png"
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    rendre_npz(args[0], args[1], vues=tuple(args[2].split(",")) if len(args) > 2 else ("face", "photo", "cote"), cle=args[3] if len(args) > 3 else "X")
