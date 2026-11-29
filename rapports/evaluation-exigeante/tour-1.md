# Évaluation exigeante de Luno, tour 1 (Gabriel, Première, Louis-le-Grand)

Date du test : dimanche 29 novembre 2026. Site construit, servi sur `http://localhost:3210`.
Appareils : iPhone 13 (émulé, usage principal), ordinateur 1440 × 900, 320 px, 1920 × 1080, thèmes clair et sombre.
Navigateur neuf à chaque scénario, puis données conservées (stockage Playwright) pour les scénarios suivis.
Scripts et captures : `/tmp/claude-0/-home-user-project-luno/cd524269-bf33-529e-98ec-e475de4ec772/scratchpad/eval-tour-1/` (captures dans `c/`).

Pas de rapport précédent (premier tour).

---

## 1. Notes

**Note globale : 7,1 / 10**

| Catégorie | Note | Pourquoi |
|---|---|---|
| Première impression | 8 | J-4 du DST d'histoire en énorme, « Préparer cette éval » juste dessous : en 5 s je sais quoi faire ; dommage que la révision du jour soit sous la ligne de flottaison sur iPhone. |
| Design et beauté | 8,5 | Vraiment beau, cohérent en clair et en sombre ; seuls défauts : un schéma qui se chevauche (zoom 1789) et des listes tronquées à 320 px. |
| Fluidité et performance | 8 | Aucune erreur de console sur ~40 écrans, pages prêtes en ~1,4 s en local, aucun débordement horizontal ; pas testé sur un vrai iPhone. |
| Navigation et ergonomie | 7 | Six onglets clairs, adresse qui garde l'état, mais l'en-tête de matière mange tout le premier écran dans Bac, raccourcis clavier invisibles, Série ne présélectionne pas le chapitre du DST. |
| **Rendement (temps → note)** ×2 | 6 | Le programme « Préparer une éval » fait apprendre trois fois le même contenu sous trois noms et ne fait rédiger qu'**une** question problématisée pour un DST qui n'est que ça. |
| Révision et mémorisation | 7,5 | FSRS, 4 boutons, annuler, cartes ratées qui reviennent : solide ; mais aucun rappel libre (« De tête ») avant le lendemain, et des trous qui cachent « contre », « devant », « environ », « centre ». |
| Entraînement et exercices | 7 | Calculs excellents (valeur, unité, c.s. vérifiés), mais la liste affiche la formule avant même d'ouvrir l'exercice, et l'interro blanche de chimie ne pose aucun tableau d'avancement. |
| Rédaction | 6,5 | Deux modes et un corrigé complet, c'est exactement ce qu'il faut, mais le plan corrigé de « l'instabilité 1791-1799 » sort de ses bornes, oublie Varennes et viole la consigne « pas de tirets » qu'il me fait cocher. |
| **Exactitude des contenus** ×2 | 7 | Dates et formules vérifiées justes dans l'ensemble ; quelques erreurs ou contradictions réelles (CSP « mis en place en juillet 1793 » contre « instauré le 6 avril 1793 », Charleville-Mézières en 1870, suffrage universel rangé dans les mesures sociales de la Terreur). |
| **Fidélité aux profs et au bac** ×2 | 7 | Définitions de physique recopiées mot pour mot du PDF (vérifié), méthode de la prof reprise ; mais les corrigés s'appuient sur des faits absents des cartes (Varennes, Concordat, Olympe de Gouges) et contredisent la fiche méthode sur la forme. |
| Organisation | 6,5 | Calendrier et À faire très bien (dates reconnues dans le texte, rien perdu au rechargement), mais trois plans de révision la même semaine qui s'ignorent, DST de maths du 3/12 absent par défaut, DST de français du 10/12 en double. |
| Fiabilité | 8 | Rien de perdu (tâches, DST, sauvegarde et restauration testées), zéro erreur JS ; un vrai bug de date (UTC contre heure locale) dans Apprendre. |

Moyenne pondérée : (8 + 8,5 + 8 + 7 + 2×6 + 7,5 + 7 + 6,5 + 2×7 + 2×7 + 6,5 + 8) / 15 = 107 / 15 = **7,1**.

---

## 2. Problèmes (du plus grave au moins grave)

### P1. Le plan de révision du DST d'histoire ne fait rédiger qu'une seule question problématisée — Gênant (presque bloquant pour la note)
- Catégorie : Rendement, Organisation. Écran : `/preparer/?d=cal-17`, iPhone et ordinateur.
- Étapes : accueil → « Préparer cette éval » → « Éval avec exercices ».
- Attendu : pour un DST d'1 h 30 qui consiste **uniquement** à rédiger une intro + un plan détaillé, au moins 2 sujets rédigés (dont un chronométré en conditions réelles la veille), et le reste au service de ça (exemples datés).
- Obtenu : dimanche 1 h 26 (5 fiches à lire, « Apprendre les 50 notions », « Réviser les 50 flashcards ») ; lundi 2 h 04 (encore notions + flashcards + « Apprendre les 29 définitions » + « Apprendre les 37 dates » + **un seul** sujet de 60 min) ; mardi 29 min ; mercredi 1 h 29 avec une « interro blanche » de questions de cours (format qui n'est pas celui du DST). Les « 50 notions », les « 50 flashcards » et les « 29 définitions » sont le même contenu sous trois noms. Charge très mal répartie (2 h 04 lundi, 29 min mardi).
- Correction : quand le DST est une question problématisée (ou une dissertation), remplacer l'interro blanche de la veille par « Un sujet complet chronométré (1 h 30) » ; ajouter un sujet « plan seul en 20 min » mardi ; fusionner notions / flashcards / définitions en une seule étape « Apprendre et réviser le cours (N cartes) » ; équilibrer la charge jour par jour (plafond ~1 h 15).

### P2. Les plans de révision s'ignorent entre eux — Gênant
- Catégorie : Organisation, Rendement. Écran : `/preparer`, iPhone.
- Étapes : préparer le DST d'histoire (jeu. 3/12) puis l'éval de chimie (ven. 4/12, `pub-pc-eval-avancement-2026-12-04`), sans oublier le DST de physique Newton du même vendredi.
- Obtenu : chaque plan est calculé seul. Dimanche : 1 h 26 + 55 min = 2 h 21 ; lundi : 2 h 04 + 35 min = 2 h 39 ; le plan de chimie place une **interro blanche de 60 min le jeudi 3/12**, jour du DST d'histoire. Le DST Newton du 4/12 ajoute un troisième plan.
- Correction : une vue « Ma semaine » qui additionne les étapes de tous les DST préparés, plafonne la charge quotidienne et ne pose rien de lourd le jour d'un autre DST.

### P3. Le plan corrigé « l'instabilité politique (1791-1799) » sort de ses bornes et oublie l'événement clé — Gênant (exactitude, fidélité)
- Écran : S'exercer → Rédiger → « Question problématisée : l'instabilité politique (1791-1799) », mode « Intro et plan détaillé », étape 3 « Partie I » (aussi « Lire le corrigé complet »). Source : `contenu/histoire-revolution-empire.ts` ligne 468.
- Texte fautif : « Or Louis XVI y est réticent : il traîne des pieds pour approuver la DDHC et ne s'y résout qu'après la marche des femmes d'octobre 1789. » → exemple de **1789** dans une partie bornée 1791-1792. Et I.B se termine par « Louis XVI est exécuté le 21 janvier 1793 » (hors de la partie). La **fuite à Varennes (juin 1791)**, la déclaration de guerre (20 avril 1792) et le 10 août 1792 n'apparaissent pas dans le plan ; Varennes n'apparaît que dans la copie développée (ligne 474) et **nulle part** dans les cartes, la fiche ou les dates (Recherche « Varennes » : « Aucun résultat »).
- Attendu : un plan qui respecte les bornes de chaque partie, avec l'exemple qui prouve l'échec de la monarchie constitutionnelle (Varennes, guerre, 10 août).
- Correction : réécrire I.A : « En juin 1791, Louis XVI tente de fuir et il est arrêté à Varennes : la confiance entre le roi et la nation est rompue » ; I.B : « La guerre déclarée le 20 avril 1792 et l'insurrection du 10 août 1792 renversent la monarchie ; la Convention proclame la République le 21 septembre 1792. » Ajouter Varennes, 20 avril 1792 et 10 août 1792 aux dates et en carte (si la prof les a donnés ; sinon retirer Varennes de la copie développée aussi, principe 12).

### P4. Le corrigé viole la consigne qu'il fait cocher — Gênant (fidélité, rédaction)
- Écran : Rédiger, toutes les questions problématisées, étapes « Partie I / II / III ».
- Obtenu : le barème à cocher dit « Phrases rédigées, pas de tirets ni d'abréviations » et la leçon méthode dit « plan détaillé, mais en phrases » ; le « Ce que ton prof attend » juste au-dessus est écrit avec des tirets « – La Constitution de septembre 1791 partage le pouvoir… ». De plus « Chaque argument a un exemple précis, daté et localisé » alors que I.B 1er argument (« Le suffrage est censitaire : seuls les citoyens riches d'au moins 25 ans votent ») n'a ni date ni lieu.
- Correction : présenter le plan corrigé exactement comme la copie attendue (titres I. / A. puis paragraphes-arguments sans tirets), et vérifier que chaque argument du corrigé coche lui-même les critères.

### P5. Textes à trous : mots cachés contraires à la règle annoncée — Gênant (révision)
- Écran : S'exercer → Apprendre → H1, palier « Compléter », iPhone. Relevé sur 4 manches (28 questions) :
  - mots de liaison / prépositions cachés : « guerre ___ les États coalisés » (contre), « égalité ___ la loi » (devant, vu 2 fois), « décrets d'arrestation ___ les chefs girondins » (contre) ;
  - adverbes : « (___ moitié moins d'électeurs) » (environ), « le tiers état (___ 98 %) » (environ) ;
  - mots banals ou locutions : « ils placent la ___ au ___ » (nation, **centre**), « mis en ___ en juillet 1793 » (place), « les ___ du tiers état » (députés) ;
  - verbes conjugués : « qui ___ les lois » (propose), « proclamés » ;
  - réponse donnée dans la même phrase : « 27 ___ 1794 … (28 juillet 1794) » (juillet), « le sentiment de ___ … réconciliation du roi avec la nation » (nation).
- Attendu (CLAUDE.md, mode Apprendre) : « mots du vocabulaire du chapitre, ni verbe conjugué ni mot de liaison ni doublon ».
- Correction : liste noire étendue (contre, devant, environ, place, centre, membres, propose…), exclure un mot qui apparaît ailleurs dans le verso, et privilégier les termes des rectos (Directoire, censitaire, Girondins, floréal).

### P6. « De tête » n'arrive jamais le premier jour — Gênant (méthode, rendement)
- Écran : S'exercer → Apprendre, H1 (50 notions), iPhone.
- Étapes : 4 manches de suite (28 questions, ~12 min).
- Obtenu : uniquement QCM et textes à trous, 0 question « De tête » ; la manche suivante privilégie les notions nouvelles (`composerManche()` dans `lib/apprendre.ts` met en dernier les notions « vues aujourd'hui »). Le rappel libre, le seul vrai test, n'arrive que le lendemain (vérifié en reculant `apprendreJour` d'un jour : la manche entière est alors « De tête »). À J-4 avec 50 notions, la première journée ne fait que de la reconnaissance.
- Correction : garder « Maîtrisée » un autre jour (c'est bien), mais autoriser un premier « De tête » le jour même après une pause d'au moins une manche (espacement court, Karpicke & Roediger 2008), sans le compter comme maîtrise.

### P7. Calculs : la liste affiche l'expression littérale avant l'exercice — Gênant (entraînement)
- Écran : S'exercer → Calculs, iPhone et ordinateur.
- Obtenu : chaque carte de la liste montre la formule à trouver : « Volume d'acide pour un mélange stœchiométrique — V = 2m / (M × C) », « Force de freinage — f = m·vi / Δt », etc. L'étape 1 « Expression littérale, avec des lettres seulement » est donc spoilée.
- Correction : afficher seulement le titre et la grandeur cherchée (« Calcule V, en mL »).

### P8. Interro blanche de chimie sans tableau d'avancement — Gênant (entraînement, fidélité)
- Écran : `/exercices/?mode=interro&dst=pub-pc-eval-avancement-2026-12-04`, 30 min.
- Obtenu : 9 définitions + 2 calculs. Aucune question « dresse le tableau d'avancement / trouve le réactif limitant » alors que c'est l'objet même de l'éval (texte du DST : « dresser un tableau d'avancement, trouver le réactif limitant et x_max… »).
- Correction : inclure les `problemes` du chapitre (propane, zinc) dans l'interro blanche, au moins un par copie.

### P9. Contradiction sur la création du Comité de salut public — Gênant (exactitude)
- Cartes du chapitre H1 (reprises de la Terreur) : « Comité de salut public : Instauré le 6 avril 1793… » et « Quels sont les deux organes du gouvernement révolutionnaire ? → La Convention (pouvoir législatif) et le Comité de salut public (pouvoir exécutif), **mis en place en juillet 1793**. »
- Un élève retient deux dates pour la même chose. En juillet 1793, c'est l'entrée de Robespierre au Comité (« grand Comité ») ; le gouvernement révolutionnaire est proclamé le 10 octobre 1793 (« jusqu'à la paix ») et organisé le 4 décembre 1793 (14 frimaire an II).
- Correction : « …le Comité de salut public (pouvoir exécutif), créé le 6 avril 1793 et dominé par Robespierre à partir de juillet 1793. »

### P10. Bug de date dans Apprendre (UTC contre heure locale) — Gênant (fiabilité)
- Code : `components/exercices/Apprendre.tsx` ligne 285 et `lib/apprendre.ts` ligne 340 calculent « aujourd'hui » avec `new Date().toISOString().slice(0, 10)` (UTC), alors que le store enregistre `apprendreJour` avec `todayISO()` (heure locale, `lib/store.ts` ligne 607).
- Reproduire : réviser entre 0 h et 1 h (2 h l'été) heure de Paris : une notion travaillée à 0 h 20 a `apprendreJour` = jour J+1 (local) mais est comparée à J (UTC) → considérée « d'un autre jour » → **« Maîtrisée » dans la même soirée**, exactement l'illusion que la règle voulait empêcher. Les lycéens révisent souvent à minuit.
- Correction : remplacer les deux appels par `todayISO()`.

### P11. Schéma « Zoom sur 1789 » : textes qui se chevauchent sur téléphone — Gênant (design)
- Écran : Travail → Histoire-Géo → H1 → Fiches → « La frise », iPhone 13.
- Obtenu : « Abolition des privilèges » et « Marche des femmes sur Versailles » se superposent (« AboliMarche des femmes »). La flèche « Grande Peur » va jusqu'au 26 août (elle finit vers le 6 août). Capture : `c/zoom1789.png`, `c/ch1full.png`.
- Correction : décaler l'étiquette du 4 août sur deux lignes plus à gauche ou alterner haut/bas ; raccourcir la flèche.

### P12. Bac : sur iPhone, le premier écran ne montre pas une ligne du texte — Gênant (navigation)
- Écran : Travail → Français → Bac → « À la Musique » (texte annoté), et « Pot-Bouille » (immeuble), iPhone 13.
- Obtenu : carte « Français » + onglets + fil d'Ariane + titre + 3 modes + filtres occupent tout l'écran ; le premier vers est sous la barre du bas (`c/phonebac_o_bac_t_rimbaud_a_la_musique.png`). Même chose pour l'immeuble de Pot-Bouille.
- Correction : dans une vue de texte, replier l'en-tête de matière (une ligne « ← Bac · La poésie ») et coller les modes en barre compacte.

### P13. « Continuer » parfois caché sous la barre du bas dans Apprendre — Gênant (ergonomie)
- Écran : S'exercer → Apprendre, iPhone 13, après « Vérifier » d'un texte à trous long (4 trous) ou d'un QCM à longues réponses.
- Obtenu : le bouton « Continuer » et « Signaler » sont sous la barre d'onglets 600 ms après la correction (`c/appr_fresh0.png` : on voit « Pas encore : elle revient… » puis la barre). Vu 2 fois sur ~40 questions.
- Correction : appliquer `ZoneAction` au bloc de correction, ou faire défiler jusqu'à « Continuer » plutôt que jusqu'au début du retour.

### P14. Erreurs de fond isolées (Exactitude) — Détail chacune
1. Fiche « À la Musique », problématique et essentiel : « la bourgeoisie étriquée de **Charleville-Mézières** » : anachronisme, les deux villes ne fusionnent qu'en 1966 ; Rimbaud écrit « Place de la gare, à Charleville ». Écrire « Charleville ».
2. Carte « Quelles sont les mesures sociales de la Terreur ? » : « …**suffrage universel masculin**, droit à l'éducation, droit à l'assistance… » : le suffrage universel masculin date de l'élection de la Convention (septembre 1792) et de la Constitution de l'an I jamais appliquée ; ce n'est pas une mesure de la Terreur. De même « droit à l'éducation, droit à l'assistance » sont des droits proclamés dans la Constitution de 1793, peu appliqués. Préciser « proclamés par la Constitution de l'an I (jamais appliquée) ».
3. Carte « Qu'est-ce que le coup d'État du 18 brumaire an VIII ? » : « Le 9 novembre 1799, **à Saint-Cloud**, Napoléon Bonaparte prend le pouvoir » : la scène de Saint-Cloud a lieu le 19 brumaire (10 novembre). La fiche et les corrigés le disent bien (« le lendemain, à Saint-Cloud ») ; la carte et la date de la frise (« 9 novembre 1799… À Saint-Cloud ») le contredisent.
4. Carte de physique « Que signifie concrètement la 2e loi de Newton ? » : « Un système ne peut accélérer ou changer de direction que si **des forces lui sont appliquées** » : faux tel quel (des forces qui se compensent ne changent rien). Écrire « que si la somme des forces qui s'exercent sur lui n'est pas nulle ».
5. Carte « Comité de salut public » : « « Présidé » par Danton puis Robespierre » : le Comité n'a pas de président ; dire « dominé par ».
6. Série H1, question ouverte « Comment la Terreur prend-elle fin ? », corrigé : « Robespierre est alors désigné comme « dictateur ». Il est … exécuté … avec des sans-culottes et des Montagnards. Les exilés reviennent » : n'explique pas la cause (les conventionnels qui se sentent menacés s'unissent contre lui le 9 thermidor) ; « avec des sans-culottes » est flou (Saint-Just, Couthon et des membres de la Commune).

### P15. Calculs : message d'unité faux — Détail
- Écran : Calculs → « Volume d'acide… », réponse juste donnée en L (« 0,0861 L ») au lieu de mL.
- Obtenu : « Unité : ta valeur est juste dans cette unité, mais ton prof attend l'unité du système international. » Or ni le mL ni le L ne sont l'unité SI (m³) ; c'est l'énoncé qui demande des mL.
- Correction : « L'énoncé demande le résultat en mL. »

### P16. Calculs : le réactif limitant est toujours le même — Détail
- `calc-avancement-aluminium` : n₀(Al) ∈ [2,0 ; 4,0] mmol, n₀(H⁺) ∈ [30 ; 40] mmol → l'aluminium est **toujours** limitant ; la méthode affichée le dit même d'avance (« La plus petite valeur est la première »). Après deux essais on répond sans réfléchir.
- Correction : bornes qui font basculer le limitant (ex. n₀(H⁺) de 6 à 18 mmol) et méthode qui conclut selon le tirage.

### P17. Interro blanche : mots clés absurdes et réponses vides à noter à la main — Détail
- Après « Rendre la copie » : « il manque … lorsqu, dite, parle, Date, Pendant, France, placent, Conseil, Premier, suffit » ; « vote » compté manquant alors que j'ai écrit « votent », « propose » alors que j'ai écrit « proposent ». Une réponse « Pas de réponse » doit quand même être notée à la main (« Corrige encore 8 questions »).
- Correction : racinisation simple (pluriels, 3e personne), liste de mots vides élargie, et « Faux » automatique pour une réponse vide.

### P18. Série : aucun chapitre présélectionné — Détail
- S'exercer → Série : « Choisis d'abord un chapitre dans la liste » alors qu'Apprendre présélectionne le chapitre du prochain DST (H1, J-4). Correction : même présélection.

### P19. Calendrier : texte périmé et doublon — Détail
- Note du DST d'histoire : « Entraîne-toi dans S'exercer → **Problèmes** » : l'onglet s'appelle « Rédiger » depuis le 26/11.
- Jeudi 10/12 : « Français · DST · 4 h » (calendrier du lycée) et « Dissertation : Rimbaud, Cahiers de Douai » (publié) apparaissent séparément ; utiliser `calendrier: true` pour fusionner.
- Le DST de maths du 3/12 (2 h) n'apparaît pas : les maths ne sont pas dans les matières par défaut alors que j'ai un chapitre de maths publié. Proposer d'ajouter au calendrier toute matière qui a des chapitres.

### P20. Petits défauts d'interface — Détail
- Révision : raccourcis clavier qui marchent (Espace pour retourner, 1-4 pour noter) mais ne sont indiqués nulle part sur ordinateur.
- 320 px : carte « DST cette semaine » de l'accueil réduite à « DST : q… », « DST : m… », « Éval : le … » (`c/w320_.png`) : illisible.
- Recherche « derivee » : premier résultat « Quelle est la dérive de l'économie de l'attention ? » avant les cartes de maths (la tolérance aux fautes passe avant la correspondance exacte sans accent).
- Révision du jour, iPhone : la page défile seule jusqu'à la carte et le titre « Révision du jour » passe sous la barre du haut à moitié transparente (texte qui se superpose au logo, `c/rev1.png`).
- Mode « Copie développée » : l'énoncé dit toujours « Rédige l'introduction et le plan détaillé ».
- Sauvegarde de 1,2 Mo pour un compte presque vide (le contenu publié est inclus).
- Carte « Qui a inventé le calcul différentiel ? » encore dans les flashcards de maths (hors quiz, mais c'est l'anecdote que le principe 2 interdit).

---

## 3. Améliorations des fonctions existantes (par gain estimé)

1. **Préparer une éval orienté format** : le type d'épreuve (question problématisée, dissertation, tableau d'avancement) doit dicter le plan : au moins 50 % du temps sur l'exercice du jour J, un sujet chronométré complet la veille. Gain : le plus gros, c'est là que se jouent les points.
2. **Une seule file « cours » au lieu de trois** (notions, flashcards, définitions) dans les plans et l'accueil : même contenu, une seule progression visible. Gain : ~30 min par éval.
3. **Corrigés de rédaction relus contre leurs propres critères** (bornes, tirets, exemple daté par argument) et contre les cartes (tout fait cité dans un corrigé doit exister en carte ou en date). Gain : fiabilité des modèles qu'on imite.
4. **Rappel libre dès le premier jour** dans Apprendre (sans compter comme maîtrise). Gain : vraie récupération active à J-4.
5. **Comparaison De tête plus intelligente** : racinisation, synonymes, mots vides ; surligner dans le cours les idées manquées plutôt que des mots. Gain : moins de « Oui, c'était juste » forcé, notation plus honnête.
6. **Interro blanche au format de l'éval** : en physique-chimie, inclure un problème rédigé ; en histoire, proposer « intro + plan en 1 h 30 » comme interro blanche.
7. **Calculs plus variés** : bornes qui font changer le réactif limitant, liste sans formule.
8. **En-tête compact** dans Bac et dans tous les sous-onglets sur téléphone.

## 4. Nouvelles fonctionnalités (5 au plus)

1. **Banque d'exemples datés pour la rédaction** : problème : en question problématisée, ce qui rapporte, c'est l'exemple précis daté et localisé, et Luno ne l'entraîne pas en tant que tel. Gain : +2 à 3 points sur une QP. Mise en œuvre : pour chaque sous-partie des sujets publiés, une liste « argument → exemple attendu » (déjà dans les corrigés) transformée en quiz « Donne un exemple daté qui prouve que… », généré sans IA à partir des données.
2. **Plan express chronométré** : problème : le jour J, on perd du temps sur l'analyse et le plan. Gain : rendement maximal (10 min par sujet). Mise en œuvre : écran « 10 min : problématique + plan I/A/B » avec chrono, puis affichage du plan corrigé côte à côte ; utilise les sujets existants.
3. **« Ma semaine » multi-DST** : problème : P2. Mise en œuvre : agrégation côté client des `etapes()` de chaque DST préparé, plafond de charge réglable, conflits signalés.
4. **Mode métro hors connexion** : problème : usage principal dans le métro, sans réseau fiable. Mise en œuvre : service worker qui met en cache le site statique et le contenu publié (tout est déjà dans le bundle).
5. **Erreurs types de copie par matière** (pas seulement les miennes) : problème : je ne sais pas ce que les correcteurs sanctionnent avant d'avoir perdu les points. Mise en œuvre : contenu publié « Ce qui coûte des points en QP / en exercice de chimie » (bornes oubliées, unité, c.s., pas de problématique), relu dans « Mes erreurs » avant chaque éval.

## 5. Ce qui est vraiment bien

- Le design : de loin le plus beau site scolaire que j'ai vu, thème sombre compris, aucune erreur de console.
- Les Calculs : valeur, unité et chiffres significatifs vérifiés séparément, nouvelles valeurs à volonté ; exactement ce qu'il faut pour la physique.
- FSRS avec quatre boutons, annuler, carte ratée qui revient, quota de nouvelles : c'est du niveau Anki, dans une interface agréable.
- Rédiger en deux modes avec « Lire le corrigé complet » : j'ai mon modèle de copie en un toucher.
- Fidélité aux documents : les définitions de physique sont recopiées mot pour mot du cours du prof (vérifié sur le PDF du chap. 9), le lecteur PDF intégré marche.

## 6. Ce qu'il faut pour gagner un point

1. Refaire « Préparer une éval » autour du format de l'épreuve et de la charge de toute la semaine (P1, P2) : c'est mon critère roi, le rendement.
2. Relire tous les corrigés de rédaction contre leurs critères et contre les cartes (P3, P4), et corriger les erreurs de fond listées (P9, P14).
3. Corriger le moteur d'Apprendre : trous pertinents (P5), rappel libre dès le premier jour (P6), bug UTC (P10), mots clés plus intelligents (P17).

## 7. Points non testés et pourquoi

- **Synchronisation et « Envoyer à Claude »** : interdit de se connecter ou d'envoyer (serveur réel et personnel) ; seule l'interface de la fenêtre « Mes données » a été vue (champs, boutons, texte clair).
- **Vrai iPhone** (clavier, dictée vocale, Safari, app installée) : émulation Playwright seulement.
- **Dictée vocale, photos, PDF joints** : pas de micro ni d'appareil photo dans le navigateur de test.
- **Découverte du jour** : liée à un compte connecté.
- **Exos types en détail** (copie, correction, notation par question) : seulement la liste des types et des exercices du chap. 13 ; pas rédigé une copie entière.
- **Brouillon** (dessin, calculatrice) : bouton vu, pas utilisé en profondeur.
- **Dissertation de français en mode copie développée** : ouverte via la liste, pas parcourue étape par étape ; citations vérifiées par sondage seulement (Ma Bohème, « Roman », lettre du Voyant : justes).
- **Comparaison chap. 3 (avancement) au document du prof** : les photos du polycopié ne sont pas dans `public/documents/` ; calculs et problèmes refaits à la main (justes).
- **Recherches web** (WebSearch non utilisé) : les jugements de méthode s'appuient sur des sources connues et sûres :
  - Roediger & Karpicke 2006 (effet de test), Karpicke & Roediger 2008 (le rappel, pas la relecture, fait retenir) ;
  - Cepeda et al. 2006 (méta-analyse de l'espacement) ; Ye et al. 2022 et le projet open-spaced-repetition (FSRS) ;
  - Rohrer & Taylor 2007 (entrelacement) ; Bjork 1994 (difficultés désirables) ; Koriat & Bjork 2005 (illusion de maîtrise) ; Dunlosky et al. 2013 (relecture et surlignage : faible utilité) ;
  - Éduscol, ressources de Première en histoire (« question problématisée » : réponse organisée, introduction avec problématique, exemples précis) et grilles de bac de physique-chimie (expression littérale avant A.N., unité, chiffres significatifs).
  - Verdict : répétition espacée FSRS et récupération active bien fondées ; « Maîtrisée un autre jour » bien fondé (contre l'illusion de maîtrise) ; relecture des fiches en première étape du plan (5 × 10 min) faible utilité, déjà atténuée par « ferme-la et redis de tête » ; entrelacement présent dans Série (types alternés) mais absent entre chapitres d'un même DST ; manque surtout : la pratique de l'épreuve elle-même (rédaction chronométrée), qui est la forme la plus rentable de récupération pour un DST de rédaction.

## Bilan de la simulation (DST d'histoire jeudi, éval de chimie vendredi)

Environ 2 h 15 de travail réel simulé : révision du jour (20 cartes d'histoire, ~7 min), 5 manches d'Apprendre (~16 min), une question problématisée en plan détaillé avec corrigé (~45 min au rythme d'un élève), lecture du corrigé développé (~8 min), Calculs de chimie (5 versions, ~12 min), interro blanche de chimie (30 min), Préparer une éval des deux DST (~5 min), Série d'histoire (~8 min).

- Ce qui m'a fait gagner des points : la QP corrigée (structure intro / plan / transitions visible d'un coup), les Calculs (j'ai retenu le réflexe c.s. et unité), les cartes de dates et de régimes.
- Ce qui m'a fait perdre du temps : les « 50 notions » + « 50 flashcards » + « 29 définitions » (trois fois la même chose), les textes à trous qui cachent « contre » ou « centre », l'interro blanche de chimie sans tableau d'avancement.
- Ce qui m'a fait croire que je savais : les QCM dont la bonne réponse se repère à la forme (seule réponse qui contient « 1793 » pour la Constitution de 1793, intrus « Nation » et « Constitution » sans rapport), et le corrigé de QP qui m'aurait laissé croire qu'un exemple de 1789 vaut pour 1791-1792 et que je n'avais pas besoin de Varennes.
