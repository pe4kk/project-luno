"""Aperçu rapide de la trousse dans Blender (Cycles) : la couleur de sommet multiplie l'albédo, jour de la fenêtre
derrière le bureau (z petit), deux vues (comme la capture « objet-trousse » et comme pc_caisse)."""
import math
import numpy as np
import bpy
from mathutils import Vector


def B(x, y, z):
    return Vector((x, -z, y))


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def rendre(base, POS):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 48
    sc.view_settings.view_transform = "AgX"
    sc.render.resolution_x, sc.render.resolution_y = 640, 420
    sc.world = bpy.data.worlds.new("ciel")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.82, 0.85, 1)
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.18
    # matériaux d'aperçu
    for m in bpy.data.materials:
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        if m.name == "feutrine":
            b.inputs["Base Color"].default_value = (*srgb("#d26064"), 1)
            b.inputs["Roughness"].default_value = 1.0
            b.inputs["Sheen Weight"].default_value = 0.5
            b.inputs["Sheen Roughness"].default_value = 0.22
            att = nt.nodes.new("ShaderNodeVertexColor")
            att.layer_name = "ao"
            mul = nt.nodes.new("ShaderNodeMix")
            mul.data_type = "RGBA"
            mul.blend_type = "MULTIPLY"
            mul.inputs["Factor"].default_value = 1.0
            mul.inputs[6].default_value = (*srgb("#d26064"), 1)
            nt.links.new(att.outputs["Color"], mul.inputs[7])
            nt.links.new(mul.outputs[2], b.inputs["Base Color"])
        elif m.name == "zip":
            b.inputs["Base Color"].default_value = (0.02, 0.02, 0.022, 1)
            b.inputs["Roughness"].default_value = 0.55
        elif m.name == "curseur":
            b.inputs["Base Color"].default_value = (0.3, 0.3, 0.32, 1)
            b.inputs["Metallic"].default_value = 0.9
            b.inputs["Roughness"].default_value = 0.3
        elif m.name == "tirette":
            b.inputs["Base Color"].default_value = (0.012, 0.012, 0.014, 1)
            b.inputs["Roughness"].default_value = 0.8
    # bureau
    me = bpy.data.meshes.new("plateau")
    x0, z0 = POS[0], POS[2]
    pts = [B(x0 - 0.5, POS[1], z0 - 0.45), B(x0 + 0.5, POS[1], z0 - 0.45), B(x0 + 0.5, POS[1], z0 + 0.3), B(x0 - 0.5, POS[1], z0 + 0.3)]
    me.from_pydata([tuple(p) for p in pts], [], [[0, 1, 2, 3]])
    mb = bpy.data.materials.new("bois")
    mb.use_nodes = True
    mb.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*srgb("#a0673a"), 1)
    mb.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.5
    me.materials.append(mb)
    o = bpy.data.objects.new("plateau", me)
    sc.collection.objects.link(o)
    # fenêtre : grande lumière rectangulaire derrière le bureau, en hauteur
    li = bpy.data.lights.new("fenetre", "AREA")
    li.shape = "RECTANGLE"
    li.size, li.size_y = 1.2, 1.4
    li.energy = 110
    lo = bpy.data.objects.new("fenetre", li)
    sc.collection.objects.link(lo)
    lo.location = B(x0 - 0.1, 1.5, -0.05)
    cible = B(x0, POS[1], z0)
    lo.rotation_euler = (cible - lo.location).to_track_quat("-Z", "Y").to_euler()
    for nom, oeil in (("face", (x0 + 0.1, POS[1] + 0.33, z0 + 0.42)), ("pc", (x0 - 0.48, POS[1] + 0.45, z0 + 0.38)), ("pres", (x0 - 0.05, POS[1] + 0.16, z0 + 0.2))):
        cam = bpy.data.cameras.new(nom)
        cam.lens = 50 if nom != "pres" else 35
        co = bpy.data.objects.new(nom, cam)
        sc.collection.objects.link(co)
        co.location = B(*oeil)
        co.rotation_euler = (B(x0, POS[1] + 0.03, z0) - co.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = co
        sc.render.filepath = f"{base}_{nom}.png"
        bpy.ops.render.render(write_still=True)
        print("aperçu", sc.render.filepath, flush=True)
