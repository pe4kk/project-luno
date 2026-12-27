# Disposition de l'atlas de lumière : surface -> (origine u,v en mètres dans l'atlas, largeur, hauteur) et point 3D
L,H,P=2.434,2.482,4.485
M=0.06 # marge entre cases (m)
LARG=2*P+3*M; HAUT=H+L+H+4*M
CASES={ # nom: (x0,y0,l,h)
 'biblio':(M,M,P,H),'lit':(2*M+P,M,P,H),
 'plafond':(M,2*M+H,P,L),'sol':(2*M+P,2*M+H,P,L),
 'fenetre':(M,3*M+H+L,L,H),'porte':(2*M+P,3*M+H+L,L,H)}
# Plateaux (dessus du bureau et des planches) : hauteur, x0, x1, z0, z1, axe qui court en largeur dans l'atlas
PLATEAUX={'bureau':(.78,.286,2.146,.037,.672,'x'),**{f'planche{i}':(y+.02,0,.247,1.672,2.791,'z') for i,y in enumerate((.036,.3,.615,.932))}}
CASES['bureau']=(2*M+L,3*M+H+L,1.86,.635)
for i in range(4): CASES[f'planche{i}']=(3*M+P+L,3*M+H+L+i*(.247+M),1.119,.247)
def point(nom,a,b): # a,b en mètres dans la case -> point monde (x,y,z)
    if nom in PLATEAUX:
        y,x0,x1,z0,z1,axe=PLATEAUX[nom]; return (x0+a,y+.0015,z0+b) if axe=='x' else (x0+b,y+.0015,z0+a)
    return {'biblio':(0,b,a),'lit':(L,b,a),'plafond':(b,H,a),'sol':(b,0,a),'fenetre':(a,b,0),'porte':(a,b,P)}[nom]
NORMALES={'biblio':(1,0,0),'lit':(-1,0,0),'plafond':(0,-1,0),'sol':(0,1,0),'fenetre':(0,0,1),'porte':(0,0,-1),**{n:(0,1,0) for n in PLATEAUX}}
