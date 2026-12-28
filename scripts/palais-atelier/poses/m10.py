from po import *
A='armoire_etageres'
print(Q[A]['c'])
g=lambda x,y:(x/1.4,1500+y/1.4)
for a,uv in dict(prise_hg=g(188,890),prise_hd=g(240,892),prise_bd=g(255,990)).items(): print(a,pl(A,g(0,0) and uv,'x',2.434))
for a,uv in dict(cable_sort=g(340,455),coin_av=g(412,365),coin_haut=g(385,322),lampe_pied=g(190,497)).items(): print(a,pl(A,uv,'y',.78))
print('bas cable',pl(A,g(580,1490),'y',.01), 'poubelle bord D',pl(A,g(560,1330),'y',.29),'bord G',pl(A,g(190,1310),'y',.29),'haut anse',pl(A,g(408,1215),'y',.29))
