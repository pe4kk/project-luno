from po import *
k=1500/2576; G='biblio_gone'; C='biblio_cosmos'
def y(n,h,**d):
    for a,uv in d.items(): print(f"{n[7:]:7s}{a:22s}",pl(n,uv,'y',h,k))
print('— dessus'); y(G,.954,boite_vert_G=(325,372),boite_vert_D=(540,370),rond=(385,373),support=(615,370),zweig_G=(638,374),zweig_D=(792,374),souc_G=(885,367),souc_D=(1095,364),souc_bas=(990,367)); y(C,.954,boiteG_bas=(462,205),boiteD_bas=(1135,228),rond=(975,223),supp_G=(1190,232),supp_D=(1250,232),zweig_G=(1325,238))
print('— b3'); y(G,.635,grisham_hidden=(215,735),wof_G=(510,735),lotr_G=(1030,718),lotr_D=(1100,718),event_G=(735,745),event_D=(905,747),pompon=(543,768),carteG=(221,765),carteD=(402,755),carte2=(1074,765)); y(C,.635,tinD_G=(548,625),tinD_D=(703,647),tinG_G=(470,575),tinG_D=(540,590),bouch=(515,603),carteG=(752,638),carteD=(940,656),gone_G=(955,638),wof_D=(1290,680),pompon=(1100,688))
print('— b2'); y(G,.32,blanc_G=(45,1045),blanc_D=(240,1040),bleu_G=(255,1030),bleu_D=(452,1030),poche_G=(475,1047),poche_D=(812,1040),etui_G=(612,1100),etui_D=(790,1117)); y(C,.32,ency_G=(410,955),ency_D=(463,963),cosmos_D=(530,905),blanc_G=(540,900),blanc_M=(625,908),blanc_D=(722,921),bleu_D=(925,955),poche_G=(950,975),poche_D=(1330,1053),etui_G=(1118,1058),etui_D=(1335,1125))
print('— hauteurs (tri)')
for a,g,c in [('grisham haut G',(212,484),(778,350)),('hawthorne G bas',(470,520),(1022,408)),('hawthorne D haut',(690,470),(1278,370)),('event tête',(862,512),(1500,437)),('event manche bout',(520,681),(1070,595)),('poche haut G',(436,868),(938,787)),('blanc haut D',(247,940),(730,815)),('bleu haut D',(460,935),(935,850)),('carte haut G',(222,645),(763,512)),('carte haut D',(405,634),(951,525)),('zweig coin',(638,352),(1262,218)),('mur-pot rebord?',(0,0),(0,0))][:-1]: print(f"{a:20s}",*tri((G,g,k),(C,c,k)))
