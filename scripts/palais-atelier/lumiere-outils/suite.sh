cd /tmp/atelier/gi
until [ -f grilleq.npz ]; do sleep 2; done; sleep 1
python3 exporter_grille.py grilleq.npz sondes-q.bin .7 14.5 && cp sondes-q.bin /home/user/project-luno/public/documents/palais/sondes.bin
DSF=1 NODE_PATH=$(npm root -g) node essai.js e9 depuis_porte,depuis_lit,pc_caisse,biblio_cosmos,vers_porte '[{}]'
echo termine
