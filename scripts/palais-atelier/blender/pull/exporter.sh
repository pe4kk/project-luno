#!/bin/bash
# ./exporter.sh <nom> [paramètres GEO en plus…] : export Blender (lissage, épaisseur, lumière cuite à 64 passes, ÷ 1,25),
# quantification, couleur en octets RVB -> out/pull_<nom>_c.glb
cd /tmp/atelier/t17/agents/lit/pull/scripts
N=$1; shift
GEO="g_pli45=1 g_avance=0.0 g_rampe=0.002 g_L=0.74 g_nr=60 g_nl=60 g_ka=15 g_e_epaule=0.21 g_epingler=1 g_gap_manche=0.006 g_w_ext=0.8 g_w_int=0.5 g_s_out=0.03 g_D=0.295 g_Ls=0.85 g_devant=0.03 g_rc=0.02 g_l_h=0.12"
python3 pull_export.py -- npz=../out/$N.npz sortie=../out/pull_$N.glb samples=64 $GEO "$@" > ../tmp/export_$N.log 2>&1 || { tail -20 ../tmp/export_$N.log; exit 1; }
tail -4 ../tmp/export_$N.log
B=/tmp/atelier/t17/agents/lit/bl
node $B/quantifier.mjs ../out/pull_$N.glb ../out/pull_${N}_q.glb | tail -1
node $B/couleur3.mjs ../out/pull_${N}_q.glb ../out/pull_${N}_c.glb
ls -l ../out/pull_${N}_c.glb
