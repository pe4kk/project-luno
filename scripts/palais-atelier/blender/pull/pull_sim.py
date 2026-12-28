"""Simulation du gros pull noir sur son cintre (Blender 5.3, tissu).

Phases : 1) le pull pend sur le cintre (couture d'épaule épinglée sur les bras), les manches en T tombent ;
2) les deux parois de la penderie viennent de loin jusqu'à leur place et un vent léger vers la chambre (-x)
pousse les manches devant le corps ; 3) le vent tombe, tout se pose.
Arguments après -- : cle=valeur (voir A). Sortie : out/<sortie>.npz (positions finales, faces, uv, zones).
"""
import sys, os, math, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
import pull_geo as PG

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = dict(masse=0.002, tension=15.0, comp=8.0, cisail=5.0, flex=0.5, air=3.0, qualite=10, cq=3, dist=0.003, sdist=0.005,
         frot=8.0, sfrot=5.0, auto=1, i1=70, i2=140, i3=230, vent=3.0, cl=0.40, cr=1.95, dos=2.178, sortie="p1",
         apercu=1, amort=5.0, tous=10, rien=0, epaisseur=0.0, retrait=0.0, garde=0, dz0=0.70, dz1=1.55, repos_manches=0, repos_tout=0, plaque=1, normales=0, dos_ep=0.002, retrait_cotes=0.0, charniere=0.0, flex_min=0.03, avant=0.0, retrait_zones=0, k_manche=-0.06, k_poignet=0.06, k_cote=0.04, k_blouse=-0.05, k_corps=-0.015, pin_raideur=1.0, allonge_manches=0.0)
for a in sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []:
    k, v = a.split("=", 1)
    A[k] = type(A[k])(v) if k in A else float(v)
print(A, flush=True)


def B(x, y, z):
    return (x, -z, y)


def CH(a):
    a = np.asarray(a)
    return np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1)


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start = 1
sc.render.fps = 24

for k in list(A):
    if k.startswith("g_"):
        PG.P[k[2:]] = A[k]
G = PG.construire()
pose, repos, faces = G["pose"], G["repos"], G["faces"]


def objet_maillage(nom, V, F):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([B(*p) for p in V], [], F)
    me.validate()
    ob = bpy.data.objects.new(nom, me)
    sc.collection.objects.link(ob)
    return ob


ob = objet_maillage("pull", pose, faces)
if A["normales"]:
    import bmesh as _bm
    _b = _bm.new()
    _b.from_mesh(ob.data)
    _bm.ops.recalc_face_normals(_b, faces=_b.faces)
    if A["normales"] == 2:
        _bm.ops.reverse_faces(_b, faces=_b.faces)
    _b.to_mesh(ob.data)
    _b.free()
    faces = [list(p.vertices) for p in ob.data.polygons]
for p in ob.data.polygons:
    p.use_smooth = True
# Forme de repos : le patron à plat
ob.shape_key_add(name="Basis")
kr = ob.shape_key_add(name="repos")
kr.value = 0.0
# repos_manches : les manches gardent leur forme posée comme repos (sinon elles veulent revenir à l'horizontale)
zone_ = np.array(G["zone"])
D_r = PG.P["D"]
for i, v in enumerate(repos):
    if A["repos_tout"] or (A["repos_manches"] and zone_[i] in (2, 3)):
        q_ = list(pose[i])
        if zone_[i] in (2, 3) and A["allonge_manches"]:
            # manche plus longue au repos que dans la pose (le long de la manche seulement) : tenue par les
            # épingles, elle se tasse en plis horizontaux, sans gonfler
            a_ = abs(v[2]) - D_r
            q_[1] -= A["allonge_manches"] * a_
        kr.data[i].co = B(*q_)
    else:
        kr.data[i].co = B(*v)
vg = ob.vertex_groups.new(name="epingles")
vg.add([int(i) for i in G["epingles"]], 1.0, "REPLACE")
for i_, w_ in G.get("douces", []):
    vg.add([int(i_)], float(w_), "REPLACE")
print("épingles", len(G["epingles"]), "douces", len(G.get("douces", [])), flush=True)

m = ob.modifiers.new("Cloth", "CLOTH")
s = m.settings
s.quality = A["qualite"]
s.mass = A["masse"]
s.air_damping = A["air"]
s.tension_stiffness = A["tension"]
s.compression_stiffness = A["comp"]
s.shear_stiffness = A["cisail"]
s.bending_stiffness = A["flex"]
s.bending_model = "ANGULAR"
s.tension_damping = s.compression_damping = s.shear_damping = A["amort"]
s.bending_damping = 0.5
s.rest_shape_key = kr
s.vertex_group_mass = "epingles"
s.pin_stiffness = A["pin_raideur"]
if A["charniere"] > 0:
    # emmanchure souple : la flexion y tombe presque à zéro (la couture est une charnière), ailleurs flex
    vb = ob.vertex_groups.new(name="flexion")
    Rr = np.array(G["repos"])
    zr = np.array(G["zone"])
    D_ = PG.P["D"]
    for i in range(len(Rr)):
        w = 1.0
        if zr[i] in (2, 3):
            a_ = abs(Rr[i][2]) - D_
            w = min(1.0, max(0.0, a_ / A["charniere"])) ** 2
        vb.add([i], w, "REPLACE")
    s.vertex_group_bending = "flexion"
    s.bending_stiffness_max = A["flex"]
    s.bending_stiffness = A["flex_min"]
if A["retrait_zones"]:
    smin, smax = -0.10, 0.10
    vr = ob.vertex_groups.new(name="retrait_z")
    Rr = np.array(G["repos"]); zr = np.array(G["zone"])
    D_, L_, Ls_ = PG.P["D"], PG.P["L"], PG.P["Ls"]
    for i in range(len(Rr)):
        if zr[i] in (2, 3):
            a_ = abs(Rr[i][2]) - D_
            k_ = A["k_poignet"] if a_ > Ls_ - PG.P["h_cote_m"] else A["k_manche"]
        elif zr[i] in (0, 1):
            t_ = Rr[i][1]
            if t_ < -L_ + PG.P["h_cote"]:
                k_ = A["k_cote"]
            elif t_ < -L_ + PG.P["h_cote"] + 0.10:
                k_ = A["k_blouse"]
            else:
                k_ = A["k_corps"]
        else:
            k_ = 0.0
        vr.add([i], (k_ - smin) / (smax - smin), "REPLACE")
    s.vertex_group_shrink = "retrait_z"
    s.shrink_min = smin
    s.shrink_max = smax
elif A["retrait"] != 0.0:
    # retrait < 0 : longueurs de repos plus grandes que la pose -> le tricot flambe en plis ; bords-côtes resserrés
    s.shrink_min = A["retrait"]
    if A["retrait_cotes"] != 0.0:
        vs = ob.vertex_groups.new(name="retrait")
        zr = np.array(G["zone"])
        Rr = np.array(G["repos"])
        for i in range(len(Rr)):
            # 1 = retrait de base, 0 = retrait max (shrink_max) : on met les bords-côtes à 0
            vs.add([i], 1.0, "REPLACE")
        cot = [int(i) for i in G.get("cotes", [])]
        if cot:
            vs.add(cot, 0.0, "REPLACE")
        s.vertex_group_shrink = "retrait"
        s.shrink_max = A["retrait_cotes"]
c = m.collision_settings
c.collision_quality = A["cq"]
c.distance_min = A["dist"]
c.use_self_collision = bool(A["auto"])
c.self_distance_min = A["sdist"]
c.self_friction = A["sfrot"]
c.friction = A["frot"]


def boite(nom, x, y, z, epais=0.002, frot=10.0):
    me = bpy.data.meshes.new(nom)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = B(x[0] + (v.co.x + 0.5) * (x[1] - x[0]), y[0] + (v.co.y + 0.5) * (y[1] - y[0]), z[0] + (v.co.z + 0.5) * (z[1] - z[0]))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nom, me)
    sc.collection.objects.link(o)
    o.modifiers.new("Collision", "COLLISION")
    o.collision.thickness_outer = epais
    o.collision.cloth_friction = frot
    o.collision.damping = 0.2
    return o


# ——— Le cintre : plaque mince entre les bras et la barre du bas ———
def plaque_cintre():
    n = 40
    haut = [(PG.PZ - 0.2 + 0.4 * k / n, PG.yBras(-0.2 + 0.4 * k / n) + 0.0015) for k in range(n + 1)]
    bas = [(PG.PZ + 0.2 - 0.4 * k / n, 1.846) for k in range(n + 1)]
    contour = haut + bas
    V = []
    for zz, yy in contour:
        V.append((PG.PX - 0.0025, yy, zz))
    for zz, yy in contour:
        V.append((PG.PX + 0.0025, yy, zz))
    N = len(contour)
    F = [list(range(N))[::-1], list(range(N, 2 * N))]
    for i in range(N):
        j = (i + 1) % N
        F.append([i, j, N + j, N + i])
    o = objet_maillage("cintre", V, F)
    o.modifiers.new("Collision", "COLLISION")
    o.collision.thickness_outer = 0.0015
    o.collision.cloth_friction = 20.0
    return o


if A["plaque"]:
    plaque_cintre()
# Le pull crème et les vêtements derrière : un mur (on ne passe pas derrière le pull noir)
boite("dos", (A["dos"], 2.45), (0.85, 1.97), (A["dz0"], A["dz1"]), epais=A["dos_ep"])
# Plan de l'ouverture de la penderie (rien ne dépasse vers la chambre)
if A["avant"] > 0:
    boite("ouverture", (A["avant"] - 0.02, A["avant"]), (0.8, 1.97), (0.6, 1.6), epais=0.001, frot=2.0)
# Tablette du haut
boite("tablette", (2.06, 2.64), (1.98, 2.0), (0.70, 1.55))
# Parois de la penderie, qui arrivent de loin
cl = boite("cloison", (2.0, 2.7), (0.7, 2.0), (-0.02, 0.0))
cr = boite("paroi", (2.0, 2.7), (0.7, 2.0), (0.0, 0.02))
for o, z0, z1 in ((cl, A["cl"], 0.77), (cr, A["cr"], 1.48)):
    o.location = B(0, 0, z0)
    o.keyframe_insert("location", frame=A["i1"])
    o.location = B(0, 0, z1)
    o.keyframe_insert("location", frame=A["i2"])
    for fc in o.animation_data.action.fcurves if hasattr(o.animation_data.action, "fcurves") else []:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"

# Vent vers la chambre (-x) pendant la phase 2
if A["vent"] > 0:
    bpy.ops.object.effector_add(type="WIND", location=B(2.8, 1.4, 1.1))
    w = bpy.context.active_object
    w.rotation_euler = (0, math.radians(-90), 0)  # axe z local -> -x
    w.field.strength = 0.0
    w.field.keyframe_insert("strength", frame=A["i1"] - 10)
    w.field.strength = A["vent"]
    w.field.keyframe_insert("strength", frame=A["i1"] + 10)
    w.field.keyframe_insert("strength", frame=A["i2"])
    w.field.strength = 0.0
    w.field.keyframe_insert("strength", frame=A["i2"] + 25)
    w.field.flow = 0.0

sc.frame_end = A["i3"]
m.point_cache.frame_start = 1
m.point_cache.frame_end = A["i3"]


def coords():
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).data
    a = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get("co", a)
    return CH(a.reshape(-1, 3))


aretes = set()
for f in faces:
    for a_, b_ in zip(f, f[1:] + f[:1]):
        aretes.add((min(a_, b_), max(a_, b_)))
aretes = np.array(sorted(aretes))
lr = np.linalg.norm(repos[aretes[:, 0]] - repos[aretes[:, 1]], axis=1)


def etirement(X):
    l = np.linalg.norm(X[aretes[:, 0]] - X[aretes[:, 1]], axis=1)
    q = l / np.maximum(lr, 1e-9)
    return np.percentile(q, [5, 50, 95]).round(3)


t0 = time.time()
etapes = {}
if not A["rien"]:
    for f in range(1, A["i3"] + 1):
        sc.frame_set(f)
        if f % A["tous"] == 0 or f in (A["i1"], A["i2"], A["i3"]):
            X = coords()
            if not np.isfinite(X).all():
                print("NaN à l'image", f)
                break
            print(f, "min", X.min(0).round(3), "max", X.max(0).round(3), "étirement p5/50/95", etirement(X), round(time.time() - t0), "s", flush=True)
        if f in (A["i1"], A["i2"]):
            etapes[f] = coords()
        if A["garde"] and f % A["garde"] == 0:
            np.savez(f"{ICI}/out/{A['sortie']}_{f}.npz", X=coords(), repos=repos, pose=pose, faces=np.array(faces), fzone=np.array(G["fzone"]), zone=G["zone"])
X = coords()
os.makedirs(f"{ICI}/out", exist_ok=True)
np.savez(f"{ICI}/out/{A['sortie']}.npz", X=X, repos=repos, pose=pose, faces=np.array(faces), fzone=np.array(G["fzone"]),
         zone=G["zone"], **{f"X{k}": v for k, v in etapes.items()})
print("simulation", round(time.time() - t0), "s")

if A["apercu"]:
    import apercu_pull
    apercu_pull.rendre_npz(f"{ICI}/out/{A['sortie']}.npz", f"{ICI}/apercus/{A['sortie']}")
