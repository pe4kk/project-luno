# SPP=1100 NOM=18 bash finale18.sh [export] : lumière complète (miroir compris)
cd /tmp/atelier/gi; set -e; N=${NOM:-18}; C=${CIEL:-ciel18.json}; T=${TH:-4}
if [ -n "$1" ]; then mv -f scene.jsonl scene-avant.jsonl; NODE_PATH=$(npm root -g) node masques.js > masques.log 2>&1; ! grep -q ERR masques.log; fi
python3 miroir.py murs 0.02 $C mm$N.npz $T | tail -1
python3 cuire18.py murs$N.npz 0.02 ${SPP:-1100} $C $T mm$N.npz 2>&1 | grep "^cuit"
python3 exporter18.py murs$N.npz murs-$N.png .7 ${K:-14.5} > /dev/null
python3 cuire18.py grille$N.npz 0.02 ${SPPG:-420} $C $T mm$N.npz 2>&1 | grep "^grille\|écart"
python3 miroir.py grille grille$N.npz $C mg$N.npz $T | tail -1
python3 exporter_grille18.py grille$N.npz sondes-$N.bin .7 ${K:-14.5} mg$N.npz
cp murs-$N.png /home/user/project-luno/public/documents/palais/murs.png; cp sondes-$N.bin /home/user/project-luno/public/documents/palais/sondes.bin; echo termine
