#!/bin/bash
# Chaîne complète de la couette (tour 16) : géométrie, cuisson de la lumière, couleur de sommet, glb quantifié.
# Usage : ./chaine16.sh [arguments de couette16.py…]   (NOM=c16 par défaut)
set -e
cd /tmp/atelier/t16/agents/lit/bl
NOM=${NOM:-c16}
SORTIE=couette16
time python3 couette16.py -- apercu=0 sortie=$SORTIE "$@" 2>&1 | grep -E "dedans [1-9]|triangles|boîte|grille|percale|nappe"
node glb2json.mjs ../out/${SORTIE}_brut.glb ../tmp/$NOM.json
time python3 cuire15.py -- quoi=couette samples=${SAMPLES:-256} entree=$NOM 2>&1 | grep -E "cuit"
python3 champ_glb.py $NOM $SORTIE
CHAMP=../tmp/champ_$NOM.npy K_CREUX=${K_CREUX:-0.35} K_RIDE=${K_RIDE:-0.09} python3 couleur15.py $NOM | grep -E "dessus|cavité|écrit"
node ajouter_couleur.mjs ../out/${SORTIE}_brut.glb ../tmp/couleur_$NOM.json ../out/${NOM}_col.glb
node quantifier.mjs ../out/${NOM}_col.glb ../out/couette_$NOM.glb
ls -la ../out/couette_$NOM.glb
