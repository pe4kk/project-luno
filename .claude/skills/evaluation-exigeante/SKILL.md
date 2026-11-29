---
name: evaluation-exigeante
description: Fait évaluer tout Luno, brutalement, par Gabriel, un élève de Première à Louis-le-Grand qui vise une top prépa et veut la meilleure note avec le moins de travail possible. Note sur 10 par catégorie, liste détaillée des problèmes, améliorations et nouvelles fonctionnalités. Avec une note visée en argument (ex. « 9 »), corrige ensuite les problèmes et recommence jusqu'à l'atteindre (3 tours au plus par appel).
---

# Évaluation exigeante de Luno

Argument facultatif : la **note visée** sur 10 (ex. `/evaluation-exigeante 9`). Sans argument :
un seul tour d'évaluation, puis on propose les corrections.

## 1. Préparer

1. Lire `CLAUDE.md` (mémoire du projet) si ce n'est pas déjà fait.
2. Trouver le numéro du tour : le plus grand `N` des fichiers
   `rapports/evaluation-exigeante/tour-N.md`, plus 1 (1 s'il n'y en a pas). Le rapport précédent
   est `tour-(N-1).md`, ou « aucun ».
3. Construire et servir le site :
   `npm run build`, puis `cd out && nohup python3 -m http.server 3210 &` (vérifier avec
   `curl -s -o /dev/null -w "%{http_code}" localhost:3210/` → 200). Si `node_modules` manque :
   `npm ci` d'abord.

## 2. Faire évaluer (sous-agent)

Lancer un sous-agent `general-purpose` (au premier plan si rien d'autre à faire) avec ce prompt :

> Lis le fichier `/home/user/project-luno/.claude/skills/evaluation-exigeante/eleve.md` : c'est ton
> rôle et ta mission, à suivre entièrement. Valeurs à y remplacer : {URL} = http://localhost:3210 ;
> {TOUR} = N ; {RAPPORT} = /home/user/project-luno/rapports/evaluation-exigeante/tour-N.md ;
> {PRECEDENT} = chemin du rapport précédent ou « aucun ». Dossier temporaire pour tes scripts et
> captures : `<scratchpad>/eval-tour-N/`. Prends le temps de tout tester sérieusement.

Ne pas lui dire ce qui a été corrigé de façon à l'influencer : il revérifie lui-même à partir du
rapport précédent.

## 3. Après le rapport

1. Lire `tour-N.md` en entier. Vérifier les affirmations graves avant d'y croire (un « bug » peut
   venir de son script Playwright) : reproduire les problèmes Bloquants et Gênants.
2. Ajouter une ligne à `rapports/evaluation-exigeante/historique.md` (créer le tableau s'il
   n'existe pas) : `| N | date | note globale | notes par catégorie (abrégées) | 3 problèmes majeurs |`.
3. Commiter et pousser le rapport et l'historique.
4. Dire à l'utilisateur, en français simple : la note globale et son évolution, le tableau des
   notes, les problèmes les plus graves (vérifiés), les nouvelles fonctionnalités proposées, et le
   lien vers le rapport. Pas de notation de Luno dans le chat.

## 4. Corriger et recommencer (si une note visée est donnée)

Si la note globale est sous la note visée :

1. Classer les problèmes vérifiés par gain de note / effort. Corriger d'abord les Bloquants, les
   erreurs de contenu (principe 9 de `CLAUDE.md` : refaire les calculs, vérifier les dates et
   citations) et les catégories à poids 2 (Rendement, Exactitude, Fidélité).
2. Respecter `CLAUDE.md` : principes des contenus, thèmes et jetons de couleur, fluidité sur
   téléphone (opacity et transform seulement), tests à 320 px et sur iPhone 13, versions des
   chapitres augmentées quand le contenu publié change, mémoire mise à jour.
3. **Demander à l'utilisateur avant** : une nouvelle fonctionnalité importante, un changement de
   design visible (proposer des maquettes, comme d'habitude), toute suppression de contenu, et
   tout ce qui toucherait ses données ou son compte. Le reste (bugs, contenus faux, frictions)
   se corrige directement.
4. `npx tsc --noEmit`, `npm run lint`, vérification visuelle Playwright des écrans touchés,
   commit et push sur `main` (le site se redéploie).
5. Revenir à l'étape 1 pour un nouveau tour. S'arrêter quand la note visée est atteinte, après
   3 tours dans le même appel, ou si la note ne monte plus (dire pourquoi et ce qui bloque).

## Notes

- Le prompt de l'élève est dans `eleve.md` : le modifier pour changer ses exigences (garder les
  catégories et leurs poids pour que les notes restent comparables d'un tour à l'autre).
- Un ancien testeur plus indulgent existe : `scripts/eleve-testeur.md` (Inès, 6 tours, 7,0 → 8,8).
