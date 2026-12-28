"""Aperçus Cycles CPU basse définition, angles proches des photos de l'élève."""
import bpy, math
from mathutils import Vector
from commun import B

VUES = {
    # nom : (oeil, cible, fov horizontal en degrés) en coordonnées de chambre
    "cote": ((1.0, 1.25, 2.05), (2.35, 0.52, 2.95), 66),
    "c3": ((1.55, 1.45, 1.05), (2.05, 0.55, 3.3), 66),
    "pied": ((1.62, 1.5, 0.95), (2.05, 0.3, 2.1), 70),
    "oreiller": ((1.45, 1.05, 2.45), (2.3, 0.72, 3.32), 55),
    "dessus": ((2.15, 3.0, 2.45), (2.15, 0.5, 2.45), 52),
    "chambre": ((1.4, 1.2, 2.4), (2.1, 0.25, 2.6), 72),
    "yeux_lit": ((0.8, 1.55, 1.3), (2.2, 0.55, 2.8), 90),
    "objet_lit": ((0.62, 1.3, 2.45), (2.15, 0.45, 2.45), 80),
    "objet_oreiller": ((1.5, 1.18, 2.45), (2.2, 0.62, 3.25), 75),
    "proche_rabat": ((1.75, 0.95, 2.35), (2.2, 0.6, 3.0), 60),
    "oreiller_proche": ((1.62, 0.98, 2.72), (2.17, 0.62, 3.22), 62),
    "oreiller_haut": ((2.05, 1.35, 2.45), (2.17, 0.6, 3.2), 60),
    "mur_couette": ((1.85, 1.25, 1.75), (2.55, 0.55, 2.6), 62),
    "rase_cote": ((1.2, 0.75, 2.0), (2.0, 0.45, 2.6), 70),
}

def materiau(nom, couleur, rough=0.9, sheen=0.4):
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*couleur, 1)
    bsdf.inputs["Roughness"].default_value = rough
    try:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    except KeyError:
        pass
    return m

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

def preparer(objets_tissu):
    """objets_tissu : liste (objet, {index_materiau: hex}) ou (objet, hex)."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 40
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.exposure = 0.0
    blanc = materiau("blanc", srgb("#eeeeea"), 0.4, 0)
    drap = materiau("drap", srgb("#f2f1ec"), 0.9, 0.2)
    sol = materiau("parquet", srgb("#9a6a3e"), 0.6, 0)
    plaid = materiau("plaid_m", srgb("#3b3c42"), 0.95, 0.4)
    for ob in list(sc.objects):
        if ob.type != "MESH":
            continue
        n = ob.name
        if n in ("sol",):
            ob.data.materials.clear(); ob.data.materials.append(sol)
        elif n in ("matelas",):
            ob.data.materials.clear(); ob.data.materials.append(drap)
        elif n == "plaid":
            ob.data.materials.clear(); ob.data.materials.append(plaid)
        elif n.startswith("mur") or n in ("tete", "pied", "longeron", "tiroirs", "sommier"):
            ob.data.materials.clear(); ob.data.materials.append(blanc)
    # Lumière : ciel couvert venant de la fenêtre (z = 0), plus une ambiance
    w = bpy.data.worlds.new("monde")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.8, 0.82, 0.85, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.25
    ld = bpy.data.lights.new("fenetre", "AREA")
    ld.energy = 250
    ld.size = 1.6
    ld.color = (0.95, 0.97, 1.0)
    lo = bpy.data.objects.new("fenetre", ld)
    sc.collection.objects.link(lo)
    lo.location = B(1.2, 1.6, 0.3)
    viser(lo, B(2.2, 0.5, 2.6))
    l2 = bpy.data.lights.new("plafond", "AREA")
    l2.energy = 40
    l2.size = 1.5
    o2 = bpy.data.objects.new("plafond", l2)
    sc.collection.objects.link(o2)
    o2.location = B(1.3, 2.5, 1.8)
    viser(o2, B(1.3, 0, 1.8))

def viser(ob, cible, haut=None):
    d = Vector(cible) - ob.location
    if haut is None:
        ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return
    from mathutils import Matrix
    f = d.normalized()
    r = f.cross(Vector(haut)).normalized()
    u = r.cross(f)
    M = Matrix((r, u, -f)).transposed()
    ob.rotation_euler = M.to_euler()

def rendre(chemin, vue, l=640, h=480):
    sc = bpy.context.scene
    oeil, cible, fov = VUES[vue]
    cam = bpy.data.objects.get("cam")
    if cam is None:
        cd = bpy.data.cameras.new("cam")
        cam = bpy.data.objects.new("cam", cd)
        sc.collection.objects.link(cam)
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.angle = math.radians(fov)
    cam.data.clip_start = 0.02
    cam.location = B(*oeil)
    viser(cam, B(*cible), B(1, 0, 0) if vue == "dessus" else None)
    sc.camera = cam
    sc.render.resolution_x = l
    sc.render.resolution_y = h
    sc.render.filepath = chemin
    bpy.ops.render.render(write_still=True)
