#!/bin/bash
# Chaîne complète de la couette : géométrie, cuisson de la lumière, couleur de sommet, glb quantifié.
set -e
cd /tmp/atelier/t16/agents/lit/bl
python3 couette15.py -- apercu=0 "$@" 2>&1 | grep -E "dedans [1-9]|triangles|boîte|grille"
node glb2json.mjs ../out/couette15_brut.glb ../tmp/c15.json
python3 cuire15.py -- quoi=couette samples=256 2>&1 | grep -E "cuit"
python3 champ_glb.py c15
CHAMP=../tmp/champ_c15.npy K_CREUX=${K_CREUX:-0.35} K_RIDE=${K_RIDE:-0.09} python3 couleur15.py c15 | grep -E "dessus|cavité|écrit"
node ajouter_couleur.mjs ../out/couette15_brut.glb ../tmp/couleur_c15.json ../out/c15_col.glb
node quantifier.mjs ../out/c15_col.glb ../out/couette.glb
ls -la ../out/couette.glb
