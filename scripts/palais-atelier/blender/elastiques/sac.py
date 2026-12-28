# Sac : hauteur vue d'en haut, une fois remis à sa place (mêmes nombres que poserElastiques)
import bpy,numpy as np
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/user/project-luno/public/documents/palais/modeles/sac-elastiques.glb')
o=[o for o in bpy.data.objects if o.type=='MESH'][0]
v=np.array([o.matrix_world@x.co for x in o.data.vertices]); v=np.stack([v[:,0],v[:,2],-v[:,1]],1)
S=dict(x0=.028,sx=.84,dx=.018,y0=.019,sy=1.75,dy=.0295,z0=2.447,sz=.95,dz=2.985)
w=np.stack([(v[:,0]-S['x0'])*S['sx']+S['dx'],(v[:,1]-S['y0'])*S['sy']+S['dy'],(v[:,2]-S['z0'])*S['sz']+S['dz']],1)
f=[tuple(p.vertices) for p in o.data.polygons]
t=BVHTree.FromPolygons([tuple(x) for x in w],f)
xs=np.arange(-.02,.46,.004); zs=np.arange(2.6,3.5,.004); H=np.zeros((len(xs),len(zs)))
for i,x in enumerate(xs):
    for j,z in enumerate(zs):
        h=t.ray_cast((x,1,z),(0,-1,0))[0]
        y=h[1] if h else 0
        if .035<=x<=.325 and 2.755<=z<=3.335: y=max(y,.03)
        H[i,j]=y
np.savez('/tmp/atelier/t17/agents/bas/el/h.npz',H=H,xs=xs,zs=zs,sv=w,sf=np.array(f,dtype=object),allow_pickle=True)
print(w.min(0),w.max(0),H.max())
