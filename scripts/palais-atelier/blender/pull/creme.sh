cd /tmp/atelier/t17/agents/lit/pull/scripts
C="g_pli45=1 g_avance=0.0 g_rampe=0.002 g_nr=60 g_nl=60 g_epingler=1 g_gap_manche=0.006 g_w_ext=0.8 g_w_int=0.5 g_devant=0.03 g_rc=0.02 g_l_h=0.12"
python3 pull_export.py -- npz=../out/c1.npz sortie=../out/creme.glb samples=64 px=2.30 py=-0.033 pz=2.115 habit=creme ep=0 mat=tricot-creme devant_npz=../out/n2.npz $C g_D=0.215 g_evase=0.15 g_derriere=0 g_s_out=0.005 g_s_fin=0.0 g_s_fin_g=0.13 g_L=0.66 g_ka=17 g_Ls=0.74 g_Ls_g=0.88 g_w_poignet=0.15 g_w_cote=0.13 g_rn_col=11 g_col_plat=1 g_e_epaule=0.2 > ../tmp/ex_creme.log 2>&1
