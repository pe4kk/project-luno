# Évaluation exigeante de Luno, tour 2 (Gabriel, Première, Louis-le-Grand)

Date du test : dimanche 29 novembre 2026, après le commit `6bdc00b` (« corrections du tour 1 »).
Site servi sur `http://localhost:3210` : **construit avant le commit `5b24eae`** (frise « Zoom sur 1789 »), donc ce correctif n'est pas dans ce que j'ai testé (`out/version.json` = `687ad085a063`).
Appareils : iPhone 13 émulé (usage principal), ordinateur 1440 × 900, 320 px, 1920 × 1080, thèmes clair et sombre. Navigateur neuf à chaque scénario, état conservé quand il le fallait.
Scripts et captures : `/tmp/claude-0/-home-user-project-luno/cd524269-bf33-529e-98ec-e475de4ec772/scratchpad/eval-tour-2/` (captures dans `c/`).

---

## 0. Suivi des problèmes du tour 1

| N° | Problème du tour 1 | Statut | Ce que j'ai vu ce tour |
|---|---|---|---|
| P1 | Plan du DST d'histoire : une seule QP rédigée, trois files pour le même cours | **En grande partie corrigé** | Une seule file « Apprendre le cours (51 notions) », un sujet rédigé lundi, « Plan express » mardi, « Un sujet complet en conditions réelles » (90 min) mercredi. Restent : pas de chrono dans Rédiger alors que le plan dit « chrono lancé », aucun moyen de savoir quel sujet est déjà fait (voir N2), charge en dents de scie (mardi 39 min, mercredi 1 h 49). |
| P2 | Les plans de révision s'ignorent | **En partie** | Chaque jour affiche « Avec tes autres évals : environ … » et « Jour d'éval », mais rien n'est arbitré : avec mes trois évals préparées, mercredi = **3 h 57**, et jeudi (jour du DST d'histoire) contient **deux interros blanches de 60 min** (chimie et Newton). Voir N3. |
| P3 | Corrigé « instabilité » hors bornes, sans Varennes | **Corrigé** | I.A : Varennes (20-21 juin 1791) ; I.B : 20 avril 1792, 10 août 1792, 21 septembre 1792. Varennes ajouté en carte et en date. |
| P4 | Corrigé avec tirets contre le barème « pas de tirets » | **Corrigé** (une nouvelle contradiction, N7) | Les plans sont en paragraphes-arguments. Mais « Napoléon, héritier ou fossoyeur » a trois sous-parties par partie alors que le barème fait cocher « Deux sous-parties titrées ». |
| P5 | Trous sur des mots banals | **En partie** | Plus de « contre », « devant », « environ ». Restent : « famille » (deux fois), « France », « arrêté » (participe), et le doublon que j'avais signalé : fête de la Fédération, « le sentiment de ___ » = « nation », qui apparaît plus loin dans la même phrase (« la réconciliation du roi avec la nation »). |
| P6 | Pas de « De tête » le premier jour | **Corrigé** | Dès la 2e manche, deux notions reviennent « De tête », sans compter comme maîtrise. |
| P7 | Formule affichée dans la liste des Calculs | **Corrigé** | La liste dit « Calcule V, en mL ». |
| P8 | Interro blanche de chimie sans tableau d'avancement | **En partie** | Toujours 8 définitions + 2 calculs ; le calcul « Dihydrogène formé par l'aluminium » demande maintenant de trouver un réactif limitant qui change, mais on ne dresse jamais de tableau et aucun problème rédigé n'est posé. |
| P9 | Comité de salut public : deux dates | **Corrigé** | « créé le 6 avril 1793 et dominé par Robespierre à partir de juillet 1793 ». |
| P10 | Bug UTC dans Apprendre | **Corrigé** | Plus aucun `toISOString().slice(0, 10)` dans `components/exercices/Apprendre.tsx` ni `lib/apprendre.ts`. |
| P11 | Frise « Zoom sur 1789 » qui se chevauche | **Corrigé dans le dépôt, pas dans le site servi** | Le commit `5b24eae` déplace les étiquettes, mais le site testé montre toujours « AboliMarche des femmes » (`c/h1_crop.png`). Il faut reconstruire. |
| P12 | Bac sur iPhone : le premier écran ne montre pas le texte | **Pas corrigé** | `c/bac_o_bac_t_rimbaud_a_la_musique.png` : carte « Français » + 4 onglets + fil + titre + 3 modes + filtres ; premier vers sous la barre. Pareil pour l'immeuble de Pot-Bouille. |
| P13 | « Continuer » caché sous la barre dans Apprendre | **Corrigé** | Caché à 600 ms après « Vérifier », visible à 1,8 s : la page défile. |
| P14 | Six erreurs de fond isolées | **Corrigé** (les six) | Charleville, mesures sociales (« seulement proclamés par la Constitution de l'an I »), 18 brumaire (Saint-Cloud le 19), 2e loi de Newton (« somme des forces… pas nulle »), « dominé par », fin de la Terreur expliquée. |
| P15 | Message d'unité « SI » faux | **Corrigé** | « on attend le résultat en mL ». |
| P16 | Réactif limitant toujours le même | **Corrigé** | n₀(H⁺) de 6,0 à 18,0 mmol, la méthode ne conclut plus d'avance. |
| P17 | Interro blanche : mots clés absurdes, réponses vides à noter | **En partie** | Réponse vide = « Faux » automatiquement, racine (« votent » = « vote »). Mots clés encore creux : « avait », « Certains », « compliquée », « maintenant », « Instauré », « manque » compté deux fois (Disette). |
| P18 | Série sans présélection | **Corrigé** | H1 présélectionné (DST J-4). |
| P19 | Calendrier : texte périmé, doublon, maths absentes | **En partie** | « Rédiger » au lieu de « Problèmes », doublon du 10/12 fondu. Le DST de maths du jeu. 3/12 (2 h) n'apparaît toujours pas (`Mathématiques`, `parDefaut: false`, alors que j'ai un chapitre de maths). |
| P20 | Petits défauts d'interface | **En grande partie pas corrigé** | Corrigé : l'énoncé dit maintenant « rédige l'introduction et le plan détaillé, ou toute la copie en mode développé ». Pas corrigé : raccourcis clavier de la révision indiqués nulle part ; 320 px « DST : q… / DST : m… / Éval : le … » (`c/w320crop.png`) ; Recherche « derivee » donne d'abord « la dérive de l'économie de l'attention » ; sauvegarde de 1,22 Mo ; carte « Qui a inventé le calcul différentiel ? » toujours dans les flashcards de maths. |

Bilan du suivi : 11 corrigés, 6 en partie, 3 non corrigés (P12, P20, et P11 tant que le site n'est pas reconstruit).

---

## 1. Notes

**Note globale : 7,7 / 10** (tour 1 : 7,1)

| Catégorie | Note | Pourquoi |
|---|---|---|
| Première impression | 8 | J-4 et « Préparer cette éval » en 5 s, design superbe ; mais « Interro blanche » proposé en raccourci pour un DST de question problématisée, et la carte « DST cette semaine » illisible à 320 px. |
| Design et beauté | 8,5 | Toujours le plus beau site scolaire que je connaisse, clair et sombre ; la frise 1789 qui se chevauche est encore dans le site servi. |
| Fluidité et performance | 8 | 0 erreur de console sur ~45 écrans, aucun débordement horizontal (390, 320, 1440, 1920), page prête en ~2 s en local ; jamais testé sur un vrai iPhone. |
| Navigation et ergonomie | 7,5 | Série présélectionne le DST, « Continuer » revient en vue ; mais l'en-tête de matière mange toujours le premier écran du Bac et de Pot-Bouille sur iPhone. |
| **Rendement (temps → note)** ×2 | 7 | Gros progrès : une seule file de cours, et le plan d'histoire fait enfin rédiger 3 sujets ; mais pas de chrono, pas de suivi des sujets faits, Exos types absents des plans de physique, « Revoir 1 carte » = 10 min par jour, et 3 h 57 la veille du DST. |
| Révision et mémorisation | 8 | « De tête » dès le premier jour et des trous plus pertinents ; mais « C'était juste » passe sans confirmation à 5 mots clés sur 10 alors que l'idée centrale manque. |
| Entraînement et exercices | 7,5 | Calculs impeccables (valeur, unité, c.s. ; réactif limitant variable) ; l'interro blanche ne pose toujours ni tableau d'avancement ni problème. |
| Rédaction | 7,5 | Corrigés relus, bornes et forme justes, deux modes et corrigé complet : très bon ; mais 21/21 « Tout y est » avec une copie vide, et une contradiction plan/barème (3 sous-parties contre « deux sous-parties »). |
| **Exactitude des contenus** ×2 | 8 | Les erreurs du tour 1 sont corrigées ; j'ai revérifié 40 flashcards, 18 exercices, 2 problèmes, 3 sujets corrigés et 15 citations de Rimbaud sans trouver de faute de fond. |
| **Fidélité aux profs et au bac** ×2 | 7,5 | Le corrigé « instabilité » colle enfin à la méthode de la prof ; mais les corrigés citent toujours des faits absents du cours de Luno (Concordat, plébiscites, levée en masse, journaux de 1800), et l'interro blanche d'histoire interroge « No man's land » (une définition de la Grande Guerre). |
| Organisation | 7 | Calendrier et À faire sans faute, plans par format d'épreuve ; mais les plans additionnent la charge sans arbitrer, et le DST de maths du 3/12 manque toujours. |
| Fiabilité | 8,5 | Bug UTC corrigé, rien perdu (tâches, DST, plans), aucune erreur JS ; mais le site servi n'a pas le dernier correctif et l'auto-notation accepte une copie vide. |

Moyenne pondérée : (8 + 8,5 + 8 + 7,5 + 2×7 + 8 + 7,5 + 7,5 + 2×8 + 2×7,5 + 7 + 8,5) / 15 = 115,5 / 15 = **7,7**.

---

## 2. Problèmes (du plus grave au moins grave)

Numérotation : « N » = nouveau ce tour, « P » = repris du tour 1.

### N1. Rédiger : 21/21 « Tout y est » pour une copie vide — Gênant (rédaction, fiabilité, principe 11)
- Écran : S'exercer → Rédiger → « Question problématisée : l'instabilité politique (1791-1799) », iPhone.
- Étapes : à chaque étape, ne rien écrire, toucher « Voir ce que ton prof attend », cocher tous les critères, « Étape suivante », puis « Voir mon résultat ».
- Attendu : Luno refuse de compter une étape sans texte (ou au moins le signale : « tu n'as rien écrit à cette étape »).
- Obtenu : « TA COPIE 21 / 21 — Tout y est : c'est la copie que ton prof attend. » (`c/qp_result.png`). C'est exactement l'illusion de maîtrise que le principe 11 veut éviter : je peux « faire » 8 QP en 10 minutes et croire que je suis prêt.
- Correction : désactiver les cases d'une étape tant que la zone fait moins de ~15 mots (sauf « Analyser le sujet », 5 mots), et pour une partie, vérifier au moins un motif de date (`\b1[78]\d\d\b`) par sous-partie ; afficher « Note non comptée : copie vide à l'étape X ».

### N2. Le plan promet un chrono et « un sujet que tu n'as pas encore fait », Luno ne fournit ni l'un ni l'autre — Gênant (rendement)
- Écran : `/preparer/?d=cal-17` (« Plan express : un autre sujet en 20 minutes … chrono lancé », « Un sujet complet en conditions réelles … en 90 min »), puis `/exercices/?mode=problemes&dst=cal-17`.
- Obtenu : aucun chronomètre dans Rédiger (`grep -i chrono components/exercices/Probleme.tsx` : rien) ; après avoir terminé « l'instabilité » (21/21), la liste ne montre rien (ni coche, ni note) : impossible de savoir lequel des 8 sujets « je n'ai pas encore fait ». Le lien `?dst=cal-17` affiche aussi tous les sujets de physique, de français et d'HGGSP.
- Correction : (1) un chrono facultatif en haut du lecteur (20 min / durée du DST, réglé par le lien du plan, `&chrono=20`) qui s'arrête à « Voir mon résultat » ; (2) garder le meilleur score par sujet (comme `exos` des Exos types) et l'afficher dans la liste (« Fait · 18/21 ») ; (3) avec `dst=`, ne montrer que les chapitres du DST, et ouvrir directement le premier sujet non fait.

### N3 (suite de P2). Trois plans qui s'additionnent sans arbitrage : 3 h 57 la veille du DST, deux interros blanches le jour du DST — Gênant (organisation, rendement)
- Écran : `/preparer`, préparer le DST d'histoire (jeu. 3/12), l'éval de chimie et le DST Newton (ven. 4/12), iPhone.
- Obtenu : histoire mercredi « environ 1 h 49 · Avec tes autres évals : environ 3 h 57 ce jour-là » ; jeudi, jour du DST d'histoire, le plan de chimie ET le plan de Newton posent chacun « Faire une interro blanche · 60 min » (« Jour d'éval : DST : question problématisée… Avec tes autres évals : environ 2 h 48 »). Le conseil affiché est générique et contredit le plan d'histoire : « Priorité : les définitions, puis une ou deux manches « Apprendre » et l'interro blanche ».
- Correction : un répartiteur commun (`repartir()` appelé sur l'union des étapes des DST préparés) avec un plafond quotidien (1 h 30 par défaut, réglable) ; interdiction de poser une étape de plus de 30 min un jour d'éval ou la veille d'une autre éval ; fusionner les deux interros blanches de physique (même vendredi) en une seule « interro blanche chap. 3 + 9 + 13 ».

### N4. « Revoir les 1 autres cartes » : 10 minutes par jour pour une carte — Gênant (rendement) / Détail (langue)
- Écran : `/preparer/?d=pub-pc-eval-avancement-2026-12-04`, iPhone.
- Obtenu : chaque jour « Revoir les 1 autres cartes · Méthodes et exemples, hors quiz … · 10 min », soit 50 min sur la semaine pour une seule carte ; et la phrase est fautive.
- Correction : durée proportionnelle (≈ 20 s par carte, minimum 2 min), regrouper dans « Apprendre le cours » quand il y a moins de 5 cartes, et accorder (« Revoir l'autre carte » / « les N autres cartes »).

### N5. Exos types absents des plans de physique-chimie — Gênant (rendement, fidélité)
- Écran : plans de l'éval « tableau d'avancement » et du DST Newton.
- Obtenu : les plans proposent fiche, Apprendre, série, calculs, « Rédiger un problème » (30 min, une fois) et interro blanche, mais jamais l'onglet « Exos » du chapitre (« La combustion du méthane », « Le fil de cuivre dans le nitrate d'argent »), qui sont les exercices les plus proches d'un vrai sujet (tableau complet, limitant, bilan, stœchiométrie) et ont un suivi « réussi seul / avec la correction / raté ».
- Correction : pour une « Éval avec exercices » d'un chapitre qui a des Exos types, une étape « Exo type conseillé (sujet → ma copie → correction) » l'avant-veille et une étape « Refaire les types ratés » la veille, à la place d'une des interros blanches.

### N6. Interro blanche d'histoire : 14 définitions, dont « No man's land » — Gênant (fidélité, pertinence)
- Écran : accueil → « Interro blanche » (raccourci de la carte du DST d'histoire) → `/exercices/?mode=interro&dst=cal-17`.
- Obtenu : 14 « Donne la définition : … » ou « Énonce : … », dont « Donne la définition : No man's land » (« Espace inoccupé compris entre les premières lignes de deux belligérants (Larousse) », `contenu/histoire-terreur.ts` ligne 105), et « Énonce : Les Lumières (XVIIIe siècle) » (« énonce » pour une définition). Le DST est une question problématisée : une interro de définitions n'est pas le format, et « No man's land » est une notion de la Grande Guerre (si la prof l'a vraiment employée comme image, c'est un détail de fiche, pas une définition à réciter : principe 12).
- Correction : retirer « No man's land » de Déf et du quiz (le garder en remarque de fiche s'il vient bien de la prof) ; pour un DST de rédaction, que le bouton « Interro blanche » de l'accueil ouvre plutôt « Un sujet complet chronométré » ; remplacer « Énonce » par « Donne la définition » pour les entrées de type propriété qui ne sont pas des lois.

### N7. Barème contredit par le corrigé : trois sous-parties contre « Deux sous-parties titrées » — Gênant (rédaction)
- Écran : Rédiger → « Question problématisée : Napoléon, héritier ou fossoyeur de la Révolution ? », étapes « Partie I » et « Partie II » (`contenu/histoire-sujets-corriges.ts`).
- Obtenu : le corrigé a « A. Un pouvoir pris par la force / B. Un pouvoir personnel, puis héréditaire / C. Des conquêtes de la Révolution remises en cause » et « A / B / C » en partie II, tandis que la liste à cocher (`CRITERES_PARTIE`) dit « Deux sous-parties titrées » et la consigne « Deux arguments par sous-partie suffisent ».
- Correction : soit un critère « Deux ou trois sous-parties titrées » pour ce sujet, soit fusionner I.C dans I.B et II.C dans II.B. Vérifier les huit sujets contre leurs critères (script : compter les lignes `^[A-C]\. ` par partie).

### N8. « De tête » : « C'était juste » accepté sans confirmation à 50 % des mots clés, idée centrale manquante — Gênant (révision, principe 11)
- Écran : S'exercer → Apprendre → H1, palier « De tête », iPhone.
- Étapes : « Qu'est-ce que la Grande Peur ? » → taper « Pendant l'été 1789, des révoltes dans les campagnes : les paysans pillent les châteaux et » → « Comparer au cours ».
- Obtenu : « Mots clés retrouvés : 5 / 10 · il manque brûlent, titres, seigneuriaux, notés, privilèges » ; un toucher sur « C'était juste » → « Juste ! » sans confirmation. Or ce qui manque, c'est justement le sens (on brûle les titres où sont notés les droits seigneuriaux). Même chose pour le Directoire : 12/17, il manque « jacobins, coup, État, Bonaparte » (la fin du régime), accepté. Les mots clés comptés restent bruités (« notés », « finit », « coup »).
- Correction : confirmation dès que moins de 70 % des mots clés sont retrouvés, et toujours si un **terme d'un recto du chapitre** présent dans le verso manque (ici « privilèges », « Bonaparte ») ; ajouter « notés, finit, avait, certains, maintenant, compliquée, instauré » aux mots vides et dédoublonner (« manque » compté deux fois dans « Disette »).

### N9. Les corrigés citent toujours des faits absents du cours de Luno — Gênant (fidélité)
- Fichier : `contenu/histoire-sujets-corriges.ts` (l'en-tête le reconnaît : « quelques connaissances classiques sûres s'y ajoutent (Olympe de Gouges…, levée en masse, Concordat de 1801, plébiscites, journaux supprimés sous le Consulat… ) »).
- Obtenu : Recherche « Concordat », « plébiscite », « levée en masse » : uniquement dans les corrigés, ni carte, ni date, ni fiche. Si je les recopie au DST, je les ai appris nulle part ailleurs ; si la prof ne les a pas traités, ce sont des exemples hors cours.
- Correction : pour chaque fait d'un corrigé, soit une date (`importance: 2`) et une carte « exemple », soit le retirer ; marquer dans le corrigé les exemples « hors cours, bonus » d'une autre couleur.

### P12. Bac et Pot-Bouille sur iPhone : en-tête qui mange l'écran — Gênant (navigation), pas corrigé
- Voir tour 1 : toujours vrai (`c/bac_o_bac_t_rimbaud_a_la_musique.png`, `c/bac_o_bac_t_pot_bouille_v_immeuble.png`). Correction inchangée : dans une vue de texte ou d'œuvre, réduire l'en-tête de matière à une ligne « ← Bac · La poésie » et coller les modes en barre compacte.

### N10. Trous : il reste des mots banals et un doublon — Gênant (révision), suite de P5
- Relevé sur 4 manches : « Louis XVI tente de fuir Paris avec sa ___ » (famille) ; « la ___ royale est ramenée » (famille) ; « donné une ___ à la ___ » (constitution, **France**) ; « il est ___ à Varennes » (arrêté, participe) ; « le sentiment de ___ … la réconciliation du roi avec la nation » (nation, en double dans la phrase) ; « La ___ (___ législatif) » (pouvoir).
- Cause : `fois(m)` compte dans `cles` (déjà dédoublonnés), pas dans le texte du verso ; les participes en « -é » passent `VERBE_CONJUGUE`.
- Correction : compter les occurrences dans le verso entier (`texte.match(new RegExp(m, "gi")).length`), ajouter « famille, france, pouvoir » à `JAMAIS_TROU`, et rejeter les participes hors vocabulaire des rectos (`/(e|es|ee|ees)$/` après simplification, si le mot n'est pas un recto).

### P8 (suite). Interro blanche de chimie sans tableau d'avancement — Gênant, en partie corrigé
- Toujours 8 définitions + 2 calculs (`/exercices/?mode=interro&dst=pub-pc-eval-avancement-2026-12-04`). Correction inchangée : inclure au moins un des `problemes` du chapitre (propane, zinc) ou un Exo type, noté par barème à la remise.

### N11. Le correctif de la frise n'est pas dans le site servi — Gênant (fiabilité du processus)
- `out/version.json` = `687ad085a063`, construit à 17 h 30, avant le commit `5b24eae` de 17 h 32. La frise testée se chevauche encore.
- Correction : reconstruire (`npm run build`) après chaque commit de correctifs avant de faire évaluer.

### P19 (suite). DST de maths du 3/12 absent — Détail
- `contenu/calendrier.ts` : `e("2026-12-03", "Mathématiques", 120)` existe, mais la matière « Mathématiques » est `parDefaut: false` alors que j'ai un chapitre de maths publié. Correction : ajouter au calendrier toute matière du lycée qui a au moins un chapitre chez l'élève.

### N12. Dates : les exemples « attendus en question problématisée » ne sont pas « essentiels » — Détail
- Onglet Dates du H1 : « 20-21 juin 1791 · Fuite du roi et arrestation à Varennes … Exemple attendu en question problématisée » n'a pas l'étiquette « essentielle », pas plus que « 20 avril 1792 » et « 10 août 1792 ». Avec le filtre « Seulement les 24 essentielles », elles disparaissent.
- Correction : `importance: 1` pour ces trois dates.

### N13. Quiz « Qui est-ce ? » : la question ratée revient avec les mêmes choix dans le même ordre — Détail
- Pot-Bouille → Quiz : « Où vit Gasparine au chapitre XVIII ? » (A 4e cour, B 3e rue, C 1er cour, D 1er rue) ratée en 1/12, revient en 5/13 à l'identique : on répond « B » par position.
- Correction : remélanger les choix (et si possible changer d'intrus) quand une question revient.

### P20 (suite). Petits défauts toujours là — Détail
- Raccourcis clavier de la révision (Espace, 1-4) indiqués nulle part sur ordinateur.
- 320 px : « DST : q… / DST : m… / Éval : le … » dans la carte « DST cette semaine » (`c/w320crop.png`) : afficher la matière (« Histoire-Géo J-4 ») au lieu du début du titre.
- Recherche « derivee » : premier résultat « Quelle est la dérive de l'économie de l'attention ? ».
- Sauvegarde de 1 223 402 octets pour un compte sans données personnelles (contenu publié inclus).
- Carte « Qui a inventé le calcul différentiel ? » toujours dans les flashcards de maths.
- « De tête » en histoire : « Sélectionne un passage pour le souligner ou le mettre en gras. » sous la zone de réponse, inutile hors sciences.
- Liste de Calculs et de Rédiger : « Chap. 9 · Décrire un mouvementDST J-5 » (pas d'espace avant le badge dans le texte lu par un lecteur d'écran).

### N14. Deux chemins pour les mêmes cartes à J-4 — Détail (rendement)
- L'accueil pousse « À revoir aujourd'hui 20 → Réviser » (20 nouvelles cartes du H1), et le plan dit « Apprendre le cours (51 notions) … tes flashcards avancent en même temps ». Les deux parcourent les mêmes cartes, sous deux formes, sans se renvoyer l'un à l'autre.
- Correction : quand un DST est préparé, la carte « À revoir » de l'accueil pointe vers l'étape du jour du plan (« Apprendre le cours : manche 2 »), ou n'affiche que les cartes hors chapitres du DST.

---

## 3. Améliorations des fonctions existantes (par gain estimé)

1. **Rédiger comme un vrai entraînement d'épreuve** : chrono, sujets faits marqués avec leur score, cases bloquées sur une étape vide (N1, N2). C'est l'outil qui rapporte le plus de points en histoire et en français, et aujourd'hui il ne mesure rien.
2. **Un seul planning pour toute la semaine** (N3, N4, N14) : plafond par jour, rien de lourd un jour d'éval, interros blanches fusionnées, durées proportionnelles.
3. **Exos types dans les plans de sciences** (N5), et un problème ou un exo type dans l'interro blanche de chimie (P8).
4. **Auto-évaluation « De tête » plus stricte** (N8) : seuil de confirmation à 70 % et termes du cours obligatoires.
5. **Corrigés sans faits orphelins** (N9) : tout exemple d'un corrigé existe en date ou en carte.
6. **En-tête compact** dans le Bac et l'œuvre sur iPhone (P12).

## 4. Nouvelles fonctionnalités (5 au plus)

1. **Banque d'exemples datés** : quiz « Donne un exemple daté qui prouve que… » tiré des arguments des 8 corrigés (chaque phrase « argument, exemple, idée » est déjà dans les données). Gain : c'est l'exemple précis qui fait les points d'une QP. Mise en œuvre : extraire les paires argument → exemple des `attendu`, quiz sans IA avec réponse comparée aux dates du chapitre.
2. **Plan express chronométré** : écran 10-20 min « problématique + I/A/B » puis plan corrigé côte à côte, score « sous-parties retrouvées ». Gain : 5 sujets travaillés en 1 h au lieu d'un.
3. **Ma semaine** : vue unique des étapes de tous les DST préparés, glisser une étape d'un jour à l'autre. Gain : fin des journées à 3 h 57.
4. **Hors connexion** (service worker) : site et contenu publiés en cache, pour le métro.
5. **Ce qui coûte des points** par type d'épreuve (QP, dissertation, tableau d'avancement), en contenu publié, à relire la veille avec « Mes erreurs ».

## 5. Ce qui est vraiment bien

- Le plan d'histoire est enfin pensé pour l'épreuve : un sujet rédigé, un plan express, un sujet complet la veille, une seule file de cours.
- Les corrigés de QP sont maintenant justes et fidèles à la méthode : bornes respectées, Varennes, 10 août, paragraphes sans tirets, deux modes et corrigé complet.
- Calculs : valeur, unité et c.s. vérifiés séparément, réactif limitant qui change, formule plus divulguée.
- « De tête » dès le premier jour, avec « maîtrisée » réservé à un autre jour : bon équilibre entre récupération active et anti-illusion.
- Design et stabilité : zéro erreur de console, rien de perdu au rechargement, deux thèmes soignés.

## 6. Ce qu'il faut pour gagner un point

1. Faire de Rédiger un vrai entraînement mesuré (chrono, sujets faits, copie vide refusée) et le brancher sur le plan (N1, N2).
2. Un planning commun à toutes les évals préparées, avec plafond et rien de lourd un jour d'éval (N3, N4), et les Exos types dans les plans de sciences (N5, P8).
3. Durcir l'auto-évaluation « De tête » et finir les trous (N8, N10), retirer « No man's land » de l'interro (N6) et rattacher chaque fait des corrigés au cours (N9).

## 7. Points non testés et pourquoi

- **Synchronisation, « Envoyer à Claude », Découverte du jour, explications** : interdit de se connecter ou d'envoyer (serveur réel et personnel). Fenêtre « Mes données » vue : champs, boutons, textes clairs, sauvegarde téléchargée (1,22 Mo).
- **Vrai iPhone** (clavier, Safari, dictée, app installée) : émulation Playwright seulement ; le clavier virtuel n'est pas émulé, donc je n'ai pas pu vérifier « Vérifier » de Calculs au-dessus du clavier.
- **Dictée vocale, photos, PDF joints** : pas de micro ni d'appareil photo.
- **Brouillon** (dessin, calculatrice) : bouton vu dans Calculs, Rédiger et l'interro, pas utilisé en profondeur (déjà signalé au tour 1).
- **Exos types en mode copie complète** : liste, types et contenu du méthane vérifiés (calculs justes), pas rédigé une copie entière dans l'interface.
- **Dissertation de français étape par étape** : liste des 10 sujets vue, 15 citations des nouveaux sujets vérifiées (« Je reconstruis les corps, brûlé de belles fièvres », « Picoté par les blés… », « Hurrah ! les gais danseurs… » : justes), pas parcourue en entier.
- **Frise 1789 corrigée** : le correctif `5b24eae` n'est pas dans le site servi ; je n'ai lu que le diff (les nouvelles positions semblent ne plus se chevaucher).
- **Recherches web** : pas d'outil web utilisé ; mêmes sources sûres qu'au tour 1 — Roediger & Karpicke 2006, Karpicke & Roediger 2008 (effet de test), Cepeda et al. 2006 (espacement), projet open-spaced-repetition / FSRS, Rohrer & Taylor 2007 (entrelacement), Bjork 1994 (difficultés désirables), Koriat & Bjork 2005 (illusion de maîtrise), Dunlosky et al. 2013 (relecture et surlignage peu utiles), ressources Éduscol de Première (question problématisée, exemples précis et datés) et grilles de bac de physique-chimie (expression littérale, unité, c.s.).
  - Verdict : répétition espacée FSRS, rappel de tête dès J0 et « maîtrisée » un autre jour **bien fondés** ; entraînement à l'épreuve (sujet complet la veille) **bien fondé, enfin présent** ; auto-notation sans garde-fou (21/21 vide, 50 % accepté) **contre-productive** (illusion de maîtrise) ; entrelacement entre chapitres d'un même DST et pratique chronométrée **encore manquants**.

## Bilan de la simulation (DST d'histoire jeudi, éval de chimie vendredi)

Environ 2 h 30 de travail réel simulé : trois plans « Préparer une éval » (~6 min), 5 manches d'Apprendre en histoire (~18 min), une QP « instabilité » en plan détaillé avec corrigé étape par étape (~40 min au rythme d'un élève), « Lire le corrigé complet » de « la radicalisation » (~8 min), Calculs de chimie (6 versions, ~12 min), interro blanche de chimie (30 min) et d'histoire (sans chrono, ~15 min), Exos types du chap. 3 (lecture du sujet et de la correction, ~10 min), révision du jour (20 cartes, ~6 min).

- Ce qui m'a fait gagner des points : la QP corrigée (enfin juste : Varennes, guerre, 10 août), le plan express prévu dans le programme, les Calculs (réflexe limitant + c.s.), les rappels « De tête » dès le premier jour.
- Ce qui m'a fait perdre du temps : chercher quel sujet je n'avais pas encore fait (rien ne le dit), l'interro blanche d'histoire en définitions (avec « No man's land »), « Revoir 1 carte » en 10 min, et un mercredi à près de 4 h si je suis les trois plans.
- Ce qui m'a fait croire que je savais : le 21/21 « Tout y est » obtenu sans rien écrire, et « C'était juste » validé à 5 mots clés sur 10 sur la Grande Peur sans l'idée des titres seigneuriaux brûlés.
