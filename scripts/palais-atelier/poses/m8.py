from po import *
V='vers_porte'; D='depuis_lit'
def y(n,h,**d):
    for a,uv in d.items(): print(f"{n:11s}{a:22s}",pl(n,uv,'y',h))
print('camera VP',Q[V]['c'],'DL',Q[D]['c'])
y(V,.635,carteG=(2041,1262),carteD=(2143,1308),gone_vert_pied=(2178,1305),small_gone=(2240,1328),wof_G=(2255,1345),wof_boite_D=(2340,1386),pompon=(2230,1362),event_pied_G=(2368,1420),event_pied_D=(2485,1485))
y(V,.32,bleu_D_bas=(2174,1573),poche_G=(2193,1573),blanc_bas=(2060,1470),etui_bas_D=(2340,1690),etui_G=(2225,1640),poche_16=(2262,1622))
y(V,.058,cherub_G=(2032,1730),voie_G=(2112,1800),cherub_D=(2205,1845))
