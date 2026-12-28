"""Pull noir simulé -> glb en place (coordonnées de la pièce, mètres), matériau « tricot », UV en mètres (biais du patron),
épaisseur de tricot, lumière de la chambre cuite en couleur de sommet (COLOR_0).
Usage : python pull_export.py -- npz=../out/p11.npz sortie=../out/pull_brut.glb [ep=0.0035] [samples=96] [g_meme_sens=1]"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
import pull_geo as PG

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = dict(npz=f"{ICI}/out/p11.npz", sortie=f"{ICI}/out/pull_brut.glb", ep=0.005, samples=96, lissage=1, cuire=1,
         bas=0.55, haut=1.25, iter=5, px=2.16, py=0.0, pz=1.093, habit="noir", mat="tricot", devant_npz="")
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=", 1)
    if k.startswith("g_"):
        PG.P[k[2:]] = float(v)
    else:
        A[k] = type(A[k])(v) if k in A else v
print(A, flush=True)


def B(x, y, z):
    return (x, -z, y)


d = np.load(A["npz"])
X = d["X"]
assert np.isfinite(X).all()
G = PG.construire()
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def placer(X, habit, px, py, pz, zone):
    """(tour 17) de la pose de simulation à la penderie : corps évasé d'après depuis_porte, puis translation"""
    X = X.copy()
    s_ = X[:, 2] - PG.PZ
    if habit == "noir":
        t = 1 - lisse(1.25, 1.80, X[:, 1])
        s_ = np.where(zone == 3, s_ + 0.075 * t, np.where(s_ < 0, s_ * (1 + 0.28 * t), s_ + 0.05 * t * lisse(0, 0.12, s_)))
    else:
        t = 1 - lisse(1.2, 1.6, X[:, 1])
        s_ = s_ + 0.075 * t * lisse(0.0, 0.10, s_) * (zone == 3) - 0.30 * (1 - lisse(1.15, 1.6, X[:, 1])) * (zone == 2)
    return np.stack([X[:, 0] - PG.PX + px, X[:, 1] + py, s_ + pz], -1)


X = placer(X, A["habit"], A["px"], A["py"], A["pz"], np.array(G["zone"]))
assert len(G["pose"]) == len(X), (len(G["pose"]), len(X))
faces = G["faces"]
uvs = PG.uv_coins(G)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
me = bpy.data.meshes.new("pull")
me.from_pydata([B(*p) for p in X], [], faces)
me.validate()
uvl = me.uv_layers.new(name="UVMap")
for fi, p in enumerate(me.polygons):
    p.use_smooth = True
    for k, li in enumerate(p.loop_indices):
        uvl.data[li].uv = tuple(uvs[fi][k])
ob = bpy.data.objects.new("pull", me)
sc.collection.objects.link(ob)
# orientation cohérente (normales vers l'extérieur) pour l'épaisseur
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(me)
bm.free()
mat = bpy.data.materials.new(A["mat"])
mat.use_nodes = True
me.materials.append(mat)
# (tour 17) épaules lissées sur 4 cm (la couture faisait des dents), puis poignets retournés du pull crème
R_ = np.array(G["repos"]); Dq = np.abs(R_[:, 2]) - PG.P["D"]; zq = np.array(G["zone"])
Xs = np.array([v.co for v in me.vertices]); w_ = np.exp(-(Dq / 0.03) ** 2) * (R_[:, 1] > -PG.P["ka"] * PG.P["L"] / PG.P["nr"] - 0.02)
ar = np.array([e.vertices for e in me.edges]); deg = np.bincount(ar.ravel(), minlength=len(Xs))[:, None]
for _ in range(14):
    m_ = np.zeros_like(Xs); np.add.at(m_, ar[:, 0], Xs[ar[:, 1]]); np.add.at(m_, ar[:, 1], Xs[ar[:, 0]])
    Xs += 0.6 * w_[:, None] * (m_ / deg - Xs)
if A["habit"] == "creme":
    N_ = np.array([v.normal for v in me.vertices])
    for k_, L_ in ((2, PG.P.get("Ls_g") or PG.P["Ls"]), (3, PG.P["Ls"])):
        a_ = Dq; q_ = (zq == k_) & (a_ > L_ - 0.07)
        Xs[q_] += N_[q_] * (0.006 * lisse(L_ - 0.066, L_ - 0.058, a_[q_]))[:, None]
me.vertices.foreach_set("co", Xs.astype(np.float32).ravel()); me.update()
# lissage léger des petits plis anguleux de la simulation (Laplacien, bords fixés), puis épaisseur
if A["lissage"]:
    m = ob.modifiers.new("lisse", "CORRECTIVE_SMOOTH")
    m.factor = 0.5
    m.iterations = A["iter"]
    m.smooth_type = "LENGTH_WEIGHTED"
    m.use_only_smooth = True
s = ob.modifiers.new("epaisseur", "SOLIDIFY") if A["ep"] > 0 else ob.modifiers.new("rien", "SMOOTH")
if A["ep"] > 0:
    s.thickness = A["ep"]
    s.offset = 0.0
    s.use_even_offset = False
    s.use_rim = True
    s.use_quality_normals = False
else:
    s.iterations = 1
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
for mo in list(ob.modifiers):
    bpy.ops.object.modifier_apply(modifier=mo.name)
print("sommets", len(me.vertices), "faces", len(me.polygons), flush=True)

# ——— Lumière cuite : la penderie ne reçoit le jour que par son ouverture (côté -x, la chambre) ———
occ = []


def boite(nom, x, y, z):
    m2 = bpy.data.meshes.new(nom)
    b2 = bmesh.new()
    bmesh.ops.create_cube(b2, size=1.0)
    for v in b2.verts:
        v.co = B(x[0] + (v.co.x + 0.5) * (x[1] - x[0]), y[0] + (v.co.y + 0.5) * (y[1] - y[0]), z[0] + (v.co.z + 0.5) * (z[1] - z[0]))
    b2.to_mesh(m2)
    b2.free()
    o = bpy.data.objects.new(nom, m2)
    sc.collection.objects.link(o)
    mm = bpy.data.materials.new(nom)
    mm.use_nodes = True
    mm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.8, 0.8, 0.78, 1)
    m2.materials.append(mm)
    occ.append(o)
    return o


if A["cuire"]:
    boite("cloison", (1.99, 2.43), (0.0, 2.36), (1.654, 1.674))
    boite("paroi", (1.99, 2.43), (0.0, 2.36), (2.393, 2.413))
    boite("fond", (2.42, 2.434), (0.0, 2.36), (1.65, 2.413))
    boite("tablette", (2.073, 2.42), (2.001, 2.021), (1.674, 2.393))
    boite("plateau", (2.073, 2.42), (0.85, 0.868), (1.674, 2.393))
    if A["devant_npz"]:
        d2 = np.load(A["devant_npz"]); X2 = placer(d2["X"], "noir", 2.185, A["py"], 1.953, d2["zone"])
        m9 = bpy.data.meshes.new("devant"); m9.from_pydata([B(*p) for p in X2], [], d2["faces"].tolist())
        o9 = bpy.data.objects.new("devant", m9); sc.collection.objects.link(o9); occ.append(o9)
        mn = bpy.data.materials.new("noir"); mn.use_nodes = True
        mn.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.02, 0.02, 0.02, 1); m9.materials.append(mn)
    else:
        boite("habits", (2.275, 2.40), (0.98, 1.85), (1.90, 2.36))
    # sol de la chambre (renvoie un peu de jour)
    boite("sol", (0.0, 2.43), (-0.01, 0.0), (0.0, 4.48))
    # ciel : grand panneau lumineux dans la chambre, face à l'armoire, un peu plus haut que le pull (la fenêtre
    # est à gauche et en hauteur) ; le plafond renvoie aussi
    me2 = bpy.data.meshes.new("ciel")
    me2.from_pydata([B(0.3, 0.3, 0.2), B(0.3, 2.45, 0.2), B(0.3, 2.45, 4.2), B(0.3, 0.3, 4.2)], [], [[0, 1, 2, 3]])
    ciel = bpy.data.objects.new("ciel", me2)
    sc.collection.objects.link(ciel)
    me2.polygons[0].use_smooth = False
    em = bpy.data.materials.new("ciel")
    em.use_nodes = True
    nt = em.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Strength"].default_value = 3.0
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(e.outputs[0], out.inputs[0])
    me2.materials.append(em)
    # deuxième source : la fenêtre, à gauche (z ~ 0), vue par la chambre (rebond sur le mur d'en face)
    me3 = bpy.data.meshes.new("fenetre")
    me3.from_pydata([B(0.4, 1.0, 0.02), B(1.6, 1.0, 0.02), B(1.6, 2.4, 0.02), B(0.4, 2.4, 0.02)], [], [[0, 3, 2, 1]])
    fen = bpy.data.objects.new("fenetre", me3)
    sc.collection.objects.link(fen)
    me3.materials.append(em)
    occ += [ciel, fen]
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = A["samples"]
    sc.world = bpy.data.worlds.new("monde")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.05
    sc.render.bake.target = "VERTEX_COLORS"
    sc.render.bake.use_pass_direct = True
    sc.render.bake.use_pass_indirect = True
    sc.render.bake.use_pass_color = False
    # le pull lui-même : gris moyen pour les rebonds internes
    b = mat.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.25, 0.25, 0.26, 1)
    b.inputs["Roughness"].default_value = 0.95
    at = me.color_attributes.new("lumiere", "FLOAT_COLOR", "POINT")
    me.color_attributes.active_color = at
    for x in bpy.data.objects:
        x.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS")
    at = me.color_attributes["lumiere"]
    v = np.array([at.data[i].color[0] for i in range(len(me.vertices))])
    # normalisation sur la face visible (sommets dont la normale regarde la chambre)
    nrm = np.array([tuple(vx.normal) for vx in me.vertices])
    vis = (nrm[:, 0] < -0.2) & (v > 0.03 * np.median(v))   # normale vers la chambre (-x), hors faces internes
    ref = np.median(v[vis]) if vis.sum() > 100 else np.median(v)
    r = v / max(ref, 1e-6)
    # ln -> étirement : p5 -> bas, p95 -> haut sur la face visible, médiane -> 1
    lr = np.log(np.clip(r, 1e-3, None))
    p5, p95 = np.percentile(lr[vis], 5), np.percentile(lr[vis], 95)
    k_bas = math.log(A["bas"]) / min(p5, -1e-3)
    k_haut = math.log(A["haut"]) / max(p95, 1e-3)
    lm = np.where(lr < 0, lr * k_bas, lr * k_haut)
    m_ = np.exp(np.clip(lm, math.log(0.3), math.log(A["haut"])))
    if A["habit"] == "creme":
        # surtout caché derrière le pull noir : la médiane est dans l'ombre, on part de la valeur du flanc visible
        m_ = np.clip((v / 0.62) ** 0.3, 0.55, A["haut"])
    st = lambda a: [round(float(np.percentile(a, q)), 3) for q in (1, 5, 50, 95, 99)]
    print("lumière brute (face visible)", st(v[vis]), "après", st(m_[vis]), "tous", st(m_), flush=True)
    stocke = m_ / A["haut"]        # gardé en octets (0..1) : le site multiplie l'albédo par A["haut"]
    for i in range(len(me.vertices)):
        at.data[i].color = (stocke[i], stocke[i], stocke[i], 1.0)
    for o in occ:
        bpy.data.objects.remove(o, do_unlink=True)

for x in bpy.data.objects:
    x.select_set(x == ob)
bpy.ops.export_scene.gltf(filepath=A["sortie"], export_format="GLB", use_selection=True, export_yup=True,
                          export_normals=True, export_texcoords=True,
                          export_vertex_color="ACTIVE" if A["cuire"] else "NONE",
                          export_all_vertex_colors=False, export_materials="EXPORT", export_apply=True)
print("écrit", A["sortie"], "triangles", sum(len(p.vertices) - 2 for p in me.polygons))
