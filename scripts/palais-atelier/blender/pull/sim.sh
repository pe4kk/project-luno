#!/bin/bash
# ./sim.sh <sortie> [paramètres GEO ou SIM en plus…] : simulation du pull aux réglages du tour 12 (w10), image 80.
cd /tmp/atelier/t17/agents/lit/pull/scripts
S=$1; shift
GEO="g_pli45=1 g_avance=0.0 g_rampe=0.002 g_L=0.74 g_nr=60 g_nl=60 g_ka=15 g_e_epaule=0.21 g_epingler=1 g_gap_manche=0.006 g_w_ext=0.8 g_w_int=0.5 g_s_out=0.03 g_D=0.295 g_Ls=0.85 g_devant=0.03 g_rc=0.02 g_l_h=0.12"
SIM="dos=2.182 dos_ep=0.0008 cl=0.77 cr=1.48 i1=300 i2=310 i3=70 vent=0 garde=0 apercu=0 tension=25 comp=4 cisail=4 sdist=0.004 dz0=0.2 dz1=2.0 plaque=0 frot=2 repos_tout=1 air=5 avant=2.04 masse=0.013 flex=3 retrait_zones=1 k_manche=0 k_corps=0 k_blouse=-0.03 allonge_manches=0.03"
python3 pull_sim.py -- $GEO $SIM sortie=$S "$@" > ../tmp/$S.log 2>&1
tail -3 ../tmp/$S.log
