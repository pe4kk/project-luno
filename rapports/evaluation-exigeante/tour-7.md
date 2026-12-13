# Évaluation exigeante de Luno, tour 7 (Gabriel, Première, Louis-le-Grand)

Testé le dimanche 13/12/2026 sur http://localhost:3210 (build `d289a5c`, qui contient les corrections du tour 6). Je n'ai utilisé aucun compte et rien envoyé à Claude.

- **Appareils** : iPhone 13 (390 × 664), 320 px, ordinateur 1440 × 900, 1920 × 1080, en clair et en sombre.
- **Captures** : `/tmp/claude-0/-home-user-project-luno/cd524269-bf33-529e-98ec-e475de4ec772/scratchpad/eval-tour-7/c/` (abrégé `c/` plus bas).
- **Tests sans navigateur** : j'ai fait tourner directement le code de Luno (`lib/avancement.ts`, `lib/apprendre.ts`, `lib/calcul.ts`) sur des milliers de cas, en le chargeant avec jiti.

**Scénario réel**, depuis un navigateur neuf :
- éval d'exos chap. 3 + 4 **demain lundi 14/12** ;
- j'ai ajouté au calendrier un DST d'histoire H1 le jeudi 17/12 (question problématisée, 1 h 30) ;
- et une interro tableau d'avancement le vendredi 18/12 (1 h) ;
- puis j'ai préparé les trois.

**Focus du tour** : exercices (Apprendre, Série, Rédiger, Calculs, Interro, Exos types), Brouillon et plannings. J'ai aussi fait un passage complet sur le reste : accueil, calendrier, À faire, Matières, Bac, Pot-Bouille, Trier en lisant, Recherche, Statistiques, Mes données avec sauvegarde **et restauration**.

**En bref** : le tour 6 a été bien traité.
- Le planning voit enfin l'urgence et annonce un budget juste.
- Les points de c.s. d'une valeur fausse ont disparu.
- « = » est accepté dans les demi-équations, et les QCM mettent le contraire en intrus.
- La calculatrice est solide, et Rédiger repère une copie recopiée.
- Aucune erreur de console sur 6 configurations.

Trois défauts de fond restent :
1. **La correction « De tête » donne 7 mots clés sur 7 à une réponse fausse** : il suffit d'inverser « gagne » et « perd », car les synonymes sont comptés sans regarder le sujet.
2. **L'éval de demain n'a toujours pas tout le temps du jour** : 1 h 01 sur 1 h 30. Et les mêmes notions du chap. 3 sont apprises deux fois.
3. **La grille de l'interro affiche encore des valeurs mal arrondies dans 2,3 % des tirages** (« 10,0 × 10⁻³ », « 2,9 » pour 2,95), qu'elle compte ensuite fausses. C'était 27 % au tour 6.

---

## 0. Suivi des problèmes du tour 6

| N° | Problème du tour 6 | Statut | Ce que j'ai vu ce tour |
|---|---|---|---|
| P1 | Planning Auto : l'éval de demain sacrifiée | **En grande partie corrigé** | Avec les deux autres évals préparées, l'éval du 14/12 reçoit 1 h 01 aujourd'hui, contre 30 min au tour 6. Le plan : 21 notions sur 29, puis « Chercher fer-permanganate 20 min ». Le budget Auto annoncé colle au plan (3 h 28 annoncées, 3 h 26 réelles pour l'histoire ; 3 h contre 2 h 51 pour le 18/12). **Reste** : 29 min données aujourd'hui à des évals dans 4 et 5 jours, les notions du chap. 3 apprises deux fois, mercredi à 2 h 19, et les 47 dates du H1 toujours dans « Si tu as plus de temps » (voir P2). |
| P2 | Grille de l'interro qui refuse sa correction | **En grande partie corrigé** | Sur 30 000 tirages simulés, recopier la correction affichée est compté faux dans **702 cas (2,3 %)**, contre 27 %. Ce qui reste vient d'un **affichage** mal arrondi (voir P3). Un élève qui écrit les valeurs exactes à 3 c.s. a toujours juste (0 cas faux). |
| P3 | « = » refusé, réponses justes notées fausses | **En partie** | « MnO4- + 8H+ + 5e- = Mn2+ + 4H2O » est accepté comme « Formule juste », et l'équation complète aussi. « cédés=électrons » n'est plus extrait. « Espèce qui peut gagner des électrons » a 3/3. Mais **les synonymes ont créé un trou plus grave** : une réponse inversée a 100 % (voir P1). Les mots clés de l'interro restent bruyants (« même », « ferait », « mathématique », « suivante »). |
| P4 | Points de c.s. pour une valeur fausse | **Corrigé** | Valeur et unité fausses avec 3 c.s. : 0/3. Reste l'attendu « n(I⁻) = 0,00149 mol » au lieu de 1,49 × 10⁻³ mol (voir P6). |
| P5 | QCM devinables | **Corrigé en grande partie** | « Oxydant » a maintenant la définition du réducteur en intrus, et le sens inversé propose « Réducteur ». Restent la définition « un … initial est dit **stœchiométrique** » avec un seul choix qui contient « stœchiométrique », et la loi des suspects (voir P7). |
| P6 | Trois notations, pas de touches de chimie | **Corrigé** | Un point de fiche explique la règle (⇄ pour le couple, → dans le sens de la réaction, « = » accepté). Touches ⇄ e⁻ ⁺ ⁻ ajoutées. Saisie testée : « MnO4^- + 8H^+ + 5e- <-> Mn^2+ » donne « MnO4⁻ + 8H⁺ + 5e⁻ ⇄ Mn²⁺ ». Fe³⁺/Fe²⁺ est rangé en « demi-équation simple ». Restes de détail en P10. |
| P7 | Conversion des mL sautée | **Corrigé** | « V₁ = … mL = … × 10⁻³ L » figure avant l'A.N. |
| P8 | Calculatrice : a/b, division par zéro | **Corrigé** | « 1 a/b 4 » donne (1)÷(4) = 0,25. Après un résultat, a/b donne (Ans)÷(). « 5÷0 » et « 0÷0 » donnent « Division par zéro ». Nouveau détail : « 10×10^400 » donne aussi « Division par zéro ». Le réglage des c.s. reste d'un calcul à l'autre : « Dans l'A.N. » a mis **0,02** dans ma réponse au lieu de 0,0178, à cause du réglage à 1 c.s. du calcul précédent. |
| P9 | « comprendre la fiche » répété, DST passé, exercice d'application fixe | **Corrigé en partie** | Le texte n'est plus répété. Un DST passé affiche « Cette éval est passée ». L'exercice d'oxydoréduction change d'une interro à l'autre (SO₄²⁻/SO₂, O₂/H₂O, I₂/thiosulfate, Ag⁺/Cu). Mais **celui du chap. 3 est toujours le même** dans mes 3 interros (CH₄ + 2 O₂ avec 1,5 et 2,0 mol), et c'est la même réaction que le tableau de la question 1 dans 2 interros sur 3. |
| P10 | Bouton Enregistrer grisé | **Corrigé** | Le bouton est actif dès l'ouverture. Ajouter deux DST m'a pris 14 touchers. |
| P11 | Recherche : xmax, Ophélie | **Corrigé** | « xmax » et « x_max » trouvent les cartes, et « Ophelie » trouve la citation. **Nouveau** : « stoechiometrique » (œ tapé « oe ») ne donne **aucun résultat** (voir P8). |
| P12 | Petits défauts | **En partie** | Corrigés : notes sans « 0 Introduction », 10 août 1792 ajouté au corrigé, chambre d'Octave « jusqu'au chap. XVI », copie recopiée repérée, `sujet=suivant` qui évite les corrigés lus. Pas corrigé : le surlignage « **Ancien Régime, monarchie** » mord toujours sur « monarchie constitutionnelle » (`c/lire_h1_crop.png`). Le message affiché pour une copie recopiée est faux (voir P9). |

---

## 1. Notes

**Note globale : 7,9 / 10** (7,6 au tour 6). La note monte parce que les deux bugs du tour 6 qui pouvaient coûter des points la veille d'une éval sont presque réglés. Il manque encore un correcteur de tête qui ne se laisse pas tromper, et un planning qui sert vraiment l'éval de demain.

| Catégorie | Note | Pourquoi |
|---|---|---|
| Première impression | 8 | Accueil clair : « Demain », « Continuer mon programme », « 29 à revoir, déjà comprises dans ton programme ». À 320 px, le titre de l'éval coupe la ligne avant « : oxydoréduction » (« Éval » / « : oxydoréduction »). |
| Design et beauté | 8,5 | Clair et sombre soignés partout, la feuille du Brouillon tient à 320 px. L'aperçu de saisie n'écrit pas les indices chimiques (MnO4, H2O). |
| Fluidité et performance | 8 | 0 erreur de console sur 6 configurations et une dizaine de pages chacune. Aucun dézoom (`visualViewport` = `innerWidth` partout). |
| Navigation et ergonomie | 8 | Les touches de chimie existent, mais elles sont au bout de la rangée qui défile, après Δ Σ v⃗ ′. Le bloc « Raccourcis » est répété sous chacun des 6 champs de la copie. Recherche aveugle à « oe ». |
| **Rendement** ×2 | 7,5 | Le planning voit l'urgence, mais l'éval de demain n'a que 1 h 01 sur 1 h 30, et 20 min de notions du chap. 3 sont apprises deux fois aujourd'hui et demain. |
| Révision et mémorisation | 7,5 | Les intrus contraires sont bien faits. Mais la correction de tête donne 100 % à une réponse inversée et 2/3 à « l'oxydant peut **perdre** des électrons ». C'est exactement l'illusion de maîtrise. |
| Entraînement et exercices | 8 | Série mélangée, calculs, calculatrice et application d'oxydo variée sont très bien. La grille se trompe encore dans 2,3 % des cas, et l'application du chap. 3 est toujours la même. |
| Rédaction | 8,5 | Deux modes, corrigé complet, chrono, copie recopiée refusée. Le message de refus est faux, et sous un DST d'histoire on lit « Priorité : un exo type complet, puis les calculs ». |
| **Exactitude** ×2 | 8 | J'ai vérifié 31 cartes de chimie, 51 cartes et 47 dates du H1, tous les calculs tirés et le corrigé « radicalisation » : aucune erreur de fond. Restent les valeurs mal arrondies de la grille (« 10,0 × 10⁻³ ») et une réponse fausse notée juste. |
| **Fidélité** ×2 | 8 | Les notations sont expliquées et les conversions écrites. Mais les attendus restent hors écriture scientifique (« 0,00149 mol »), l'A.N. « n(I⁻) = {resultat} » ne montre pas les nombres remplacés, et le conseil « exo type, calculs » s'affiche pour l'histoire. |
| Organisation | 7 | Budget annoncé juste et urgence prise en compte. Mais mercredi est à 2 h 19 et l'éval de demain à 1 h 01. Les dates du H1 restent hors temps, alors que les exemples datés font la note d'une question problématisée. Doublons de notions entre deux plans. |
| Fiabilité | 8 | Sauvegarde de 124 Ko restaurée dans un navigateur neuf : 37 DST, 4 préparations, carte suspendue, révisions, tout est revenu. Annuler et Suspendre marchent, et rien n'est perdu au rechargement. Reste la grille qui compte faux 2,3 % des copies justes. |

Moyenne pondérée : (8 + 8,5 + 8 + 8 + 2×7,5 + 7,5 + 8 + 8,5 + 2×8 + 2×8 + 7 + 8) / 15 = 118,5 / 15 = **7,9**.

---

## 2. Problèmes (du plus grave au moins grave)

### P1. « De tête » : une réponse fausse obtient 100 % des mots clés (Grave ; révision, exactitude, principe 11)

- **Écran** : S'exercer › Apprendre, palier « De tête », et « Tu as écrit » en séance de flashcards. Chap. 4, sur iPhone 13.
- **Étapes** : à « Dans une réaction d'oxydoréduction, qui est oxydé et qui est réduit ? », écrire « Le réducteur **gagne** des électrons, il est oxydé. L'oxydant **perd** des électrons, il est réduit. ».
- **Attendu** : faux. C'est l'erreur n° 1 du chapitre (le réducteur **cède**).
- **Obtenu** : `comparer()` renvoie 7 mots clés retrouvés sur 7, aucun manquant, `part: 1`.
- **Même défaut ailleurs**
  - Pour « Oxydant », « Espèce qui peut **perdre** des électrons » obtient 2/3, avec seulement « oublié : capter ». Même chose pour « Réducteur » avec « gagner ».
  - Pour « Où apparaissent les électrons ? », la réponse fausse « Dans l'équation bilan » obtient 50 %, la juste 75 %.
- **Pourquoi c'est grave** : depuis le 30/11, il n'y a plus de confirmation avant « C'était juste ». L'élève qui a inversé les sens voit « 7/7 », coche « C'était juste », et la carte monte vers « Maîtrisée ».
- **Cause**
  - Les synonymes capter/gagner et céder/perdre (ajoutés au tour 6) sont comptés n'importe où dans la réponse, sans regarder à quel sujet ils se rattachent.
  - `CONTRAIRES` (oxydant/réducteur, capter/céder…) sert aux QCM et aux trous, mais pas à `comparer()`.
- **Correction proposée**
  - Dans `comparer()`, si la réponse contient le contraire d'un mot clé (perdre ou céder pour capter, etc.), afficher « Attention : tu as écrit « perd », le cours dit « capte » » et compter ce mot comme faux.
  - Pour les phrases à deux propositions (« le réducteur … ; l'oxydant … »), comparer par proposition : un mot clé ne compte que s'il est dans la même phrase que son sujet.
  - Remettre une confirmation uniquement quand un contraire est détecté.

### P2. Planning : l'éval de demain n'a toujours pas tout le temps du jour, et des notions sont apprises deux fois (Gênant ; rendement, organisation)

- **Écran** : Préparer une éval et « Ta semaine », sur iPhone 13. Captures `c/semaine2_top.png`, `c/prep_hg.png`, `c/prep_pc18.png`.
- **Étapes** : préparer le 14/12 en « exos » en Auto (temps visé 1 h 30), puis le DST H1 du 17/12 et l'interro du 18/12.
- **Ce qui marche**
  - Seule, l'éval de demain a le plan idéal : 29 notions (44 min), puis l'exo fer-permanganate (45 min), soit 1 h 29.
  - Avec les trois évals, elle garde 1 h 01, contre 30 min au tour 6.
- **Ce qui reste**
  - **Aujourd'hui** : 1 h 01 pour demain (« 21 notions sur 29 », « Chercher 20 min »), 19 min pour l'histoire (« Apprendre 13 notions sur 51 », dans 4 jours) et 10 min pour l'interro du 18/12. Luno écrit lui-même « Donne plus de temps à cette éval pour tout voir », puis donne 29 min aux évals lointaines.
  - **Doublons** : les 10 min du 18/12, aujourd'hui et demain, servent à « Apprendre 7 notions (sur 14) » du chap. 3. Ce sont les mêmes notions que les 29 de l'éval de demain. Demain (jour de l'éval des chap. 3 + 4), on me fait « apprendre 7 notions de plus » du chap. 3.
  - **Mercredi 16** : 2 h 19, dont un sujet complet de 110 min, alors que lundi n'a que 44 min (jour d'éval à moitié) et jeudi 55 min.
  - **Histoire** : « apprendre les 47 dates » reste dans « Si tu as plus de temps » (5 étapes, 2 h 18), pour une question problématisée où chaque argument doit avoir un exemple daté.
- **Correction proposée**
  - **La veille d'une éval, la servir d'abord** jusqu'à son plan complet, ou au moins jusqu'à `plafond × 0,9`, avant de partager le reste du jour.
  - **Fusionner les notions communes** : une carte déjà dans le plan d'une éval plus proche passe en « Revoir de tête » dans le plan suivant, sans « Apprendre ».
  - **Pour un DST d'histoire avec exercices**, placer les dates « essentielles » (importance 1, environ 30) dans le budget, avant le deuxième sujet complet.
  - **Lisser** : déplacer une partie du sujet complet de mercredi vers mardi, ou le réduire au « plan en 20 min ».

### P3. Grille de l'interro : valeurs mal arrondies dans la correction, puis comptées fausses (Gênant ; exactitude, fiabilité)

- **Écran** : S'exercer › Interro, question 1 « Tableau d'avancement ».
- **Étapes** : j'ai simulé 30 000 tirages de l'interro (n₀ × 0,6 à 1,6, arrondi à 2 c.s.), en recopiant chaque fois `attendus()` dans `corriger()`.
- **Obtenu** : 702 copies recopiées comptées fausses (2,3 %), toutes dans l'exo cuivre-argent. Exemples :
  - n₀(Cu) = 7,2 × 10⁻³ et n₀(Ag⁺) = 8,5 × 10⁻³ : n_f(Cu) = 2,95 × 10⁻³. La correction **affiche « 2,9 × 10⁻³ »**, puis refuse « 2,9 × 10⁻³ », parce que l'arrondi juste vaut 3,0 × 10⁻³.
  - n₀(Cu) = 0,014 et n₀(Ag⁺) = 8,1 × 10⁻³ : la correction **affiche « 10,0 × 10⁻³ »** pour n_f(Cu). Cette écriture n'est pas scientifique, et elle a 3 c.s. pour une donnée à 2.
  - Dans la même ligne, Luno mélange « 0,014 » et « 8,1 × 10⁻³ ».
- **Cause** : `ecrire()` (`lib/avancement.ts`, l. 30-40) calcule la mantisse `n / 10 ** exp` puis `toFixed`. Ce calcul en virgule flottante donne 2,9499… pour 2,95 et 9,9999… pour 0,0099999, sans renormaliser. `nombreJuste()` compare ensuite avec `ecrireAvecCs()`, qui arrondit juste.
- **Correction proposée**
  - Construire `ecrire()` sur `ecrireAvecCs()`, ou arrondir la mantisse avec `Number(m.toPrecision(cs))` et renormaliser si elle vaut 10.
  - Accepter aussi les deux arrondis possibles d'un « 5 » final.
  - Écrire toute une grille dans une seule notation.

### P4. Conseil « exo type, puis calculs » affiché sous un DST d'histoire (Gênant ; fidélité, organisation)

- **Écran** : `/preparer?d=<DST H1>`, « Éval avec exercices », jour surchargé (mercredi 16, 2 h 19).
- **Obtenu** : « Plus que ton temps visé ce jour-là. Priorité : **un exo type complet, puis les calculs** ; le cours seulement là où tu bloques. »
- **Cause** : `app/preparer/page.tsx` (l. 556-561) teste `type === "exos"` **avant** `liste.some(e => e.id === "sujet-blanc")`. Une éval d'histoire « avec exercices » tombe donc dans le cas de la physique.
- **Correction proposée** : tester d'abord la matière (`estScientifique`) ou la présence de `sujet-blanc`. Le conseil prévu pour l'histoire existe déjà (« rédiger un sujet, puis une manche Apprendre pour les exemples datés »).

### P5. Exercice d'application du chap. 3 toujours identique et redondant (Gênant ; entraînement)

- **Étapes** : lancer 3 interros blanches du 14/12.
- **Obtenu** : les 3 interros posent « CH₄ + 2 O₂ → CO₂ + 2 H₂O, avec n₀(CH₄) = 1,5 mol et n₀(O₂) = 2,0 mol… », chaque fois avec la même réponse. Dans 2 interros sur 3, la question 1 est déjà le tableau de la combustion du méthane. On fait deux fois la même réaction, et à la deuxième interro on connaît la réponse par cœur.
- **Correction proposée**
  - Tirer les quantités au hasard, comme pour le tableau.
  - Choisir une autre réaction que celle du tableau tiré (Fe + 2 H⁺, 2 H₂ + O₂, Al + H⁺ existent déjà dans la Série).

### P6. Attendus et A.N. pas écrits comme le prof (Gênant ; fidélité, principe 1)

- **Écran** : Calculs, puis « Ton prof attend » dans l'interro.
- **Écriture scientifique** : `ecrireAvecCs()` ne passe en puissance de 10 que sous 10⁻³. J'ai tiré « Ions iodure oxydés » quatre fois : les attendus sont « n(I⁻) = **0,00149** », « 0,00247 », « 0,00139 », puis « 8,34 × 10⁻⁴ ». Au même exercice, l'écriture change selon le tirage, et trois fois sur quatre elle n'est pas celle que le prof exige pour une quantité de matière.
- **A.N.** : la méthode affichée écrit « A.N. : n(I⁻) = {resultat} mol ». L'A.N. du prof remplace chaque lettre par sa valeur (« 5 × 1,75 × 10⁻² × 17,0 × 10⁻³ = … »). Même défaut dans « Volume d'acide » : « A.N. : V = 2 × m / (65,4 × C) L, à convertir en mL (× 10³) ».
- **Correction proposée**
  - Écriture scientifique dès que la valeur est inférieure à 0,1 et l'unité en mol, ou en suivant la donnée de l'énoncé.
  - Une ligne d'A.N. avec les nombres remplacés (`remplir()` sait déjà le faire pour l'énoncé).

### P7. QCM encore devinables à leur forme (Gênant ; révision, principe 4)

- **Mélange stœchiométrique** : la définition inversée est « un **…** initial est dit **stœchiométrique** si… ». Les choix sont « Transformation totale », « **Mélange stœchiométrique** », « Transformation limitée » et « Avancement x ». Un seul contient le mot laissé visible.
- **Loi des suspects** (H1) : la bonne réponse est la seule qui commence par un verbe (« Permet d'arrêter… »). Les intrus sont des définitions de vocabulaire sans rapport (Ancien Régime, absolutisme, nation, calendrier). Les intrus naturels seraient d'autres mesures de la Terreur : loi du maximum, levée en masse, gouvernement révolutionnaire.
- **Correction proposée**
  - Cacher aussi dans la définition les mots du recto en forme adjectivale (« stœchiométrique »), ou les retirer des choix.
  - Pour une loi ou une mesure, prendre les intrus parmi les cartes de même type (recto avec une date entre parenthèses).

### P8. Recherche : « oe » ne trouve pas « œ » (Détail ; navigation)

- **Étapes** : chercher « stoechiometrique » (on ne tape pas œ sur un clavier de téléphone ou d'ordinateur).
- **Obtenu** : « Aucun résultat ». « stœchiométrique » apparaît pourtant dans des dizaines de cartes, la Déf et les exercices. Même problème pour « coeur », « oeuvre », « soeur ».
- **Correction proposée** : dans la normalisation de la recherche (et des réponses tapées), remplacer œ par oe et æ par ae avant de comparer.

### P9. Rédiger : le motif du refus d'une étape recopiée est faux (Détail ; rédaction)

- **Étapes** : sujet « radicalisation », mode « Intro et plan détaillé ». Lire le corrigé complet, revenir, coller dans l'étape 1 les trois paragraphes de l'analyse du corrigé (environ 110 mots), puis « Voir ce que ton prof attend ».
- **Obtenu** : « Cette étape compte 0 : **trop peu écrit, pas assez de mots du cours**. Pour être noté, rédige avant de regarder le corrigé. » La détection marche (`partRecopiee > 0,6`), mais l'explication est fausse : il y a beaucoup de mots, et tous viennent du cours.
- **Correction proposée** : un message propre, du type « recopié du corrigé : reformule avec tes mots ». `vide[etape]` doit dire pourquoi.

### P10. Saisie de chimie : encore des frictions (Détail ; navigation)

- Dans un chapitre de chimie, les touches ⇄ e⁻ ⁺ ⁻ sont après Δ Σ v⃗ ′ xᵢ a/b ² ⁻¹. Sur iPhone, il faut faire défiler la rangée pour les voir (`c/exo_copie_tape.png`). Correction : les mettre en tête quand le chapitre est de chimie.
- Rien ne transforme « MnO4 » en MnO₄ ni « H2O » en H₂O. L'aperçu montre « MnO4⁻ + 8H⁺ + 5e⁻ ⇄ Mn²⁺ + 4H2O ». Correction : un chiffre collé après une lettre majuscule ou minuscule d'élément devient un indice dans l'aperçu (sauf coefficient en tête).
- Le bloc « Raccourcis » (11 lignes) est répété sous chacune des 6 questions de la copie. Correction : l'afficher une seule fois, ou le replier.

### P11. Calculatrice : petits restes (Détail ; entraînement)

- « 10×10^400 » donne « Division par zéro ». Le message attendu serait « Nombre trop grand ».
- Le réglage des c.s. reste d'un calcul à l'autre et pilote « Dans l'A.N. ». Après un calcul réglé à 1 c.s., le calcul suivant (0,0178) est entré comme « 0,02 » dans ma réponse. Correction : revenir au nombre de c.s. de l'exercice à chaque nouveau calcul, ou au moins l'afficher sur le bouton (« Dans l'A.N. (1 c.s.) »).
- « 9,96 » à 1 c.s. affiche « 10 ». L'écriture juste est 1 × 10¹, car « 10 » se lit à 2 c.s.

### P12. Petits défauts d'affichage et de contenu (Détail)

- **Trier en lisant** (H1) : « **Ancien Régime, monarchie** » est surligné, mais « monarchie » appartient à « monarchie constitutionnelle (1789-1792) ». La carte « Ancien Régime » prend un mot de la période suivante (`c/lire_h1_crop.png`).
- **Accueil à 320 px** : « Éval » puis, à la ligne, « : oxydoréduction… ». Il faut une espace insécable avant « : ».
- **À faire** : « Rendre le livre au CDI le 3 janvier » est rangé sous « **Dimanche 3** », sans le mois. Au-delà de 2 semaines, il faut écrire « Dimanche 3 janvier ».
- **Pot-Bouille** : au chapitre XVIII, le curseur dit « Rien n'a changé », alors qu'Octave a épousé Mme Hédouin et quitté l'immeuble. Le texte de la case est corrigé, pas l'état.
- **Interro** : il reste « Écris la formule et ce que représente chaque lettre : Synthèse : combiner deux demi-équations ». Ce n'est pas une formule à lettres, mais une méthode. À reformuler en « Comment combine-t-on deux demi-équations ? Écris le schéma général ».
- **Carte « Tableau d'avancement »** : le verso commence par « Il donne… », sans dire ce que c'est (principe 3bis). Ce serait « Tableau qui donne… ».
- **Mots clés de l'interro** : « il manque même, réactifs, produits, nécessaire, **ferait**, **mathématique** », « formé, transformer, perte, équation, **suivante** », « Vérification, charges » sous une demi-équation juste. Ce sont toujours des mots de forme.

---

## 3. Améliorations des fonctions existantes (par gain estimé)

1. **Correcteur de tête qui connaît les contraires** (P1). Le gain est énorme : c'est la seule protection contre l'illusion de maîtrise depuis que la confirmation a disparu.
2. **La veille d'une éval, son plan complet d'abord**, et des notions communes à deux évals apprises une seule fois (P2).
3. **Une seule fonction d'écriture des nombres**, juste et scientifique, pour la grille, les calculs et l'interro (P3, P6).
4. **Exercice d'application du chap. 3 tiré au hasard**, sur une autre réaction que le tableau (P5).
5. **Dates essentielles dans le budget d'un DST d'histoire** (P2).
6. **Raccourcis de chimie en tête et indices automatiques** dans l'aperçu (P10).

## 4. Nouvelles fonctionnalités (5 au plus)

1. **« Demain, l'essentiel »** (déjà demandé au tour 6) : la veille d'une éval, un seul bouton qui enchaîne les cartes ratées, un exo type chronométré et « Mes erreurs », en 45 min au plus. Ça résout la dispersion de la veille. Mise en œuvre : une page qui lit le plan existant et ne garde que les trois étapes de plus haute priorité.
2. **Équilibreur de demi-équations guidé** : on tape le couple, Luno fait valider chaque étape (O avec H₂O, H avec H⁺, charges avec e⁻) en comptant les atomes et les charges. C'est faisable sans IA avec un petit analyseur de formules.
3. **Interro de demi-équations** sur tous les couples du programme, tirés au hasard et corrigés automatiquement : même analyseur, comparaison atome par atome.
4. **Plan express chronométré en histoire** : 20 min, on tape I/A/B…, et Luno vérifie la présence d'une date et d'un acteur par sous-partie, d'après les dates du chapitre. C'est l'entraînement qui rapporte le plus pour une question problématisée.
5. **Résumé du soir** : ce qui a été fait, ce qui reste pour demain, et ce qui a été décalé par la charge.

## 5. Ce qui est vraiment bien

- Le planning annonce enfin un budget qui correspond au plan, et voit l'urgence : l'éval de demain passe de 30 min à 1 h 01.
- La Série mélange les chapitres, et l'exercice d'oxydoréduction de l'interro change à chaque fois. Les intrus contraires (oxydant/réducteur) sont exactement ce qu'il faut.
- La calculatrice du Brouillon est maintenant fiable (fractions, Ans, division par zéro, parenthèses), et la feuille tient à 320 px.
- Rédiger refuse une copie recopiée et évite les corrigés déjà lus.
- Le contenu vérifié ce tour est juste : 31 cartes de chimie, 47 dates et 51 cartes du H1, tous les calculs tirés, le corrigé « radicalisation » daté au jour près. La sauvegarde se restaure sans perte.

## 6. Les 3 changements qui feraient gagner un point

1. Une correction de tête qui sanctionne un contraire (« perd » au lieu de « capte ») et compare proposition par proposition (P1).
2. La veille d'une éval, son plan complet en priorité, et des notions jamais apprises deux fois (P2).
3. Une écriture des nombres unique, juste et scientifique, dans la grille, les attendus et l'A.N. (P3, P6).

## 7. Ce qui n'a pas été testé

- **Synchro, demandes à Claude, découverte du jour, explications** : interdit de se connecter. Seule l'interface de « Mes données » a été vue.
- **Dessin au stylet, dictée vocale, vrai iPhone, geste retour réel** : pas faisable en émulation (le dessin à la souris marche).
- **Ajustement FSRS après 400 révisions** : pas assez d'historique.
- **« Tout télécharger » pour le hors-ligne (18,8 Mo)** : pas refait ce tour.
- **Barre des accents sur ordinateur** : pas revérifiée en détail.
- **Une manche « Apprendre » entièrement juste** : mon script n'a pas lu le recto en mode inversé, j'ai donc jugé ces questions sur captures et textes. La correction de tête a été testée directement sur `comparer()`, sur 20 réponses.

## 8. Sources de méthode, et bilan de la simulation

**Sources** :
- pratique de récupération (Roediger et Karpicke 2006) ;
- réussite répétée sur plusieurs jours (Rawson et Dunlosky 2011) ;
- entraînement entrelacé (Rohrer et Taylor 2007) ;
- exemples corrigés et auto-explication (Renkl ; van Gog 2011) ;
- illusion de maîtrise et jugement de ses propres réponses (Koriat et Bjork 2005 ; Dunlosky et Rawson 2012 : se noter soi-même surestime la réussite si le critère est flou) ;
- FSRS (Ye 2022).

Les attendus de la question problématisée (exemples datés et localisés à chaque argument) et de la physique (formule littérale, A.N. avec les valeurs, unité, c.s., écriture scientifique) viennent des documents des profs dans `public/documents/` et de la mémoire du projet.

**Bilan de la simulation** (environ 2 h d'usage réel cumulé) :
- **Physique, éval de demain** : le plan seul est parfait. Avec les trois évals, j'aurais 1 h 01 utile et 20 min en doublon (chap. 3 appris pour lundi et pour vendredi). L'exo type fer-permanganate et la Série m'ont vraiment fait travailler.
- **Ce qui m'a fait croire que je savais** : en Apprendre, j'ai inversé « gagne » et « perd », et Luno m'a affiché 7/7. Sans relire le cours, j'aurais coché « C'était juste ».
- **Interro blanche** : très bonne, mais l'exercice du chap. 3 est déjà connu à la deuxième interro. Dans 2 % des tirages, ma grille juste peut être comptée fausse.
- **Histoire, DST de jeudi** : Rédiger est excellent (corrigé daté juste, refus du recopiage). Mais le planning me pousse un sujet de 110 min mercredi, laisse les dates hors temps, et me conseille « exo type puis calculs ».
- **Interro de vendredi** : on me fait réapprendre les notions de lundi.

Je réviserais avec Luno au quotidien, mais je vérifierais moi-même chaque réponse « de tête » à deux propositions, et je retoucherais le planning dès que j'ai deux évals dans la même semaine.
