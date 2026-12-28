# Atelier du palais mental

Scripts qui ont servi à fabriquer la chambre 3D (18 tours, décembre 2026), sauvés du dossier de travail d'une session.
Ils sont livrés **tels quels** : le site ne les utilise pas, ils ne passent ni par `tsc` ni par `lint`. La recette de la
lumière est à part, dans `scripts/palais-lumiere/` (elle, documentée et à jour).

**Chemins** : tout est écrit pour `/tmp/atelier`. Y copier ce dossier et adapter les chemins de sous-dossiers
(`t17/agents/lit/bl` = `blender/lit`, `ph/` = les photos, etc.). Il faut Python 3.13 avec `bpy numpy scipy pillow`, et
gltf-transform et sharp pour les `.mjs`.

**Photos (privées, jamais dans ce dépôt)** : dans son stockage Supabase, `demandes/<compte>/palais/photos/<nom>.jpg`.
Les 15 photos de référence gardent les noms utilisés partout (`vers_porte`, `vers_lit`, `depuis_porte`, `depuis_lit`,
`pc_caisse`, `miroirs`, `armoire_etageres`, `armoire_penderie`, `biblio_gone`, `biblio_cosmos`, `boites`, `chevet`,
`lit_cote`, `lit_pied`, `poster`) ; `c1` à `c4` = gros plans ; `tuile-droite` = morceau de façade d'en face lu par
`atlas.py`. Rapports et consignes des tours 17 et 18 : `palais/archive/rapports-tours-17-18.pdf`.
Dans une session de l'environnement `project-luno`, le proxy met la clé :
`curl -H "apikey: x" https://jexdghinuyirmyebfxvp.supabase.co/storage/v1/object/demandes/<compte>/palais/photos/vers_porte.jpg -o vers_porte.jpg`

| Dossier | Contenu |
|---|---|
| `photos/` | `atlas.py` (image privée `chambre-photos-vN.jpg`), `hd.py` (couvercles fins), `rectifie.py` (redresser un coin de photo) |
| `poses/` | calibrage des photos ensemble (résultat : `scripts/palais-lumiere/poses.json`) |
| `lumiere-outils/` | `essai.js` et `duo.py` (3D et photo côte à côte, l'outil principal), ajustement du ciel, mesures |
| `captures/` | `eval-captures3.js` et `capB.js` (captures pour les juges), `bloc.js`, `cons.js`, `scroll.js` (gel au chargement) |
| `blender/lit` | couette (`couette17.py`, `maille17.py`), oreiller |
| `blender/oreiller-couette-t18` | dernière retouche de `couette.glb` et `oreiller.glb` (`ecrire.mjs`) |
| `blender/pull` | pulls simulés |
| `blender/elastiques` | élastiques et chiffon (`sim.py`, `mailler.py`) ; `blender/sac-elastiques` : leur sac |
| `blender/sac`, `trousse`, `casque` | un modèle chacun (`sac17.py`, `trousse17.py`, `construire_casque.py`) |
| `blender/chaise-suspension` | `chaise17.py`, `suspension16.py`, puis `fix-chaise.py` (pieds qui traversaient la coque) |
