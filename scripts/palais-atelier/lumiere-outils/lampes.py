import numpy as np,sys; from atlas_gi import *; from PIL import Image
im=np.asarray(Image.open('mursp.png')).astype(float)/255; T=np.where(im<=.04045,im/12.92,((im+.055)/1.055)**2.4)*1.25; T=T[::-1]; res=HAUT/T.shape[0]
XF=.483; F=(.18+.03,.786-.03,.7,2.22); SP=np.array([XF,3.28,-1.5]); TG=np.array([XF,.55,1.42])
def spot(P,N,I=30,ang=.66,pen=.75,sp=SP,tg=TG):
    D=sp-P; d=np.linalg.norm(D); D/=d; a=(sp-tg)/np.linalg.norm(sp-tg); c=D@a; c0,c1=np.cos(ang),np.cos(ang*(1-pen)); t=np.clip((c-c0)/(c1-c0),0,1); t=t*t*(3-2*t); return I*max(0,D@N)/d**2*t
def rect(P,N,L=4.2,n=8):
    s=0; Nl=np.array([0,1.15-1.46,2.]);Nl/=np.linalg.norm(Nl); dA=(F[1]-F[0])*(F[3]-F[2])/n**2
    for x in np.linspace(F[0],F[1],n*2+1)[1::2]:
        for y in np.linspace(F[2],F[3],n*2+1)[1::2]:
            D=np.array([x,y,.02])-P; d=np.linalg.norm(D); D/=d; s+=max(0,D@N)*max(0,-D@Nl)/max(d*d,1e-3)*dA
    return s*L
if __name__=='__main__':
    for n,pts in {'biblio':[(z,y) for z in(.5,1,1.5,2.2,3,3.8) for y in(.4,1.2,2.2)],'lit':[(z,y) for z in(2.6,3.2,4.) for y in(1.,1.6,2.3)],'porte':[(x,y) for x in(.4,1.2,2.) for y in(.6,1.4,2.2)],'plafond':[(z,x) for z in(.5,1.5,3,4) for x in(.5,1.9)],'sol':[(z,x) for z in(1.,2,3,4) for x in(.8,1.4)]}.items():
        for a,b in pts:
            P=np.array(point(n,a,b),float); N=np.array(NORMALES[n],float); x0,y0,_,_=CASES[n]; t=T[int((y0+b)/res),int((x0+a)/res)]; s,r=spot(P,N)*.86/np.pi,rect(P,N)*.86/np.pi
            print(f'{n:8s} {a:.1f} {b:.1f}  calculé {t.round(3)}  projecteur {s:.3f} vitre {r:.3f}  direct/calculé {(s+r)/t.mean():.2f}')
