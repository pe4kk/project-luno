# Évaluation exigeante de Luno, tour 5 (Gabriel, Première, Louis-le-Grand)

Testé le 12/12/2026 sur http://localhost:3210 (build qui contient le dernier commit, correctif du ⌫ compris), sans compte et sans rien envoyer à Claude. Appareils : iPhone 13 (390 × 664), ordinateur 1440 × 900, 320 px, 1920 × 1080, thèmes clair et sombre. Captures dans le dossier temporaire du tour (`c/…`).

Focus demandé : **exercices** (Apprendre, Série, Rédiger, Calculs, Interro blanche, Exos types, grille d'avancement), **Brouillon** (dessin, notes, calculatrice) et **plannings** (Préparer une éval, « Ta semaine », temps visé, budget, répartition). Deux scénarios : la vraie date (12/12, éval d'exos chap. 3 + 4 le lundi 14/12) et une horloge fixée au 29/11 avec quatre évals préparées (DST d'histoire et DST de maths le jeudi 3/12, Newton et avancement le vendredi 4/12).

En bref : presque tous les défauts du tour 4 sont corrigés, et c'est sérieux. Mais en creusant les exercices, je tombe sur une calculatrice dont la touche fraction ne marche pas et qui donne un résultat faux sans prévenir, un arrondi aux chiffres significatifs qui se trompe sur les retenues, des réponses justes écrites « à la française » (1,00.10⁻⁴) refusées, et un planning « Auto » qui affame les gros DST et charge le jour même d'une éval.

---

## 0. Suivi des problèmes du tour 4

| N° | Problème du tour 4 | Statut | Ce que j'ai vu ce tour |
|---|---|---|---|
| S1 | Le temps visé ne change rien (3 h 22 à 3 h 42) | **Corrigé en grande partie** | En Auto, « Ta semaine » tourne autour de 1 h 30 par jour. Avec 3 h visées : 3 h 23 / 2 h 55 / 3 h 19 / 2 h 54 / 1 h 30, léger dépassement. Mais la répartition a de nouveaux défauts (P4, P5). |
| S2 | Lorem ipsum = 21/21 | **Corrigé** | 0/21, « trop rapide pour compter », pas « Fait ». Détail : l'écran dit « Non comptées, car vides » alors qu'elles ne sont pas vides. |
| S3 | Grille du méthane contre sa correction | **Corrigé** | `sansBilan` ; la ligne finale en x_f est acceptée. |
| S4 | Dates bonus « essentielles » | **Corrigé** (code) | Champ `bonus` ; pas revu à l'écran ce tour. |
| S5 | « Dilutions » pour Newton | **Corrigé** | Fiche filtrée par `pour`. |
| S6 | Trou de la Grande Peur | **Corrigé** | « pillent les ___ » (châteaux). |
| S7 | « C'était juste » sans l'idée centrale | **Changé (choix de l'utilisateur)** | Confirmation retirée, remplacée par « Idée oubliée : … ». Mais l'idée est signalée oubliée quand on l'a dite avec d'autres mots (P9). |
| S8 | « xmax » refusé en Série | **Pas corrigé** | Série chap. 3, « …égal à l'avancement ___ » → « xmax » → « Pas tout à fait. xf = xmax. » |
| S9 | Bac : premier vers sous la barre | **En partie** | Filtres sur une seule ligne compacte ; le premier vers touche encore le bord de la barre (`c/bac_texte.png`). |
| S10 | Interro blanche pour le DST d'histoire | **Corrigé** | « Faire un sujet ». |
| S11 | Révision du jour en double | **En partie** | « Déjà comprises dans « Apprendre le cours » de ton programme ». Plus clair, toujours deux entrées. |
| S12 | « Ta semaine » pas cliquable | **Corrigé** | Noms des évals et « voir le détail ». |
| S13 | Plan express → liste générale | **Corrigé** | `&sujet=suivant&chrono=20` ouvre directement un sujet de H1 avec « 0:02 / 20 min ». |
| S14 | « Étape suivante » sous la barre | **Corrigé** | Bouton à 487–531 px sur 664 après avoir coché (`c/red_step_checked.png`). |
| S15 | Petits défauts | **En grande partie** | DST de maths du 3/12 au calendrier ✓ ; « dans ce navigateur (connecte-toi…) » ✓ ; question 4 du méthane notée ✓ ; Recherche « derivee » donne d'abord la dérivée ✓ ; 320 px sans débordement ✓. Reste : « séries, calculs, problèmes à rédiger » proposé pour un DST d'histoire (texte de `TYPES`) ; plébiscites et taille de la sauvegarde pas revérifiés. |

---

## 1. Notes

**Note globale : 7,8 / 10** (7,9 au tour 4 : les corrections sont réelles, mais le focus de ce tour a fait sortir des défauts de fond dans les exercices et la calculatrice qui n'avaient jamais été creusés).

| Catégorie | Note | Pourquoi |
|---|---|---|
| Première impression | 8 | Accueil clair, « Préparer cette éval » à J-2 en 5 s ; 0 débordement à 320 px. |
| Design et beauté | 8,5 | Grille d'avancement, Brouillon et « Ta semaine » soignés en clair et en sombre ; énoncés des Calculs écrasés sur une ligne. |
| Fluidité et performance | 8 | 0 erreur de console, pas de dézoom ; mais la feuille du Brouillon cache le bas du pavé et « Mettre dans l'A.N. » sur iPhone. |
| Navigation et ergonomie | 8 | Liens du plan justes (`chrono=20`, `dst=`) ; la barre des accents couvre « Vérifier » sur ordinateur ; l'exo conseillé n'est pas celui de l'éval. |
| **Rendement** ×2 | 7,5 | En Auto, 1 h 30 par jour enfin respecté ; mais le jour 1 met les exercices avant d'apprendre, le plan à 1 h n'a aucun tableau d'avancement pour une éval de tableau d'avancement, et le DST de maths de 2 h n'a qu'un exo. |
| Révision et mémorisation | 8 | FSRS et plafond « avant l'éval » justes (tous les délais « demain » à J-2) ; « Idée oubliée » fausse sur une réponse juste. |
| Entraînement et exercices | 7 | Contenus justes et grille excellente ; mais fraction cassée, calcul faux sans prévenir, « 1,00.10⁻⁴ » refusé, questions de Série qui renvoient à une question absente. |
| Rédaction | 8,5 | Anti-triche efficace, chrono, corrigé développé exact (14 dates vérifiées). |
| **Exactitude** ×2 | 7,5 | Tous les résultats que j'ai refaits sont justes ; mais l'arrondi aux c.s. se trompe sur les retenues (« 10,0 » pour 2 c.s.) et la grille affiche « 1 × 10⁻⁴ » au lieu de « 1,00 × 10⁻⁴ ». |
| **Fidélité** ×2 | 8 | Exo fer-permanganate fait pour l'éval du 14/12 et très fidèle ; mais l'interro blanche de cette éval n'a aucun exercice d'oxydoréduction et le plan ne le conseille pas. |
| Organisation | 7,5 | Le plafond marche ; mais part égale par éval quelle que soit sa taille, surplus posé le jour de deux DST, et cocher une étape ajoute du travail aujourd'hui. |
| Fiabilité | 7,5 | Rien perdu au rechargement ; mais la calculatrice tronque silencieusement les saisies invalides et donne un nombre faux. |

Moyenne pondérée : (8 + 8,5 + 8 + 8 + 2×7,5 + 8 + 7 + 8,5 + 2×7,5 + 2×8 + 7,5 + 7,5) / 15 = 117 / 15 = **7,8**.

---

## 2. Problèmes (du plus grave au moins grave)

### P1. Calculatrice du Brouillon : la touche fraction n'avance pas, et une saisie invalide donne un résultat faux sans prévenir — Grave (entraînement, fiabilité)

- Écran : S'exercer › Calculs › Brouillon › Calculatrice. iPhone 13 et 1440 × 900.
- Étapes (fraction) : C, a⁄b, 1, a⁄b, 4, =.
- Attendu : le premier a⁄b insère « ()÷() » curseur au numérateur, le second passe au dénominateur ; 1 ÷ 4 = 0,25.
- Obtenu : « (14)÷() », « Calcul incomplet ». Le message d'aide « Numérateur fini ? Touche a/b… » s'affiche, mais la touche ne bouge pas le curseur. Sur un vrai calcul (2 × 0,325, puis 65,4 × 0,435) j'ai obtenu « (2×0,32565,4×0,435)÷() ».
- Cause : dans `toucher()` (`components/Brouillon.tsx`), la branche `mis === "()÷()" && apres.startsWith(")÷(")` appelle `ecrire(saisie, debut + 3, …)` avec **la même chaîne** : `setSaisie` ne provoque pas de rendu, donc le `useLayoutEffect` qui pose le curseur ne s'exécute jamais.
- Étapes (troncature) : taper « 1,2,3×4 » → 1,2 ; « 2,5,3 » → 2,5 ; « 2×3)) » → 6 ; « (2×0,32565,4×0,435)÷() » a affiché **0,6513**.
- Attendu : « Calcul incomplet » ou « Erreur de saisie ».
- Cause : `evaluer()` (`lib/calcul.ts`) ne vérifie pas que tous les jetons ont été lus.
- Correction : forcer le déplacement (compteur ou état du curseur séparé de la chaîne) ; dans `evaluer()`, refuser s'il reste des jetons. Ajouter un test pour les deux cas.

### P2. Arrondi aux chiffres significatifs faux sur les retenues — Grave (exactitude)

- `ecrireAvecCs()` (`lib/calcul.ts`) : 9,96 à 2 c.s. → « 10,0 » (3 c.s.) ; 0,0999 à 3 c.s. → « 0,100 » (bon par chance) mais 9,996 × 10⁻⁵ à 3 c.s. → « 10,00 × 10⁻⁵ » ; 99,7 à 2 c.s. → « 100 » (ambigu, 3 c.s. lus).
- Dans les vrais calculs, par force brute sur les valeurs tirées : `calc-cycliste` 14 tirages sur 4 356 (m = 61, F = 55, Δv = 9,0 → résultat affiché « 10,0 » pour 2 c.s.) ; `calc-avancement-stoechio` m = 0,850 g, C = 0,260 → « 100,0 » pour 3 c.s.
- Conséquence : la bonne réponse affichée a le mauvais nombre de c.s., et l'arrondi du Brouillon puis « Mettre dans l'A.N. » remplit une valeur que Vérifier peut ensuite compter fausse pour les c.s. C'est justement le point que le prof note.
- Correction : arrondir d'abord la mantisse, puis recalculer l'exposant si elle vaut 10 (« 1,0 × 10¹ » ou « 10 » avec 2 c.s.) ; tester les bornes 9,95 / 99,95 / 9,995 × 10ⁿ.

### P3. Notation française « 1,00.10⁻⁴ » refusée, et attendus qui perdent les chiffres significatifs — Grave (entraînement, exactitude)

- Calculs : « 2,28.10^1 », « 1,00.10^-4 », « 3,0 10^-2 », « 1.5×10^(-3) » → « Écris un nombre… ». C'est pourtant ce qu'on écrit sur la copie et à la calculatrice.
- Grille d'avancement (exo fer-permanganate, chap. 4) : « 1,00.10⁻⁴ » compté faux (13/14 alors que tout est juste).
- La grille corrigée affiche « 1 × 10⁻⁴ », « 5 × 10⁻⁴ » au lieu de « 1,00 × 10⁻⁴ », « 5,0 × 10⁻⁴ » : l'élève apprend à perdre ses c.s.
- Incohérence : n_f(Fe²⁺) = « 5,0 × 10⁻⁴ » mais n_f(Cu) = « 5,00 × 10⁻³ » (cuivre-argent) pour la même soustraction.
- Correction : `lireNombre()` accepte « . » et espace avant « 10 », « 10^(-3) » ; garder la chaîne écrite par Claude dans les attendus au lieu du nombre reformaté ; une règle de c.s. unique pour les soustractions.

### P4. Planning « Auto » : part égale par éval, surplus posé le jour même de deux DST — Gênant (organisation, rendement)

- Scénario 29/11 (4 évals, 1 h 30 par jour, Auto).
- `budgetAuto()` divise le temps du jour par le nombre d'évals préparées : DST d'histoire (QP, 1 h 30) et DST de maths (2 h) reçoivent environ 1 h 30 en tout chacun, les évals de physique 2 h 15 (elles ont aussi le jeudi).
- Histoire : fiches 15 min, un sujet « chercher 20 min puis le corrigé », Apprendre 7 notions par jour (28 sur 51), **aucune date** (24 au programme), pas de sujet blanc ni de plan express, rien qui dise que la répétition générale a sauté ; la veille (mercredi) : 11 min.
- Maths (DST de 2 h) : Apprendre 7/7/7/3 notions + un seul exo type de 45 min.
- Avancement : lundi et mardi 10 min ; **jeudi, jour des DST d'histoire et de maths : exo type 45 + problème 30 + revoir 10 = 1 h 25** (le surplus va « au jour le moins chargé », qui est un jour d'éval) → jeudi 1 h 39.
- Attendu : part proportionnelle à la taille (durée de l'éval, nombre de notions, coefficient) ; jamais de surplus un jour d'éval tant qu'un autre jour a de la place ; dire « Il manque 1 h 10 pour l'histoire : sujet blanc retiré ».
- Correction : pondérer `budgetAuto()` ; dans `planifierSemaine()`, exclure les jours d'éval du repli ; afficher ce qui a été retiré par manque de temps.

### P5. Planning de l'éval du 14/12 : on s'exerce avant d'apprendre, et le plan à 1 h n'a aucun tableau d'avancement — Gênant (rendement, fidélité)

- Vraie date (12/12), éval d'exos chap. 3 + 4 lundi, Auto = 3 h.
- Jour 1 : « Faire deux calculs » et l'exo type **avant** « Apprendre 15 notions » (le tri du jour 1 ne met que les récurrentes en dernier). Jour 2 : 1 h 37 pour 1 h 30. Interro blanche, fiches et série reléguées dans « Si tu as plus de temps · 4 étapes, 1 h 38 ».
- « 1 h en tout » : exo type du chap. 4 en version courte (30 min) + Apprendre 10 + 10 notions. **Pas un seul tableau d'avancement** pour une éval dont c'est le cœur.
- Bandeau « Priorité : les définitions… » pour une éval d'exercices.
- **Cocher une étape faite fait venir du travail du lendemain aujourd'hui** : après avoir coché calculs et exo du chap. 4, aujourd'hui affiche « environ 2 h 02 » (l'exo du chap. 3 est remonté).
- Le plan ne voit pas le travail fait ailleurs (manche d'Apprendre, interro, calculs faits : étapes toujours « à faire »).
- Correction : Apprendre en premier le jour 1 ; avec un petit budget, garder au moins un exo qui couvre tous les types de l'éval (fer-permanganate) ; bandeau selon le type d'éval ; une étape cochée ne déplace rien des autres jours ; cocher automatiquement une étape dont l'activité a été faite le jour même.

### P6. Feuille du Brouillon sur iPhone 13 : pavé et « Mettre dans l'A.N. » cachés — Gênant (navigation)

- Après un résultat, la dernière rangée (0 , π ⌫ =) est à 639–683 px pour une fenêtre de 664 px ; « Mettre 22,8 dans l'A.N. » à 691–735 px, invisible. La feuille (72 dvh) cache aussi les données de l'énoncé.
- Correction : pavé plus compact sous 700 px de haut, bouton « Mettre dans l'A.N. » au-dessus du pavé, ou feuille qui défile ; un rappel des données dans la feuille.
- Le reste marche : ⌫ au curseur (correctif vérifié), curseur gardé après la perte du focus, Ans, π, √, x², ×10ⁿ, c.s. ±, et « Mettre dans l'A.N. » remplit 22,8 puis Vérifier ✓✓✓.

### P7. Questions qui ne se comprennent pas seules (principe 3) — Gênant (exactitude, entraînement)

- Série chap. 3 (`contenu/physique-avancement.ts`) : l. 364 « Pour la même réaction, quelle est la quantité d'eau formée… », l. 366 « Dans cette même réaction, quel est le réactif limitant ? » : les questions sont mélangées, la réaction de référence n'est pas affichée.
- l. 376, trou « Quand l'eau est en très large excès, on écrit « ___ » » : la réponse « excès » est dans la phrase (principe 4).
- Interro blanche du 14/12 : « Énonce : Attention : demi-équation ou équation-bilan », « Énonce : Simplifier l'équation-bilan », « Énonce : Réduction et oxydation » : des titres, pas des questions.
- Correction : recopier la réaction dans chaque question ; reformuler le trou ; dans l'interro, une question de cours par vraie notion, rédigée.

### P8. « xmax » toujours refusé en Série — Gênant (principe 6), suite de S8

- Le synonyme existe dans Apprendre (`lib/apprendre.ts`), pas dans `reponseJuste()` (`lib/contenu.ts`). Correction : une seule table d'équivalences pour les deux.

### P9. Mots clés trop bruyants : réponses justes marquées incomplètes — Gênant (révision)

- Apprendre, « Comment combiner deux demi-équations ? » : réponse juste avec d'autres mots → 5/11 mots clés et « Idée oubliée : « On multiplie chacune pour avoir le même nombre d'électrons » », alors que je l'avais dit.
- Interro blanche : « il manque réducteur, chimique » pour la définition de Réducteur ; « mole » réclamé quand j'ai écrit « mol » ; « permet », « compte, tenu », « Transformation » comptés comme mots clés. Les formules tapées en ASCII (H2O, H+) ne comptent pas.
- Carte : « plus petit multiple commun » (on dit « plus petit commun multiple », PPCM).
- QCM « Oxydation » : la seule réponse qui commence par « Sens… » est la bonne (devinable à la forme, principe 11).
- Correction : retirer verbes et mots outils des mots clés, accepter les abréviations d'unités et H2O = H₂O, détecter l'idée par ses 2–3 mots rares au lieu de la phrase entière.

### P10. Éval du 14/12 : l'oxydoréduction absente de l'interro, et l'exo conseillé n'est pas le bon — Gênant (fidélité)

- Interro blanche du 14/12 : 17 questions (tableau du méthane avec de **nouvelles** quantités 4,5 / 6,4, 14/14 ✓ ; 14 questions de cours ; 2 calculs ✓ 35,3 mL et 5,0 mmol), mais aucun exercice de demi-équations ou d'équation d'oxydoréduction pour une éval « d'exos chap. 3 et 4 ».
- Exos types du chap. 4 : « Exo conseillé » = L'arbre de Diane, alors que fer-permanganate (8 types, les deux chapitres, fait pour cette éval) est juste en dessous ; l'étape du plan ouvre la liste.
- Série : un seul chapitre à la fois (pas d'entrelacement chap. 3 + 4), `?dst=` ne coche que le chap. 4, 5 questions par défaut, et l'écran de fin ne donne que « 16/17 Bien joué », sans la liste des ratées.
- Correction : une question « équilibre cette réaction d'oxydoréduction » tirée des couples du chapitre ; conseiller l'exo qui couvre le plus de types de l'éval ; Série multi-chapitres depuis `dst=` ; liste des erreurs en fin de série.

### P11. Calculs : énoncés écrasés, unité par défaut — Détail (design)

- Les retours à la ligne de l'énoncé disparaissent : équation et « Donnée » sur une seule ligne (`c/d_calc.png`).
- Le choix d'unité vaut « unité » par défaut ; « Comparer avec la bonne » montre la réponse encadrée sans dire si j'avais juste.
- Seulement 9 calculs dans tout le site (chap. 3 : 2, chap. 4 : 1).
- Correction : `white-space: pre-line` ; verdict dans la comparaison ; 3 ou 4 calculs de plus par chapitre de chimie (dilution, n = C × V, volume à l'équivalence).

### P12. Barre des accents sur « Vérifier » — Détail (navigation, ordinateur)

- 1440 × 900, Calculs, champ actif : la barre é è ê… couvre le bouton « Vérifier » (`c/d_brouillon.png`). Correction : ajouter sa hauteur au `padding-bottom` de la page quand elle est visible.

### P13. Grille d'avancement : recopier la ligne « en cours » suffit pour la ligne finale — Détail

- Une expression en x égale à celle de l'état intermédiaire est acceptée en ligne finale. Attendu : exiger x_max (ou x_f) ou la valeur numérique.

### P14. Petits défauts de texte — Détail

- Rédiger : « Non comptées, car vides » pour des étapes remplies trop vite.
- Corrigé « instabilité » : « fête de la Fédération … jure fidélité … à la Constitution » en 1790 (la constitution n'existe qu'en 1791 ; on jure fidélité « à la Nation, à la loi et au roi », et à la constitution à venir).
- `TYPES` de `/preparer` : « séries, calculs, problèmes à rédiger » affiché pour un DST d'histoire.

---

## 3. Améliorations des fonctions existantes (par gain estimé)

1. **Planning proportionnel** à la taille de chaque éval, sans surplus un jour d'éval, et qui dit ce qu'il a retiré (P4).
2. **Calculatrice fiable** : fraction, refus des saisies invalides, arrondi juste (P1, P2) — c'est l'outil qu'on utilise sur chaque calcul.
3. **Lecture des nombres comme sur une copie** (« 1,00.10⁻⁴ ») et attendus qui gardent leurs c.s. (P3).
4. **Série multi-chapitres** depuis une éval, avec la liste des ratées à la fin et un bouton « Refaire mes erreurs » (P10).
5. **Plan qui voit le travail fait** : une manche, une interro ou un exo fait aujourd'hui coche l'étape (P5).
6. **Mots clés nettoyés** (sans verbes ni mots outils, unités abrégées) (P9).

## 4. Nouvelles fonctionnalités (5 au plus)

1. **Générateur d'équations d'oxydoréduction** : deux couples tirés du chapitre, l'élève écrit les demi-équations et l'équation, correction des coefficients et des charges.
2. **Grilles d'avancement à valeurs tirées** dans Calculs (comme l'interro le fait déjà) : autant de tableaux qu'on veut avant le 14/12.
3. **« Ma copie » en photo pour les exos types**, comparée étape par étape à la correction (sans envoi automatique : seulement si l'élève le demande).
4. **Mode « 30 min chrono »** dans Préparer : le plan choisit seul les 30 minutes les plus rentables pour une éval.
5. **Historique des erreurs de calcul** (c.s., unités, puissances de dix) qui alimente « Mes erreurs » automatiquement depuis Calculs et la grille.

## 5. Ce qui est vraiment bien

- La grille d'avancement corrigée case par case, avec de nouvelles quantités dans l'interro : le geste exact du DST.
- L'anti-triche de Rédiger et le corrigé développé d'histoire, exacts au jour près.
- « Mettre dans l'A.N. » puis Vérifier : chaîne complète du calcul au contrôle des c.s.
- FSRS plafonné à la veille de l'éval : tous les délais passent à « demain » à J-2, exactement ce qu'il faut.
- Presque tous les défauts du tour 4 réglés en un tour.

## 6. Ce qu'il faut pour gagner un point

1. Brouillon et Calculs irréprochables : fraction, troncature, arrondi, notation « .10ⁿ », pavé visible sur iPhone (P1, P2, P3, P6).
2. Un planning qui donne à chaque éval la part qu'elle mérite, apprend avant de s'exercer et garde toujours au moins un exercice du cœur de l'éval (P4, P5).
3. Des questions qui se comprennent seules et des mots clés qui jugent le fond (P7, P8, P9), plus l'oxydoréduction dans l'interro du 14/12 (P10).

## 7. Points non testés et pourquoi

- **Synchronisation, « Envoyer à Claude », Découverte du jour, explications, bilans** : interdit de se connecter ou d'envoyer.
- **Vrai iPhone** (Safari, clavier virtuel, app installée) : émulation seulement ; les mesures de P6 sont celles de l'émulation iPhone 13.
- **Dictée, photos, PDF joints** : pas de micro ni d'appareil photo.
- **Captures du scénario au 29/11** : avec l'horloge figée, les animations restent bloquées et les captures sont blanches (artefact du banc de test, pas du site) ; ce scénario a été vérifié sur le texte des écrans.
- **Onglet Notes du Brouillon, « Trier en lisant », Statistiques, Bac et dissertation en profondeur** : survolés ou pas ouverts ce tour, faute de temps sur le focus demandé.
- **Contenus vérifiés ce tour** : 17 réponses de la Série du chap. 3 (N₂/H₂ x_max = 1,5 mol ; CH₄/O₂ x_max = 1,0 mol, bilan 0,5 / 0 / 1,0 / 2,0 mol ; Fe + 2H⁺ 0,40 mol) ; exo fer-permanganate (1,00 × 10⁻³ mol, 1,00 × 10⁻⁴ mol, x_max = 1,00 × 10⁻⁴ mol, MnO₄⁻ limitant, 20,0 mL, charges 17 = 17) ; calculs 22,8 mL, 39,6 mL, 35,3 mL, 5,0 mmol ; problèmes propane, zinc et oxydoréduction ; équation I⁻ / MnO₄⁻ d'une carte ; 14 dates du corrigé « instabilité ». Tous justes.
- **Recherches web** : pas refaites ; sources sûres : Roediger & Karpicke 2006 (effet de test), Cepeda et al. 2006 (espacement), FSRS (open-spaced-repetition), Rohrer & Taylor 2007 (entrelacement), Bjork 1994 (difficultés désirables), Koriat & Bjork 2005 (illusion de maîtrise), Dunlosky et al. 2013 (relecture peu utile), van Gog et al. 2011 et Renkl (exemples corrigés), Éduscol (question problématisée).
  - Verdict : apprendre avant de s'exercer, puis entrelacer chap. 3 et 4, est **bien fondé** (Rohrer & Taylor) ; le plan actuel qui pose les exercices avant l'apprentissage le jour 1 et une Série d'un seul chapitre vont **contre** ; « chercher puis corriger » est **bien fondé** (van Gog, Renkl) ; un plan qui affame un DST de 2 h est **contre-productif**.

## Bilan de la simulation (éval d'exos chap. 3 + 4 lundi 14/12 ; semaine du 29/11 à quatre évals)

Environ 2 h 30 de travail simulé : plan du 14/12 en Auto, 1 h et sans limite (~8 min), manche d'Apprendre chap. 3 + 4 (~8 min), Série chap. 3 en 17 questions (~10 min), interro blanche du 14/12 rendue (~25 min au rythme réel), exos types méthane et fer-permanganate en copie puis grille (~25 min), Calculs avec le Brouillon (~15 min, dont 10 à me battre avec la fraction), Rédiger « instabilité » (~20 min), semaine du 29/11 avec quatre plans et « Ta semaine » (~15 min), révision de cartes et Recherche (~5 min).

- Ce qui m'a fait gagner des points : la grille d'avancement à nouvelles valeurs, l'exo fer-permanganate, « Mettre dans l'A.N. ».
- Ce qui m'a fait perdre du temps : la fraction de la calculatrice, « 1,00.10⁻⁴ » compté faux, un plan qui me fait faire l'exo avant d'avoir appris le cours.
- Ce qui m'a fait croire que je savais : un résultat de calculatrice faux affiché sans erreur (0,6513), et un plan à 1 h sans tableau d'avancement qui me laissait penser que j'étais prêt.
