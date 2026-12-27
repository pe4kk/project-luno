# python3 cuire.py <sortie.npz> <m par texel> <spp> <composantes: bandes|json d'émission> : lumière des six surfaces de la pièce
import bpy,sys,json,base64,math,time,numpy as np
from atlas_gi import *
sortie,res,spp,mode=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
t0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; cy=sc.cycles
cy.device='CPU'; sc.render.threads_mode='FIXED'; sc.render.threads=int(sys.argv[5]) if len(sys.argv)>5 else 3
cy.samples=spp; cy.max_bounces=10; cy.diffuse_bounces=10; cy.glossy_bounces=4; cy.transparent_max_bounces=8; cy.sample_clamp_indirect=0; cy.use_adaptive_sampling=False; cy.caustics_reflective=True; cy.caustics_refractive=False
conv=lambda p:(p[0],-p[2],p[1]) # y en haut -> z en haut (Blender)
mats={}
def matiere(c,miroir=False,brillant=0):
    k=(tuple(round(float(x),3) for x in c),miroir,brillant)
    if k in mats: return mats[k]
    m=bpy.data.materials.new(str(len(mats))); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial')
    if miroir: b=nt.nodes.new('ShaderNodeBsdfAnisotropic'); b.distribution='GGX'; b.inputs['Roughness'].default_value=0; b.inputs['Color'].default_value=(.86,.86,.86,1)
    else: b=nt.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs['Color'].default_value=(*[min(.86,max(0,float(x))) for x in c],1)
    nt.links.new(b.outputs[0],o.inputs[0]); mats[k]=m; return m
MUR=(.80,.785,.75); PLAFOND=(.82,.81,.78); SOL=(.36,.235,.125); BOIS=(.43,.23,.10); LAQUE=(.8,.8,.78)
nb=0
for li in open('scene.jsonl'):
    o=json.loads(li)
    pos=np.frombuffer(base64.b64decode(o['pos']),np.float32).reshape(-1,3); idx=np.frombuffer(base64.b64decode(o['idx']),np.uint32)
    mn,mx=pos.min(0),pos.max(0); t=mx-mn
    if o['id']=='' and mx[1]<.1 and min(t[0],t[2])<.02: continue # plinthes : éclairées comme le bas du mur
    if o['id'] in('porte','prises','interrupteur'): continue # contre le mur : éclairés comme lui
    if o['forme']=='ShapeGeometry' and mn[2]>4.4: continue # ressaut du mur de la porte
    if o['forme'] in('ShapeGeometry','PlaneGeometry') and max(t[0]*t[1],t[1]*t[2],t[0]*t[2])>5: continue # murs, sol, plafond : refaits
    for s,c,k in o['groupes']:
        m=o['m'][k] if k<len(o['m']) and o['m'][k] else {'c':(.5,.5,.5),'op':1}
        if m['op']<.9 and not o['id'] in('plante',): continue
        tri=idx[s:s+c if c is not None else None].reshape(-1,3)
        if not len(tri): continue
        u,inv=np.unique(tri,return_inverse=True); v=pos[u]; v=np.stack([v[:,0],-v[:,2],v[:,1]],1)
        me=bpy.data.meshes.new('m'); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); n=len(tri)
        me.loops.add(n*3); me.loops.foreach_set('vertex_index',inv.ravel().astype(np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(n,dtype=np.int32)*3); me.update()
        me.materials.append(matiere(m['c'],o['miroir'])); ob=bpy.data.objects.new(o['id'] or 'x',me); sc.collection.objects.link(ob); nb+=n
print('triangles',nb,'matières',len(mats),round(time.time()-t0,1),'s',flush=True)
# Surfaces cuites : un seul maillage, UV = atlas. Le mur de la fenêtre a son ouverture (baie x 0,102 à 2,346, y ≥ 0,7).
W,Ht=round(LARG/res),round(HAUT/res)
from mathutils import Vector
vs,fs,uvs,mi=[],[],[],[]
def quad(nom,a0,b0,a1,b1):
    c=[(a0,b0),(a1,b0),(a1,b1),(a0,b1)]; p=[Vector(conv(point(nom,*q))) for q in c]; n=(p[1]-p[0]).cross(p[2]-p[0]); N=Vector(conv(NORMALES[nom]))
    if n.dot(N)<0: c=c[::-1]
    x0,y0,_,_=CASES[nom]; i=len(vs); vs.extend(conv(point(nom,*q)) for q in c); fs.append((i,i+1,i+2,i+3)); uvs.extend(((x0+q[0])/LARG,(y0+q[1])/HAUT) for q in c); mi.append({'plafond':1,'sol':2}.get(nom,3 if nom=='bureau' else 4 if nom in PLATEAUX else 0))
b=json.load(open('baie.json'))
for nom in('biblio','lit'): quad(nom,0,0,P,H)
quad('plafond',0,0,P,L); quad('sol',0,0,P,L); quad('porte',0,0,L,H)
for n_ in PLATEAUX: quad(n_,0,0,*CASES[n_][2:])
quad('fenetre',0,0,L,b['y0']); quad('fenetre',0,b['y0'],b['x0'],H); quad('fenetre',b['x1'],b['y0'],L,H)
me=bpy.data.meshes.new('piece'); me.from_pydata(vs,[],fs); uv=me.uv_layers.new(name='uv'); uv.data.foreach_set('uv',np.array(uvs,np.float32).ravel())
for c in(MUR,PLAFOND,SOL,BOIS,LAQUE): me.materials.append(matiere(c).copy())
me.polygons.foreach_set('material_index',mi); piece=bpy.data.objects.new('piece',me); sc.collection.objects.link(piece)
im=bpy.data.images.new('cuit',W,Ht,alpha=False,float_buffer=True); im.colorspace_settings.name='Non-Color'
# Le jour venu du miroir (miroir.py) : chaque surface le renvoie, donc le reste de la pièce en profite
JOUR_M=np.load(sys.argv[6])['M'] if len(sys.argv)>6 else np.zeros((Ht,W,3),np.float32)
imM=bpy.data.images.new('miroir',W,Ht,alpha=False,float_buffer=True); imM.colorspace_settings.name='Non-Color'; imM.pixels.foreach_set(np.concatenate([JOUR_M,np.ones((Ht,W,1),np.float32)],-1).astype(np.float32).ravel()); imM.update()
for m in me.materials:
    nt_=m.node_tree; dif=[q for q in nt_.nodes if q.type=='BSDF_DIFFUSE'][0]; so=[q for q in nt_.nodes if q.type=='OUTPUT_MATERIAL'][0]
    tx=nt_.nodes.new('ShaderNodeTexImage'); tx.image=imM; mu=nt_.nodes.new('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; ca=[q for q in mu.inputs if q.type=='RGBA']; nt_.links.new(tx.outputs[0],ca[0]); ca[1].default_value=dif.inputs['Color'].default_value
    em=nt_.nodes.new('ShaderNodeEmission'); nt_.links.new([q for q in mu.outputs if q.type=='RGBA'][0],em.inputs[0]); ad=nt_.nodes.new('ShaderNodeAddShader'); nt_.links.new(dif.outputs[0],ad.inputs[0]); nt_.links.new(em.outputs[0],ad.inputs[1]); nt_.links.new(ad.outputs[0],so.inputs[0]); m.cycles.emission_sampling='NONE'
    n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n
# Le dehors : boîte noire autour de la pièce (rien n'entre ailleurs que par la fenêtre), ciel par bandes de hauteur
def boite(x0,x1,y0,y1,z0,z1):
    p=[conv(q) for q in((x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1))]
    m=bpy.data.meshes.new('b'); m.from_pydata(p,[],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(2,3,7,6),(0,3,7,4),(1,2,6,5)]); m.materials.append(matiere((0,0,0))); sc.collection.objects.link(bpy.data.objects.new('b',m))
e=.02
boite(-.5,-e,-.5,3,-.26,P+.5); boite(L+e,L+.5,-.5,3,-.26,P+.5); boite(-.5,L+.5,-.5,-e,-.26,P+.5); boite(-.5,L+.5,H+e,3,-.26,P+.5); boite(-.5,L+.5,-.5,3,P+e,P+.5)
for x0,x1,y0,y1 in((-.5,b['x0'],-.5,3),(b['x1'],L+.5,-.5,3),(-.5,L+.5,-.5,b['y0']-.03),(-.5,L+.5,b['h1'],3)): boite(x0,x1,y0,y1,-.26,-.23)
# Le bureau touche l'appui de la fenêtre : pas de jour entre les deux (une raie claire traversait le sol sous le plateau)
q_=bpy.data.meshes.new('jour'); q_.from_pydata([conv(v) for v in((b['x0'],.6,.012),(b['x1'],.6,.012),(b['x1'],.775,.012),(b['x0'],.775,.012))],[],[(0,1,2,3)]); q_.materials.append(matiere((.5,.4,.3))); sc.collection.objects.link(bpy.data.objects.new('jour',q_))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear()
out=nt.nodes.new('ShaderNodeOutputWorld'); bg=nt.nodes.new('ShaderNodeBackground'); nt.links.new(bg.outputs[0],out.inputs[0])
tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sx.inputs[0])
rampe=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMath'); mp.operation='MULTIPLY_ADD'; mp.inputs[1].default_value=.5; mp.inputs[2].default_value=.5; nt.links.new(sx.outputs[2],mp.inputs[0]); nt.links.new(mp.outputs[0],rampe.inputs[0]); nt.links.new(rampe.outputs[0],bg.inputs[0])
lp=nt.nodes.new('ShaderNodeLightPath'); inv_=nt.nodes.new('ShaderNodeMath'); inv_.operation='SUBTRACT'; inv_.inputs[0].default_value=1; nt.links.new(lp.outputs['Is Glossy Ray'],inv_.inputs[1]); nt.links.new(inv_.outputs[0],bg.inputs[1])
w.cycles.sampling_method='MANUAL'; w.cycles.sample_map_resolution=512
# Portail : la lumière du ciel échantillonnée par la vitre
l=bpy.data.lights.new('portail','AREA'); l.shape='RECTANGLE'; l.size=b['x1']-b['x0']; l.size_y=b['h1']-b['y0']; l.cycles.is_portal=True; lo=bpy.data.objects.new('portail',l); lo.location=conv(((b['x0']+b['x1'])/2,(b['y0']+b['h1'])/2,-.2)); lo.rotation_euler=(-math.pi/2,0,0); sc.collection.objects.link(lo)
sin=lambda d: math.sin(math.radians(d))*.5+.5
def ciel(bandes): # [(elev0,elev1,(r,g,b)),…]
    r=rampe.color_ramp; r.interpolation='CONSTANT'
    while len(r.elements)>1: r.elements.remove(r.elements[-1])
    r.elements[0].position=0; r.elements[0].color=(0,0,0,1)
    for a,_,c in bandes:
        x=r.elements.new(max(1e-4,sin(a))) if a>-90 else r.elements[0]; x.color=(*c,1)
    if bandes[-1][1]<90: r.elements.new(sin(bandes[-1][1])).color=(0,0,0,1)
bpy.context.view_layer.objects.active=piece; piece.select_set(True)
sc.render.bake.margin=0; sc.render.bake.use_clear=True
def cuit():
    t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=0,use_clear=True); a=np.empty(W*Ht*4,np.float32); im.pixels.foreach_get(a); print('cuit',round(time.time()-t,1),'s',flush=True); return a.reshape(Ht,W,4)[...,:3].copy()
GRILLE=(14,14,26)
if mode=='bandes':
    B=[-90,-10,5,25,90]; r={}
    for i in range(len(B)-1): ciel([(B[i],B[i+1],(1,1,1))]); r[f'b{i}']=cuit()
    np.savez(sortie,bornes=np.array(B),res=res,**r)
elif sortie.startswith('grille'):
    # Points de mesure : à chaque nœud, 20 petites facettes tournées dans 20 directions (icosaèdre), un texel chacune
    ciel([(a,z,tuple(c)) for a,z,c in json.loads(open(mode).read())])
    nx,ny,nz=GRILLE; M=.02; g=[(-M+(np.arange(n)+.5)/n*(t+2*M)) for n,t in((nx,L),(ny,H),(nz,P))]
    f=(1+5**.5)/2; DIR=np.array([(a,b,c) for a in(-1,1) for b in(-1,1) for c in(-1,1)]+[(0,a/f,b*f) for a in(-1,1) for b in(-1,1)]+[(a/f,b*f,0) for a in(-1,1) for b in(-1,1)]+[(a*f,0,b/f) for a in(-1,1) for b in(-1,1)]); DIR/=np.linalg.norm(DIR,axis=1)[:,None]
    PT=np.array([(x,y,z) for z in g[2] for y in g[1] for x in g[0]]); nt_=len(PT)*len(DIR); C=int(np.ceil(nt_**.5)); print('facettes',nt_,'image',C)
    # nœuds pris dans la matière : la plupart des rayons y touchent l'envers des faces
    from mathutils.bvhtree import BVHTree
    vv,ff=[],[]; dec=0
    for ob in sc.collection.objects:
        if ob.type!='MESH' or ob.name.startswith('b'): 
            if ob.type!='MESH' or ob.data.name.startswith('b'): continue
        me_=ob.data; co=np.empty(len(me_.vertices)*3,np.float32); me_.vertices.foreach_get('co',co); vv.append(co.reshape(-1,3)); ff+= [tuple(v+dec for v in p_.vertices) for p_ in me_.polygons]; dec+=len(me_.vertices)
    arbre=BVHTree.FromPolygons([Vector(v) for v in np.concatenate(vv)],ff); dedans=np.zeros(len(PT),np.float32)
    for i,q in enumerate(PT):
        k=0
        for d_ in DIR:
            dv=Vector(conv(d_)); h_=arbre.ray_cast(Vector(conv(q)),dv,5)
            if h_[0] is not None and h_[1].dot(dv)>0: k+=1
        dedans[i]=k/len(DIR)
    # nœuds collés à une surface (dossier de la chaise…) : à moitié aveugles, ils faisaient une tache sombre ; écartés à 6 cm
    ecartes=0
    for i,q in enumerate(PT):
        if dedans[i]>.3: continue
        for _ in range(3):
            v_=Vector(conv(PT[i])); loc,_n,_i,dist=arbre.find_nearest(v_,.055)
            if loc is None: break
            d_=(v_-loc); d_=d_.normalized() if d_.length>1e-5 else _n; v_=loc+d_*.06; PT[i]=(v_.x,v_.z,-v_.y); ecartes+=1
    print('écartés',ecartes)
    print('dans la matière',(dedans>.3).sum(),'/',len(PT),round(time.time()-t0,1),'s',flush=True)
    e_=.0012; V=[];UV=[]
    for q in PT:
        for d_ in DIR:
            a=np.cross(d_,(0,1,0) if abs(d_[1])<.9 else (1,0,0)); a/=np.linalg.norm(a); b_=np.cross(d_,a); c0=q+d_*.003
            V+= [c0+e_*a,c0+e_*(-.5*a+.866*b_),c0+e_*(-.5*a-.866*b_)]
    V=np.array(V,np.float32); V=np.stack([V[:,0],-V[:,2],V[:,1]],1); n=nt_; ii=np.arange(n); u0,v0=(ii%C+.5)/C,(ii//C+.5)/C; r_=1.2/C
    UV=np.stack([np.stack([u0+r_,v0],1),np.stack([u0-.5*r_,v0+.866*r_],1),np.stack([u0-.5*r_,v0-.866*r_],1)],1).reshape(-1,2).astype(np.float32)
    # (les triangles d'UV se touchent : seul le centre du texel compte)
    UV=np.stack([np.stack([u0+.9/C,v0],1),np.stack([u0-.45/C,v0+.49/C],1),np.stack([u0-.45/C,v0-.49/C],1)],1).reshape(-1,2).astype(np.float32)
    mg=bpy.data.meshes.new('facettes'); mg.vertices.add(n*3); mg.vertices.foreach_set('co',V.ravel()); mg.loops.add(n*3); mg.loops.foreach_set('vertex_index',np.arange(n*3,dtype=np.int32)); mg.polygons.add(n); mg.polygons.foreach_set('loop_start',np.arange(n,dtype=np.int32)*3); ul=mg.uv_layers.new(name='uv'); ul.data.foreach_set('uv',UV.ravel()); mg.update(); mg.validate()
    im2=bpy.data.images.new('g',C,C,alpha=False,float_buffer=True); im2.colorspace_settings.name='Non-Color'
    mf=matiere(MUR).copy(); q_=mf.node_tree.nodes.new('ShaderNodeTexImage'); q_.image=im2; mf.node_tree.nodes.active=q_; mg.materials.append(mf)
    og=bpy.data.objects.new('facettes',mg); sc.collection.objects.link(og); piece.select_set(False); og.select_set(True); bpy.context.view_layer.objects.active=og
    # les facettes n'éclairent rien et ne se voient pas entre elles
    og.visible_diffuse=False; og.visible_glossy=False; og.visible_shadow=False; og.visible_transmission=False
    t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=0,use_clear=True); a=np.empty(C*C*4,np.float32); im2.pixels.foreach_get(a); print('grille',round(time.time()-t,1),'s',flush=True)
    np.savez(sortie,E=a.reshape(-1,4)[:n,:3].reshape(len(PT),len(DIR),3),dir=DIR,res=np.array(GRILLE),dedans=dedans,pt=PT)
else:
    ciel([(a,z,tuple(c)) for a,z,c in json.loads(open(mode).read())]); e_=cuit(); np.savez(sortie,E=e_+JOUR_M,C=e_,M=JOUR_M,res=res)
