import bpy
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
for n in ["couette", "oreiller"]:
    bpy.ops.import_scene.gltf(filepath="/home/user/project-luno/public/documents/palais/modeles/" + n + ".glb")
for o in bpy.data.objects:
    print(o.name, o.type, tuple(round(x, 3) for x in o.location), tuple(round(x, 3) for x in o.scale), o.parent)
    if o.type != "MESH": continue
    me = o.data
    M = o.matrix_world
    c = sum((M @ v.co for v in me.vertices), Vector()) / len(me.vertices)
    print("  centre monde", tuple(round(x, 3) for x in c))
    me.calc_loop_triangles() if hasattr(me, "calc_loop_triangles") else None
    dehors = 0
    for p in me.polygons:
        if (p.normal).dot((M @ p.center) - c) > 0: dehors += 1
    print("  faces", len(me.polygons), "normales vers l'extérieur", round(dehors / len(me.polygons), 3))
    print("  materiaux", [m.name for m in me.materials], "attributs couleur", [a.name for a in me.color_attributes])
