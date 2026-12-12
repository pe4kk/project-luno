# Évaluation exigeante de Luno, tour 6 (Gabriel, Première, Louis-le-Grand)

Testé dans la nuit du 12 au 13/12/2026 sur http://localhost:3210 (build `49985a6`, qui contient les corrections du tour 5), sans compte et sans rien envoyer à Claude. Appareils : iPhone 13 (390 × 664), 320 px, ordinateur 1440 × 900, 1920 × 1080, en clair et en sombre. Captures dans le dossier temporaire du tour (`/tmp/claude-0/-home-user-project-luno/cd524269-bf33-529e-98ec-e475de4ec772/scratchpad/eval-tour-6/c/`).

Tour complet : accueil, calendrier, À faire, Matières (Fiches, Déf, Dates, Flashcards et séance, Trier en lisant, Exos types, Mes erreurs, Notes, Bac, Dissertation, Pot-Bouille), Leçons, S'exercer (Apprendre, Série, Rédiger, Calculs, Interro), Brouillon, Préparer une éval et « Ta semaine », Statistiques, Recherche, Mes données, hors ligne. Scénario réel : éval d'exos chap. 3 + 4 **demain lundi 14/12**. J'ai ensuite ajouté un DST d'histoire H1 le jeudi 17/12 (question problématisée, 1 h 30) et une interro tableau d'avancement le vendredi 18/12 (1 h), puis j'ai préparé les trois.

En bref : presque tous les défauts du tour 5 sont réglés (calculatrice, arrondi des c.s., notation 1,00.10⁻⁴, interro avec oxydoréduction, Série mélangée, « xmax »). Je n'ai trouvé aucune erreur de console sur 6 configurations et tous les onglets. Mais trois défauts de fond restent ou apparaissent. **Le planning Auto sacrifie l'éval de demain dès qu'on prépare des évals plus lointaines.** **La grille d'avancement de l'interro blanche refuse un quart du temps les valeurs que sa propre correction affiche.** **La correction « De tête » ne sait pas lire une demi-équation écrite avec « = »**, la notation du cours.

---

## 0. Suivi des problèmes du tour 5

| N° | Problème du tour 5 | Statut | Ce que j'ai vu ce tour |
|---|---|---|---|
| P1 | Calculatrice : la fraction n'avance pas, saisie invalide = résultat faux | **Corrigé en grande partie** | F…F…= donne 0,0178. « 1,2,3×4 », « 2×3)) » et « 2(3) » sont refusés, « √((2 » se ferme seul. Restent deux défauts. Taper un nombre puis a/b donne « 1()÷() » puis une erreur, au lieu de prendre ce nombre comme numérateur. Après un résultat, a/b donne « 22,8()÷() » au lieu de prendre Ans. Et 5÷0 affiche « Calcul incomplet ou mal écrit » au lieu de « Division par zéro ». |
| P2 | Arrondi aux c.s. faux sur les retenues | **Corrigé** | 9,96 à 2 c.s. donne 10. 99,7 donne 1,0 × 10². |
| P3 | « 1,00.10⁻⁴ » refusé, attendus sans c.s. | **Corrigé** | « 1,00.10⁻⁴ », « 3,0 10^-2 » et « 1.5×10^(-3) » sont lus. La grille fer-permanganate accepte la notation française et les expressions en x_max. Détail : « 10^-4 » seul renvoie null. |
| P4 | Planning Auto : part égale, surplus le jour du DST | **Changé, mais aggravé dans un autre cas** | Les parts sont maintenant proportionnelles (`poidsEval`). Mais rien ne tient compte de l'urgence : l'éval de demain tombe à 30 min sans exercice dès que deux évals plus lointaines sont préparées (voir P1 ci-dessous). |
| P5 | On s'exerce avant d'apprendre, pas de tableau à 1 h | **Corrigé pour une éval seule** | En Auto (1 h 29) : Apprendre 29 notions (44 min) puis l'exo type fer-permanganate (45 min), nommé. À 1 h : Apprendre 20 notions, puis « Chercher fer-permanganate 20 min ». |
| P6 | Feuille du Brouillon : pavé caché sur iPhone | **Corrigé** | La touche = est à 600-636 px sur 664, et « Mettre dans l'A.N. » à 382 px. |
| P7 | Questions qui ne se comprennent pas seules | **En partie** | Les questions de Série nomment leur réaction. Dans l'interro, il reste « Écris la formule et ce que représente chaque lettre : Synthèse : combiner deux demi-équations ». |
| P8 | « xmax » refusé en Série | **Corrigé** | Accepté. |
| P9 | Mots clés bruyants, réponses justes marquées incomplètes | **Pas corrigé** | Nouveaux exemples nombreux (voir P3 ci-dessous). |
| P10 | Oxydoréduction absente de l'interro, mauvais exo conseillé | **Corrigé** | L'interro contient une demi-équation à écrire (3 pts). En Série, les chap. 3 et 4 sont mélangés. Il y a « Refaire mes erreurs », et l'exo fer-permanganate est conseillé. |
| P11 | Énoncés de Calculs écrasés | **Corrigé** | Retours à la ligne et verdict sur l'expression littérale. |
| P12 | Barre des accents sur « Vérifier » | **Pas revérifié en détail** | La barre apparaît bien sur ordinateur (5 touches visibles au focus). Je n'ai pas refait le cas « Vérifier ». |
| P13 | Ligne finale recopiée de la ligne en cours | **Corrigé (code)** | — |
| P14 | Petits défauts de texte | **En partie** | Nouveau : « comprendre la fiche, comprendre la fiche » dans le plan. |

---

## 1. Notes

**Note globale : 7,6 / 10** (7,8 au tour 5). Les corrections sont réelles, et le site est plus solide que jamais. Mais le tour complet fait sortir deux bugs qui touchent directement la note d'un élève la veille d'une éval : le planning et la grille de l'interro.

| Catégorie | Note | Pourquoi |
|---|---|---|
| Première impression | 8 | Accueil clair, « DST Demain » partout. Rien ne déborde à 320 px. |
| Design et beauté | 8,5 | Clair et sombre soignés partout. Le premier vers du texte annoté touche encore la barre du bas sur iPhone. |
| Fluidité et performance | 8 | 0 erreur de console sur 6 configurations et tous les onglets. Pas de dézoom. Le hors-ligne marche. |
| Navigation et ergonomie | 8 | Les liens du plan sont justes. Le bouton Enregistrer du calendrier est grisé (contraire à la règle). Aucune touche de chimie sur téléphone. |
| **Rendement** ×2 | 7 | Pour une éval seule, le plan est très bon. Dès que d'autres évals sont préparées, l'éval de demain n'a plus d'exercice. Les mêmes notions sont apprises deux fois dans deux plans. |
| Révision et mémorisation | 7,5 | FSRS et « avant l'éval » sont justes, Annuler et Suspendre marchent. Mais une réponse juste est notée « 2 mots clés sur 6 », et les QCM se devinent à leur forme. |
| Entraînement et exercices | 7,5 | Série et Exos types excellents. Mais la grille de l'interro se contredit, « = » est refusé dans les demi-équations, et l'exercice d'application de l'interro est toujours le même. |
| Rédaction | 8,5 | Deux modes, chrono et corrigé complet. Les dates du sujet « radicalisation » sont justes (il manque le 10 août 1792). |
| **Exactitude** ×2 | 7,5 | Les calculs que j'ai refaits (fer-permanganate, oxydo, avancement) sont justes, comme les ~20 citations de Rimbaud vérifiées. Mais la correction de la grille refuse ses propres chiffres, et un calcul faux reçoit des points de c.s. |
| **Fidélité** ×2 | 7,5 | L'exo fer-permanganate colle à l'éval du 14/12. Mais on trouve trois notations des demi-équations dans le même chapitre (« = », « ⇄ », « → »), et la correction refuse celle du programme. Un calcul de volume saute la conversion des mL (principe 1). |
| Organisation | 6,5 | Le budget proportionnel ne voit pas l'urgence : 30 min pour demain, 2 h 19 mercredi, et le temps visé du jour n'est pas rempli. « Auto ≈ 6 h 40 » est annoncé pour un plan de 3 h 51. |
| Fiabilité | 7,5 | Rien n'est perdu au rechargement (DST, notes, importance, séance), la sauvegarde fait 126 Ko et le hors-ligne marche. Mais la grille de l'interro compte faux des réponses justes. |

Moyenne pondérée : (8 + 8,5 + 8 + 8 + 2×7 + 7,5 + 7,5 + 8,5 + 2×7,5 + 2×7,5 + 6,5 + 7,5) / 15 = 114 / 15 = **7,6**.

---

## 2. Problèmes (du plus grave au moins grave)

### P1. Planning Auto : l'éval de demain est sacrifiée au profit d'évals plus lointaines (Bloquant ; organisation, rendement)

- **Écran** : Préparer une éval et « Ta semaine », sur iPhone 13. Vraie date : dimanche 13/12, éval d'exos chap. 3 + 4 le lundi 14/12.
- **Étapes**
  1. Préparer l'éval du 14/12 en mode « exos », temps visé 1 h 30 en Auto. Le plan dit Apprendre 29 notions (44 min) puis l'exo type fer-permanganate (45 min). C'est parfait.
  2. Au calendrier, ajouter une interro chap. 3 le vendredi 18/12 (1 h) et la préparer. L'éval de demain tombe à 50 min, sans exo type (« Chercher un problème 15 min »).
  3. Ajouter un DST H1 le jeudi 17/12 (1 h 30) et le préparer.
- **Attendu** : l'éval de demain garde la priorité aujourd'hui. Elle n'a qu'un jour, les autres en ont quatre ou cinq.
- **Obtenu**
  - L'éval de demain n'a plus que 30 min : « Apprendre 10 notions (sur 29) » et « Faire deux calculs ». Aucun exercice, pour une éval d'exercices.
  - Aujourd'hui, 29 min vont à l'histoire et 21 min à l'interro du 18/12. Le total du jour (1 h 15) reste **sous** le temps visé (1 h 30) : on ne remplit même pas le temps disponible.
  - Mercredi 16 : 2 h 19, dont un sujet complet de 110 min.
  - Interro du 18/12 : « Auto ≈ 6 h 40 en tout » est annoncé, pour un plan d'environ 3 h 51.
  - Les notions du chap. 3 sont à apprendre deux fois, dans le plan du 14/12 et dans celui du 18/12.
  - Les dates du H1 sont reléguées dans « Si tu as plus de temps ».
- **Captures** : `c/semaine.png`, `c/semaine2.png`, `c/prep_pc.png`, `c/prep_hg.png`.
- **Cause** : `budgetAuto()` (`lib/preparation.ts`, l. 753) partage chaque jour de la fenêtre selon `poidsEval()`, qui ne regarde que la durée et le nombre de chapitres. L'éval de demain n'a qu'un jour de fenêtre, et ce jour est partagé avec deux évals qui en ont cinq. Le reste du temps visé n'est jamais redonné.
- **Correction proposée**
  - Pondérer par l'urgence (poids divisé par le nombre de jours restants, ou servir d'abord l'éval la plus proche).
  - Redonner le temps non utilisé d'un jour aux évals de ce jour.
  - Fusionner les notions communes à deux évals : une notion apprise pour le 14/12 n'est plus qu'à « revoir de tête » pour le 18/12.
  - Annoncer le budget Auto d'après le plan réel.

### P2. Interro blanche : la grille d'avancement refuse les valeurs affichées par sa propre correction (Grave ; exactitude, fiabilité)

- **Écran** : S'exercer › Interro, question « Tableau d'avancement » (4 pts), éval du 14/12.
- **Étapes** : par exemple, CH₄ + 2 O₂ → CO₂ + 2 H₂O tiré avec n₀(CH₄) = 3,5 mol et n₀(O₂) = 6,5 mol. Recopier la correction affichée : x_max = 3,3, n_f(CO₂) = 3,3, n_f(CH₄) = 0,25.
- **Attendu** : juste.
- **Obtenu** : x_max = 3,3 est faux, car la valeur exacte est 3,25 et l'écart dépasse 1,1 %. Écrire 0,3 pour n_f(CH₄) (0,25 arrondi à 1 c.s.) est aussi refusé. J'ai simulé `corriger()` sur 20 000 tirages : **recopier exactement la correction affichée est compté faux dans 5 321 cas (27 %)**.
- **Cause**
  - `Interro.tsx` (l. 165-166) tire `n0 × (0,6 à 1,6)` arrondi à 2 c.s. avec `cs: undefined`. Avec un coefficient 2, x_max a souvent 3 c.s. (3,25), mais `attendus()` l'affiche à 2 c.s. (`ecrire(n, 2)`).
  - `proche()` (`lib/avancement.ts`, l. 65) tolère 1,1 %, ce qui est plus strict que l'arrondi affiché.
- **Correction proposée** : choisir un seul côté. Soit tirer des n₀ qui donnent des résultats « ronds », soit accepter toute valeur qui, arrondie aux c.s. de l'élève (au moins 2), égale la valeur exacte arrondie de même. Et afficher la correction avec les c.s. utilisés pour corriger.

### P3. Correction « De tête » et mots clés : notation du cours refusée, réponses justes notées fausses (Grave ; révision, fidélité)

- **Écran** : S'exercer › Apprendre, palier « De tête », et séance de flashcards avec « Tu as écrit ». Chap. 4 et chap. 3, sur iPhone 13.
- **Obtenu**
  - J'écris « MnO4- + 8H+ + 5e- = Mn2+ + 4H2O ». Résultat : « Formule à retrouver ». La même chose avec « -> » est acceptée. Or **« = » est la notation des demi-équations en Première**, et la Déf « Synthèse » du chapitre l'utilise. Cause : `normFormule` (`lib/apprendre.ts`, l. 433) change ⇄ et -> en →, mais pas « = ». Et `formulesDe` (l. 467) ne reconnaît une équation de chimie que si elle contient ⇄ ou →.
  - Une formule absurde est demandée : « Formule à retrouver : cédés=électrons », extraite de la phrase « électrons cédés = électrons captés ».
  - Pour « Où écrit-on les électrons ? », je réponds « Seulement dans les demi-équations, jamais dans l'équation bilan » et j'obtiens 0/4 mots clés. Cause : `comparer` retire des mots clés les mots du recto, donc les seuls mots justes ne comptent plus.
  - Pour « Oxydant », je réponds « Espèce qui peut gagner des électrons » et j'obtiens « 2 mots clés sur 6 · oubliés : chimique, capable, capter, plusieurs ». C'est juste, mais noté à 33 %.
  - « Idée oubliée : « qui conduit à la formation de l'oxydant » » alors que j'avais écrit « donne l'oxydant ».
  - Couple Ox/Red reformulé : 0/5. On me montre aussi « Pour l'expliquer en mots : modélise, …, cours ».
  - Dans l'interro, les mots clés sont bruyants : « équilibré, gauche, droite, Charges », « demi, conduit », « même, parmi, figure » (27 mots clés pour une seule question), « cours ».
- **Correction proposée**
  - Traiter « = » comme → dans une ligne qui contient des espèces chimiques (majuscule + charge ou indice).
  - Ne jamais extraire de formule d'une phrase sans symbole ni chiffre.
  - Garder les mots du recto quand ce sont les seuls mots clés.
  - Compléter `SYNONYMES` (gagner/capter, donne/conduit à la formation, peut/capable).
  - Exclure des mots clés les mots de forme (gauche, droite, même, parmi, figure, cours, demi).

### P4. Interro blanche : des points de chiffres significatifs pour une valeur fausse (Gênant ; exactitude)

- **Étapes** : dans un calcul de l'interro, répondre « 17,8 » quand la valeur et l'unité sont fausses.
- **Obtenu** : 0,75 / 3, accordés pour les 3 c.s. seuls. Une copie entièrement vide obtient 0,5/20.
- **Autre défaut** : « Ton prof attend : n(I⁻) = 0,00153 mol » au lieu de 1,53 × 10⁻³ mol, alors que le prof exige l'écriture scientifique.
- **Correction proposée** : les points de c.s. ne comptent que si la valeur est juste (à la tolérance près). Afficher l'attendu en écriture scientifique.

### P5. QCM d'Apprendre devinables à leur forme (Gênant ; révision, principe 11)

- **Obtenu**
  - Pour « Oxydant », seule la bonne réponse commence par « Espèce… », et la définition de « Réducteur », l'intrus naturel, n'est pas proposée. En sens inversé, pour la définition du réducteur, « Oxydant » n'est pas dans les choix.
  - Le filtre qui écarte « les versos trop proches de la bonne réponse » enlève justement l'intrus utile.
  - Textes à trous évidents : « l'état ___ (x = xf) » donne « final » ; « réactifs » se déduit de « produits » dans la même phrase.
  - « J'avais juste » reste proposé même pour la réponse « xxx ».
- **Correction proposée**
  - Pour une paire de contraires (oxydant/réducteur, oxydation/réduction, initial/final), toujours mettre l'autre en intrus.
  - Ne pas cacher un mot que sa parenthèse ou son contraire donne.
  - Ne pas proposer « J'avais juste » si la réponse ne contient aucun mot du cours.

### P6. Trois notations des demi-équations dans le même chapitre, et aucune saisie de chimie au téléphone (Gênant ; fidélité, navigation)

- **Notations** : la Déf « Synthèse » écrit « = », les cartes « ⇄ », et la correction de l'exo type fer-permanganate « → ». Le prof en attend une seule.
- **Rangement** : dans le même exo, la question 1 (Fe³⁺/Fe²⁺) est rangée dans le type « Demi-équation d'un couple ion métallique / métal », alors que Fe²⁺ n'est pas un métal.
- **Saisie** : la barre de `SaisieFormule` (Exos types, Apprendre) n'a ni ⇄, ni e⁻, ni charges (⁺ ⁻ ²⁺ ³⁺), et `lib/saisie.ts` n'a aucun raccourci de chimie (« <=> » donne ⟺). Écrire MnO₄⁻ au téléphone est pénible. Le bloc des raccourcis se répète sous chaque champ de la copie.
- **Correction proposée**
  - Choisir la notation du prof (« = » au lycée) dans tout le chapitre, et la faire accepter partout (voir P3).
  - Ajouter des touches de chimie : charge, e⁻, ⇄, indice.
  - Ajouter les raccourcis `^2+` → ²⁺ et `e-` → e⁻.

### P7. Calcul « volume de permanganate » : conversion des mL sautée (Gênant ; fidélité, principe 1)

- **Écran et cause** : dans `calc-oxydo-volume-permanganate`, la méthode passe d'un volume en mL au calcul sans écrire la conversion en L. C'est contraire à « chaque unité convertie » du prof.
- **Correction proposée** : écrire « V = 12,0 mL = 12,0 × 10⁻³ L » avant l'A.N.

### P8. Calculatrice du Brouillon : a/b après un nombre ou un résultat, division par zéro (Détail ; entraînement)

- Taper « 1 » puis a/b donne « 1()÷() », puis une erreur. Attendu : 1 devient le numérateur.
- Après un résultat (22,8), a/b donne « 22,8()÷() ». Attendu : Ans devient le numérateur.
- 5÷0 donne « Calcul incomplet ou mal écrit ». Pourtant `afficher()` sait renvoyer « Erreur » pour l'infini, mais `calculer` lève une exception avant.
- Le réglage des c.s. reste d'un calcul à l'autre. C'est discutable, mais il faudrait au moins l'afficher.

### P9. Préparer une éval : petits défauts (Détail)

- Texte répété : « comprendre la fiche, comprendre la fiche ».
- Un DST passé (cal-17, 3/12) ouvert dans `/preparer` dit à tort « Ces chapitres n'ont pas encore de fiche… ».
- L'exercice d'application de l'interro est toujours SO₄²⁻/SO₂. Après deux interros, on connaît la réponse.

### P10. Calendrier : bouton Enregistrer grisé (Détail ; navigation)

- Dans le formulaire d'ajout d'un DST, Enregistrer reste grisé tant qu'aucune matière n'est choisie. C'est contraire à la règle « boutons jamais grisés, le champ dit ce qui manque ».
- Ajouter deux DST m'a pris 14 touchers. Ils restent bien après rechargement.

### P11. Recherche : notations et graphies (Détail)

- « xmax » ne trouve que la leçon de calculatrice, parce que les textes s'écrivent x_max.
- « Ophelie » ne donne rien (le contenu écrit « Ophélia »).
- Correction proposée : normaliser `_` et les variantes connues (x_max = xmax, Ophélie = Ophélia).

### P12. Petits défauts d'affichage et de contenu (Détail)

- **Bac** : sur iPhone, le premier vers d'« Au Cabaret-Vert » touche encore la barre du bas (suite de S9, `c/cab_texte_iphone.png`).
- **Trier en lisant** : le surlignage de « Ancien Régime, monarchie » mord sur « monarchie constitutionnelle ».
- **Pot-Bouille** : au chapitre XVIII, l'immeuble affiche encore « la chambre d'Octave » au 4e, alors qu'il a épousé Mme Hédouin.
- **Sujet « radicalisation »** : la prise des Tuileries du 10 août 1792 manque dans « La fin de la monarchie ». « Proclame la République le 21 septembre 1792 » est discutable : la royauté est abolie le 21, et l'an I de la République est daté du 22.
- **Notes** : un texte sans titre s'affiche « 0 Introduction ».
- **Rédiger** : rien ne repère une copie recopiée du corrigé, et `sujet=suivant` ne voit pas qu'on a déjà lu le corrigé complet d'un sujet.

---

## 3. Améliorations des fonctions existantes (par gain estimé)

1. **Planning qui voit l'urgence** (P1) : l'éval la plus proche est servie d'abord, les notions communes ne sont apprises qu'une fois, et le temps visé est rempli.
2. **Une seule règle de tolérance** pour la grille, les calculs et l'interro : la valeur arrondie aux c.s. de l'élève (P2, P4).
3. **Correcteur de chimie** : « = », « ⇄ » et « → » équivalents, charges tapées « 2+ » ou « ²⁺ », e⁻ ou e- (P3, P6).
4. **Intrus par contraires** dans les QCM et les trous (P5).
5. **Exercice d'application de l'interro tiré au hasard** parmi plusieurs couples, comme le tableau.
6. **Calendrier** : ajouter un DST depuis « Préparer une éval » en trois touchers (matière, date, durée).

## 4. Nouvelles fonctionnalités (5 au plus)

1. **« Demain, l'essentiel »** : la veille d'une éval, un seul bouton qui enchaîne les cartes ratées, un exo type chronométré et « Mes erreurs », en 45 min maximum.
2. **Équilibreur de demi-équations guidé** : on tape le couple, Luno demande les étapes (O avec H₂O, H avec H⁺, e⁻) et vérifie chacune. C'est la compétence n° 1 du chap. 4.
3. **Interro de demi-équations** sur tous les couples du programme, tirés au hasard, corrigée automatiquement.
4. **Mode « copie notée »** en Rédiger : l'élève colle sa copie, et Luno la compare au corrigé par sous-partie (dates et exemples présents ou absents), sans IA.
5. **Résumé du soir** : ce qui a été fait, ce qui reste pour demain, et l'heure conseillée pour s'arrêter.

## 5. Ce qui est vraiment bien

- Pour une éval seule, le plan Auto est enfin celui qu'un bon prof donnerait : apprendre, puis l'exo type le plus complet.
- La Série mélange les chapitres, garde une liste des erreurs et propose « Refaire mes erreurs ». C'est exactement l'entraînement entrelacé recommandé.
- La calculatrice et l'arrondi aux c.s. sont maintenant fiables, et la notation française est lue partout.
- Aucune erreur de console sur 6 configurations, le hors-ligne marche, la sauvegarde est légère (126 Ko).
- Le contenu vérifié est juste : exo fer-permanganate, dates du H1, ~20 citations de Rimbaud.

## 6. Les 3 changements qui feraient gagner un point

1. Un planning Auto qui sert d'abord l'éval la plus proche (P1).
2. Une grille et des calculs d'interro qui acceptent ce qu'ils affichent, sans points de c.s. pour une valeur fausse (P2, P4).
3. Un correcteur qui accepte « = » dans les demi-équations, garde les mots du recto et connaît les synonymes courants (P3).

## 7. Ce qui n'a pas été testé

- **Synchro, demandes à Claude, découverte du jour et explications** : interdit de se connecter. Seule l'interface de « Mes données » a été vue (création de compte, sauvegarde et restauration, section hors ligne).
- **Restauration d'une sauvegarde** : le fichier téléchargé (126 Ko) n'a pas été réimporté.
- **Barre des accents sur « Vérifier »** (P12 du tour 5) : la barre apparaît, mais le recouvrement n'a pas été revérifié.
- **Dessin au stylet, dictée vocale, vrai iPhone, View Transitions sur ordinateur** : pas faisable en émulation.
- **Statistiques après 400 révisions (ajustement FSRS)** : pas assez d'historique.
- **Hors-ligne** : vérifié en rechargement (Matières, S'exercer, pastille « Hors ligne · tes révisions marchent »), mais pas « Tout télécharger » (18,8 Mo).

## 8. Sources de méthode, et bilan de la simulation

**Sources** : pratique de récupération (Roediger et Karpicke 2006), réussite répétée sur plusieurs jours (Rawson et Dunlosky 2011), entraînement entrelacé (Rohrer et Taylor 2007), exemples corrigés et auto-explication (Renkl ; van Gog 2011), FSRS (Ye 2022).

**Bilan de la simulation**
- **Physique, éval de demain (14/12) seule** : le plan est très bon (Apprendre 29 notions, puis fer-permanganate), et Série et Exos types m'entraînent vraiment.
- **Avec les DST de jeudi et vendredi préparés** : je n'aurais eu que 30 min de révision pour demain, sans aucun exercice. C'est le pire moment pour un tel défaut.
- **Interro blanche** : un quart du temps, ma grille juste est comptée fausse. Mes demi-équations écrites avec « = » comme en classe sont refusées.
- **Histoire, DST du jeudi 17/12 (question problématisée)** : Rédiger est excellent (deux modes, corrigé complet, chrono). Mais les dates passent en « Si tu as plus de temps », et le mercredi est surchargé (2 h 19).
- **Physique, interro tableau d'avancement du vendredi 18/12** : on me fait réapprendre les notions déjà apprises pour lundi.

Je réviserais avec Luno, mais je referais mon planning à la main dès que j'ai plus d'une éval.
