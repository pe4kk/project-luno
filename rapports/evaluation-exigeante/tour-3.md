# Évaluation exigeante de Luno, tour 3 (Gabriel, Première, Louis-le-Grand)

Date du test : dimanche 29 novembre 2026, site construit sur le commit `9d4de43` (« corrections du tour 2 ») ; `out/version.json` = `9d4de43955a3`, donc cette fois le site servi contient bien les derniers correctifs.
Site : `http://localhost:3210`. Appareils : iPhone 13 émulé (usage principal), ordinateur 1440 × 900, 320 px, 1920 × 1080, thèmes clair et sombre. Navigateur neuf à chaque scénario, état gardé quand il le fallait (plans de révision, tâches, rédactions).
Scripts et captures : `/tmp/claude-0/-home-user-project-luno/cd524269-bf33-529e-98ec-e475de4ec772/scratchpad/eval-tour-3/` (captures dans `c/`).

---

## 0. Suivi des problèmes du tour 2

| N° | Problème du tour 2 | Statut | Ce que j'ai vu ce tour |
|---|---|---|---|
| N1 | Rédiger : 21/21 pour une copie vide | **Corrigé, mais contournable** | Copie vide : 0/21, cases grisées, « Non comptées, car vides : … ». Mais 16 fois « bla » à chaque étape donne **21/21 « Tout y est »** en 13 secondes (`c/red_end_junk.png`) : le seuil compte des mots, pas du contenu (aucune date exigée dans une partie). Voir R1. |
| N2 | Ni chrono ni sujets faits | **En grande partie corrigé** | Chrono « 0:12 / 1 h 30 » en haut et « Temps : … » au résultat ; « Fait · 21/21 » dans la liste ; `?dst=cal-17` ne montre plus que les 8 sujets du H1. Restent : le « Plan express en 20 minutes » ouvre un chrono sur 1 h 30, pas 20 min ; les résultats ne sont gardés que dans ce navigateur (`luno-redige`, pas synchronisé). |
| N3 | Plans additionnés sans arbitrage, 3 h 57 la veille du DST | **Pas corrigé, plutôt pire** | Les deux interros blanches de physique (60 min chacune) sont passées de jeudi à **mercredi**, veille du DST d'histoire, où le plan d'histoire pose déjà « Un sujet complet en conditions réelles · 90 min ». Mercredi = 1 h 49 + 1 h 10 + 1 h 23 = **4 h 22** (la page de l'éval de chimie l'affiche ; celles d'histoire et de Newton disent 3 h 52). Voir R2. |
| N4 | « Revoir les 1 autres cartes » 10 min/jour | **Corrigé** | Plus d'étape sous 5 cartes ; Newton : « Revoir les 29 autres cartes » 10 min puis 5 min. |
| N5 | Exos types absents des plans | **Corrigé** | « Faire un exo type » (méthane, cuivre-argent ; palet, lancer franc ; skieur ; bouchon), lien direct vers l'onglet Exos. |
| N6 | Interro d'histoire : « No man's land », « Énonce : Les Lumières » | **En partie** | « No man's land » retiré, « Explique : Les Lumières ». Mais le raccourci « Interro blanche » reste sur la carte du DST d'histoire de l'accueil, et l'interro est toujours 14 définitions pour un DST de question problématisée. |
| N7 | 3 sous-parties contre « Deux sous-parties titrées » | **Corrigé** | Critère « Deux ou trois sous-parties titrées ». |
| N8 | « C'était juste » sans confirmation à 50 % | **En partie** | Seuil à 70 % : Code civil 10/15 → confirmation demandée. Mais Jeu de paume 10/13 (77 %) passe sans confirmation alors qu'il manque « constitution », toute l'idée du serment ; le « terme du cours obligatoire » proposé n'a pas été fait. |
| N9 | Faits des corrigés absents du cours | **En partie** | 4 dates ajoutées (levée en masse, Olympe de Gouges, Concordat, plébiscites), en importance 2 seulement, sans carte. Les « journaux supprimés sous le Consulat » (arrêté de janvier 1800) restent dans deux corrigés et nulle part ailleurs (Recherche « journaux » : rien dans le H1). |
| P12 | Bac et Pot-Bouille : en-tête qui mange l'écran sur iPhone | **En partie** | En-tête de matière et onglets cachés en lecture : gain d'environ 200 px. Mais sur « À la Musique », le premier vers est encore sous la barre du bas (`c/bac_o_bac_t_rimbaud_a_la_musique.png`) : titre + 3 modes + carte de filtres + compteur + titre de mouvement prennent tout l'écran. Même chose pour l'immeuble de Pot-Bouille (`c/bac_o_bac_t_pot_bouille_v_immeuble.png`). |
| N10 | Trous banals et doublon | **Corrigé** (un reste) | Sur 4 manches : Légion / honneur, femmes / sociale, Convention, exécutif / législatif, Clergé / noblesse / privilèges, disette, Lumières, civile : tous pertinents. Reste : « proclamés Assemblée ___ … ils placent la ___ au centre » (nationale / nation) : le premier trou souffle le second. |
| P8 | Interro blanche de chimie sans tableau d'avancement | **Pas corrigé** | Toujours 9 définitions + 2 calculs, aucun tableau, aucun problème. |
| N11 | Correctif de la frise absent du site servi | **Corrigé** | Site reconstruit ; frise « Zoom sur 1789 » lisible, plus de chevauchement (`c/h1svg_desk_9.png`). |
| P19 | DST de maths du 3/12 absent | **Pas corrigé** | Calendrier : le 3 décembre n'a que 🌍. « Calendrier du lycée repris pour 8 matières », Mathématiques non cochée alors que j'ai un chapitre de maths. |
| N12 | Dates d'exemples non « essentielles » | **Corrigé** | Varennes, 20 avril 1792, 10 août 1792 « essentielle » (27 essentielles). |
| N13 | Question ratée qui revient à l'identique | **Corrigé dans le code** | Choix remélangés à la réinsertion (vu dans `Oeuvre.tsx`, quiz ouvert : la question ratée fait passer à « 2 / 13 »). |
| P20 | Petits défauts | **En partie** | Corrigé : raccourcis clavier indiqués sous la révision sur ordinateur ; plus de « Sélectionne un passage… » hors sciences. Pas corrigé : 320 px « DST : q… / DST : m… / Éval : le … » (`c/w320crop.png`) ; Recherche « derivee » donne d'abord « Quelle est la dérive de l'économie de l'attention ? » ; sauvegarde de 1 227 849 octets ; badge collé au titre (« Décrire un mouvementDST J-5 »). |
| N14 | Deux chemins pour les mêmes cartes | **Pas corrigé** | Avec les trois plans préparés, l'accueil propose toujours « À revoir aujourd'hui 20 → Réviser » en plus de « Continuer mon programme ». |

Bilan : 8 corrigés (N4, N5, N7, N10, N11, N12, N13, et N1 pour la copie vide), 7 en partie (N1 contournable, N2, N6, N8, N9, P12, P20), 4 non corrigés (N3, P8, P19, N14).

---

## 1. Notes

**Note globale : 7,8 / 10** (tour 2 : 7,7 ; tour 1 : 7,1)

| Catégorie | Note | Pourquoi |
|---|---|---|
| Première impression | 8 | « Continuer mon programme » et J-4 en 5 s ; mais toujours « Interro blanche » proposé pour un DST de rédaction, et la carte « DST cette semaine » illisible à 320 px. |
| Design et beauté | 8,5 | Toujours superbe en clair et en sombre ; frise 1789 enfin propre ; le premier écran du texte du Bac sur iPhone reste une pile de contrôles. |
| Fluidité et performance | 8 | 0 erreur de console sur ~40 écrans, aucun débordement (390, 320, 1440, 1920), accueil prêt en ~1,8 s en local ; jamais testé sur un vrai iPhone. |
| Navigation et ergonomie | 8 | Rédiger filtré par DST, en-tête du Bac réduit ; mais Calculs et Série ouverts depuis le plan de chimie montrent d'abord la mécanique (Chap. 9, 13). |
| **Rendement (temps → note)** ×2 | 7,5 | Chrono, sujets faits et exos types dans les plans font gagner du temps ; mais la veille du DST d'histoire coûte 4 h 22, et le plan Newton fait lire la fiche « Dilutions et dosages ». |
| Révision et mémorisation | 8 | Trous presque tous pertinents, De tête plus strict ; mais 77 % de mots clés sans l'idée centrale passe encore sans confirmation. |
| Entraînement et exercices | 7,5 | Exos types justes et proposés au bon moment ; l'interro blanche de chimie ne pose toujours pas de tableau, et « xmax » est refusé pour « avancement maximal ». |
| Rédaction | 8 | Chrono, copie vide à 0, « Fait » : Rédiger devient un vrai entraînement ; mais 16 « bla » valent 21/21, et la dissertation de français annonce « sans conclusion ». |
| **Exactitude des contenus** ×2 | 8 | 20 cartes d'histoire, 15 de chimie, 2 exos types, 2 problèmes, 2 calculs et une copie développée de dissertation revérifiés : pas d'erreur de fond, trois imprécisions (voir R9). |
| **Fidélité aux profs et au bac** ×2 | 7,5 | Méthode de la QP respectée ; mais des faits de corrigés toujours orphelins, une correction de tableau d'avancement sans tableau, une consigne d'histoire plaquée sur la dissertation. |
| Organisation | 7 | Calendrier et À faire impeccables, exos types planifiés ; mais aucune limite de charge, et les totaux « Avec tes autres évals » se contredisent d'une page à l'autre. |
| Fiabilité | 8,5 | Rien perdu au rechargement, aucune erreur JS, undo de révision qui marche ; résultats de Rédiger non synchronisés et totaux faux. |

Moyenne pondérée : (8 + 8,5 + 8 + 8 + 2×7,5 + 8 + 7,5 + 8 + 2×8 + 2×7,5 + 7 + 8,5) / 15 = 117,5 / 15 = **7,8**.

---

## 2. Problèmes (du plus grave au moins grave)

Numérotation : « R » = nouveau ou repris ce tour.

### R1. Rédiger : 16 « bla » par étape = 21/21 « Tout y est » — Gênant (rédaction, principe 11)
- Écran : S'exercer → Rédiger → « Question problématisée : l'instabilité politique (1791-1799) », iPhone.
- Étapes : à chaque étape, taper « bla bla … » (16 mots), « Voir ce que ton prof attend », cocher tout, « Étape suivante », puis « Voir mon résultat ».
- Attendu : une partie sans aucune date ni aucun mot du cours ne peut pas être notée « Chaque argument a un exemple précis, daté et localisé ».
- Obtenu : « 21 / 21 · Temps : 0:13 · dans le temps de l'épreuve · Tout y est : c'est la copie que ton prof attend » (`c/red_end_junk.png`), et la liste affiche ensuite « Fait · 21/21 ».
- Correction : pour les étapes « Partie », exiger au moins une date (`/\b1[78]\d\d\b/`) et 3 mots du vocabulaire du chapitre (rectos des cartes) avant de dégriser les cases ; pour l'introduction, un « ? » (la problématique) ; si le temps total est sous 5 min pour un sujet de 1 h 30, afficher « Trop rapide pour compter » au lieu de « dans le temps de l'épreuve ».

### R2 (suite de N3). La veille du DST d'histoire : 4 h 22, deux interros blanches de 60 min et un sujet de 90 min — Gênant (organisation, rendement)
- Écran : `/preparer`, trois évals préparées (DST d'histoire jeu. 3/12 en « avec exercices », éval tableau d'avancement et DST Newton ven. 4/12), iPhone.
- Obtenu : mercredi 2 décembre, histoire « Un sujet complet en conditions réelles · 90 min » (1 h 49 au total), chimie « Faire une interro blanche · 60 min » (1 h 10), Newton « Faire une interro blanche · 60 min » (1 h 23). Le correctif a juste déplacé les interros de physique du jour du DST à la veille. Lundi = 3 h 22 et aujourd'hui (dimanche soir) ≈ 3 h 52.
- Correction : un répartiteur commun sur l'union des étapes, avec plafond quotidien (1 h 30 par défaut, réglable) ; aucune étape de plus de 30 min la veille d'un autre DST ; une seule interro blanche pour les deux évals de physique du même vendredi (chap. 3 + 9 + 13), placée mardi ; et les interros de physique jeudi soir, après le DST d'histoire, puisque l'éval est vendredi.

### R3. « Avec tes autres évals : environ … » : trois pages, trois totaux différents pour le même jour — Gênant (organisation, fiabilité)
- Écran : `/preparer/?d=cal-17`, `?d=pub-pc-eval-avancement-2026-12-04`, `?d=pub-pc-dst-newton-2026-12-04`, après avoir préparé les trois.
- Obtenu pour aujourd'hui : 3 h 12 (histoire), 3 h 32 (chimie), 3 h 32 (Newton), alors que les trois plans affichent 1 h 09 + 1 h + 1 h 43 = 3 h 52. Pour mercredi : 3 h 52, 4 h 22, 3 h 52 (vrai total : 4 h 22). Les totaux sont calculés sur des versions périmées des autres plans (la chimie est passée de 40 min à 1 h aujourd'hui quand j'ai préparé l'histoire).
- Correction : recalculer tous les plans préparés avant d'additionner (même fonction, mêmes entrées), ou stocker la répartition de chaque DST au moment où elle change et relire ce stock partout.

### R4. Plan du DST Newton : « Comprendre la fiche Dilutions et dosages » — Gênant (rendement, pertinence)
- Écran : `/preparer/?d=pub-pc-dst-newton-2026-12-04`, « Éval avec exercices ».
- Obtenu : le chapitre « Méthode · Rédiger comme ton prof l'attend » est découpé en trois fiches, et le plan les met toutes : « La méthode générale », « Les lois de Newton », et « Dilutions et dosages · La méthode descendante… · 10 min » pour un DST sur le mouvement et les lois de Newton.
- Correction : un `sujet` ou des `chapitres` sur chaque fiche découpée d'un chapitre de méthode (« Dilutions et dosages » → chap. de chimie) et, dans `etapes()`, ne garder que les fiches qui concernent un autre chapitre du DST.

### R5 (suite de P8). Interro blanche de chimie sans tableau d'avancement — Gênant (entraînement, fidélité)
- Écran : `/exercices/?mode=interro&dst=pub-pc-eval-avancement-2026-12-04`.
- Obtenu : « Questions de cours : 9 · Calculs : 2 ». L'éval porte sur « dresser un tableau d'avancement, trouver le réactif limitant et x_max, faire un bilan de matière » (texte du calendrier) : l'interro ne fait jamais dresser de tableau.
- Correction : inclure un `probleme` du chapitre (propane ou zinc) ou une question d'exo type, noté par barème à la remise, à la place de 3 définitions.

### R6. Calculs et Série ouverts depuis le plan de chimie : la mécanique d'abord — Gênant (rendement)
- Écran : plan de l'éval « tableau d'avancement » → « S'entraîner aux calculs » (`/exercices/?mode=calculs&dst=pub-pc-eval-avancement-2026-12-04`).
- Obtenu : la liste commence par « Chap. 9 · Vitesse sur une chronophotographie », puis Chap. 13, les forces, et seulement en 7e position le chap. 3 ; même chose pour Série (H1 en premier). Le filtre `dst=` ajouté pour Rédiger n'existe pas ici.
- Correction : passer `initiaux` à `ModeCalculs` comme à `ModeProblemes`, et présélectionner seulement les chapitres du DST dans Série (pas tous ceux de la semaine).

### R7. « De tête » : 77 % de mots clés sans l'idée centrale, accepté sans confirmation — Gênant (révision), suite de N8
- Écran : S'exercer → Apprendre → H1 → « Qu'est-ce que le serment du Jeu de paume ? ».
- Étapes : taper « Le 20 juin 1789, les députés du tiers état, proclamés Assemblée nationale, jurent de ne pas se séparer avant d'avoir » → « Comparer » → « C'était juste ».
- Obtenu : « Mots clés retrouvés : 10 / 13 · il manque constitution, France, centre » puis directement « Juste ! ». Or « avant d'avoir donné une constitution » est le serment.
- Correction : confirmation obligatoire si un mot du verso qui est aussi un recto du chapitre manque (« Constitution » est un recto) ; ou pondérer les mots clés (les rectos comptent triple).

### R8. Texte à trous : « xmax » refusé pour « avancement maximal » — Gênant (principe 6)
- Écran : S'exercer → Série → chap. 3, iPhone.
- Énoncé : « Une transformation est totale si l'avancement final est égal à l'avancement …. ». Réponse « xmax ».
- Obtenu : « Tu avais écrit « xmax ». Pas tout à fait. xf = xmax. » : le corrigé lui-même écrit la réponse que j'ai donnée.
- Correction : ajouter « xmax », « x_max », « x max » aux réponses acceptées de ce trou, et plus généralement accepter le symbole d'une grandeur quand le trou attend son nom (table nom → symbole tirée des Déf).

### R9. Imprécisions de contenu — Gênant (exactitude), trois points
1. `contenu/physique-avancement.ts`, carte « Dans un mélange stœchiométrique, que reste-t-il des réactifs à l'état final ? » → « Rien : les deux réactifs sont entièrement consommés, n_f(A) = n_f(B) = 0 mol. » et carte « Mélange stœchiométrique » → « … Les deux réactifs sont limitants. » Faux pour une transformation limitée (définie dans le même chapitre) : il faut « si la transformation est totale ». Un prof de prépa le barrerait.
2. `contenu/histoire-revolution-empire.ts`, carte « Qu'est-ce que la Grande Peur ? » → « brûlent les titres seigneuriaux où sont notés les privilèges » : ce sont les **droits seigneuriaux** (redevances) qui y sont notés ; les privilèges sont abolis le 4 août, ce n'est pas la même chose.
3. Dates du H1 : « 1800, 1802, 1804 · Plébiscites du Consulat et de l'Empire » (`tri: "1802-05"`) apparaît à l'année 1802 de la frise et peut sortir dans « Quelle date ? » et « Remettre dans l'ordre » avec une réponse à trois dates. Le séparer en trois entrées ou l'exclure des deux jeux.

### R10. Correction de l'exo type « Dresse le tableau d'avancement » sans tableau — Gênant (fidélité)
- Écran : chap. 3 → Exos → « La combustion du méthane » → Correction, question 1 (`contenu/exos-types.ts`).
- Obtenu : « État initial (x = 0) : n(CH₄) = 3,0 ; n(O₂) = 5,0 ; … En cours (x) : 3,0 − x ; … » en lignes de texte. Le prof attend une grille (équation en tête, colonnes par espèce, lignes initial / en cours / final), que Luno sait dessiner (`SCHEMA_TABLEAU` de la fiche). Même chose pour le cuivre-argent. Et « Ma copie » n'offre qu'une zone de texte pour dresser un tableau sur téléphone.
- Correction : un `schema` tableau dans la correction de chaque question « tableau » ; dans Ma copie, une grille à remplir (4 colonnes × 3 lignes de champs) pour les questions de type `tableau`.

### R11. Dissertation de français : « Le format du DST : … sans conclusion » — Gênant (fidélité)
- Écran : Rédiger → « Dissertation : Dans quelle mesure les Cahiers de Douai sont-ils le recueil d'une émancipation ? », mode « Intro et plan détaillé ».
- Obtenu : le texte d'histoire (`Probleme.tsx` ligne 245) est affiché pour tous les sujets. Pour une dissertation de français (bac : copie entière avec conclusion ; DST du 10/12 au format inconnu), c'est faux ou au moins non fondé.
- Correction : un champ `formatDst` par sujet (ou par matière), et pour le français « Entraînement : introduction et plan détaillé ; au bac, toute la copie avec conclusion ».

### R12 (suite de P12). Texte du Bac sur iPhone : le premier vers sous la barre — Gênant (navigation)
- `c/bac_o_bac_t_rimbaud_a_la_musique.png` : fil + surtitre + titre + métrique + 3 modes + carte (L'essentiel/Tout, Cacher, 4 familles) + compteur + titre de mouvement : le poème commence sous la barre du bas.
- Correction : sur téléphone, mettre « L'essentiel / Tout / familles / Cacher » dans une barre repliée (un bouton « Filtres ») et coller les trois modes en haut au défilement.

### R13 (suite de N14). Révision du jour en double avec le plan — Détail (rendement)
- Accueil avec trois plans préparés : « Continuer mon programme » et « À revoir aujourd'hui 20 → Réviser » (les 20 nouvelles du H1, déjà dans « Apprendre le cours »). Correction inchangée : pointer vers l'étape du jour, ou n'afficher que les cartes hors chapitres préparés.

### R14 (suite de P19). DST de maths du 3/12 absent — Détail
- Toujours pas au calendrier ni dans « DST cette semaine ». Correction : cocher par défaut toute matière du lycée où l'élève a un chapitre.

### R15. « Tout est enregistré … sur tous tes appareils » sans compte — Détail
- Exo type → « Ma copie » : « Rédige comme sur ta copie. Tout est enregistré au fur et à mesure, sur tous tes appareils. » Sans connexion, c'est faux (« Mes données » dit l'inverse). Correction : « dans ce navigateur (sur tous tes appareils si tu es connecté) ».

### R16. Petits défauts toujours là — Détail
- 320 px : « DST : q… / DST : m… / Éval : le … » (`c/w320crop.png`) : afficher la matière.
- Recherche « derivee » : premier résultat « dérive de l'économie de l'attention ».
- Sauvegarde de 1 227 849 octets sans données personnelles.
- Badge « DST J-5 » collé au titre du chapitre dans le texte lu (Calculs, Rédiger).
- Trou « Assemblée ___ … la ___ au centre » (nationale, nation).
- Exo type méthane, question 4 sans points affichés (les trois autres ont « 2 pts »).
- Le « Plan express en 20 minutes » ouvre un chrono « / 1 h 30 ».
- Résultats de Rédiger (« Fait · 18/21 ») non synchronisés entre appareils (`localStorage` seul), contrairement aux exos types.

---

## 3. Améliorations des fonctions existantes (par gain estimé)

1. **Un vrai planning de semaine** (R2, R3, R13) : plafond quotidien, rien de lourd la veille d'un autre DST, une seule interro blanche par vendredi de physique, totaux justes. C'est ce qui décide si je suis le plan ou si je le ferme.
2. **Rédiger impossible à truquer** (R1) : date et vocabulaire exigés par partie, « trop rapide » sous 5 min, plan express avec son propre chrono de 20 min.
3. **Chimie fidèle à l'épreuve** (R5, R10) : tableau à remplir dans Ma copie, tableau dessiné dans la correction, un problème dans l'interro blanche.
4. **Filtre DST partout** (R4, R6) : calculs, séries et fiches limités au DST ouvert depuis le plan.
5. **De tête : les rectos obligatoires** (R7) et symboles acceptés dans les trous (R8).
6. **Bac sur téléphone** : filtres repliés pour que le texte commence au premier écran (R12).

## 4. Nouvelles fonctionnalités (5 au plus)

1. **Banque d'exemples datés** (déjà demandée) : quiz « Donne un exemple daté qui prouve que… » tiré des arguments des 8 corrigés. Gain : c'est l'exemple précis qui fait les points d'une QP. Mise en œuvre : extraire les paires argument → date des `attendu`, réponse comparée aux dates du chapitre.
2. **Ma semaine** : vue unique de toutes les étapes des DST préparés, avec glisser une étape d'un jour à l'autre et un plafond. Gain : fin des journées à 4 h.
3. **Grille de tableau d'avancement** à remplir (Ma copie, Rédiger, interro) vérifiée case par case contre les valeurs tirées. Gain : le geste exact du DST de chimie, avec correction immédiate.
4. **Hors connexion** (service worker) : site et contenu publiés en cache pour le métro.
5. **« Ce qui coûte des points »** par type d'épreuve (QP, dissertation, tableau d'avancement), publié, à relire la veille avec « Mes erreurs ».

## 5. Ce qui est vraiment bien

- Rédiger est devenu un entraînement mesuré : chrono, copie vide à 0, « Fait · 21/21 » dans la liste, liste filtrée par DST.
- Les plans de sciences proposent enfin les exos types, les exercices les plus proches d'un vrai sujet, et ces exos sont justes (calculs refaits : méthane, cuivre-argent, zinc, propane).
- Les textes à trous cachent maintenant des mots du cours (Légion d'honneur, privilèges, disette, Lumières).
- La copie développée de dissertation est solide : citations exactes (« Je m'en allais, les poings dans mes poches crevées », « Il est un Dieu, qui rit aux nappes damassées »), acrostiche « Jules Cés » du « Châtiment de Tartufe » juste.
- Zéro erreur de console, rien perdu, deux thèmes soignés, frise 1789 enfin propre.

## 6. Ce qu'il faut pour gagner un point

1. Un planning commun avec plafond et totaux justes, qui ne pose rien de lourd la veille d'un autre DST (R2, R3).
2. La chimie au format de l'épreuve : grille de tableau dans la copie, la correction et l'interro blanche (R5, R10), et des plans filtrés sur le DST (R4, R6).
3. Rédiger et De tête impossibles à truquer (R1, R7), et les trois imprécisions corrigées (R9).

## 7. Points non testés et pourquoi

- **Synchronisation, « Envoyer à Claude », Découverte du jour, explications** : interdit de se connecter ou d'envoyer. Fenêtre « Mes données » vue (champs, boutons, textes), sauvegarde téléchargée (1,23 Mo).
- **Vrai iPhone** (clavier virtuel, Safari, dictée, app installée) : émulation seulement.
- **Dictée, photos, PDF joints** : pas de micro ni d'appareil photo.
- **Brouillon** : bouton vu dans Rédiger, Calculs et l'interro, pas utilisé en profondeur.
- **Copie développée d'histoire étape par étape** : mode vu, corrigé complet de la dissertation lu ; QP faite en mode plan (vide, remplissage, puis comparaison).
- **Je récite, fiche du Bac, Pot-Bouille en détail** : écrans ouverts sur iPhone, pas parcourus à fond ce tour (vus au tour 1).
- **Recherches web** : pas d'outil web ; mêmes sources sûres qu'aux tours précédents — Roediger & Karpicke 2006 et Karpicke & Roediger 2008 (effet de test), Cepeda et al. 2006 (espacement), open-spaced-repetition / FSRS, Rohrer & Taylor 2007 (entrelacement), Bjork 1994 (difficultés désirables), Koriat & Bjork 2005 (illusion de maîtrise), Dunlosky et al. 2013 (relecture peu utile), ressources Éduscol de Première (question problématisée), grilles du bac de physique-chimie (expression littérale, unité, c.s.).
  - Verdict : répétition espacée, rappel de tête dès J0 et « maîtrisée » un autre jour **bien fondés** ; pratique chronométrée **enfin présente** (chrono de Rédiger) ; sujet complet la veille **bien fondé** mais noyé dans 4 h de travail (la fatigue la veille d'un DST est contre-productive) ; auto-notation encore truquable (R1, R7) **contre-productive** ; entrelacement entre chapitres d'un même DST **toujours absent** (les manches d'Apprendre restent par file unique, pas de mélange avec les calculs).

## Bilan de la simulation (DST d'histoire jeudi, éval de chimie vendredi)

Environ 2 h 15 de travail simulé : trois plans « Préparer une éval » (~5 min), 3 manches d'Apprendre en histoire (~15 min), une QP « instabilité » faite trois fois (vide, remplissage, puis lecture du corrigé : ~30 min au rythme réel), corrigé complet d'une dissertation (~10 min), 8 cartes de révision au clavier (~3 min), interro blanche d'histoire et de chimie rendues (~20 min), exo type « méthane » (sujet, copie, correction : ~15 min), calculs et série de chimie (~15 min), relecture des cartes, exos et problèmes du chap. 3 et du H1 (~20 min).

- Ce qui m'a fait gagner des points : les exos types du chap. 3 (le réflexe « une hypothèse par réactif, le coefficient compte »), le chrono de Rédiger, la liste « Fait », les trous enfin pertinents en histoire.
- Ce qui m'a fait perdre du temps : chercher le chap. 3 dans Calculs et Série ouverts depuis le plan de chimie, lire la fiche « Dilutions et dosages » proposée pour un DST de mécanique, et un mercredi à 4 h 22 que je n'aurais jamais tenu.
- Ce qui m'a fait croire que je savais : le 21/21 obtenu avec du « bla bla », le « Juste ! » sur le Jeu de paume sans le mot « constitution », et la carte « mélange stœchiométrique : il ne reste rien » qui oublie le cas d'une transformation limitée.
