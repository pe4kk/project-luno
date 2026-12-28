import sys, bpy, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
for f in sys.argv[sys.argv.index("--")+1:]:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=f)
    print("==", f)
    for o in bpy.data.objects:
        if o.type != "MESH": continue
        me = o.data
        a = np.array([ (o.matrix_world @ v.co)[:] for v in me.vertices])
        ch = np.stack([a[:,0], a[:,2], -a[:,1]], 1)
        tri = sum(len(p.vertices)-2 for p in me.polygons)
        mats = [m.name for m in me.materials]
        # per material bbox
        print(o.name, "tri", tri, "mats", mats)
        print("  min", ch.min(0).round(3), "max", ch.max(0).round(3))
        for mi, mn in enumerate(mats):
            vs = set()
            for p in me.polygons:
                if p.material_index == mi: vs.update(p.vertices)
            vs = list(vs)
            if vs: print("   ", mn, ch[vs].min(0).round(3), ch[vs].max(0).round(3), "n", len(vs))
        uv = me.uv_layers.active
        if uv:
            u = np.array([d.uv[:] for d in uv.data]); print("  uv range", u.min(0).round(3), u.max(0).round(3))
