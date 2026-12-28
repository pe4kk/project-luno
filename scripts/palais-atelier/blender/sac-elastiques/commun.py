"""Outils communs : scène du lit dans Blender (repère de la chambre : y en haut)."""
import bpy, bmesh, math, time
import numpy as np

def B(x, y, z):
    """Chambre (x, y haut, z vers la porte) -> Blender (x, -z, y)."""
    return (x, -z, y)

def CH(v):
    return (v[0], v[2], -v[1])

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.frame_start = 1
    sc.render.fps = 24
    return sc

def boite(nom, x, y, z, rayon=0.0, seg=3, collision=True, epais=0.002, frot=5.0, profil_coin=None):
    """Pavé aux bornes x, y, z (chambre), arrondi de `rayon` sur toutes les arêtes."""
    me = bpy.data.meshes.new(nom)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        cx = x[0] + (v.co.x + 0.5) * (x[1] - x[0])
        cy = y[0] + (v.co.y + 0.5) * (y[1] - y[0])
        cz = z[0] + (v.co.z + 0.5) * (z[1] - z[0])
        v.co = B(cx, cy, cz)
    if rayon > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=rayon, segments=seg, affect='EDGES', profile=0.5)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(ob)
    if collision:
        ajouter_collision(ob, epais, frot)
    return ob

def panneau_arrondi(nom, x, y, z, r, collision=True, epais=0.002, frot=5.0, nseg=8):
    """Panneau vertical (épaisseur selon z) dont le coin du haut côté chambre (x0, y1) est arrondi."""
    pts = [(x[0], y[0]), (x[1], y[0]), (x[1], y[1])]
    for k in range(nseg + 1):
        a = (k / nseg) * math.pi / 2
        pts.append((x[0] + r - r * math.sin(a), y[1] - r + r * math.cos(a)))
    bm = bmesh.new()
    av = [bm.verts.new(B(px, py, z[0])) for px, py in pts]
    ar = [bm.verts.new(B(px, py, z[1])) for px, py in pts]
    n = len(pts)
    bm.faces.new(av[::-1])
    bm.faces.new(ar)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([av[i], av[j], ar[j], ar[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nom)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(ob)
    if collision:
        ajouter_collision(ob, epais, frot)
    return ob

def ajouter_collision(ob, epais=0.002, frot=5.0, amort=0.1):
    m = ob.modifiers.new("Collision", "COLLISION")
    ob.collision.thickness_outer = epais
    ob.collision.cloth_friction = frot
    ob.collision.damping = amort
    return m

PIECE_L, PIECE_P = 2.65, 3.45
LIT = dict(x0=1.69, x1=2.65, z0=PIECE_P - 0.01 - 1.88, z1=PIECE_P - 0.01)
HAUT_TETE = 0.72
MAT = 0.56

def obstacles(plaid=True, frot=5.0):
    """Le lit et la pièce, aux cotes de chambre-lit.ts."""
    L = LIT
    obs = {}
    obs["sol"] = boite("sol", (0.0, PIECE_L), (-0.3, 0.0), (0.0, PIECE_P), frot=frot)
    obs["mur_x"] = boite("mur_x", (PIECE_L, PIECE_L + 0.3), (0, 2.0), (0, PIECE_P + 0.3), frot=frot)
    obs["mur_z"] = boite("mur_z", (0, PIECE_L + 0.3), (0, 2.0), (PIECE_P, PIECE_P + 0.3), frot=frot)
    obs["tete"] = panneau_arrondi("tete", (L["x0"], L["x1"]), (0.0, HAUT_TETE), (L["z1"] - 0.035, L["z1"]), 0.12, frot=frot)
    obs["pied"] = panneau_arrondi("pied", (L["x0"], L["x1"]), (0.0, 0.56), (L["z0"], L["z0"] + 0.03), 0.10, frot=frot)
    obs["longeron"] = boite("longeron", (L["x0"], L["x0"] + 0.025), (0.25, 0.43), (L["z0"] + 0.03, L["z1"] - 0.035), 0.006, 2, frot=frot)
    obs["tiroirs"] = boite("tiroirs", (L["x0"] + 0.006, L["x1"] - 0.04), (0.012, 0.25), (L["z0"] + 0.04, L["z1"] - 0.05), 0.012, 2, frot=frot)
    obs["sommier"] = boite("sommier", (L["x0"] + 0.03, L["x1"] - 0.03), (0.30, 0.36), (L["z0"] + 0.03, L["z1"] - 0.035), frot=frot)
    obs["matelas"] = boite("matelas", (L["x0"] + 0.03, L["x1"] - 0.035), (0.36, 0.56), (L["z0"] + 0.035, L["z1"] - 0.04), 0.05, 4, frot=frot)
    if plaid:
        obs["plaid"] = boite("plaid", (L["x0"] + 0.02, L["x1"] - 0.04), (0.55, 0.585), (L["z0"] + 0.035, L["z0"] + 0.46), 0.012, 2, frot=frot)
    return obs

def grille(nom, nu, nv, f, uv_echelle=(1.0, 1.0)):
    """Grille (nu+1) x (nv+1), f(i, j) -> point chambre. UV : u = i/nu, v = j/nv."""
    me = bpy.data.meshes.new(nom)
    verts = [B(*f(i, j)) for j in range(nv + 1) for i in range(nu + 1)]
    faces = []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            i, j = vi % (nu + 1), vi // (nu + 1)
            uv.data[li].uv = (i / nu * uv_echelle[0], j / nv * uv_echelle[1])
    me.update()
    ob = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def coords(ob, evalue=True):
    if evalue:
        dg = bpy.context.evaluated_depsgraph_get()
        e = ob.evaluated_get(dg)
        me = e.data
    else:
        me = ob.data
    a = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)

def poser_coords(ob, a):
    ob.data.vertices.foreach_set("co", a.reshape(-1))
    ob.data.update()

def lancer(ob, n, debut=1, rapport=20, nom=""):
    sc = bpy.context.scene
    for m in ob.modifiers:
        if m.type == "CLOTH":
            m.point_cache.frame_start = debut
            m.point_cache.frame_end = debut + n
    sc.frame_end = debut + n
    t = time.time()
    for f in range(debut, debut + n + 1):
        sc.frame_set(f)
        if rapport and (f - debut) % rapport == 0:
            print(f"  {nom} image {f - debut}/{n}  {time.time() - t:.0f} s", flush=True)
    return coords(ob)

def longueurs(ob, a=None):
    """Rapport des longueurs d'arêtes (état / repos) : vérifie l'étirement."""
    me = ob.data
    r = coords(ob, False)
    if a is None:
        a = coords(ob)
    e = np.zeros(len(me.edges) * 2, dtype=np.int64)
    me.edges.foreach_get("vertices", e)
    e = e.reshape(-1, 2)
    l0 = np.linalg.norm(r[e[:, 0]] - r[e[:, 1]], axis=1)
    l1 = np.linalg.norm(a[e[:, 0]] - a[e[:, 1]], axis=1)
    q = l1 / np.maximum(l0, 1e-9)
    return float(q.mean()), float(np.percentile(q, 5)), float(np.percentile(q, 95))

def exporter(objets, chemin):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objets:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objets[0]
    bpy.ops.export_scene.gltf(filepath=chemin, use_selection=True, export_yup=True, export_apply=True,
                              export_normals=True, export_texcoords=True, export_materials="EXPORT",
                              export_animations=False, export_skins=False, export_morph=False)

def bboite(E):
    C = np.array([CH(v) for v in E])
    return C.min(0).round(3), C.max(0).round(3)

def lisser_ligne(P, fois=2, ferme=False):
    """Subdivision de Chaikin d'une polyligne (n, 3)."""
    P = np.asarray(P, float)
    for _ in range(fois):
        Q = []
        n = len(P)
        rng_ = range(n) if ferme else range(n - 1)
        if not ferme:
            Q.append(P[0])
        for i in rng_:
            a, b = P[i], P[(i + 1) % n]
            Q.append(0.75 * a + 0.25 * b)
            Q.append(0.25 * a + 0.75 * b)
        if not ferme:
            Q.append(P[-1])
        P = np.array(Q)
    return P

def tube(P, r, cotes=6, ferme=False):
    """Tube de rayon r le long de P (transport parallèle). Renvoie verts, faces (quads), uv par face."""
    P = np.asarray(P, float)
    n = len(P)
    T = np.zeros_like(P)
    for i in range(n):
        a = P[(i - 1) % n] if (ferme or i > 0) else P[i]
        b = P[(i + 1) % n] if (ferme or i < n - 1) else P[i]
        t = b - a
        T[i] = t / max(np.linalg.norm(t), 1e-9)
    ref = np.array([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([1.0, 0, 0])
    N = np.cross(T[0], ref); N /= np.linalg.norm(N)
    Ns = [N]
    for i in range(1, n):
        N = Ns[-1] - T[i] * np.dot(Ns[-1], T[i])
        N /= max(np.linalg.norm(N), 1e-9)
        Ns.append(N)
    verts = []
    for i in range(n):
        Bv = np.cross(T[i], Ns[i])
        for k in range(cotes):
            a = 2 * np.pi * k / cotes
            verts.append(P[i] + r * (np.cos(a) * Ns[i] + np.sin(a) * Bv))
    long = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    faces, fuv = [], []
    m = n if ferme else n - 1
    for i in range(m):
        j = (i + 1) % n
        for k in range(cotes):
            k2 = (k + 1) % cotes
            faces.append([i * cotes + k2, j * cotes + k2, j * cotes + k, i * cotes + k])
            u0, u1 = long[i], long[j] if j > i else long[i] + np.linalg.norm(P[j] - P[i])
            fuv.append([(u0, (k + 1) / cotes * 0.02), (u1, (k + 1) / cotes * 0.02), (u1, k / cotes * 0.02), (u0, k / cotes * 0.02)])
    return np.array(verts), faces, fuv

def objet_final(nom, morceaux, materiaux):
    """morceaux : liste (verts Blender, faces, uv par face, index matériau). Un objet, lissé."""
    V, F, U, M = [], [], [], []
    base = 0
    for v, f, u, mi in morceaux:
        V.extend([tuple(x) for x in v])
        F.extend([[i + base for i in ff] for ff in f])
        U.extend(u)
        M.extend([mi] * len(f))
        base += len(v)
    me = bpy.data.meshes.new(nom)
    me.from_pydata(V, [], F)
    uv = me.uv_layers.new(name="UVMap")
    for p, fu, mi in zip(me.polygons, U, M):
        for li, c in zip(p.loop_indices, fu):
            uv.data[li].uv = c
        p.material_index = mi
        p.use_smooth = True
    for nm in materiaux:
        mat = bpy.data.materials.get(nm) or bpy.data.materials.new(nm)
        me.materials.append(mat)
    ob = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def triangles(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def couleur_materiau(nom, hexa, rough=0.9):
    h = hexa.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*lin, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = 0.0
    return m
