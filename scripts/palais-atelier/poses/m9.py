from po import *
k=1500/2576
V='vers_porte'; D='depuis_lit'; P='depuis_porte'; G='biblio_gone'
f=lambda x,y:(1300+x/1.4,700+y/1.4)
def y(n,h,**d):
    for a,uv in d.items(): print(f"{n:11s}{a:22s}",pl(n,uv,'y',h))
y(V,.954,piece=f(912,350),piece_bas=f(912,358),des=f(1000,362),ronde_bas=f(1265,457),pied_boite_G=f(903,332),pied_boite_D=f(1428,480),zweig_coin_av_G=f(1415,560),zweig_coin_av_D=f(1575,592),zweig_ar_D=f(1740,560),supp=f(1590,478))
y(V,.32,ency_G=f(757,985),cosmos=f(780,1008),cosmos_av=f(882,990))
# hauteur des boites: coins haut
print('--- triangulation VP/DL ?')
print(Q[P]['c'])
# plan x=.095 pour les faces
for a,uv in dict(N_hg=f(893,0),N_hd=f(1063,10),luc_bg=f(903,340),oger_hg=f(1237,300),oger_bd=f(1428,482),oger_hd=f(1458,330),milieu_hd=f(1462,185),haut_hd=f(1498,40)).items(): print(a,pl(V,uv,'x',.095))
print('plante gone')
for a,uv in dict(souc_G=(875,340),souc_D=(1103,340),pot_haut_G=(892,165),pot_haut_D=(1100,165),pot_bas=(990,330),lum=(990,155)).items(): print(a,pl(G,uv,'x',.13,k))
for a,uv in dict(zw_G=(638,372),zw_D=(792,372),sup_G=(588,370),sup_D=(638,370),oger_D=(540,370),tortue_G=(88,370),oger_G=(317,370),milieu=(540,245),haut=(540,110)).items(): print(a,pl(G,uv,'x',.15 if a[0]=='z' else .1,k))
