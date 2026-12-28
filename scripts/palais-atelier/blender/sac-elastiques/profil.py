import sys, bpy, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
f = sys.argv[sys.argv.index("--")+1]
bpy.ops.import_scene.gltf(filepath=f)
o = [o for o in bpy.data.objects if o.type=="MESH"][0]
a = np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices]); C = np.stack([a[:,0], a[:,2], -a[:,1]],1)
# coupe en x à z = 2.3 : (x, y) des sommets à |z-2.3|<0.006
for z0 in (2.3, 2.9):
    m = np.abs(C[:,2]-z0) < 0.006
    P = C[m][:, :2]; P = P[np.argsort(P[:,0])]
    print("coupe z=",z0, "n", len(P))
    for x in np.arange(1.56, 2.66, 0.02):
        s = P[np.abs(P[:,0]-x)<0.01]
        if len(s): print(f"  x={x:.2f} y {s[:,1].min():.3f}..{s[:,1].max():.3f}")
for x0 in (2.2,):
    m = np.abs(C[:,0]-x0) < 0.006
    P = C[m][:, [2,1]]
    print("coupe x=",x0)
    for z in np.arange(1.44, 3.1, 0.02):
        s = P[np.abs(P[:,0]-z)<0.01]
        if len(s): print(f"  z={z:.2f} y {s[:,1].min():.3f}..{s[:,1].max():.3f}")
# bas de la retombée côté chambre : x min et y min par tranche de z
print("retombee chambre")
for z in np.arange(1.45, 3.05, 0.1):
    m = (np.abs(C[:,2]-z)<0.02) & (C[:,0]<1.72)
    if m.any(): print(f" z={z:.2f} xmin {C[m,0].min():.3f} ymin {C[m,1].min():.3f}")
print("retombee pied")
for x in np.arange(1.58, 2.66, 0.1):
    m = (np.abs(C[:,0]-x)<0.02) & (C[:,2]<1.6)
    if m.any(): print(f" x={x:.2f} zmin {C[m,2].min():.3f} ymin {C[m,1].min():.3f}")
