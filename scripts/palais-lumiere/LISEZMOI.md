# Lumière du palais mental

Recalcule `public/documents/palais/murs.png` et `sondes.bin` avec Blender Cycles. À refaire après tout changement de la
chambre (objet déplacé, meuble ajouté, couleur importante changée). Il faut Python 3.13, `pip install bpy numpy pillow`, et
le serveur de développement (`npm run dev`).

Copier ce dossier hors du dépôt (il écrit de gros fichiers à côté de lui), puis, depuis la copie :

1. `NODE_PATH=$(npm root -g) node scene.mjs` : exporte la chambre dans `scene.jsonl` (1 min).
2. `python3 cuire.py murs.npz 0.02 1100 ciel.json 4` : murs, sol, plafond, dessus du bureau et des planches (environ 5 min).
3. `python3 cuire.py grille.npz 0.05 420 ciel.json 4` : points de mesure pour les objets (environ 2 min ; le nom doit
   commencer par « grille »).
4. `python3 exporter.py murs.npz <dépôt>/public/documents/palais/murs.png .7 14.5`
5. `python3 exporter_grille.py grille.npz <dépôt>/public/documents/palais/sondes.bin .7 14.5`

- `ciel.json` : lumière du ciel et de la façade d'en face par tranche de hauteur, ajustée sur les murs de huit photos.
- `.7` et `14.5` : courbe et exposition du téléphone, trouvées sur les mêmes photos.
- `poses.json` : position, angle et focale de l'appareil pour chaque photo (`__palais.photo(c, m, f, l, h)`).
- `atlas_gi.py` et `components/palais/lumiere-murs.ts` décrivent la même disposition : changer les deux ensemble.
- Dimensions de la pièce : `PIECE` et `BAIE` de `chambre-structure.ts`, recopiées dans `atlas_gi.py` et `baie.json`.
