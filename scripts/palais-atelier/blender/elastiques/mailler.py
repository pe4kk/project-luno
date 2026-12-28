# Rubans pleins à partir de la simulation, ombre des contacts en couleur de sommet, glb en coordonnées de la pièce
import bpy,numpy as np,math
from mathutils.bvhtree import BVHTree
from mathutils import Vector
D='/tmp/atelier/t17/agents/bas/el/'
z=np.load(D+'sim.npz');h=np.load(D+'h.npz',allow_pickle=True);X=z['X'];EP=.0027
bpy.ops.wm.read_factory_settings(use_empty=True)
def lisse(a,s,ax=0):
    k=np.arange(-int(4*s)-1,int(4*s)+2); w=np.exp(-k**2/2/s**2); w/=w.sum(); return sum(wi*np.roll(a,ki,ax) for wi,ki in zip(w,k))
tout=[];MES=[]
for n in ('violet','rose','vert'):
    b0,N,m=z[n]; P=lisse(X[b0:b0+N*m].reshape(N,m,3),1.1)
    # rangs tous les 7 mm environ
    M=int(round(N*.006/.0072)); u=np.arange(M)*N/M; a=u.astype(int); f=(u-a)[:,None,None]
    g=lambda i:P[i%N]
    p0,p1,p2,p3=g(a-1),g(a),g(a+1),g(a+2)
    R=.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3)
    T=np.roll(R,-1,0)-np.roll(R,1,0); T/=np.linalg.norm(T,axis=2,keepdims=True)
    W=np.gradient(R,axis=1); W/=np.linalg.norm(W,axis=2,keepdims=True)
    Nn=np.cross(T,W); Nn/=np.linalg.norm(Nn,axis=2,keepdims=True)
    e=EP/2; V=[];UV=[]; larg=np.linalg.norm(R[:,-1]-R[:,0],axis=1).mean()
    cols=[(j,0,e) for j in range(m)]; cols[0]=(0,.0009,e);cols[-1]=(m-1,-.0009,e)
    prof=cols+[(m-1,0,e*.45),(m-1,0,-e*.45)]+[(j,(.0009 if j==0 else -.0009 if j==m-1 else 0),-e) for j in range(m-1,-1,-1)]+[(0,0,-e*.45),(0,0,e*.45)]
    npr=len(prof)
    for i in range(M):
        for j,dl,y in prof: V.append(R[i,j]+W[i,j]*dl+Nn[i,j]*y); UV.append((i*N*.006/M,j*larg/(m-1)))
    V=np.array(V); F=[]
    for i in range(M):
        for j in range(npr):
            j2=(j+1)%npr; i2=(i+1)%M; F.append((i*npr+j,i*npr+j2,i2*npr+j2,i2*npr+j))
    # sens : normale sortante
    q=V[list(F[0])]; nn=np.cross(q[1]-q[0],q[2]-q[0])
    if nn@Nn[0,0]<0: F=[t[::-1] for t in F]
    MES.append((n,V,F,UV,npr,N*.006)); print(n,len(V),2*len(F),'larg',round(larg,4),flush=True)
# occultants
Av=[];Af=[];k=0
def aj(v,f):
    global k
    Av.extend([tuple(map(float,x)) for x in v]); Af.extend([tuple(int(i)+k for i in t) for t in f]); k+=len(v)
for n,V,F,*_ in MES: aj(V,F)
aj(h['sv'],h['sf']); aj([(-1,0,2),(2,0,2),(2,0,4.2),(-1,0,4.2)],[(0,1,2,3)]); aj([(.012,-1,2),(.012,2,2),(.012,2,4.2),(.012,-1,4.2)],[(0,1,2,3)])
a,b,c,d=.035,.325,2.755,3.335
aj([(a,.03,c),(b,.03,c),(b,.03,d),(a,.03,d),(b,0,c),(b,0,d),(a,0,c),(a,0,d)],[(0,1,2,3),(1,4,5,2),(0,6,4,1),(3,2,5,7)])
bvh=BVHTree.FromPolygons(Av,Af); rng=np.random.default_rng(3)
u1=(np.arange(40)+.5)/40; ph=np.arange(40)*2.399963
loc=np.stack([np.sqrt(u1)*np.cos(ph),np.sqrt(u1)*np.sin(ph),np.sqrt(1-u1)],1)
objs=[]
for n,V,F,UV,npr,L in MES:
    me=bpy.data.meshes.new(n); me.from_pydata([(p[0],-p[2],p[1]) for p in V],[],F); me.update()
    for p in me.polygons: p.use_smooth=True
    uv=me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        r=[me.loops[l].vertex_index for l in p.loop_indices]; w=max(r)-min(r)>npr*3
        for l,v in zip(p.loop_indices,r): uv.data[l].uv=((UV[v][0]+(L if w and v<npr else 0))/2,UV[v][1]/2)
    at=me.color_attributes.new('Color','FLOAT_COLOR','POINT'); cc=[]
    for i,v in enumerate(me.vertices):
        nn=np.array([v.normal[0],v.normal[2],-v.normal[1]]); t=np.cross(nn,[0,1,0] if abs(nn[1])<.9 else [1,0,0]); t/=np.linalg.norm(t); bt=np.cross(nn,t)
        o=V[i]+nn*.0004; s=0
        for q in loc:
            di=q[0]*t+q[1]*bt+q[2]*nn; hh=bvh.ray_cast(Vector(o),Vector(di),.07)
            s+=1 if hh[0] is None else min(1,(hh[3]/.07))**.8*.9
        cc.append(s/40)
    cc=np.array(cc); print(n,'occlusion',np.percentile(cc,[5,25,50,75,95]).round(2),flush=True)
    M=len(V)//npr; g=cc.reshape(M,npr); g=lisse(g,.8); cc=np.clip(.30+.75*g.ravel(),0,1)
    for i,x in enumerate(cc): at.data[i].color=(x,x,x,1)
    mt=bpy.data.materials.new(n); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=dict(violet=(.4,.3,.6,1),rose=(.5,.15,.2,1),vert=(.3,.7,.5,1))[n]; me.materials.append(mt); o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); objs.append(o)
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=o.data.name='elastiques'
# ——— Chiffon (même fichier) : grille affinée à 3,3 mm, hauteurs réduites de moitié au-dessus de l'album
Y=np.load(D+'chiffon.npy'); YB=.0436; Y[...,1]=np.where(Y[...,1]>YB,YB+(Y[...,1]-YB)*.5,Y[...,1])
def affine(A,n):
    N=len(A); u=np.linspace(0,N-1,n); i=np.minimum(u.astype(int),N-2); f=(u-i).reshape(-1,*[1]*(A.ndim-1)); g=lambda k:A[np.clip(k,0,N-1)]
    p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2); return .5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3)
K=74; Y=affine(Y,K).transpose(1,0,2); Y=affine(Y,K).transpose(1,0,2)
V=Y.reshape(-1,3); F=[(i*K+j,i*K+j+1,(i+1)*K+j+1,(i+1)*K+j) for i in range(K-1) for j in range(K-1)]
q=V[list(F[K*20+5])]; nn=np.cross(q[1]-q[0],q[2]-q[0]); print('pan du bas, normale y',nn[1])
if nn[1]<0: F=[t[::-1] for t in F]
Av=[];Af=[];k=0
aj(V,F); aj([(.017,YB,2.5075),(.299,YB,2.5075),(.299,YB,2.7325),(.017,YB,2.7325),(.299,0,2.5075),(.299,0,2.7325)],[(0,1,2,3),(1,4,5,2)]); aj([(-1,0,2),(2,0,2),(2,0,4.2),(-1,0,4.2)],[(0,1,2,3)]); aj([(-.1,-1,2.4985),(.247,-1,2.4985),(.247,.3,2.4985),(-.1,.3,2.4985)],[(0,1,2,3)])
bvh=BVHTree.FromPolygons(Av,Af)
me=bpy.data.meshes.new('chiffon'); me.from_pydata([(p[0],-p[2],p[1]) for p in V],[],F); me.update()
for p in me.polygons: p.use_smooth=True
uv=me.uv_layers.new(name='UVMap')
for p in me.polygons:
    for l in p.loop_indices: v=me.loops[l].vertex_index; uv.data[l].uv=((v//K)/(K-1),(v%K)/(K-1))
at=me.color_attributes.new('Color','FLOAT_COLOR','POINT'); cc=[]
for i,v in enumerate(me.vertices):
    best=0
    # la face qui se voit : celle du dessus
    n0=np.array([v.normal[0],v.normal[2],-v.normal[1]]); n0=n0 if n0[1]>0 else -n0
    t=np.cross(n0,[0,1,0] if abs(n0[1])<.9 else [1,0,0]); t/=np.linalg.norm(t); bt=np.cross(n0,t); og=V[i]+n0*.0006; s_=0
    for q in loc:
        hh=bvh.ray_cast(Vector(og),Vector(q[0]*t+q[1]*bt+q[2]*n0),.05); s_+=1 if hh[0] is None else (hh[3]/.05)**.8*.9
    cc.append(s_/40)
cc=np.array(cc).reshape(K,K); cc=.25*(np.pad(cc,1,'edge')[2:,1:-1]+np.pad(cc,1,'edge')[:-2,1:-1]+np.pad(cc,1,'edge')[1:-1,2:]+np.pad(cc,1,'edge')[1:-1,:-2]); print('chiffon occlusion',np.percentile(cc,[5,50,95]).round(2))
cc=np.clip(.3+.75*cc,0,1); cc[0]*=.82;cc[-1]*=.82;cc[:,0]*=.82;cc[:,-1]*=.82
for i,x in enumerate(cc.ravel()): at.data[i].color=(x,x,x,1)
mt=bpy.data.materials.new('chiffon'); mt.use_backface_culling=False; me.materials.append(mt); oc=bpy.data.objects.new('chiffon',me); bpy.context.scene.collection.objects.link(oc); oc.select_set(True); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=D+'elastiques_brut.glb',export_format='GLB',use_selection=True,export_yup=True,export_normals=True,export_texcoords=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT',export_apply=True)
