"""Cuisson dans une image (UV 0..1) : occlusion proche (4 cm), occlusion large (70 cm) et lumière de la fenêtre et de la pièce."""
import bpy, math, time
import numpy as np
from commun import *

def _mat(nom, rgb, force=0):
    m = bpy.data.materials.new(nom); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    if force:
        e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (0.92, 0.95, 1, 1); e.inputs[1].default_value = force
    else:
        e = nt.nodes.new("ShaderNodeBsdfDiffuse"); e.inputs[0].default_value = (*rgb, 1)
    nt.links.new(e.outputs[0], o.inputs[0]); return m

def _plan(nom, pts, mat):
    me = bpy.data.meshes.new(nom); me.from_pydata([B(*p) for p in pts], [], [(0, 1, 2, 3)]); me.materials.append(mat)
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); return o

def decor():
    """la pièce autour du lit : murs, plafond, parquet, armoire, bureau, fenêtre"""
    mur = _mat("mur", (0.72, 0.71, 0.69)); blanc = _mat("laque", (0.8, 0.8, 0.78))
    def b(nom, x, y, z, m):
        o = boite(nom, x, y, z, collision=False); o.data.materials.append(m); return o
    X, Yh, Zp = PIECE_L, 2.482, PIECE_P
    b("m1", (X, X + .05), (0, Yh), (0, Zp), mur); b("m2", (-.05, 0), (0, Yh), (0, Zp), mur); b("m3", (0, X), (0, Yh), (Zp, Zp + .05), mur)
    b("m4", (0, X), (0, Yh), (-.05, 0), mur); b("pl", (0, X), (Yh, Yh + .05), (0, Zp), mur); b("so", (0, X), (-.05, 0), (0, Zp), _mat("parquet", (0.30, 0.20, 0.12)))
    b("arm", (1.99, X), (0, 2.36), (0.914, 2.413), blanc); b("bur", (0.35, 2.0), (0.72, 0.75), (0.05, 0.75), _mat("bois", (0.45, 0.3, 0.18)))
    ciel = _mat("ciel", None, 8.0); _plan("fen", [(0.35, 0.8, 0.003), (0.95, 0.8, 0.003), (0.95, 2.3, 0.003), (0.35, 2.3, 0.003)], ciel)
    _plan("rid", [(0.95, 0.8, 0.003), (2.0, 0.8, 0.003), (2.0, 2.3, 0.003), (0.95, 2.3, 0.003)], _mat("rid", None, 0.35))
    return blanc

def _image(ob, nom, taille, h):
    im = bpy.data.images.new(nom, taille, h, float_buffer=True, alpha=False); im.colorspace_settings.name = "Non-Color"
    nt = ob.data.materials[0].node_tree; n = nt.nodes.new("ShaderNodeTexImage"); n.image = im; nt.nodes.active = n
    return im

def cuire_objet(ob, prefixe, larg, haut_, ech, marge=8):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = ech; sc.cycles.use_adaptive_sampling = False
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.use_denoising = False
    sc.world = bpy.data.worlds.new("monde") if sc.world is None else sc.world
    sc.render.bake.margin = marge; sc.render.bake.target = "IMAGE_TEXTURES"
    for o in bpy.data.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    res = {}
    def lire(im): 
        a = np.empty(larg * haut_ * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(haut_, larg, 4)[..., 0].copy()
    for nom, dist in (("ao_p", 0.045), ("ao_g", 0.7)):
        t = time.time(); im = _image(ob, nom, larg, haut_); sc.world.light_settings.distance = dist
        bpy.ops.object.bake(type="AO"); res[nom] = lire(im); print(nom, "cuit en %.0f s" % (time.time() - t), np.percentile(res[nom], [1, 25, 50, 75, 99]).round(3), flush=True)
    t = time.time(); im = _image(ob, "lum", larg, haut_)
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}); res["lum"] = lire(im)
    print("lum cuite en %.0f s" % (time.time() - t), np.percentile(res["lum"], [1, 25, 50, 75, 99]).round(3), flush=True)
    np.savez(prefixe + "_cuit.npz", **res)

def cuire_nappe(H, U, V, prefixe, taille, ech, corps, oreiller, OUT):
    """la face visible (grille fine) reçoit la cuisson ; le corps décimé n'est pas dans la scène (la grille le remplace)"""
    ns, ms = U.shape; idx = np.arange(ns * ms).reshape(ns, ms)
    F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    g = H.reshape(-1, 3); me = bpy.data.meshes.new("nappe"); me.from_pydata(np.stack([g[:, 0], -g[:, 2], g[:, 1]], -1).tolist(), [], F.tolist())
    ob = bpy.data.objects.new("nappe", me); bpy.context.scene.collection.objects.link(ob)
    if CH(me.polygons[(ns // 2) * (ms - 1) + ms // 4].normal)[1] < 0: me.flip_normals()
    uv = me.uv_layers.new(name="UVMap"); vi = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", vi)
    uv.data.foreach_set("uv", np.stack([U.ravel()[vi], V.ravel()[vi]], -1).astype(np.float32).ravel())
    for p in me.polygons: p.use_smooth = True
    me.materials.append(_mat("marine", (0.02, 0.022, 0.034)))
    me.materials[0].use_nodes = True
    blanc = decor(); obs = obstacles(plaid=False)
    for k, o in list(obs.items()):
        if k in ("sol", "mur_x", "mur_z"): bpy.data.objects.remove(o)
        else: o.data.materials.append(blanc)
    if oreiller:
        q = np.load(f"{OUT}/tmp/{oreiller}.npz", allow_pickle=True); m2 = bpy.data.meshes.new("ore"); m2.from_pydata([B(*p) for p in q["X"]], [], [list(map(int, f)) for f in q["F"]]); m2.materials.append(me.materials[0].copy())
        bpy.context.scene.collection.objects.link(bpy.data.objects.new("ore", m2))
    cuire_objet(ob, prefixe, taille, taille, ech)
