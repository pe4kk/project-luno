"""Aperçu rapide du sac dans Blender (Cycles) : la couleur de sommet multiplie l'albédo ; jour de la fenêtre
(z = 0, derrière le sac), lumière douce de la pièce ; trois vues (celle du juge, à hauteur, de côté)."""
import math
import bpy
from mathutils import Vector


def B(x, y, z):
    return Vector((x, -z, y))


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def rendre(base, vues=("juge", "face", "cote")):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 64
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.exposure = 0.6
    sc.render.resolution_x, sc.render.resolution_y = 640, 480
    sc.world = bpy.data.worlds.new("ciel")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.85, 0.85, 0.85, 1)
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    for m in bpy.data.materials:
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        if m.name in ("toile", "bretelle", "sangle"):
            col = srgb("#1c1d21") if m.name != "sangle" else srgb("#101114")
            b.inputs["Roughness"].default_value = 0.85
            b.inputs["Sheen Weight"].default_value = 0.3
            b.inputs["Sheen Roughness"].default_value = 0.55
            att = nt.nodes.new("ShaderNodeVertexColor")
            att.layer_name = "ao"
            mul = nt.nodes.new("ShaderNodeMix")
            mul.data_type = "RGBA"
            mul.blend_type = "MULTIPLY"
            mul.inputs["Factor"].default_value = 1.0
            mul.inputs[6].default_value = (*col, 1)
            nt.links.new(att.outputs["Color"], mul.inputs[7])
            nt.links.new(mul.outputs[2], b.inputs["Base Color"])
    # parquet
    me = bpy.data.meshes.new("sol")
    pts = [B(-0.2, 0, -0.1), B(1.4, 0, -0.1), B(1.4, 0, 1.8), B(-0.2, 0, 1.8)]
    me.from_pydata([tuple(p) for p in pts], [], [[0, 1, 2, 3]])
    mb = bpy.data.materials.new("bois")
    mb.use_nodes = True
    mb.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*srgb("#8a5a35"), 1)
    mb.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.5
    me.materials.append(mb)
    o = bpy.data.objects.new("sol", me)
    sc.collection.objects.link(o)
    # fenêtre (z = 0) et pièce
    for nom, pos, taille, energie in (("fenetre", (0.8, 1.4, -0.05), (1.2, 1.4), 160), ("piece", (1.0, 2.2, 2.4), (2.0, 2.0), 60)):
        li = bpy.data.lights.new(nom, "AREA")
        li.shape = "RECTANGLE"
        li.size, li.size_y = taille
        li.energy = energie
        lo = bpy.data.objects.new(nom, li)
        sc.collection.objects.link(lo)
        lo.location = B(*pos)
        lo.rotation_euler = (B(0.48, 0.2, 1.05) - lo.location).to_track_quat("-Z", "Y").to_euler()
    VUES = {
        "juge": ((1.15, 1.25, 1.75), (0.46, 0.2, 1.02), 32),
        "face": ((1.25, 0.6, 1.5), (0.45, 0.2, 1.0), 32),
        "cote": ((0.95, 0.75, 0.35), (0.45, 0.2, 1.02), 35),
    }
    for nom in vues:
        oeil, cible, fov = VUES[nom]
        cam = bpy.data.cameras.new(nom)
        cam.sensor_fit = "VERTICAL"
        cam.angle = math.radians(fov)
        co = bpy.data.objects.new(nom, cam)
        sc.collection.objects.link(co)
        co.location = B(*oeil)
        co.rotation_euler = (B(*cible) - co.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = co
        sc.render.filepath = f"{base}_{nom}.png"
        bpy.ops.render.render(write_still=True)
        print("aperçu", sc.render.filepath, flush=True)
