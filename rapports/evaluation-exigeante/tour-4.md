# Évaluation exigeante de Luno, tour 4 (Gabriel, Première, Louis-le-Grand)

Date du test : dimanche 29 novembre 2026, site construit sur le commit `f9e559c` (`out/version.json` = `f9e559c5b7a5`), servi sur `http://localhost:3210`.
Appareils : iPhone 13 émulé (usage principal), ordinateur 1440 × 900 (clair et sombre), 320 px, 1920 × 1080 (sombre). Navigateur neuf, puis état gardé (trois évals préparées, copies d'exos types, rédactions).
Scripts et captures : `/tmp/claude-0/-home-user-project-luno/cd524269-bf33-529e-98ec-e475de4ec772/scratchpad/eval-tour-4/` (captures dans `c/`).

Nouveautés depuis le tour 3 : planning commun « Ta semaine » avec temps visé par jour et interro blanche commune, grille de tableau d'avancement à remplir (exos types et interro blanche), refus du remplissage dans Rédiger, Calculs filtrés par éval, exemples bonus des corrigés en pointillés, précisions de contenu.

---

## 0. Suivi des problèmes du tour 3

| N° | Problème du tour 3 | Statut | Ce que j'ai vu ce tour |
|---|---|---|---|
| R1 | Rédiger : 16 « bla » = 21/21 | **En partie** | « bla » ×16 est refusé (mots répétés). Mais « Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna 1789 ? » à chaque étape donne encore **21 / 21 · Temps : 0:14 · dans le temps de l'épreuve · Tout y est** (`c/red_end_lorem.png`) et « Fait · 21/21 » dans la liste. Le contrôle exige des mots différents et un nombre de 4 chiffres, rien du cours. Voir S2. |
| R2 | Veille du DST d'histoire à 4 h 22 | **En partie** | Une seule interro blanche commune pour les deux évals de physique du vendredi (60 min au lieu de 2 × 60) : mercredi passe de 4 h 22 à **3 h 22**. Mais mercredi garde « Un sujet complet en conditions réelles · 90 min » + « Faire une interro blanche commune · 60 min » la veille du DST d'histoire, et jeudi soir (vraie veille des évals de physique) n'a que 33 min. Voir S1. |
| R3 | Totaux « Avec tes autres évals » contradictoires | **Corrigé** | Les trois plans et « Ta semaine » affichent les mêmes totaux (3 h 42, 3 h 42, 3 h 22, 3 h 22, 33 min). |
| R4 | Plan Newton : fiche « Dilutions et dosages » | **Pas corrigé** | Demain : « Comprendre la fiche « Dilutions et dosages » · Méthode · Rédiger comme ton prof l'attend · 10 min » pour un DST de mécanique. |
| R5 | Interro blanche de chimie sans tableau | **Corrigé** | Question 1 · 4 pts : « Dresse le tableau d'avancement : La combustion du méthane », grille à remplir, corrigée case par case à la remise (« 0 cases justes sur 14 », valeurs attendues affichées). Limite : c'est mot pour mot l'exo type 1 (mêmes nombres), donc déjà vu et corrigé ailleurs. |
| R6 | Calculs et Série : mécanique d'abord | **En grande partie corrigé** | Calculs ouverts depuis le plan de chimie : seulement « Chap. 3 » (2 calculs). Série : seul le chap. 3 est présélectionné (barre « Chap. 3 · 5 questions · Commencer »), mais la liste commence toujours par le H1 et la mécanique, et 5 questions par défaut. |
| R7 | De tête : 77 % sans « constitution » accepté | **Pas corrigé** | Même règle dans `Apprendre.tsx` (confirmation seulement sous 70 %, rectos non pondérés). |
| R8 | Trou : « xmax » refusé | **Pas corrigé** | Série chap. 3 : « Une transformation est totale si l'avancement final est égal à l'avancement … » → « xmax » → « Tu avais écrit « xmax ». Pas tout à fait. xf = xmax. » Le synonyme a été ajouté à Apprendre (`lib/apprendre.ts`), pas à la Série (`reponseJuste()` de `lib/contenu.ts`). |
| R9 | Trois imprécisions | **2 sur 3** | Mélange stœchiométrique : « Si la transformation est totale » ajouté partout. Grande Peur : « droits seigneuriaux » (mais voir S6, la correction crée un nouveau défaut). Plébiscites « 1800, 1802, 1804 » toujours une seule date (`tri: "1802-05"`). |
| R10 | Correction de l'exo type « tableau » sans tableau | **En partie** | La grille « Ta grille, corrigée » montre chaque case juste ou fausse et la valeur attendue. Mais le texte de correction reste en lignes, et il contredit la grille (S3). |
| R11 | Dissertation : « sans conclusion » | **Corrigé** | « Introduction rédigée, plan détaillé et conclusion courte, comme au brouillon de l'épreuve. » |
| R12 | Texte du Bac : premier vers sous la barre | **Pas corrigé** | `c/bac_o_bac_t_rimbaud_a_la_musique.png` : identique au tour 3. |
| R13 | Révision du jour en double avec le plan | **Pas corrigé** | Accueil : « Continuer mon programme » et « À revoir aujourd'hui 20 → Réviser » ; idem dans le panneau de droite en 1920. |
| R14 | DST de maths du 3/12 absent | **Pas corrigé** | Calendrier : 3 décembre = 🌍 seulement. |
| R15 | « Tout est enregistré … sur tous tes appareils » | **Pas corrigé** | Toujours dans Ma copie des exos types, sans compte. |
| R16 | Petits défauts | **Pas corrigés** | 320 px « DST : q… / DST : m… / Éval : le … » (`c/w320_full.png`) ; Recherche « derivee » → d'abord « dérive de l'économie de l'attention » ; sauvegarde 1 228 490 octets ; question 4 du méthane sans points ; « Plan express en 20 minutes » ouvre la liste générale puis un chrono « / 1 h 30 » ; résultats de Rédiger dans le seul navigateur. (Le badge « collé » n'existe que dans le texte extrait, pas à l'écran : retiré.) |

Bilan : 3 corrigés (R3, R5, R11), 5 en partie ou en grande partie (R1, R2, R6, R9, R10), 8 non corrigés (R4, R7, R8, R12 à R16).

---

## 1. Notes

**Note globale : 7,9 / 10** (tour 3 : 7,8 ; tour 2 : 7,7 ; tour 1 : 7,1)

| Catégorie | Note | Pourquoi |
|---|---|---|
| Première impression | 8 | « Préparer cette éval » et J-4 en 5 s ; mais « Interro blanche » toujours proposé pour un DST de question problématisée, et la carte « DST cette semaine » illisible à 320 px. |
| Design et beauté | 8,5 | Grille d'avancement propre en clair et en sombre, « Ta semaine » lisible ; mais `x_max` écrit en brut dans la grille et la note du calendrier, et le Bac sur iPhone reste une pile de contrôles. |
| Fluidité et performance | 8 | 0 erreur de console sur ~45 écrans, aucun débordement (390, 320, 1440, 1920), pages prêtes en ~1,5 s en local ; jamais testé sur un vrai iPhone. |
| Navigation et ergonomie | 8 | Calculs et Rédiger filtrés par éval, interro commune en un lien ; mais le « Plan express » atterrit sur la liste générale, « Ta semaine » n'est pas cliquable et dit deux fois « Physique-Chimie ». |
| **Rendement (temps → note)** ×2 | 7,5 | L'interro commune fait gagner 1 h ; mais le plan pose 3 h 22 à 3 h 42 chaque jour quel que soit le temps visé, fait lire « Dilutions et dosages » pour Newton et laisse jeudi soir presque vide. |
| Révision et mémorisation | 8 | Trous pertinents (députés / constitution / nation), FSRS et annuler impeccables ; De tête toujours accepté sans l'idée centrale. |
| Entraînement et exercices | 8 | La grille d'avancement corrigée case par case est exactement le geste du DST ; mais la question 1 la note contre sa propre correction, et « xmax » est toujours refusé en Série. |
| Rédaction | 8 | Chrono, sujets faits, dissertation au bon format ; mais du lorem ipsum avec « 1789 » vaut toujours 21/21. |
| **Exactitude des contenus** ×2 | 8 | Les trois imprécisions du tour 3 traitées à 2/3 ; exos types et corrigés revérifiés justes ; mais le nouveau trou de la Grande Peur donne sa réponse, et les plébiscites restent une date triple. |
| **Fidélité aux profs et au bac** ×2 | 7,5 | Tableau enfin dans l'interro ; mais des dates marquées « bonus, pas dans ton cours » dans le corrigé sont « essentielles » dans l'onglet Dates, et la grille exige x_max dès la question 1. |
| Organisation | 7,5 | Totaux enfin justes, vue de semaine, interro commune : vrai progrès ; mais le « temps visé » ne change rien aux totaux (1 h ou 3 h : mêmes 3 h 22 à 3 h 42). |
| Fiabilité | 8,5 | Rien perdu au rechargement, copie d'exo type gardée, undo de révision qui marche ; aucune erreur JS. |

Moyenne pondérée : (8 + 8,5 + 8 + 8 + 2×7,5 + 8 + 8 + 8 + 2×8 + 2×7,5 + 7,5 + 8,5) / 15 = 118,5 / 15 = **7,9**.

---

## 2. Problèmes (du plus grave au moins grave)

Numérotation : « S » = nouveau ou repris ce tour.

### S1. Le « temps visé par jour » ne change rien : 3 h 22 à 3 h 42 chaque jour, à 1 h comme à 3 h — Gênant (organisation, rendement)
- Écran : `/preparer/` puis `/preparer/?d=cal-17`, trois évals préparées en « Éval avec exercices » (DST d'histoire jeu. 3/12, éval tableau d'avancement et DST Newton ven. 4/12), iPhone.
- Étapes : choisir « 1 h », revenir à « Ta semaine » ; puis « 3 h ».
- Attendu : avec 1 h, le plan coupe (priorités) ou dit clairement « Ton programme demande 14 h 41 en 4 jours : voici ce qui saute » ; avec 3 h, il remplit.
- Obtenu : 1 h 30 (défaut) : 3 h 42 / 3 h 42 / 3 h 22 / 3 h 22 / 33 min. 1 h : 3 h 22 / 3 h 42 / 3 h 42 / 3 h 22 / 33 min. 3 h : 3 h 42 / 3 h 22 / 3 h 42 / 3 h 22 / 33 min. Toutes les barres rouges (`c/prep_list.png`), le même bandeau « Plus que ton temps visé ce jour-là. Priorité : … » chaque jour. Le réglage ne fait que déplacer des étapes (avec 3 h, mardi monte à 2 h 43 de physique). Le total des trois plans (5 h 11 + 6 h 50 + 2 h 40 ≈ 14 h 40 en 4 soirs) n'est jamais remis en cause.
- Et l'arbitrage reste mauvais : mercredi, veille du DST d'histoire, « Un sujet complet en conditions réelles · 90 min » + « Faire une interro blanche commune · 60 min » (3 h 22) ; jeudi soir, après le DST d'histoire et veille des deux évals de physique, 33 min seulement (`planifierSemaine()` refuse les étapes lourdes un jour d'éval, `lib/preparation.ts` l. 493).
- Correction : (1) Sous le plafond, ne poser que les étapes à fort rendement dans l'ordre de priorité (Apprendre, exo type, sujet rédigé, interro) et lister le reste dans « Si tu as du temps en plus » replié ; afficher en tête « Ton programme complet demande 14 h 40 ; avec 1 h 30 par jour, voici l'essentiel ». (2) Les étapes récurrentes « Revoir les 29 autres cartes » (méthodes hors quiz, 5–10 min par jour) sautent en premier. (3) Un jour d'éval compte comme demi-journée **le soir** : l'interro commune de physique va jeudi soir (veille de vendredi), pas mercredi.

### S2. Rédiger : du lorem ipsum avec « 1789 » = 21/21 « Tout y est » en 14 s — Gênant (rédaction, principe 11), suite de R1
- Écran : S'exercer → Rédiger → « Question problématisée : l'instabilité politique (1791-1799) », iPhone.
- Étapes : à chaque étape, coller « Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna 1789 ? », « Voir ce que ton prof attend », tout cocher, « Étape suivante », « Voir mon résultat ».
- Obtenu : « 21 / 21 · Temps : 0:14 · dans le temps de l'épreuve · Tout y est : c'est la copie que ton prof attend. » (`c/red_end_lorem.png`) ; liste : « Fait · 21/21 ».
- Correction : exiger au moins 3 mots du vocabulaire du chapitre (rectos et termes de Déf, sans accents) par étape d'histoire ; « trop rapide pour compter » sous 10 % de la durée (9 min pour 1 h 30) au lieu de « dans le temps de l'épreuve » ; ne pas inscrire « Fait » dans ce cas.

### S3. Exo type méthane, question 1 : la grille note faux ce que la correction écrit — Gênant (entraînement, fidélité)
- Écran : chap. 3 → Exos → « La combustion du méthane » → Ma copie, iPhone.
- Énoncé de la question 1 : « Dresse le tableau d'avancement (état initial, en cours, état final). » Correction de la même question : « État final (x_f) : 3,0 − x_f ; 5,0 − 2x_f ; x_f ; 2x_f. »
- Étapes : remplir la ligne finale exactement comme la correction (« 3,0 − x_f », « 5,0 − 2x_f », « x_f », « 2x_f »).
- Obtenu : ces quatre cases en rouge, attendus « 0,5 ; 0 ; 2,5 ; 5 » ; « 10 cases justes sur 14 » (`c/exo_corr_litteral.png`). La grille de la question 1 demande aussi « x_max = » et le « Réactif limitant », c'est-à-dire les réponses des questions 2 et 3 : on ne peut pas réussir la question 1 sans avoir fait les deux suivantes.
- Correction : accepter dans la ligne finale l'expression littérale en x_f (`expressionJuste` avec x_f = x) **ou** la valeur ; ou, pour une question « dresse le tableau » seule, ne mettre que les lignes initiale et en cours et déplacer x_max, limitant et ligne finale vers la question qui les demande. Écrire « x_max » et « x_f » avec la notation d'indice (la grille affiche `x_max` et `x = x_max` en brut, aussi dans la note du calendrier « trouver le réactif limitant et x_max »).

### S4. Exemples « bonus, pas dans ton cours » que l'onglet Dates donne comme essentiels — Gênant (fidélité, principe 12)
- Écran : Rédiger → corrigé de « l'instabilité politique » (légende « En pointillés : exemples bonus, qui ne viennent pas de ton cours. Ils enrichissent la copie, mais ton cours suffit. »), puis chapitre H1 → Dates.
- Obtenu : « il est arrêté à Varennes », « Le 20 avril 1792 », « le 10 août 1792 » sont en pointillés « bonus » dans les corrigés, mais dans `contenu/histoire-revolution-empire.ts` (l. 201-203) ces trois dates ont `importance: 1` (« essentielle ») et font partie des 45 dates du plan « Apprendre les 45 dates ». Même chose pour le Concordat, la levée en masse, Olympe de Gouges et les plébiscites (importance 2, mais dans les jeux de dates sans aucune marque).
- Pourquoi c'est grave : je ne sais plus ce qui vient de ma prof. Soit c'est du cours (pas de pointillés), soit c'est du bonus (alors pas « essentielle », et marqué « bonus » aussi dans Dates, Déf et les cartes).
- Correction : un champ `bonus: true` sur les dates ajoutées par Claude, affiché en pointillés dans la frise, exclu du filtre « Seulement les essentielles », et la même liste utilisée pour les pointillés des corrigés.

### S5. Plan Newton : « Dilutions et dosages » toujours au programme — Gênant (rendement), suite de R4
- `/preparer/?d=pub-pc-dst-newton-2026-12-04` → Demain : « Comprendre la fiche « Dilutions et dosages » · Méthode · Rédiger comme ton prof l'attend · 10 min ». Correction inchangée : une étiquette de chapitre par fiche du découpage du chapitre de méthode, et `etapes()` ne garde que les fiches liées à un autre chapitre de l'éval.

### S6. Trou de la Grande Peur qui donne sa réponse — Gênant (exactitude, principe 4)
- `contenu/histoire-revolution-empire.ts`, Série du H1 : « Pendant la Grande Peur, les paysans brûlent les titres ___ où sont notés les droits seigneuriaux. » → réponse « seigneuriaux » : le mot est écrit dans la même phrase. Et la carte, la fiche et deux corrigés disent « brûlent les titres seigneuriaux où sont notés les droits seigneuriaux » (répétition maladroite, quatre occurrences).
- Correction : « les paysans brûlent les terriers, où sont notés les droits seigneuriaux » ou « brûlent les titres où sont inscrits les droits féodaux » ; pour le trou, cacher « droits » ou « châteaux » (« pillent les ___ »).

### S7. « C'était juste » sans l'idée centrale — Gênant (révision), suite de R7
- Inchangé : le serment du Jeu de paume sans « constitution » (10/13 mots clés) passe sans confirmation. Correction : confirmation obligatoire si un mot qui est aussi un recto du chapitre manque.

### S8. Trou « xmax » refusé en Série — Gênant (principe 6), suite de R8
- Série chap. 3, iPhone : « … égal à l'avancement … » → « xmax » → « Pas tout à fait. xf = xmax. » Correction : passer les `SYNONYMES` de `lib/apprendre.ts` à `reponseJuste()` (ou ajouter « xmax », « x max » aux `reponses` de ce trou).

### S9. Texte du Bac : le poème commence sous la barre — Gênant (navigation), suite de R12
- Inchangé (`c/bac_o_bac_t_rimbaud_a_la_musique.png`) : sous la carte des filtres, seul « Mouvement I » et le titre du poème tiennent ; le premier vers est sous la barre du bas. Correction : filtres repliés derrière un bouton « Filtres » sur téléphone.

### S10. Interro blanche proposée pour le DST d'histoire — Détail (rendement)
- Accueil, carte du DST d'histoire : « Interro blanche → » ouvre 14 définitions pour un DST de question problématisée. Le plan, lui, propose correctement « Un sujet complet en conditions réelles ». Correction : sur la carte d'un DST hors sciences avec sujets à rédiger, remplacer le lien par « Faire un sujet » (`/exercices?mode=problemes&dst=…`).

### S11. Révision du jour en double avec le plan — Détail, suite de R13
- Accueil et panneau « Aujourd'hui » en 1920 : « Continuer mon programme » et « À revoir aujourd'hui 20 → Réviser » (les 20 nouvelles du H1, déjà dans « Apprendre le cours »). Correction inchangée.

### S12. « Ta semaine » : pas cliquable et ambigu — Détail (navigation)
- « Physique-Chimie 1 h 58 · Physique-Chimie 55 min » : on ne sait pas quelle ligne est Newton ou l'avancement ; toucher un jour ne montre pas ses étapes. Dans le plan de chimie, l'interro commune s'affiche « · 0 min ». Correction : nommer l'éval (« Newton », « Avancement »), ouvrir le détail du jour au toucher, écrire « comptée avec Newton » au lieu de « 0 min ».

### S13. « Plan express en 20 minutes » — Détail, suite de R16
- L'étape ouvre la liste générale de Rédiger ; le sujet ouvert affiche « 0:01 / 1 h 30 ». Correction : lien vers un sujet non fait, en mode plan, avec un chrono de 20 min.

### S14. Bouton « Étape suivante » sous la barre après avoir coché — Détail (navigation)
- Rédiger, étape « Partie I », iPhone : une fois les 5 critères cochés, le bouton est sous la barre du bas (`c/redstep2.png`) ; il faut défiler. Correction : `ZoneAction` qui redéfile quand la dernière case est cochée.

### S15. Petits défauts toujours là — Détail
- DST de maths du 3/12 absent du calendrier (Mathématiques non cochée alors que j'ai un chapitre de maths).
- « Tout est enregistré au fur et à mesure, sur tous tes appareils » sans compte (Ma copie).
- 320 px : « DST : q… / DST : m… / Éval : le … ».
- Recherche « derivee » : premier résultat « dérive de l'économie de l'attention ».
- Sauvegarde de 1 228 490 octets sans données personnelles.
- Exo méthane, question 4 sans points.
- Plébiscites « 1800, 1802, 1804 » en une seule date (frise à 1802, jeux de dates).
- L'interro commune pose le tableau du méthane, déjà fait et corrigé dans l'exo type : tirer d'autres quantités (la correction sait recalculer).
- Trois captures de travail versionnées à la racine du dépôt public (`semaine.png`, `grille-copie.png`, `grille-corr.png`, ~850 Ko).
- Sur « Éval avec exercices » d'histoire : « séries, calculs, problèmes à rédiger » (pas de calculs en histoire).

---

## 3. Améliorations des fonctions existantes (par gain estimé)

1. **Un plafond qui coupe vraiment** (S1) : sous le temps visé, l'essentiel seulement ; le reste en « si tu as du temps » ; la veille réelle de chaque éval reçoit sa répétition générale, même si c'est le soir d'un autre DST.
2. **Rédiger et De tête impossibles à truquer** (S2, S7) : vocabulaire du cours exigé, « trop rapide » sous 10 % du temps, rectos obligatoires.
3. **Grille d'avancement cohérente** (S3) : expression littérale acceptée, cases réparties selon les questions, nouvelles quantités dans l'interro.
4. **Un seul statut pour les faits hors cours** (S4) : bonus marqué partout ou nulle part.
5. **Filtre par éval jusqu'au bout** (S5, R6) : fiches de méthode filtrées, Série avec le chapitre de l'éval en tête et 10 questions par défaut.
6. **Bac sur téléphone** (S9) : texte au premier écran.

## 4. Nouvelles fonctionnalités (5 au plus)

1. **Banque d'exemples datés** (demandée depuis le tour 2) : quiz « Donne un exemple daté qui prouve que… », tiré des arguments des 8 corrigés, réponse comparée aux dates du chapitre. C'est l'exemple précis qui fait les points d'une QP.
2. **Mode « essentiel » du programme** : un bouton « Je n'ai que 45 min ce soir » qui recalcule la journée en gardant les étapes à plus fort rendement (sur la base du temps et des points en jeu).
3. **Grilles d'avancement générées** : mêmes espèces, quantités tirées au hasard (comme les Calculs), pour s'entraîner 5 fois au geste en 10 minutes.
4. **Hors connexion** (service worker) : site et contenus publiés en cache pour le métro.
5. **« Ce qui coûte des points »** par type d'épreuve (QP, dissertation, tableau d'avancement), publié, à relire la veille avec « Mes erreurs ».

## 5. Ce qui est vraiment bien

- La grille de tableau d'avancement corrigée case par case (expressions « 5,0-2x », « 2 x » acceptées, valeurs attendues affichées) : c'est le geste exact de l'éval de vendredi.
- L'interro blanche commune des deux évals de physique, avec le tableau en question 1 : une heure gagnée et un vrai sujet.
- Les totaux de la semaine enfin identiques partout, et une vue « Ta semaine » qui montre honnêtement la surcharge.
- Calculs et Rédiger filtrés sur l'éval ouverte depuis le plan.
- Zéro erreur de console, rien perdu, deux thèmes soignés jusque dans la grille en sombre.

## 6. Ce qu'il faut pour gagner un point

1. Un plafond quotidien qui coupe et place la répétition générale la vraie veille de chaque éval (S1, S5, S11).
2. Rédiger et De tête impossibles à truquer (S2, S7) et la grille d'avancement cohérente avec sa correction (S3, S8).
3. Un seul statut pour les faits hors cours, et les deux défauts de contenu réglés (S4, S6, plébiscites).

## 7. Points non testés et pourquoi

- **Synchronisation, « Envoyer à Claude », Découverte du jour, explications** : interdit de se connecter ou d'envoyer. « Mes données » ouvert, sauvegarde téléchargée (1,23 Mo).
- **Vrai iPhone** (clavier virtuel, Safari, dictée, app installée) : émulation seulement.
- **Dictée, photos, PDF joints** : pas de micro ni d'appareil photo.
- **Copie développée d'histoire étape par étape, Je récite et Pot-Bouille en profondeur** : écrans ouverts (Je récite passage 1, fiche de Vénus, citations de la dissertation, immeuble et quiz de Pot-Bouille), parcourus à fond aux tours 1 et 3, pas refaits ce tour.
- **Contenus revérifiés ce tour** : surtout ce qui a changé (corrigés avec bonus, cartes et Déf du chap. 3, exo cuivre-argent recalculé : 1,00 × 10⁻² mol, x_max = 5,00 × 10⁻³ mol, 1,08 g, 40,0 mL ; exo méthane : x_max = 2,5 mol, bilan 0,5 / 0 / 2,5 / 5,0 mol ; 17 exercices de la Série du chap. 3 lus, 7 corrigés relus ; 8 notions d'Apprendre en histoire). Les autres matières, vérifiées aux tours précédents, n'ont pas changé.
- **Recherches web** : pas faites ce tour ; mêmes sources sûres qu'avant : Roediger & Karpicke 2006 (effet de test), Cepeda et al. 2006 (espacement), FSRS (open-spaced-repetition), Rohrer & Taylor 2007 (entrelacement), Bjork 1994 (difficultés désirables), Koriat & Bjork 2005 (illusion de maîtrise), Dunlosky et al. 2013 (relecture peu utile), Éduscol (question problématisée en Première), grilles du bac de physique-chimie.
  - Verdict : espacement et rappel de tête **bien fondés** ; interro commune et grille à remplir **bien fondées** (pratique proche de l'épreuve, entrelacement entre chap. 3, 9 et 13 enfin présent dans l'interro) ; plan à 3 h 30 par jour la semaine d'un DST **contre-productif** (fatigue, et un plan qu'on ne tient pas est abandonné) ; auto-notation encore truquable (S2, S7) **contre-productive**.

## Bilan de la simulation (DST d'histoire jeudi, évals de physique vendredi)

Environ 2 h de travail simulé : trois plans « Préparer une éval » et la vue « Ta semaine » (~6 min, dont 3 changements de temps visé), une manche d'Apprendre en histoire (~6 min), une QP « instabilité » en mode plan avec remplissage puis lecture du corrigé complet (~25 min au rythme réel), exo type méthane en copie puis correction (~15 min), interro blanche commune rendue (~20 min au rythme réel), série du chap. 3 en 17 questions (~10 min), 8 cartes de révision au clavier avec annulation (~3 min), Bac et dissertation survolés (~10 min), Calculs filtrés (~5 min).

- Ce qui m'a fait gagner des points : la grille d'avancement (le réflexe « coefficient devant x »), l'interro commune avec un vrai tableau, les filtres par éval.
- Ce qui m'a fait perdre du temps : un plan de 3 h 30 par jour que le réglage « 1 h » ne réduit pas, la fiche « Dilutions » pour Newton, et la question 1 du méthane où j'ai écrit la même chose que la correction pour me faire compter faux.
- Ce qui m'a fait croire que je savais : 21/21 avec du lorem ipsum, et des dates « essentielles » dans Dates qui deviennent « bonus, pas dans ton cours » dans le corrigé : je ne sais plus quoi apprendre en priorité.
