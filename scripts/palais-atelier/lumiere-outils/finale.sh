cd /tmp/atelier/gi
set -e; mv -f scene.jsonl scene-avant.jsonl
NODE_PATH=$(npm root -g) node masques.js > masques.log 2>&1; ! grep -q ERR masques.log; tail -c 60 masques.log; ls -la scene.jsonl
python3 cuire.py murs17.npz 0.02 1100 ciel.json 4 > c1.log 2>&1; grep cuit c1.log
python3 exporter.py murs17.npz murs-17.png .7 14.5 > /dev/null && cp murs-17.png /home/user/project-luno/public/documents/palais/murs.png
python3 cuire.py grille17.npz 0.05 420 ciel.json 4 > c2.log 2>&1; tail -1 c2.log
python3 exporter_grille.py grille17.npz sondes-17.bin .7 14.5 && cp sondes-17.bin /home/user/project-luno/public/documents/palais/sondes.bin
echo termine
