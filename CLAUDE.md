# Project Luno — mémoire du projet

Ce fichier est chargé automatiquement au début de chaque session Claude Code
ouverte sur ce dépôt. Il sert de mémoire entre les conversations.

## Règles de tenue de ce fichier (pour Claude)

- Lire ce fichier en entier avant de commencer à travailler.
- Le mettre à jour à chaque décision importante, changement d'architecture ou
  étape terminée, puis commiter et pousser : la session est éphémère, ce qui
  n'est pas poussé est perdu.
- Rester concis : état actuel et décisions, pas l'historique détaillé (git le
  garde). Remplacer les informations périmées au lieu d'en empiler.
- Ne jamais y écrire de secret (clé d'API, mot de passe, jeton) : le dépôt est
  public.
- Parler français avec l'utilisateur.
- **Généraliser chaque remarque** (demandé le 2026-11-14 : « essaie de généraliser tout
  ce qu'on se dit ») : quand il corrige un contenu ou un écran, en tirer la règle
  générale, l'écrire dans « Principes des contenus et des quiz » ci-dessous, l'appliquer
  à **tout** le contenu existant (toutes les matières, pas seulement l'exemple), et la
  reporter dans la consigne de la tâche planifiée.
- **Début de session : lire le journal du quiz** : `node scripts/demandes.mjs journal
  <date de la dernière lecture>` (signalements « pas claire / inutile / trop facile /
  corrigé faux », cartes souvent ratées, réponses fausses). Corriger les cartes visées
  (reformuler, `renommages.ts`, `hors-quiz.ts`, verso), en tirer une règle si le défaut
  se répète, puis noter ici la date de lecture. **Signalements « Mots pas pertinents »** (remarque « Mots cachés
  pas pertinents : … ») : ajouter les mots à `contenu/trous-exclus.ts` (pour tout le monde), se demander pourquoi
  ces mots étaient mauvais, et quand une raison revient, en faire une règle dans `trousPour()` (noter la règle et
  ses exemples en tête de `trous-exclus.ts`). Dernière lecture : 2026-11-14 (vide) ; le 2026-11-22, des réponses de physique y attendent (pas encore traitées).

## Objectif du projet

Site web d'aide au travail scolaire, pour la France, fonctionnant en grande
partie par IA. Exigence forte : un site très beau et très fluide, avec de
jolies pages et des transitions soignées.

Onglets prévus (description de l'utilisateur du 2026-11-10) :

- **Calendrier** : tous les DST (devoirs sur table) de l'utilisateur.
- **Travail** : liste de matières ; dans chaque matière, des chapitres ; dans
  chaque chapitre, le cours envoyé par l'utilisateur, des flashcards générées
  par IA sur les définitions, et des fiches de révision dont on choisit la
  taille avec un slider.
- **Apprendre** : apprendre un sujet au choix avec un tuteur IA, dans l'esprit
  du skill « Learn » de Claude.
- **S'exercer** : exercices générés et corrigés par IA.

Interprétations de Claude à confirmer : « fifs » dans le message dicté =
fiches de révision ; le slider règle la longueur de la fiche.

## Réponses de l'utilisateur (2026-11-10)

- Utilisateurs : lui et des amis, chacun avec son compte (pas un produit public).
- Niveau : lycée. L'utilisateur est en **Première** (2026-2027) ; spécialités
  connues : HGGSP et physique-chimie (la troisième n'est pas connue).
- IA : **pas de clé d'API** (il ne veut rien payer en plus de son abonnement
  Claude). Le site n'appelle aucune IA : Claude rédige flashcards, fiches,
  exercices et leçons dans une conversation, puis les publie dans `contenu/`.
- Direction artistique (choisie le 2026-11-10 après plusieurs séries de
  maquettes) : thème clair **« Blush graphique » (M5)** et thème sombre
  **« Nuit cuivrée » (M4)**, avec un bouton pour basculer. Inspiration :
  ses planches rose poudré, cuivre, terracotta et anthracite. Il n'a pas
  retenu les styles monochrome, pop, cahier d'écolier ni gazette.

## Stack et architecture

- Next.js 16 (App Router) en **export statique** (`output: "export"`, pas de
  serveur, pas de `cacheComponents`), React 19, TypeScript, Tailwind CSS 4,
  `motion` (animations), `zustand` (état), `lucide-react`.
- **Next 16 a des changements cassants** : lire la doc embarquée dans
  `node_modules/next/dist/docs/` avant d'utiliser une API Next.
- Polices installées par npm (`@fontsource-variable/outfit`, `fraunces`,
  `caveat`), pas `next/font/google` : Google Fonts n'est pas joignable depuis
  les sessions cloud.
- Toutes les pages sont des composants client. `AppShell` n'affiche le contenu
  qu'après l'hydratation, car les données viennent du `localStorage`.
- Fichiers clés :
  - `app/` : `page.tsx` (accueil), `calendrier/`, `taches/` (onglet « À
    faire »), `travail/` (onglet **« Matières »**), `apprendre/` (onglet **« Leçons »**), `exercices/` (onglet
    « S'exercer »). Renommés le 2026-11-30 (avant : « Travail » et « Apprendre », qui se confondait avec le mode
    Apprendre de S'exercer) ; les adresses n'ont pas changé.
    Six onglets : c'est le maximum qui tient dans la barre du bas sur
    téléphone. Une grille ou une rangée trop large sur téléphone fait dézoomer
  toute la page et coupe le bas des fenêtres : les tests doivent comparer
  `innerWidth` à `visualViewport.width`. Tester aussi à 260–320 px : le zoom
  « aA » de Safari ou le zoom d'affichage de l'iPhone rétrécissent la page
  (le 2026-11-12, les cartes de l'accueil débordaient chez lui). `recherche/` n'est pas un onglet : on y accède par la loupe
    de la barre du haut.
  - `components/AppShell.tsx` : barre du haut (logo, onglets, « Mes données »,
    thème), barre du bas sur téléphone, transition entre pages. Sur grand
    écran (2xl, ≥ 1536 px), contenu jusqu'à 1920 px et **panneau
    « Aujourd'hui »** à droite (`components/PanneauJour.tsx` : prochain DST,
    semaine, tâches, cartes à revoir), choisi le 2026-11-11 (« A+B aligné »).
    Son titre s'aligne sur le premier bloc de la page (`data-aligne-panneau`,
    sinon ce qui suit `data-entete`) ; une page étroite et le panneau sont
    centrés ensemble ; sur le calendrier, le panneau est la 3e colonne, aligné
    sur « À venir » ; pas de panneau sur l'accueil. Téléphone et portables
    inchangés.
  - Barre du bas et clavier de l'iPhone (2026-11-23, capture de l'utilisateur : barre restée au
    milieu de l'écran après la fermeture du clavier, bug de `position: fixed` sur iOS) :
    `useClavierOuvert()` dans `AppShell.tsx` cache la barre tant qu'un champ a le focus sur écran
    tactile, puis fait bouger la page d'un pixel à la fermeture pour que Safari la replace.
  - `components/Donnees.tsx` : fenêtre « Mes données » (sauvegarde,
    restauration, effacement), message « Annuler », reprise des contenus
    publiés au chargement.
  - `components/ui.tsx` : boutons, cartes, fenêtre (portail, focus piégé),
    `EnvoyerAClaude`, `pluriel()`.
  - `components/travail/` : vue d'un chapitre (cours, flashcards, fiche) et
    séance de révision.
  - `lib/store.ts` : données de l'utilisateur (matières, chapitres, DST) dans
    le `localStorage`, clé `luno-v1`, format version 2 (`normaliser()` reprend
    les anciens formats et les sauvegardes importées). Toute suppression passe
    par `annulation` (message « Annuler » pendant 8 s), jamais par `confirm()`.
  - **Synchronisation** (choisie le 2026-11-11 : comptes Supabase, tout
    synchroniser) : `lib/synchro.ts` (connexion adresse + mot de passe, une
    ligne `donnees` par compte, envoi 1 s après chaque modification, réception
    en direct et au retour sur l'onglet, attente hors connexion),
    `lib/fusion.ts` (`alleger()` retire le contenu publié avant l'envoi,
    `regonfler()` le remet ; `fusionner()` réunit deux appareils : matières par
    nom, chapitres par `publieId`, cartes par recto, en gardant la meilleure
    progression), `components/Synchro.tsx` (section dans « Mes données »,
    pastille sur le bouton). Table et règles RLS : `supabase/schema.sql`.
    Projet Supabase de l'utilisateur : `jexdghinuyirmyebfxvp` (offre
    gratuite, pause après 7 jours sans visite). Son adresse et sa clé
    publiable (`sb_publishable_…`) sont dans `lib/synchro.ts` : pas secrètes.
    Ne jamais écrire la clé secrète (`sb_secret_…`) nulle part. L'environnement
    `project-luno` autorise ce serveur, ce qui permet de tester pour de vrai
    (testé le 2026-11-11 : fusion, envoi, hors connexion, direct). Un seul compte,
    le sien (`56a44891-…`) : le compte de test créé par Claude le 2026-11-11 a
    été supprimé le 2026-11-12 avec son accord. Pour tester, utiliser le faux
    serveur local, pas un vrai compte.
  - **Demandes traitées automatiquement** (demandé le 2026-11-11) : depuis la
    fenêtre « Envoyer à Claude » (leçon dans Apprendre, cours d'un chapitre),
    un compte connecté écrit une ligne dans la table `demandes`
    (`lib/demandes.ts`). Une tâche planifiée (session neuve, environnement
    `project-luno`, `CRON_TZ=Europe/Paris 7 6,13,18,20 * * *`, 6 h au lieu de 8 h depuis le 2026-11-12) les traite avec
    `node scripts/demandes.mjs liste | repondre <id> <fichier.json> | erreur`.
    La réponse va dans la ligne (format `Lecon` ou `ChapitrePublie`, mêmes
    règles de rédaction et de notation que `contenu/`) : rien n'est poussé
    sur `main`, c'est personnel. Le site affiche les leçons prêtes dans
    Apprendre (« rédigée pour toi ») et reprend les cours prêts dans le
    chapitre (`importerPublie`, id `dem-<id>`). La clé secrète Supabase est
    un secret réseau de l'environnement (en-tête `apikey`), jamais dans le
    dépôt. Tâche planifiée : `trig_01WDyj9wkFnJJNcpE5iopcLG` (créée le
    2026-11-11 ; elle démarre sans dépôt attaché et doit le cloner). Dans cet
    environnement, le proxy met la clé secrète sur toutes les requêtes vers
    Supabase, y compris celles du navigateur de test : pour tester le site,
    utiliser le faux serveur local (Supabase refuse une clé secrète venant
    d'un navigateur).
  - **Photos, PDF et « Mes erreurs »** (2026-11-11) : `PiecesJointes`
    (`components/ui.tsx`, boutons « Prendre une photo » et « Photo ou PDF »),
    visible directement dans le formulaire d'Apprendre, la carte « Mes erreurs »
    et la fenêtre d'envoi ; jusqu'à 20 fichiers, photos compressées dans le
    navigateur (1568 px, JPEG), PDF tels quels (20 Mo), rangés dans le stockage
    privé `demandes` (`<compte>/<demande>/n.jpg|pdf`) ; la tâche
    les récupère avec `node scripts/demandes.mjs images <id>` puis les lit.
    Chaque matière a deux onglets, « Chapitres » et « Mes erreurs »
    (`components/travail/Erreurs.tsx`, `?o=erreurs`) : la fiche des erreurs
    d'anciennes évaluations (`erreurs` dans les données, synchronisées), à
    relire avant chaque évaluation, alimentée à la main ou par une demande
    `erreurs` (photos de la copie corrigée, conseils du prof) dont la réponse
    est `{ erreurs: [{ titre, erreur, correction, conseil, chapitre, source }] }`.
  - **Notes d'une matière** (2026-11-12, demandé pour son oral d'EMC) : troisième
    onglet « Notes » à côté de « Chapitres » et « Mes erreurs »
    (`components/travail/Notes.tsx`, `?o=notes&n=<note>`). Une note = titre + texte
    libre (écrit ou dicté), modes Lire / Modifier, enregistrement automatique, nombre
    de mots et durée à l'oral (130 mots/min), copier, « Télécharger pour Word » (.doc
    en HTML), documents joints (photos et PDF dans le stockage `demandes`,
    `<compte>/notes/<note>/…`, compte connecté seulement ; le seau n'accepte que JPEG
    et PDF). `notes` dans les données (synchronisées, fusion par id, la plus récente
    gagne). Carte « Faire taper une feuille » : demande de type `cours` avec
    `meta.note: true`, réponse `{ note: { titre, texte } }` (vérifiée par
    `verifierNote()`), reprise en note avec l'id `dem-<id>` (matière créée si absente).
    Lecture mise en page (`TexteNote`, 2026-11-19, « embellis cet onglet ») : une ligne en
    CAPITALES = titre de section numéroté ; « • Étiquette : texte » = carte avec l'étiquette en
    petit titre ; [mots entre crochets] = pastilles à remplacer ; « a (déf) · b · c » = étiquettes.
    Un texte sans titres ni puces reste en paragraphes simples. Écrire les notes de Claude ainsi.
  - **Changer de sous-onglet d'une matière** (2026-12-07, vidéo : « plus fluide ») : l'en-tête passe de grand à une
    ligne en FLIP (`app/travail/page.tsx`) : fond replié par `clip-path`, emoji et titre qui rétrécissent depuis leur place (translate + scale), crayon et
    poubelle qui glissent (demandé : « plutôt qu'ils se téléportent »), onglets et contenu qui suivent.
  - **Dates clés** (2026-11-13, demandé pour l'histoire : « une partie dates entre
    Déf et Flashcards » pour les matières non scientifiques, avec un mode
    chronologique) : `dates` d'un chapitre (`DateCle` : `date` affichée, `tri`
    AAAA-MM-JJ / AAAA-MM / AAAA, `evenement`, `precision`, `importance` 1
    essentielle ou 2 utile), onglet « Dates » (`components/travail/Dates.tsx`,
    `?o=dates`) affiché seulement si le chapitre en a : frise par année, filtre
    « Seulement les essentielles », « Remettre dans l'ordre » (5 dates tirées) et
    « Quelle date ? » (cartes, une date ratée revient une fois). Cherchable dans
    Recherche. Ne garder que les dates utiles à un élève de Première. Case « Cacher les N dates bonus » (2026-11-30,
    demandé), indépendante de « Seulement les essentielles », pour la frise et les deux jeux ; choix gardé dans
    `luno-dates-sans-bonus`.
  - **Images de cours** (2026-11-13) : `image` sur un point de fiche (`ImageCours` :
    `fichier` dans `public/documents/<matière>/`, `alt`, `legende`, `ratio`),
    dessinée par `components/Illustration.tsx` (agrandie au toucher ; une image en
    hauteur est limitée en largeur). Images découpées d'une vidéo avec ffmpeg
    (`fps=4`, puis rognage PIL).
  - **Bac de français** (2026-11-13, maquettes validées) : quatrième onglet « Bac »
    de la matière nommée « Français » seulement (`components/travail/Bac.tsx`,
    `?o=bac&t=<texte>&v=fiche|recite`). Descriptif par genre (4 objets d'étude × 4
    textes = 16, rappel des modalités de l'oral 2027 dans `ORAL_BAC`), puis par texte
    trois vues : « Texte annoté » (passages surlignés et numérotés ; sur ordinateur
    les remarques du prof dans la marge, sur téléphone la remarque du passage touché
    s'ouvre sous la strophe ; bouton pour cacher les annotations), « Fiche »
    (lecture, introduction, problématique, plan, mouvements, citations et procédés,
    conclusion, grammaire) et « Je récite » (explication cachée, dite à voix haute,
    puis cases à cocher et bilan ; rien n'est enregistré). **Le code couleur change
    selon le genre** (demandé) : `GENRES_BAC` dans `lib/bac.ts`, quatre catégories et
    quatre teintes par genre ; un texte peut renommer une catégorie (`categories`).
    Contenu dans `contenu/bac-francais.ts` (publié pour tous, pas dans les données
    de l'utilisateur) : les `extrait` des annotations reprennent les mots du texte à
    l'identique (apostrophes « ’ »), sans chevauchement dans une même strophe ; ne
    garder que l'essentiel de l'explication du prof. Prêt : « À la Musique »
    (Rimbaud, 34 remarques, complété les 19 et 20/11 avec sa feuille annotée et la page de son cahier : comparaison avec Glatigny) et « Femme
    noire » (Senghor, parcours, 2026-11-19, d'après la correction du DST de M. Waquet et ses
    notes du cours oral ; 4 mouvements, 34 remarques). Chaque texte a un résumé `essentiel`
    (« L'essentiel en une minute », en haut de la fiche, demandé : « une fiche qui résume
    l'analyse »). Un texte encore protégé (auteur mort depuis moins de 70 ans) n'est pas recopié
    en entier dans le dépôt public : seulement les passages commentés, `extraits: true`
    (bandeau « lis-le sur ton polycopié »). Coquille de la correction : « Aimée Césaire » (Aimé).
    « Vénus Anadyomène » (Rimbaud, texte 2, 2026-11-20 et 21, d'après le cours oral puis
    l'analyse écrite du prof de 12 pages : sa problématique, 2 mouvements (quatrains, tercets),
    deux interprétations dans chacun, chacune sa couleur : `registre` = « Lecture 1 : parodie
    misogyne », `theme` = « Lecture 2 : critique sociale »). Coquille du prof : rencontre avec
    Verlaine en 1872 (c'est septembre 1871).
    « Au Cabaret-Vert » (texte 3) : refait le 2026-12-05 d'après l'explication écrite du prof (7 pages, d'après
    Steve Murphy) : ses 2 problématiques, 2 mouvements (v. 1-7, puis « Et ce fut adorable » jusqu'à la fin : le vers 7
    est coupé en deux lignes, la seconde décalée par des espaces cadratins), 26 remarques (jeu de mots « Vert : je »,
    Hugo et « jambon », césures « tétons // énormes », « arriéré » en trois sens), conclusion et 2 ouvertures.
    Attendus : théâtre, roman (Pot-Bouille), littérature d'idées.
    Pas de question de grammaire donnée par le prof pour l'instant. Les modalités
    viennent de sites spécialisés concordants, pas du BO (education.gouv.fr n'est
    pas joignable depuis la session). Idée non construite : oral blanc chronométré.
    **Écrit** (vérifié le 2026-11-26 sur des sites de préparation concordants, pas le BO) : mardi 15 juin
    2027, 4 h, coef. 5 ; commentaire (texte hors programme) **ou dissertation** : trois sujets, un par
    œuvre de l'objet d'étude tiré, donc **les Cahiers de Douai et Pot-Bouille sont à savoir pour la
    dissertation**. Dissertation sur les Cahiers de Douai en classe le **jeudi 10/12** (au calendrier).
  - **Préparer la dissertation** (2026-11-26, demandé) : carte « Préparer la dissertation » d'une œuvre
    (`oeuvre.dissertation` de `PROGRAMME_BAC`) → `?o=bac&t=diss-rimbaud&v=sujets|citations|methode&s=<sujet>`
    (`components/travail/Dissertation.tsx`, types `lib/dissertation.ts`, contenu `contenu/dissertations.ts`).
    Sujets : le parcours expliqué et ses axes, puis par sujet « Ton plan d'abord » (brouillon dicté ou tapé,
    gardé dans le navigateur) → analyse des termes, problématique, plan proposé (parties repliables, chaque
    argument = idée + poème + citation exacte + analyse), transitions, conclusion, ouverture, pièges, grille
    d'auto-évaluation. Citations par axe + quiz « De quel poème ? ». Méthode en 7 étapes chronométrées.
    Rimbaud : 4 sujets d'entraînement (émancipation, révolte, « On n'est pas sérieux… », tradition), 20
    citations ; jamais une copie entière à rendre. « Préparer une éval » (éval avec exercices) : méthode,
    plans de deux sujets, citations chaque jour. Pot-Bouille : en attente du parcours.
  - **Sujets corrigés en deux modes** (2026-11-28, demandé : « un mode intro et plan détaillé et un mode
    développé », HG et dissertation, seulement les chapitres dans Luno). Dans S'exercer › Rédiger, un sujet qui a
    des étapes `developpe` ou `seulement` (`EtapeProbleme`) propose « Intro et plan détaillé » (format du DST) ou
    « Copie développée » (`aDeuxModes()`, `LecteurProbleme` dans `components/exercices/Probleme.tsx` ; changer de
    mode recommence ; bouton « Lire le corrigé complet » sous l'énoncé, demandé le 2026-11-28 : tout le corrigé du mode
    choisi d'un bloc, sans passer par les étapes). Depuis le 2026-11-29 (évaluation exigeante, tour 2) : une étape
    sans vraie réponse (moins de 15 mots, 5 pour l'analyse, hors sciences) ne se coche pas et compte 0 ; chrono
    hors sciences comparé à `duree` (`minutesDe()`) ; meilleur résultat par sujet gardé dans le navigateur
    (`luno-redige`, « Fait · 18/21 » dans la liste) ; `?dst=` ne montre que les chapitres de l'éval. Histoire H1 : 8 questions problématisées (5 de `histoire-revolution-empire.ts` + 3 de
    `contenu/histoire-sujets-corriges.ts`), chaque partie avec `developpe`, conclusion `seulement: "developpe"`.
    Dissertation Rimbaud : 6 sujets (`SUJETS_RIMBAUD_NOUVEAUX` de `contenu/dissertations-sujets-2.ts` : corps,
    provocation) avec `introduction` et `developpe: { parties, conclusion }` (`SujetDiss`), bascule dans l'écran
    Dissertation (`CopieDeveloppee`) et repris dans Rédiger par `problemeDeDissertation()` (`lib/dissertation.ts`).
    **Rédaction par agents** : un agent « professeur expert » par lot (brief : lire CLAUDE.md, le cours dans Luno,
    la méthode du prof, les sujets modèles ; ne citer que les textes recopiés), puis un agent « correcteur » qui
    vérifie dates, citations et bornes et corrige. Refaire ainsi pour toute nouvelle série de sujets.
  - **Tableau d'avancement à remplir** (2026-11-29, demandé) : `TableauAvancement` (espèces, coefficients, n₀, unité,
    `xf`) sur une `QuestionExo` ; `components/Avancement.tsx` (`GrilleAvancement`, cases état initial / en cours /
    final, x_max, réactif limitant, grille qui défile dans son cadre sur téléphone) et `lib/avancement.ts` (correction :
    nombres à 1 % près, expressions en x testées en trois valeurs, « 5,0-2x », « 2 x », ×10⁻² acceptés).
    **Au format du prof** (2026-12-13, d'après son DM corrigé) : ligne « Équation de la réaction » (`equation` du
    tableau, sinon faite des espèces), puis « État du système | Avancement | n(A)… », lignes État initial (0), État en
    cours (x), État final (x_max) ; quantités initiales notées **nᵢ** (pas n₀), produits « +2x » ; une espèce en excès
    (H⁺, H₂O) a sa colonne avec « excès » (`mention`, ni remplie ni corrigée ; les clés des cases comptent les
    espèces suivies seulement). Réactif limitant, la phrase du prof : « Si A est le réactif limitant, alors d'après le
    tableau d'avancement, à l'état final : n_f(A) = 0 = nᵢ(A) − a x_max, donc x_max = … » (corrections, fiche et
    problèmes du chap. 3 en version 6, exos types, interro). L'onglet Déf garde le texte du polycopié. Dans Exos
    types (copie gardée en JSON `{"grille":…}`) et une question « tableau » par interro blanche d'un chapitre qui en a.
  - **Exemples bonus des corrigés** (2026-11-29, demandé) : notation `{+…+}` (pointillés cuivrés, classe `bonus`,
    légende « En pointillés : exemples bonus, qui ne viennent pas de ton cours ») pour les faits d'un corrigé absents du
    cahier de la prof (Varennes, 20 avril et 10 août 1792, fructidor, Code civil art. 213 et 1781, maximum, levée en
    masse, plébiscites, Concordat, Olympe de Gouges…). À mettre dans tout nouveau corrigé.
  - **Une fiche par poème étudié** (2026-11-26, demandé) : chapitre `francais-1re-rimbaud-douai` version 6, fiches
    « L'œuvre » puis une par poème (`contenu/rimbaud-poemes.ts`, `FICHES_POEMES`) : pour À la Musique, Vénus,
    Au Cabaret-Vert, l'analyse du texte du bac (essentiel, problématique, mouvements, remarques `cle` avec citation
    exacte) ; pour Bal des pendus, Tartufe, Nina, Ma Bohème, Sensation, Effarés, les pages du cahier (photos du 2026-11-26) ;
    vers 1 à 18 des Effarés (polycopié, version 1871) dans `EFFARES` de `dissertations.ts`, comptés comme vérifiés ; puis, pour tous, comment
    réutiliser le poème en dissertation (citations et arguments de `DISSERTATION_RIMBAUD`). Nouveau texte du bac ou
    poème étudié : l'ajouter à `FICHES_POEMES`. **Texte intégral** replié « Lire le poème » en haut de chaque fiche
    (`poeme` d'une section, `TextePoeme`, `PoemeReplie` dans `VueChapitre.tsx`) : textes du bac depuis le polycopié,
    autres poèmes copiés de Wikisource (`contenu/rimbaud-textes.ts` : Reliquaire 1891 quand il existe, sinon Vanier
    1895, source affichée). Wikisource : en-tête User-Agent obligatoire, URL encodée, `action=render`, titres sous
    « Poésies (Rimbaud)/éd. Vanier, 1895/… » ou « Reliquaire, poésies/… » ; l'API est vite limitée.
    Les 56 citations de la dissertation sont maintenant vérifiées mot pour mot (ponctuation mise à part).
    Le 2026-12-04 : « Bal des pendus » n'avait pas son texte (clé de `TEXTES_RIMBAUD` différente du titre de `COURS` :
    les deux doivent être identiques) ; « Les Reparties de Nina » remplacé par le texte du manuscrit Demeny (Hartmann,
    Mercure de France 1958, sur Wikisource : 29 strophes, avec « Dix-sept ans ! » et « Noire, rogue… » qui manquaient).
    **Ma Bohème, sa lecture** (2026-12-04) : « plus négatif » que « Sensation » = la fugue vécue est pauvre (« idéal » : le
    paletot est si rapiécé qu'il n'est plus qu'une idée) ; ne jamais écrire « fugue joyeuse » ni « la fugue devient fête »
    (retirés de la dissertation). Les 3 axes de la dissertation (milieu, pouvoirs, modèles) sont de Claude, pas du prof.
    **Fiches imprimables** (2026-12-04, en cours) : modèle « W3 » choisi (une page A4 par poème : bandeau « À sortir
    pour » en étiquettes, poème annoté et numéroté, remarques en marge, « Les idées du poème » en bas à droite ; poèmes
    longs en extraits ; chaque remarque = citation, procédé bref, puis « → effet et sens » ; en haut un seul encadré
    « quand le sortir » : « À sortir pour » en liste + « Les idées du poème » ; passages soulignés en plus du surlignage pour
    le noir et blanc ; taille du poème ajustée à chaque page ; **surlignage des citations : style « E », fond pêche plein `#f4dacd` et gras**, choisi le 2026-12-05 parmi 6, sans soulignement). Code du prototype : `gen.py` du dossier de travail, pas
    dans le dépôt. Toujours une seule page par texte (demandé) ; remarques
    « en plus du cours » (analyses de Claude sur des citations exactes) en pointillés, avec légende. En tête, une fiche « Rimbaud, Cahiers de Douai » de deux pages (essentiel, frise de la vie, « S'émanciper de quoi, pour créer quoi ? » : milieu, pouvoirs, modèles, deux citations chacun ; page 2 « Utiliser Rimbaud en dissertation » : parcours avec l'étymologie (plus de « Lire un poème », retiré le 2026-12-05), tableau poème × sujet, d'autres citations par poème, « Nuancer : une émancipation inachevée » ; pas de procédés-signatures ni de pièges, inutiles en dissertation (2026-12-05) ; `rimbaud.html` du dossier de travail), puis 10 fiches (9 poèmes, Au Cabaret-Vert compris, +
    « Femme noire », en extraits car protégé) : https://claude.ai/artifact/7vJVokFQusLeqP5fzejnos. Dans Luno : PDF de 12 pages
    (`public/documents/francais/fiches-imprimables-rimbaud.pdf`, `documents` du chapitre Rimbaud avec `imprimable: true` :
    carte « Fiches à imprimer » en haut de l'onglet Fiches, au-dessus du sommaire : la fiche Rimbaud seule et le PDF complet) ; **un PDF par fiche** dans
    `public/documents/francais/fiches/` (découpé avec `pdfseparate`) : `imprimable` d'une section de fiche (lien « Fiche à imprimer · une page A4 »
    sous « Lire le poème ») et d'un `TexteBac` (lien sous la problématique). **« Citations pour la dissertation »** (2026-12-06, en cours, il corrige au fur et à mesure ; « Une vache fientera » = moquerie de la poésie romantique, pas des bourgeois) : 2 pages A4, ses citations cochées sur les fiches, classées par axe (milieu, pouvoirs, modèles, émancipation créatrice), chacune poème + citation exacte + procédé bref + « → sens », « peut-être » en pointillés ; ses notes manuscrites intégrées (Vénus de dos = contre-blason ; serveuse « mère ou fille facile » ; Tartufe = Napoléon III et ses « orgies » ; liberté = écriture) ; `citations/mes-citations.html` du dossier de travail, https://claude.ai/artifact/7yexxXssdhzc8MHP12kETH, pas encore dans Luno. Hugo : « Je nommai le cochon par son nom » (passé simple, vérifié sur Wikisource). **Un document rédigé par Claude n'est jamais rangé sous « Documents
    du prof »** (2026-12-05) : `imprimable: true`, montré là où l'élève révise, fait avec `page.pdf`
    de Playwright (`cv/pdf.js` du dossier de travail : chaque `.a4` sur une page A4, styles du body remis dans le head).
  - **Œuvre intégrale à explorer : Pot-Bouille** (2026-11-22, demandé pour l'éval de lecture en
    QCM du mer. 25/11 : « comprendre l'immeuble, qui est à chaque étage, leurs relations ») : dans
    Bac › Le roman, carte « Explorer l'œuvre » (`oeuvre.explorer` de `PROGRAMME_BAC`) →
    `?o=bac&t=pot-bouille&v=immeuble|familles|personnages|chapitres|quiz&p=<perso>`
    (`components/travail/Oeuvre.tsx`, types et quiz dans `lib/oeuvre.ts`, données dans
    `contenu/pot-bouille.ts`, liste `contenu/oeuvres.ts`). Immeuble en coupe (rue / cour, tapis rouge
    jusqu'au 3e, curseur « Au chapitre N » : les habitants changent), arbres horizontaux des familles
    + liaisons + service, fiches (Fenetre, le geste retour la ferme), résumés par chapitre, quiz
    « Qui est-ce ? » généré des données (qui / où / lien / citation ; intrus de même sexe, même
    article, jamais un libellé qui en contient un autre). Chapitre publié `francais-1re-pot-bouille`
    (`contenu/francais-pot-bouille.ts`, cartes et QCM tirés des mêmes données) et date au calendrier.
    **Livre fini** (2026-11-24) : les 18 chapitres sont dans les données (`luJusqua: 18`, faits, adresses,
    liens et résumés de XVII-XVIII : mort de M. Josserand, Auguste reprend Berthe, suicide raté de
    Duveyrier, Adèle accouche seule, Octave épouse Mme Hédouin ; chapitre publié en `version` 3).
    « Préparer une éval » ajoute pour une œuvre à explorer (`OEUVRE_DU_CHAPITRE` dans
    `lib/preparation.ts`, d'après `oeuvre.explorer` + `chapitrePublie`) quatre étapes vers l'onglet Bac
    (immeuble, familles, chapitres, quiz « Qui est-ce ? » chaque jour) et son conseil de priorité. Après le chap. VIII, Auguste et Berthe logent au 2e sur la cour.
    Le 2026-11-22 (demandé) : sur téléphone, toucher un appartement ouvre une **bulle sous son étage**
    (pointe vers la case, le retoucher la ferme) au lieu d'envoyer en bas ; arbres complétés (plusieurs
    arbres par famille, `arbres`, pointillés pour neveu/cousine : mère Vabre, Louhette, Domergue, Mouret,
    tantes et oncle Josserand, Gasparine). Façade **A1 choisie** (https://claude.ai/artifact/47YmhKqBGRGPpkshmyddLV) : façade dessinée (toit mansardé,
    lucarnes, balcon, store et enseigne, porte cochère) + de la maison de poupée le papier peint de la
    famille et un objet (`objet`, `persiennes` d'un `Logement`) vus par les fenêtres, escalier en zigzag ;
    un peu aplatie (demandé). Dans la bulle, toucher un habitant déplie son portrait (`MiniFiche` :
    traits, liens, dernier fait, « Toute sa fiche »), « une bulle dans la bulle ».
    **Textes du bac et fiches imprimables** (2026-12-31, d'après les 2 analyses écrites du prof, 2 × 8 pages) :
    `contenu/bac-pot-bouille.ts` (« M. Josserand et M. Vabre », « La discussion sur l'adultère », chap. V, texte entier car
    domaine public) ; parcours « Dévoiler les rouages de la société » (Eduscol). PDF au modèle W3 (4 pages : œuvre recto-verso,
    puis une page par texte, avec la problématique en plus car ce sont des textes d'oral) faits par
    `node scripts/fiches-imprimables/pot-bouille.mjs`, qui dit si une page déborde : code dans le dépôt cette fois, à réutiliser pour
    les prochains textes. Coquille du prof : l'Église complice de l'Empire, c'est La Conquête de Plassans, pas La Faute
    de l'abbé Mouret. **Une fiche par texte du bac dans le chapitre** (demandé : « comme pour les 4 poèmes »,
    version 7, 6 fiches donc sommaire en grille) : `ficheTexte()` de `rimbaud-poemes.ts` + `REUTILISER` et `EN_DISSERTATION` de
    `francais-pot-bouille.ts` ; prochain texte : l'ajouter à `TEXTES`. Pas encore : sujets de dissertation sur Pot-Bouille (`contenu/dissertations.ts`), 3e texte, texte du parcours.
  - **Vérification de l'onglet Bac et du français** (2026-12-31, un agent « professeur agrégé », un tour demandé : 7,1/10,
    corrections pas renotées) : huit faits de Pot-Bouille étaient rangés chez Octave (il « mourait » au chap. XVII) : les `faits`
    d'un personnage vont par `ch` croissant, à contrôler après tout ajout ; attention, un id comme `josserand` existe
    aussi dans les familles. « Je récite » suit le choix L'essentiel / Tout du texte annoté et commence par l'introduction, finit par
    la conclusion. Cinq cartes par texte de l'oral (`contenu/cartes-textes-bac.ts`, `partie` = titre de la fiche ; en ajouter pour chaque
    nouveau texte) ; « Femme noire » a sa fiche dans le chapitre Rimbaud (groupe « Texte du parcours »). « Citations et procédés à
    placer » garde aussi les remarques `cle`. Titre exact : « Bal des pendus », sans article (les PDF de Rimbaud écrivent encore « Le »,
    leur générateur n'est pas dans le dépôt). Passages surlignés = `<span role="button">` pour se couper en fin de vers.
    Texte affiché sans `formule()` : passer par `insecables()`. « Femme noire » : seulement les mots commentés, le reste en […].
    **Texte complet d'une œuvre protégée** (demandé le 2026-12-31 : « il faut que je l'aie ») : `PoemePrive.tsx`, en haut du
    texte annoté si `extraits` : l'élève colle le poème ou joint sa photo, rangé dans sa note `bac-<texte>` (données privées,
    synchronisées). Ne jamais le mettre dans `contenu/`, même masqué : le dépôt et le site sont publics.
    `lib/poeme-prive.ts` remet en forme le texte collé (versets, strophes, d'après `miseEnForme` du `TexteBac`) et y pose toutes
    les remarques (« comme avant »), aussi dans Je récite. Recherche par lettres seules (œ = oe), puis à un cinquième des lettres près
    (autre édition, faute) : les écarts avec la version du prof sont listés ; un passage introuvable va en fin de partie, après […].
    **Fiches d'oral de 10 minutes** (2027-01-01, demandé ; interrogation orale notée sur un des 6 textes en janvier, pas la
    1re semaine) : `fiches/<texte>.pdf` des 6 textes de l'oral font maintenant 3 ou 4 pages, faites par
    `node scripts/fiches-imprimables/textes-du-bac.mjs` (explication dans `oral.mjs`, style `style-long.css`). Consigne du prof,
    valable pour toute fiche d'oral : **relier les arguments, « surtout pas juxtaposer des remarques »**, hiérarchiser
    visuellement, redire avec ses mots, 10 minutes. Forme : fil de l'explication et texte en page 1 ; puis par idée un titre,
    l'essentiel, l'approfondissement en retrait, une phrase de liaison ↳ ; transitions, conclusion. **Jamais de partie « À toi » ni de lignes à remplir** (2027-01-01 : il ne
    révise pas sur la feuille et ne les imprimera peut-être pas) : une fiche se lit aussi à l'écran.
    **Fiches à l'impersonnel** (même jour) : « sur la copie », jamais « sur ta copie » ; ni tutoiement, ni « nous ». Le script vérifie
    chaque citation dans le texte et la durée (120 mots/min). Les PDF réunis (Rimbaud, Pot-Bouille) gardent les versions d'une page.
    Dans Luno : bouton « Fiche d'oral · 10 minutes » en haut de chaque texte du Bac (`components/travail/LienFiche.tsx`).
    **Fiche Senghor avec le poème complet** (2027-01-01, demandé) : `lib/fiche-privee.ts` (pdf-lib) écrit le poème collé par l'élève
    (note `bac-<texte>`) dans un gabarit au cadre vide (`gabarit` du `TexteBac`, `public/documents/francais/gabarits/`, produit par
    `textes-du-bac.mjs`), surlignage et numéros compris, sur son appareil : rien n'est publié. Polices : `polices-gabarit.py`.
    Écarté : onglet Déf pour Pot-Bouille (le prof n'a pas donné de définitions) ; « césure déplacée » (mots du prof).
  - **Histoire-Géo H1, Révolution et Empire** (2026-11-26, 17 photos du cahier) :
    `contenu/histoire-revolution-empire.ts` : chapitre `hg-1re-revolution-empire` (11 déf., 24 dates,
    frise des régimes et zoom 1789 dessinés en `Schema` d'après la frise de la prof, pyramide de la société
    d'ordres, 4 fiches, 32 cartes), 5 **questions problématisées** en `problemes` (analyse, intro rédigée,
    plan détaillé « partie / sous-partie / argument + exemple daté + idée », transitions ; pas de
    conclusion) et la leçon méthode « La question problématisée » (fiche de la prof en PDF). DST du jeu.
    3/12 (1 h 30) : intro + plan détaillé rédigé, jusqu'au Code civil en France (conquêtes et Europe
    « pas au DST »). **La Terreur est fondue dans le H1** (2026-11-26, version 2 : déf., dates, 18 cartes, 3 sections
    de fiche « II.A · … », 19 exercices repris de `histoire-terreur.ts`, qui n'est plus publié seul ; `PUBLIES_FUSIONNES`
    dans `bibliotheque.ts` fait passer progression des cartes et DST à l'ancien chapitre vers le nouveau). La prof veut « sacré par le pape » (exact : Pie VII l'oint).
    `calendrier: true` sur un `EvenementPublie` : complète le DST « cal-… » du calendrier du lycée de
    même date et matière (chapitres, note, titre s'il vaut « DST ») au lieu d'en créer un autre.
  - **Physique-Chimie chap. 3, tableau d'avancement** (2026-11-26, 4 photos du polycopié S.C. Assas) :
    `contenu/physique-avancement.ts`, chapitre `pc-1re-chap3-avancement` (9 déf., tableau d'avancement et
    hypothèses du réactif limitant dessinés en `Schema`, 15 cartes, fiche, 17 exercices, 2 problèmes, 2 calculs)
    et 2 exos types (méthane, cuivre-argent). Rattaché à l'éval du ven. 4/12 (`pc-eval-avancement-2026-12-04`,
    version 2). Éval d'exos chap. 3 + 4 le lun. 14/12 (« un exo qui travaille les deux ») : exo type `fer-permanganate-bilan`
    du chap. 4 (demi-équations, équation, n = C × V, tableau, limitant MnO₄⁻, bilan, couleur, volume stœchiométrique).
    `notesPrecedentes` d'un `EvenementPublie` : remplace l'ancienne note publiée si l'élève ne l'a
    pas modifiée.
  - **Préparer une éval** (2026-11-13, demandé : choisir une éval, dire si c'est une
    éval de cours ou avec exercices, recevoir un programme) : page `/preparer`
    (`app/preparer/page.tsx`, pas dans la barre d'onglets, qui est pleine ; accès par
    la carte « Prochain DST » de l'accueil, « Autre éval », et chaque DST du
    calendrier). Sans `?d=` : liste des évals à venir. Avec `?d=<dst>` : 1. chapitres
    au programme (cases, enregistrées dans `chapitreIds`), 2. « Éval de cours » ou
    « Éval avec exercices », 3. programme réparti d'aujourd'hui à la veille (cinq
    jours au plus), étapes à cocher qui ouvrent les écrans existants. Logique sans
    IA dans `lib/preparation.ts` (depuis le 2026-11-15 : révisions de tête `recurrente`
    posées chaque jour, ids `apprendre@<date>` ; fiche à « fermer et redire de tête » ;
    dissertation ou étude critique hors sciences ; conseil de priorité au-delà de 3 h) :
    `etapes()` (fiche, définitions, dates, flashcards ;
    pour « exos » série, calculs, problèmes ; la veille mes erreurs et interro
    blanche) et `repartir()`. Choix et étapes cochées dans `preparation` du DST
    (`majDst`, synchronisé, fusion par union). Depuis le 2026-11-29 (évaluation exigeante, tour 1) : une
    seule file « cours » (« Apprendre le cours (N notions) », définitions comprises ; les cartes du quiz ne sont
    plus revues à part) ; hors sciences avec sujets à rédiger : sujet rédigé + plan express 20 min, et la veille
    « Un sujet complet en conditions réelles » (durée du DST) au lieu de l'interro de cours ; charge équilibrée
    sans changer l'ordre ; `autresEvals()` : les autres évals préparées et les jours d'éval comptent dans la charge
    (« Avec tes autres évals : environ … »).
    **Planning de la semaine** (2026-11-29, demandé après le tour 3 de l'évaluation exigeante) : `planifierSemaine()`
    place les étapes de toutes les évals préparées ensemble (fenêtre de 5 jours chacune, révisions de tête chaque
    jour, une seule interro blanche pour deux évals de la même matière le même jour, lien `dst=a,b`, répétition
    générale avant un jour d'éval, reste posé dans l'ordre sous le **temps visé par jour** `reglages.plafondJour`,
    90 min par défaut, réglable 1 h à 3 h, un jour d'éval à moitié ; surplus étalé sur le jour le moins chargé) ;
    vue « Ta semaine » en tête de `/preparer` (minutes par jour et par matière, barre cuivre, rouge au-delà).
    **Temps choisi par éval** (2026-11-29, demandé : « combien de temps je veux passer pour réviser une éval ») :
    `preparation.budget` (1 h à 8 h en tout, ou sans limite) ; `ajusterAuBudget()` garde les étapes par rendement
    (`priorite()` : sujet complet, rédaction, exos types, interro, Apprendre d'abord ; fiches et cartes en dernier),
    une révision de tête au plus 35 % du temps et raccourcie plutôt que retirée ; le reste en « Si tu as plus de temps »
    (repliable, non planifié). **« Auto » par défaut** (budget absent ; `budget: 0` = sans limite) : `budgetAuto()` = la
    part de l'éval dans le temps visé par jour, partagé avec les évals préparées les mêmes jours ; la répétition
    générale reste la veille même si c'est un jour d'éval ; « Ta semaine » nomme chaque éval et déplie le détail d'un
    jour ; les fiches d'un découpage peuvent porter `pour` (publieIds) : la fiche « Dilutions » ne sort plus pour Newton.
    **Apprendre le cours par jour** (2026-11-30, capture : « Apprendre le cours (51 notions) · 10 min ») : `partDuJour()`
    nomme la part du jour (« Apprendre 7 notions (sur 51) », « … de plus », puis « Revoir de tête… », 1,5 min par notion,
    `notions` de l'étape) et dit, le premier jour, combien on en verra si le temps ne suffit pas ; Apprendre peut prendre
    jusqu'à la moitié du temps choisi (35 % pour les autres révisions de tête).
    **Le cours en flashcards** (2026-11-30, demandé : « pas besoin d'écrire, c'est moins galère ») : choix « Pour
    apprendre le cours : Écrire de tête | Flashcards » dans `/preparer` (`reglages.methodeCours`, synchronisé) ; en
    flashcards, l'étape `apprendre` devient « Réviser 17 flashcards (sur 51) » (`enCartes`, 1 min par carte,
    `MIN_PAR_CARTE`), lien `/travail?r=<dst>&n=17` (séance limitée au nombre du jour, cartes commencées d'abord),
    toutes les cartes dans une seule file (plus d'étape « autres cartes »), la jauge des 3 jours dit quand c'est su.
    **Durées et version courte des exercices** (2026-11-30, demandé) : durées des fiches, définitions et dates
    calculées d'après leur taille (`MIN_PAR_POINT`, `MIN_PAR_DEF`, `MIN_PAR_DATE`, `pointsStandard()`) ; une étape
    d'exercice a une version `court` (« Chercher un exo type 20 min, puis la correction », sujet en temps réduit,
    plan d'un sujet en 20 min…), gardée par `ajusterAuBudget()` quand l'entière ne tient pas dans le temps choisi ;
    consigne `CHERCHER_PUIS_CORRIGER` (pas de correction pendant la recherche, 5 min bloqué = correction de cette
    question seulement, puis relire toute la correction en s'expliquant chaque étape : exemples corrigés + auto-
    explication, van Gog 2011, Renkl). « Apprendre le cours » passe en premier dans le budget (priorité 0).
    Rédiger (tour 4) : une étape doit contenir des mots du cours du chapitre (`vocabulaireDe()` : 3 par partie, 2 en
    intro ou conclusion) ; un sujet bouclé en moins d'un dixième de sa durée n'est pas « Fait » ; résultats synchronisés
    (`redige` des données, le meilleur gagne à la fusion) ; plan express et sujet blanc ouvrent un sujet pas encore fait
    avec leur chrono (`&sujet=suivant&chrono=20`). Dates `bonus: true` (pointillés, « bonus, pas dans ton cours »).
    Sauvegarde allégée (`alleger()` à l'export, `regonfler()` à la restauration : 117 Ko au lieu de 1,2 Mo).
    Une matière du calendrier du lycée dont l'élève a des chapitres y est ajoutée une fois (`publies["cal-auto:…"]`) ;
    réimporter le calendrier garde le programme de révision des DST.
  - **Lecteur de PDF intégré** (2026-11-14, `components/LecteurPdf.tsx`, pdf.js
    `pdfjs-dist` 5.4, version « legacy » ; le worker est copié dans `public/` par
    `next.config.ts` à chaque build, non versionné). Dans l'app installée sur
    l'iPhone, un lien vers un PDF du site (dans le `scope` du manifeste) s'ouvrait
    dans la fenêtre de l'app, sans bouton retour : impossible d'en sortir. Tout lien
    de PDF passe par `<LienPdf href titre>` ou `ouvrirPdf(url, titre)` : lecteur
    plein écran, bouton Fermer, zoom 100–300 %, le geste retour le ferme
    (`history.pushState`), « Enregistrer ou partager » dans l'app installée. Ne
    jamais remettre un lien `target="_blank"` vers un fichier de `public/` (les
    images de cours se zooment avec deux doigts dans leur fenêtre).
  - **Plusieurs fiches par chapitre** (2026-11-24, maquette C3 choisie,
    https://claude.ai/artifact/3YhiHgg7PPd87L56bdetRP) : `decoupage` d'une `Fiche` (`{ titre, sujet,
    sections: rangs }[]`, les sections restent toutes dans `sections` pour la recherche). Onglet
    « Fiches » au pluriel, `RegleFiches` dans `VueChapitre.tsx` (titres en ligne **sans emoji**, trait
    qui glisse en `transform`), phrase « de quoi elle parle », fiche gardée dans l'adresse (`&f=`),
    une fiche d'une seule section n'en répète pas le titre. **Curseur de taille : seulement les tailles
    qui ajoutent des points** (2026-11-24 : « Détaillée » = « Complète » → 4 crans), la plus grande
    s'appelle « Complète », pas de curseur s'il n'y a qu'une taille. « Préparer une
    éval » : une étape par fiche. **Découper seulement quand c'est nécessaire** (demandé) : chapitre
    lourd aux sujets bien distincts. **Six fiches ou plus : sommaire en grille** à l'ouverture (maquette A choisie le
    2026-11-27, https://claude.ai/artifact/7ewQ1w6msENce7yWyxbH7N ; `SommaireFiches`, cartes groupées par `groupe` avec
    `resume`), puis la fiche avec « ‹ Toutes les fiches », « N sur M » et des boutons précédente / suivante ; ouvrir une
    fiche fait un `push` (le geste retour ramène au sommaire). Faits : Pot-Bouille (immeuble, familles, intrigue), méthode de
    rédaction de physique (générale, lois de Newton, dilutions), dérivation (nombre dérivé, fonction
    dérivée).
  - **Trier en lisant (lecture active)** (2026-12-12, demandé, maquette B choisie : https://claude.ai/artifact/9vAhCQxFFvP1NsxRkrXt5k) :
    carte « Trier en lisant le cours » dans l'onglet Flashcards → `?o=flashcards&v=lire&f=<passage>`
    (`components/travail/LectureActive.tsx`, `lib/lecture.ts`). La fiche section par section, chaque carte surlignée à
    la phrase qui partage le plus de mots rares (au moins 2 mots communs, ou le terme d'une carte de vocabulaire ; du
    premier au dernier mot commun, bout de phrase court pris avec) ; surlignages qui se chevauchent fusionnés ; sinon
    « Cartes sans passage précis ». Toucher un surlignage : bulle sous le paragraphe, Secondaire / Normale / Essentielle
    (`importance`) ou Retirer (`suspendue`, « La remettre ») ; définition mot pour mot du cours : confirmation. Style :
    fond cuivré et gras = essentielle, fond = normale, pointillés = secondaire, barré = retirée, point rouge = pas
    triée. Il veut surtout HG / HGGSP ; la question avant chaque passage (maquette C) n'est pas faite.
  - **Flashcards par fiche** (2026-11-30, demandé : « travailler la frise et une nouvelle France séparément ») : dans
    l'onglet Flashcards d'un chapitre découpé, « Réviser seulement : » avec une pastille par fiche (plusieurs cochées
    possibles, choix gardé dans `luno-parties-<chapitre>`). `lib/parties.ts` : chaque carte va à la fiche dont elle
    partage le plus de mots rares (et à une autre presque aussi proche) ; `partie` d'une carte l'impose, `cartes`
    (rectos) d'une entrée de `decoupage` en ajoute. « Mots-clés à retenir » sous chaque fiche = ceux de cette fiche
    (`aRetenirDe()` : un mot-clé va à la fiche qui le cite le plus ; `aRetenir` d'une entrée de `decoupage` l'impose).
  - `components/Curseur.tsx` (2026-11-11, « sliders plus fluides ») : tous les
    curseurs passent par lui. Le bouton suit le doigt en continu (`step`
    0,001), la valeur entière change à mi-cran, et au lâcher il glisse jusqu'au
    cran ; le clavier avance d'un cran. Les points de fiche ne sont plus
    montés et démontés : ils se replient en CSS (classe `repli`, grille
    `0fr ↔ 1fr`), sans `layout` de motion, qui saccadait.
  - **Fluidité sur téléphone** (2026-11-11) : n'animer que `opacity` et
    `transform`. Avec motion, écrire `transform: "translate3d(…)"` plutôt que
    `x` / `y` / `scale` (animés image par image sur le fil principal), et ne
    pas mettre `layout` sur les listes (gardé seulement pour l'exercice
    « ordre »). Les pastilles d'onglets passent par `usePastille()`
    (`lib/pastille.ts`) : mesure FLIP puis `element.animate`, l'onglet actif
    porte `data-actif`. **Glisser le doigt sur les onglets** (2026-12-02, demandé, « ambiance Apple ») :
    `components/GlisserOnglets.tsx`, monté dans `AppShell`, pour toute rangée `role="tablist"` et tout `data-glisse`
    (barres du haut et du bas, choix Frise / Remettre dans l'ordre…, Afficher de Déf, Durée, Mode, Corrigé) : la
    pastille suit le doigt (taille de l'onglet survolé, ×1,06), l'onglet ne change qu'au lâcher (clic simulé, puis
    FLIP depuis `data-depuis`) ; une rangée qui défile (`data-defile`) demande un appui long de 280 ms ; geste
    vertical = défilement de la page (`touch-action: pan-y`). Jamais sur les réponses d'un QCM ni sur une note.
    Pas de `backdrop-filter` plein écran (fenêtres) ; la
    barre du bas garde un flou léger (`backdrop-blur-md`).
  - **S'exercer, quatre modes, plus « Apprendre » depuis le 2026-11-14** (2026-11-12, choisis parmi 4 maquettes : A, C,
    D) : « Série » (exercices rapides), « Problèmes » (A : situation réelle
    rédigée étape par étape, l'élève compare à `attendu` et coche le barème
    `criteres`, `components/exercices/Probleme.tsx`), « Calculs » (C : valeurs
    tirées à chaque version, vérifie valeur, unité et chiffres significatifs,
    `Calcul.tsx`, `lib/calcul.ts`), « Interro blanche » (D : questions de cours
    tirées de l'onglet Déf + calculs, chrono 30 min / 1 h ou sans, correction
    seulement à la remise, auto-notation des questions de cours, note sur 20,
    erreurs envoyées dans « Mes erreurs », `Interro.tsx` ; 14 questions par défaut pour 1 h,
    mots clés retrouvés affichés et confirmation pour « Juste » sous la moitié ; chaque erreur
    envoyée a une règle « Terme : ne pas oublier « … » » avec les mots les plus distinctifs oubliés). Types `Probleme` et
    `Calcul` dans `lib/types.ts`, champs `problemes` et `calculs` d'un
    chapitre ; contenu de physique dans `contenu/physique-entrainement.ts`
    (3 problèmes, 6 calculs ; rien du DM). Dans un `Calcul`, `{nom}` = valeur
    tirée, `{resultat}` = résultat ; `formule` en syntaxe simple (`m * v / dt`,
    conversions écrites en nombres dans la formule) ; éviter les bornes qui
    changent le nombre de c.s (« 0,8 », « 100 »).
  - **Journal du quiz et « Signaler »** (2026-11-14, demandé : « récupère mes actions et
    réponses pour améliorer les quiz ») : chaque réponse du mode Apprendre va dans
    `journal` des données (`EntreeQuiz` : chapitre, recto, palier, forme qcm / inverse /
    trou / tete, réponse, attendu, juste, `signal`, `remarque` ; 400 dernières,
    synchronisé, fusion par id). Bouton « Signaler » après chaque réponse (Pas claire,
    Inutile, Trop facile, Corrigé faux, Autre + un mot). Lecture :
    `node scripts/demandes.mjs journal [AAAA-MM-JJ]` (table `donnees`, clé injectée par
    le proxy). La tâche planifiée ne peut pas pousser sur le dépôt (clone public sans
    droits) : les corrections de contenu publié se font dans une conversation.
  - **Mode « Apprendre » de S'exercer** (2026-11-14, idée tirée des concurrents, testée
    sur l'éval de cours de physique du 16/11) : premier onglet de S'exercer
    (`components/exercices/Apprendre.tsx`, `lib/apprendre.ts`, `?mode=apprendre&dst=`),
    aussi étape « Apprendre les N notions » de Préparer une éval. Chaque flashcard monte
    par paliers : 1 Reconnaître (QCM, verso + 3 versos voisins), 2 Compléter (de 1 à 4 mots
    cachés selon la longueur de la réponse, un pour 4 mots clés, demandé le 2026-11-15 :
    « un peu simple » ; mots du vocabulaire du chapitre, ni verbe conjugué ni mot de
    liaison ni doublon ; un champ par trou, Entrée passe au suivant, palier réussi si
    tous sont justes ; `trousPour()`, `decouperTrous()`), 3 De tête (réponse
    comparée aux mots clés du verso, vert/rouge, puis l'élève valide ; les formules et
    équations du verso comptent aussi, `formulesDe()` : « Δv⃗ = 0⃗ » tapé tel quel, une
    fraction écrite a/b, des indices tapés vxi ou des états (aq) omis sont reconnus ;
    formule juste = « Formule juste », les mots manquants deviennent un complément ;
    juste à une majuscule près = juste, avec « attention aux majuscules (Δt n'est pas ΔT) »). Notion courte
    (≤ 4 mots clés) : pas de palier 2. Palier gardé dans `apprendre` de la carte (0–3,
    synchronisé, la fusion garde le plus haut) ; le palier 3 alimente aussi la répétition
    espacée (`noterFlashcard`). Manches de 7 (notions commencées d'abord), une notion ratée
    revient 3 questions plus loin une fois, bilan de fin de manche.
    Depuis le 2026-11-15 (élève testeur) : « Maîtrisée » seulement après une réussite de tête
    un **autre jour** (`apprendreJour`), une notion ratée puis rattrapée dans la manche ne
    monte pas ; les cartes-questions sautent le QCM sauf si elles ont des `leurres` écrits à
    la main ; intrus de QCM de même forme (formule, consigne, phrase) et, pour le
    vocabulaire, notions voisines (« terrestre », « héliocentrique ») ; correction De tête
    sans les exemples, avec synonymes (`SYNONYMES` de `lib/apprendre.ts`), flèches de vecteur
    et parenthésage exigés ; « C'était juste » demande une confirmation sous la moitié des
    mots clés (**confirmation retirée le 2026-11-30**, demandé : « je suis déjà honnête avec moi-même » ; à la place,
    « Idée oubliée : « … » », le morceau du cours où l'essentiel manque, `ideesOubliees()`) ; « J'avais juste » (texte à trous) refusé si le mot écrit est un autre terme
    du cours ou déjà dans la phrase. Le 2026-11-29 : jamais caché une préposition, un adverbe, un mot banal
    (`JAMAIS_TROU`), un verbe conjugué hors vocabulaire des rectos, ni un mot écrit deux fois dans la réponse ;
    les termes des rectos d'abord ; deux notions complétées plus tôt dans la journée reviennent « De tête » dès le
    premier jour (sans compter comme maîtrise) ; correction De tête par racine (« votent » = « vote »).
    Le 2026-11-30 (demandé) : bouton « Mots pas pertinents » au palier Compléter (`pasPertinents()` : mots rangés
    dans `trousExclus` de la carte, synchronisés en union, `trousPour()` les écarte, la question est reposée avec
    d'autres mots ou passe à « De tête », rien ne compte comme raté, signal « inutile » dans le journal) ; une
    question de date (« Quand… ? », `demandeUneDate()`) est juste si la réponse contient la bonne date (`datesDe()`,
    « 28 juillet 1794 » ou « 28/07/1794 », `dateJuste` de `comparer()`), le cours complet reste affiché.
    « Mots pas pertinents » montre les mots cachés en pastilles : l'élève touche ceux qui ne vont pas, puis « Ne
    plus les cacher » (seulement ceux-là). Liste commune `contenu/trous-exclus.ts` ; première règle : jamais un mot
    entre parenthèses.
    **À voir plus tard (dit par lui)** : certaines définitions devraient rester au texte à trous au lieu d'être
    récitées en entier.
  - **Saisie de formules au téléphone** (`components/SaisieFormule.tsx`,
    `lib/saisie.ts`) : raccourcis tapés (`del` → Δ, `sig` → Σ, `*` → ·, `^2` →
    ², `^-1` → ⁻¹, `=>` → ⇒, `->` → →, `<=` → ≤, `!=` → ≠, `~=` → ≈, `sqrt` → √,
    `pi` → π, `rho` → ρ, `prime` après une lettre → ', apostrophe ’ de l'iPhone →
    ' ; vu le 2026-11-15 : « jpp écrire prime » ; indices : `M_i-1` → Mᵢ₋₁ (touche
    xᵢ, conversion à la frappe suivante) et « Mi-1 », « ti+1 » reconnus sans tiret bas), barre de touches (Δ, Σ, flèche de
    vecteur, prime ′, fraction, ², ⁻¹, ·, ×10^, √, ⇒ ; la flèche couvre tout ce qui
    précède le curseur, ou la sélection : sélectionner « MM' » puis v⃗) et aperçu dessiné : `a/b` ou `(a+b)/(2c)` s'affiche
    en vraie fraction (`versNotation`), les unités comme m/s restent en ligne.
    Seulement dans les matières scientifiques (`estScientifique()` dans
    `lib/saisie.ts`, demandé le 2026-11-12) : ailleurs, texte simple. « del » et
    « sig » ne sont remplacés qu'après la lettre suivante, si elle ne continue
    pas un mot (« au-delà », « signe » restent intacts).
  - **Dictée vocale** (2026-11-12) : `components/Dictee.tsx` (`ZoneDictee`,
    zone de texte avec un bouton micro ; reconnaissance vocale du navigateur,
    `fr-FR`, gratuite, sans clé). Dans le cours d'un chapitre, « Ce qui te
    bloque » (Apprendre), les notes de « Mes erreurs » et le champ « Tes
    consignes pour Claude » de la fenêtre d'envoi, ajouté à la demande en
    « Mes consignes : … » (la tâche planifiée les suit pour la forme du
    contenu). Sans reconnaissance (Firefox, certaines apps de l'écran
    d'accueil), message : utiliser le micro du clavier. Pas encore essayé sur
    son vrai iPhone.
  - **Lettres françaises sur ordinateur** (2026-11-12, clavier QWERTY) :
    `components/Accents.tsx`, monté dans `AppShell`. Barre en bas de l'écran
    dès qu'un champ de texte a le focus, seulement avec une souris
    (`hover: hover` et `pointer: fine`) : é è ê ë à â ç ù û ü î ï ô œ æ « » ’ …,
    touche Maj (ou Shift tenu). Insertion par `execCommand("insertText")`, qui
    garde Ctrl+Z et passe par le `onChange` de React ; les touches ne prennent
    jamais le focus (marche aussi dans les fenêtres).
  - **Bilan d'interro blanche par Claude** (2026-11-12) : bouton « Demander un
    bilan à Claude » sur la copie corrigée (`Interro.tsx`), texte complet
    (questions, réponses, texte du cours, notes). La table n'accepte que trois
    types : le bilan passe par le type `erreurs` avec `meta.bilan: true` et
    `meta.matieres` (pas de SQL à lancer). Réponse `{ bilan: { resume,
    pointsForts, aRetravailler, conseils }, erreurs: [{ …, matiere }] }`,
    vérifiée par `verifierBilan()` dans `scripts/demandes.mjs` ; les erreurs
    vont dans « Mes erreurs » de leur matière, le bilan s'affiche sous « Tes
    bilans » dans l'onglet Interro blanche.
  - **Encadrer, souligner, surligner** (2026-11-12, idées 1 et 3 choisies sur
    maquettes) : notation `[[encadré]]`, `__souligné__` (exactement deux « _ »,
    pour ne pas toucher aux trous « ___ »), `==essentiel==` (gras simple depuis le 2026-11-13), dessinée par
    `formule()` partout (classes `encadre`, `souligne`, `surligne`), retirée
    par `sansMiseEnForme()`. Dans `SaisieFormule`, une sélection fait
    apparaître une bulle « Encadrer / Souligner / Surligner » sous le champ
    (au-dessus, le menu de l'iPhone la cacherait ; la sélection est suivie par
    `selectionchange`), touche ▢ dans la barre. Problèmes : `encadrer: true`
    sur une étape = le prof attend un résultat encadré ; Luno le vérifie
    (`aEncadre()`) et le dit, **sans jamais compter dans la note** (demandé :
    c'est un réflexe à prendre). Ne pas mettre « encadré » dans `criteres`.
    Dans `attendu`, écrire le résultat entre `[[ ]]`.
  - **Brouillon** (2026-11-12, idées B et C) : `components/Brouillon.tsx`,
    `<AvecBrouillon cle cs versAN>` autour des quatre lecteurs de S'exercer.
    Onglets Dessin (toile à petits carreaux : stylo sensible à la pression du
    stylet, surligneur, flèche droite, gomme, 4 couleurs du thème, annuler,
    tout effacer), Notes, Calculatrice (`evaluer()` de `lib/calcul.ts`, Ans,
    historique, arrondi au nombre de c.s choisi, « Mettre … dans l'A.N. »
    pour les calculs). Téléphone : feuille qui glisse du bas, en portail sur
    `body` (sinon la barre du bas passe devant), ouverte par un bouton
    « Brouillon » en ligne au-dessus de l'exercice (un bouton flottant cachait
    « Suivante », 2026-11-15). Ordinateur (≥ 1024 px) : panneau collant à droite de la question.
    Un brouillon par question, en mémoire seulement, jamais noté ; une nouvelle
    séance repart d'une feuille blanche.
    **Touches des données** (2026-12-13, demandé) : la calculette montre une touche par donnée de l'énoncé
    (`donneesDe()` de `lib/donnees.ts` : « C = 2,00 × 10⁻² mol·L⁻¹ », ou une valeur sans nom avec une vraie unité,
    « 1,5 t ») ; elle écrit la valeur **telle quelle, sans conversion** (c'est à l'élève de faire ×10⁻³), entre
    parenthèses si elle a une puissance de 10. Branché sur Calculs, Rédiger, Interro blanche et Série (pas les Exos types,
    qui n'ont pas de brouillon).
    Les touches de la calculatrice écrivent au curseur (vu sur son iPhone le
    2026-11-12 : elles écrivaient toujours à la fin ; le 2026-12-12, ⌫ effaçait encore à la fin : la position est
    maintenant lue dans le champ au moment de la touche, et suivie par `selectionchange` et au blur) ; en-tête en icônes seules
    sous 420 px. Dessin au doigt sur iPhone : `touchstart`/`touchmove` refusés
    sur la toile, et tout glissement dans la feuille (`data-brouillon`, sauf
    `data-defile`) refusé au niveau du document. Ne pas figer la page tout en
    haut : dans un navigateur intégré à une appli (✕ en haut, boussole en bas),
    tirer vers le bas depuis le haut ferme le navigateur (vu le 2026-11-12) ;
    on garde la page à 1 px du haut (marge basse de 100dvh pendant l'ouverture). Touche fraction a⁄b (insère « ()÷() », curseur dans le
    numérateur ; une sélection devient le numérateur), aperçu dessiné de la
    fraction au-dessus du résultat, C dans le coin de l'écran de calcul.
  - **Suite de la critique de design du 2026-11-12** (« corrige » demandé) :
    - Révision du jour avec quota (`lib/revision.ts`, `revisionDuJour()`) :
      toutes les cartes déjà vues qui reviennent + 20 nouvelles au plus par jour
      (`QUOTA_NOUVELLES`), chapitres des prochains DST d'abord ; compteur `jour`
      (nouvelles vues, cartes revues) dans le store, persisté, par appareil.
      Accueil, panneau du jour, badges des matières et des chapitres et
      `/travail?r=tout` l'utilisent ; dans un chapitre, on peut tout revoir.
    - Prochain DST (accueil) : liste des chapitres au programme, bouton « Faire
      une interro blanche » (`/exercices?mode=interro&dst=<id>`, chapitres
      cochés d'avance) et « Revoir ses N cartes » (`/travail?r=<id du DST>`).
      Carte « DST cette semaine » au lieu du total.
    - S'exercer : chapitres triés par prochain DST (`trierParDst()`, badge
      « DST J-4 »), barre « Commencer » collée au-dessus de la barre d'onglets
      sur téléphone (`components/exercices/BarreAction.tsx`) ; plus de bouton
      désactivé : un message dit ce qui manque.
    - Chapitre publié : onglet Cours replié derrière « Ajouter mes notes »,
      sans « Envoyer à Claude » ni « Flashcards rapides ». Titre plus petit sur
      téléphone, titre de la fiche masqué sur téléphone (déjà en haut).
    - Accueil : matières sans chapitre repliées sous « N matières sans
      chapitre ». Titres de chapitres sur deux lignes au lieu d'être coupés.
    - Boutons d'ajout jamais grisés : champ `required`, le navigateur dit ce
      qui manque. Tout au « tu ».
  - **Critique de design du 2026-11-19** (« corrige tout ») :
    - Un même chiffre partout : « À revoir aujourd'hui » des Statistiques = `revisionDuJour()`
      de l'accueil (nouvelles du quota comprises) ; la barre « aujourd'hui » de la prévision aussi.
      État vide des Statistiques (« Pas encore de révision » + Réviser).
    - Accueil : carte de révision « N nouvelles gardées pour les jours suivants » (le quota est
      expliqué dans les Statistiques) ; le jour même d'un DST, « Relire mes erreurs » remplace
      « Préparer cette éval ». Découverte du jour : sous 1024 px une seule carte à trois onglets
      (Le fait · L'œuvre · L'actu, ouverte sur le premier pas encore connu), trois colonnes au-delà ;
      « Lire la suite » en contour, « Je connais déjà » discret.
    - Matière : en-tête réduit à une ligne dans les sous-onglets (Erreurs, Notes, Bac) ;
      « Erreurs » au lieu de « Mes erreurs » sous 420 px, onglets resserrés sous 360 px.
    - Bac, texte annoté : **deux modes** (demandé) « L'essentiel » (remarques `cle: true`, 2 ou 3
      par strophe) et « Tout », choix gardé (`luno-bac-annotations`) ; toucher une couleur de la
      légende n'affiche que cette famille ; compteur « N remarques sur M » ; retrait suspendu des
      vers trop longs (texte annoté et Je récite). Tout nouveau texte marque ses remarques `cle`.
    - Bac, fiche : « L'essentiel » et la problématique ouverts, le reste en parties repliables
      (`PartieFiche`) avec un sommaire (Introduction, I à IV, Conclusion, Grammaire, Tout déplier).
  - **Critique de design du 2026-11-26** (« corrige ») : un chapitre **publié** s'ouvre sur Fiches (sinon Déf, sinon
    Flashcards) et son onglet Cours passe en dernier ; problèmes et calculs triés par prochain DST avec badge
    « DST J-n » (`ParChapitre` de `Modes.tsx`) ; onglet « Problèmes » renommé « Rédiger » ; hors sciences, la zone
    de réponse dit « Rédige ici, comme sur ta copie », grandit avec le texte, garde majuscules et correcteur, sans
    « Encadrer » ; pas de carte « Taille de la fiche » quand il n'y a qu'une taille ; fondu au bord de la règle des
    fiches ; accueil « Les autres nouvelles arrivent au fil des jours » au lieu du stock ; titre de chapitre de plus
    de 45 signes en plus petit sur téléphone.
  - **Évaluation par un élève testeur** (2026-11-15) : prompt `scripts/eleve-testeur.md`
    (Inès, Première, teste tout le site avec Playwright, juge la méthode de révision avec des
    sources, compare aux documents du prof, note sur 10). Six tours : 7,0 → 7,5 → 8,0 → 8,3 →
    8,5 → 8,8. Restes signalés : délais adaptés à l'historique (fait le 2026-11-15 : FSRS),
    deux réussites de tête sur des jours différents avant « Maîtrisée » (à discuter).
  - **Évaluation exigeante** (2026-11-29, demandé) : skill `/evaluation-exigeante [note visée]`
    (`.claude/skills/evaluation-exigeante/`, prompt `eleve.md`) : Gabriel, Première à Louis-le-Grand, vise une top
    prépa, veut la meilleure note avec le moins de travail ; teste tout avec Playwright, note /10 en 12 catégories
    (Rendement, Exactitude, Fidélité comptent double), problèmes, améliorations, nouvelles fonctionnalités. Rapports
    dans `rapports/evaluation-exigeante/tour-N.md`, suivi dans `historique.md`. Avec une note visée : corriger puis
    recommencer (3 tours par appel), en demandant avant toute grosse fonctionnalité ou changement de design.
    **Corrections du tour 5** (2026-12-12, focus exercices, brouillon, plannings) : `evaluer()` refuse une saisie pas
    lue en entier (« 1,2,3×4 », « 2×3)) ») mais ferme les parenthèses ouvertes à la fin ; `ecrireAvecCs()` gère la
    retenue (9,96 à 2 c.s. = « 10 ») ; `lireNombre()` et `chiffresSignificatifs()` lisent « 1,00.10⁻⁴ », « 3,0 10^-2 »,
    « 10^(-3) » ; grille d'avancement : `cs` d'un `TableauAvancement` (2 par défaut) garde les c.s. dans la correction,
    ligne finale en x refusée sans x_max ou x_f ; calculatrice : a/b qui passe au dénominateur, « Dans l'A.N. » à côté
    du résultat, touches plus basses sous 760 px de haut. Série : « Mélanger avec » (chapitres de la même matière,
    cochés d'office depuis une éval, questions entrelacées), liste des ratées et « Refaire mes erreurs ». Interro
    blanche : un exercice d'application par chapitre scientifique (`ouverte` qui commence par « Établis… »), `question`
    d'une `DefinitionCours` quand le terme ne fait pas une question. Planning : `poidsEval()` (durée et chapitres)
    partage le temps Auto, surplus posé d'abord hors des jours d'éval, placement d'après tout ce qui est posé (cocher
    ne fait plus venir le travail du lendemain), jour 1 « Apprendre » d'abord, exo type le plus complet nommé et ouvert
    (`e=`), bandeau de priorité d'une éval d'exos. Pas fait : cocher tout seul une étape faite ailleurs.
    Après le tour 6 (7,6) : le partage Auto tient compte de l'urgence (poids ÷ jours restants, chaque jour) ; une case
    de la grille est juste si elle vaut l'arrondi affiché dans la correction ; pas de points de c.s. pour une valeur fausse.
    Corrections du tour 6 (2026-12-13) : en chimie, « = », « ⇄ » et « → » se valent dans une demi-équation (`estChimie()`
    de `lib/apprendre.ts`) ; pas de « formule » faite de deux mots (« cédés=électrons ») ; pour une carte-question, un mot
    repris de la question compte s'il est dit, sans manquer s'il ne l'est pas ; synonymes capter/gagner et céder/perdre ;
    `CONTRAIRES` (oxydant/réducteur, initial/final…) : le contraire est toujours un intrus du QCM, et un mot n'est pas caché
    si son contraire est dans la phrase ou si une parenthèse ou un indice (x_f) le donne ; « J'avais juste » refusé pour un
    non-mot. Saisie : touches ⇄, e⁻, ⁺, ⁻ et raccourcis « <-> », « e- », « ^+ », « ^2+ ». Notation du chap. 4 : ⇄ (le
    cours écrit aussi « = ») pour un couple, → dans le sens de la réaction (point de fiche). Calculatrice : a/b prend le
    nombre tapé ou Ans comme numérateur, « Division par zéro ». Calendrier : Enregistrer jamais grisé. Recherche : « xmax »
    trouve x_max, citations de la dissertation cherchables. Rédiger : une étape recopiée du corrigé (plus de 60 % de
    suites de 5 mots) ne compte pas ; « sujet suivant » évite les corrigés complets lus (`luno-corriges-lus`).
    Corrections du tour 7 (2026-12-13, 7,9/10) : **contresens** (`contresens()` de `lib/apprendre.ts`, groupes `OPPOSES` :
    capter/céder, oxydant/réducteur, initial/final…) : un mot du camp opposé à celui du cours, dans la même proposition,
    est signalé « Contresens : tu as écrit « gagne », le cours dit « cède » » (Apprendre, révision, interro) et le mot clé
    ne compte pas ; « C'était juste » demande alors une confirmation (seul cas). Les mots avec « œ » comptent enfin
    (`motsCles`, `simplifier` : œ → oe, recherche « stoechiometrique ») ; `VIDES` comparé sans accents. Nombres :
    `ecrireAvecCs()` passe en puissance de 10 sous 0,1 et quand l'écriture décimale trompe (9,96 à 1 c.s. = 1 × 10¹) ;
    la grille d'avancement s'écrit avec lui (plus de « 10,0 × 10⁻³ ») et accepte les deux arrondis d'un 5 final ; les
    lignes « A.N. » des calculs remplacent chaque lettre par sa valeur. Interro : exercice « réactif limitant » tiré
    (`exerciceLimitant()`, réaction autre que celle du tableau). QCM : intrus de la même époque (année à ±3 ans). Rédiger :
    le motif du refus est dit (« recopié du corrigé : reformule avec tes mots »). Saisie : en chimie, touches ⇄ e⁻ ⁺ ⁻ en
    tête et indices dans l'aperçu (`indicesChimiques()` : MnO4 → MnO₄), « Raccourcis clavier » replié. Calculatrice :
    « Nombre trop grand », c.s. de l'exercice à chaque question, « Dans l'A.N. (n c.s.) ». Planning : la veille d'une éval
    elle reçoit au moins 90 % du temps visé (`budgetAuto`), les révisions de tête des autres sont réduites de moitié ce
    jour-là ; un chapitre déjà au programme d'une éval plus proche n'est pas appris deux fois (« Revoir de tête les N
    notions déjà apprises », `communs` de `etapes()`) ; un DST d'histoire avec exercices a « Apprendre les N dates
    essentielles » (priorité 2) ; une étape plus longue que le temps visé par jour prend sa version courte ; un sujet
    complet qui ferait déborder la veille va l'avant-veille. Pot-Bouille : « Depuis le chap. … : X quitte l'immeuble »
    sous le curseur. À faire : le mois au-delà de deux semaines.
  - **Enseignement scientifique, chap. 4 « Le rayonnement solaire »** (2027-01-01, 7 PDF de M. Afzali + son annonce du DST
    n°2 du jeu. 7/1, 45 min) : `contenu/es-rayonnement-solaire.ts` (Déf mot pour mot, 26 cartes, fiche, 21 exercices,
    3 problèmes, 4 calculs, et dans Exos types un DST blanc : un exo par exercice annoncé, même barème). Notations du prof :
    M = σ × T⁴, λ_max = b / T, P = 3,85 × 10²⁶ W, 4,28 × 10⁹ kg/s. Ses documents ont des coquilles (angle d'incidence « avec la
    surface », latitude inversée dans le groupe 1…), listées en tête du fichier. **Fiche de révision d'un DST** (demandée :
    un recto verso A4 calé sur le programme) : une rubrique par exercice avec ses points, le calcul rédigé ligne par ligne,
    « Sur la copie » (fiches imprimables impersonnelles : ni « tu » ni « ta / ton », et pas de partie « À toi » à remplir, demandé le 2027-01-01) ; générateur `scripts/fiches-imprimables/rayonnement-solaire.mjs` (schémas de Luno dessinés par
    `schema-svg.mjs`), à réutiliser pour les prochains DST de sciences. Passée à la critique de design (demandé).
  - **Exos types** (2026-11-16, maquettes A + B choisies,
    https://claude.ai/artifact/2iBmZhc3EGYuLyv3Ex4HAg) : onglet « Exos types » (« Exos » sous
    420 px) des chapitres scientifiques qui en ont (`components/travail/ExosTypes.tsx`,
    `?o=exos&e=<exo>&v=sujet|copie|correction`). Contenu publié pour tous dans
    `contenu/exos-types.ts` (`EXOS_TYPES`, clé = id du chapitre publié, lu directement, pas
    copié dans les données) : `types` (id, titre, `court`, `rappel`) et le moins d'`exos`
    entiers possible qui couvrent tous les types (énoncé, schéma, questions avec `types`,
    `correction` rédigée comme le prof, `points`, `source`). Faits : chap. 9, chap. 13,
    forces, oxydoréduction, dérivation (2 exos chacun, calculs refaits). A : liste des types
    cochés (vert seul, cuivre avec la correction, rouge raté), exo conseillé. B : Sujet /
    Ma copie (SaisieFormule, enregistrée) / Correction, puis « Réussi seul / Avec la correction / Raté » par question.
    **Correction question par question** (2026-12-13, demandé : « corriger la question 1 sans voir la 2 ») : chaque
    correction s'ouvre à part (« Voir la correction de la question N », dans Ma copie sous la réponse et dans Correction),
    « J'ai fini, voir toute la correction » ou « Tout afficher » ouvre tout ; une question déjà notée reste ouverte. **Toute correction révélée peut être recachée** (2026-12-13, demandé) : bouton « Cacher » dans l'encadré (Exos types, avec « Tout cacher » ; « Ce que ton prof attend » de Rédiger, la réponse restant figée ; corrigé d'une question ouverte de la Série ; « Vérifie-toi » des leçons). À reprendre pour tout nouvel écran qui montre un corrigé.
    Progression `exos` des données (synchronisée, clé « publié/exo/numéro », la meilleure
    note gagne à la fusion). Sujets inspirés de sujets type bac et de manuels ; les
    exercices de ses profs passeront devant s'il les envoie.
  - **Demander une explication** (2026-11-16, option A) : `components/travail/Explications.tsx`.
    Dans Déf, Dates, Flashcards, Fiche et Exos types (`ZoneExplicable`), sélectionner un
    passage fait apparaître la bulle « Expliquer » (suivie par `selectionchange`) ; on dit ce
    qui bloque (écrit ou dicté) et la demande part à Claude (type « lecon » avec
    `meta.explication`, `passage`, `chapitreId`, `publieId`, `onglet` ; compte connecté
    seulement). Réponse `{ explication: { texte, exemple?, piege? } }` (vérifiée par
    `verifierExplication()`), affichée sous « Tes explications » en haut de l'onglet, avec
    le passage cité ; en attente : heure du prochain passage. Consigne de la tâche planifiée
    mise à jour le 2026-11-16.
  - **Découverte du jour** (2026-11-18, maquettes A pour le fait et l'actu, B « cartel de
    musée » pour l'œuvre, https://claude.ai/artifact/Ph6fdRsEw5jGoMUD83k5Vf) : sur l'accueil
    (`components/Decouverte.tsx`, sous « À faire »), compte connecté, activée par
    `reglages.decouverte` (bouton « Activer », désactivable dans `/decouvertes`). Chaque jour : un
    **fait** de culture générale utile en HGGSP, une **œuvre** (peinture avec la vraie image de
    Wikimedia Commons, texte ou discours court ou résumé ; liée au programme environ une fois sur
    deux, `programme`) et une **actualité** vérifiée (événement de 3 jours au plus, deux sources
    indépendantes, n'importe quel sujet ; **la plus importante du moment**, celle qui fait la une
    de la plupart des grands médias, pas une curiosité : demandé le 2026-11-18). HGGSP visée pour l'instant ; pour lui seul (amis : pas
    prévu). « Je connais déjà » range l'id dans `connues` des données (synchronisé, union) ; le
    passage suivant de la tâche remplace l'élément et garde l'ancien dans `anciens`. Historique :
    page `/decouvertes` (filtres, état « Déjà connue »). Lignes de la table `demandes` (type
    « lecon », `meta.decouverte`, `meta.jour`, prêtes d'emblée), écrites par la tâche avec
    `node scripts/demandes.mjs decouvertes | decouverte <compte> <fichier>` (vérifie formats,
    répétitions, âge de l'actu, sources, image qui répond) ; images :
    `images-commons "<mots>"` puis `image-commons "<File:…>"` (miniature 960 px sur
    upload.wikimedia.org, agrandie en 1920 px). **Le script copie l'image dans le stockage
    privé du compte** (`<compte>/decouvertes/<id>.jpg`, `image.chemin`) et le site l'affiche
    d'abord (adresse signée), Wikimedia ensuite, sinon la vignette sans image : le 2026-11-19
    l'image venue de Wikimedia s'affichait cassée sur son iPhone (Wikimedia limite les images
    demandées par les navigateurs). Réparer une découverte déjà déposée :
    `node scripts/demandes.mjs recopier-images <compte>`. L'environnement `project-luno` autorise
    commons.wikimedia.org et upload.wikimedia.org depuis le 2026-11-18. Formats : `lib/decouverte.ts`.
    Testé sur un faux serveur (`LUNO_PROJET=http://localhost:54321` pour le script,
    `NEXT_PUBLIC_SUPABASE_URL` pour le site, session injectée dans `luno-compte`).
  - **Cartes inversées : abandonnées le 2026-11-30** (il ne les juge pas pertinentes ; décidé d'abord le 2026-11-18, après recherche : le sens non
    travaillé n'est retenu qu'à 70–90 %, Leuba 1966 ; Anki les réserve au contenu important). À
    inverser : vocabulaire et définitions, langues (FR → EN/ES surtout), dates. Jamais : cartes-
    questions, méthodes, listes, formules. Carte inversée = progression FSRS à part, jamais le même
    jour que sa sœur, mots de la réponse cachés dans la définition. Marquée par Claude à la rédaction.
  - **Palais mental** (2026-12-26, demandé : « une représentation 3D de ma maison » pour la méthode des lieux) : page
    `/palais` (carte en haut de Leçons), `components/palais/Visite3D.tsx` (Three.js, `OrbitControls`, rendu à la
    demande). Deux modes : « Vue d'ensemble » (maison de poupée, murs entre la caméra et la pièce effacés) et « Entrer
    dans la chambre » (à hauteur d'yeux, 1,58 m : glisser pour tourner la tête, toucher le sol ou flèches/ZQSD pour
    marcher). Toucher un objet : surbrillance cuivrée, pulsation, la caméra s'en approche, fiche de l'objet ; la
    suspension se cache si elle coupe la vue. Sa chambre (**2,43 × 4,49 m, 2,48 m sous plafond**, mesurée au tour 17 en calibrant neuf photos ensemble ; elle était un mètre trop courte avant), refaite à la main d'après
    une vidéo et 23 photos : `scene-chambre.ts` (59 objets dans `OBJETS`, ordre du parcours depuis la porte),
    `outils.ts` (matériaux mis en commun ; `pave` biseauté d'office, `tissu` avec plis fins `froisse()` ; `fusionner()` :
    un maillage par matériau et par objet), `textures.ts`, `chambre-structure.ts` (fenêtre à un battant, vue dehors
    surexposée et voile, rideaux bleu nuit aux plis inégaux, porte laquée et son jour, interrupteur, prises, suspension
    en papier à nervures), `chambre-bureau.ts`, `chambre-bibliotheque.ts`, `chambre-lit.ts` (armoire à miroir
    `Reflector`, lit, table de chevet en bois et osier), `chambre-ao.ts` (ombres de contact cuites : sol, murs,
    plafond, et voile d'ombre sous chaque objet posé sur un plateau ou une étagère). Les affaires de passage (sacs,
    vêtements par terre) sont retirées exprès (demandé). **Chambre rangée et propre** (demandé le 2026-12-26 : « faut
    que ça donne envie de réviser ») : lit fait, oreiller entier dans sa taie, piles nettes, livres droits, plante saine,
    câbles rangés, ni poussière ni usure ; on garde tous les objets (ce sont les lieux), rangés comme après un rangement,
    pas en catalogue. Les juges prennent les photos pour la forme et la matière, pas pour l'état. **Lumière de ciel couvert** (comme ses photos) : projecteur
    doux placé dehors au-dessus de la fenêtre (ombres des objets seulement, calculées une fois ; les murs et rideaux
    n'en portent pas, sinon la fenêtre fait une tache nette de soleil), lumière rectangulaire de la vitre, puis
    **lumière indirecte** par une grille de sondes `LightProbeGridWebGL` **calculée d'avance** et livrée dans
    `public/documents/palais/lumiere.json` (13 Ko ; la cuire sur l'iPhone le figeait environ une minute, dit le 2026-12-26).
    **(Depuis le tour 17, ce fichier n'est plus qu'un repli : voir « Lumière calculée » plus bas.)** À refaire dans ce cas : `?cuisson=refaire` puis `__palais.exporterLumiere()` (script
    `cuire-lumiere.js` du dossier de travail, ~3 min) ; sans le fichier, la cuisson en direct reste en repli. Après la
    cuisson, vérifier que le fichier n'a **aucune valeur NaN** : un seul pixel NaN dans une sonde s'étend de rebond en
    rebond (marches nettes sur les murs au tour 6, à cause du métal brossé de l'armoire : tout matériau `anisotropy` passe
    par `anisotropeSur()` d'`outils.ts`). Avec le fichier, appeler `grille.updateBoundingBox()` (sinon le volume reste
    centré sur l'origine). Cadrage au toucher : `vue` d'un objet de `OBJETS` impose caméra et cible quand le calcul
    tombe derrière un meuble (multiprise, ordinateur, classeurs, rideaux). **Reflet du projecteur** : `sansRefletDuSpot()`
    d'`outils.ts` (appelée avant toute compilation) retire son reflet direct sur les vernis et le réduit au quart
    ailleurs : comme source ponctuelle, il dessinait une tache ronde sur le parquet et le bureau, qu'un ciel couvert
    ne fait pas ; les lumières ponctuelles (lueurs de l'écran et du PC) n'ont plus aucun reflet direct. **Ombres portées
    sur les murs** (planches, plante) : peintes dans la `map` du mur, pas dans `aoMap` (three.js n'applique `aoMap` qu'à
    la lumière rebondie), avec `tacheSansCumul()` (« assombrir » : deux ombres qui se recouvrent ne s'additionnent pas ;
    au tour 8 le fond des cases tombait au noir), 0,4 au plus. Couette et oreiller ne reçoivent pas d'ombre portée
    (`receiveShadow = false`) : l'armoire garde la sienne, sans quoi le bord du faisceau dessine un arc net sur le mur. **Couleurs** : se régler sur le rapport objet / mur blanc
    d'une même image, jamais sur une valeur seule (l'exposition des photos varie de 30 %).
    **Test de fluidité** (2026-12-26, demandé : « on peut tester plus de triangles, pour voir si je bug ») : panneau sous la
    visite, détails ×1 / ×2 / ×4 (`reglerDetail()` : `fusionner()` refait avec plus de segments les formes de Three.js
    restées intactes ; 561 k triangles en ×1, 852 k en ×2), « Mesurer (10 s) » (tour sur soi-même en plein écran : images
    par seconde, part d'images de plus de 1/30 s, pire image ; gardé dans `luno-palais-mesures`), compteur d'images par
    seconde. Choix gardé dans `luno-palais-detail`. **Mesuré sur son iPhone le 2026-12-27** : ×2 (971 k triangles) 58 images/s, ×4
    (2,2 M) 59 images/s, 0 % d'images lentes, pire image 37 ms : la carte graphique n'est pas la limite. Mais ×1, ×2 et ×4
    sont identiques à l'œil (les formes de Three.js sont déjà lisses) et coûtent 48, 78 et 191 Mo de géométrie
    (`__palais.geometrie()`), chargement +4 % et +9 % : défaut gardé à ×1. On peut donc monter le budget des modèles
    (moins de simplification, textures de 1024 au lieu de 512, tissus de Blender plus denses) ; les vraies limites sont la
    mémoire (textures surtout) et le temps de chargement. **Optimisé le 2026-12-27 sans changer l'image** (60 captures identiques au pixel
    près) : sommets partagés dans `fusionner()` (`mergeVertices` à 1e-6 : géométrie 48 → 26 Mo) ; une même image donnée à
    plusieurs textures partage sa source (bandes de la caisse : 9 envois → 1) ; **toiles vidées après l'envoi à la carte
    graphique** (104 Mo sur ordinateur, 76 Mo sur téléphone), sauf celles que les photos repeignent (et les textures de
    leurs matériaux) : donc toute mémoire de module qui garde une texture ou un matériau d'une construction à l'autre doit
    s'inscrire avec `aOublier()` d'`outils.ts` (vidée par `viderCache()`), et un contexte graphique perdu reconstruit la
    pièce (`webglcontextrestored`). Corrigé au passage : après une reconstruction, les modèles téléchargés gardaient le
    reflet effacé de la pièce précédente (barre des haltères foncée), `userData.refletPiece`. Panneau de test : durée du
    dernier chargement (fichiers, construction, préparation). Démarrage
    (`preparer()` de `Visite3D.tsx`) : état final de la lumière posé avant de compiler (sinon chaque matériau était compilé
    deux fois), programmes compilés pour l'écran puis pour les rendus en texture et textures envoyées par tranches de 40 ms
    (« Préparation de ta chambre · N % ») ; 139 programmes ; sur téléphone, textures de 2048 px et cartes de relief divisées
    par deux. Jamais relire un atlas en entier pour dessiner une case (`caseNette` coûtait 3 s). **Plein écran** (bouton en
    haut à droite) : par-dessus les barres de Luno sur iPhone (pas d'API plein écran pour une page), vrai plein écran
    ailleurs, le geste retour en sort. Volume un peu plus grand que la pièce
    (une marge positive laissait des bandes grises dans les angles) ; reflets de la vraie pièce (photo à 360° du milieu
    de la chambre, `refleter()`) sur les métaux, vitres et laqués. **Photos privées** : jamais dans le dépôt (public) ;
    une image assemblée par `atlas.py` du dossier de travail (poster, couvercles des boîtes, éventail et son masque,
    cartes postales, fond d'écran, boîtes en métal, vue par la fenêtre) est dans son stockage privé
    (`demandes/<compte>/palais/chambre-photos-vN.jpg`, changer N à chaque nouvelle image) ; `components/palais/photos.ts`
    (zones, `avecPhoto`, `caseAvecPhoto`) la plaque sur les textures dessinées quand il est connecté, copie gardée dans
    le cache `luno-palais`, effacé à la déconnexion. **Matières et modèles téléchargés** (demandé : « cherche les objets sur internet ») : seulement des licences libres
    (dépôt public) ; parquet en chêne scanné et velours des rideaux de Poly Haven (CC0, `public/documents/palais/matieres/`,
    `prechargerMatieres()` et `scannee()` dans `outils.ts`) ; modèles Sketchfab CC BY (`modeles.ts`, `CREDITS` affichés sous la
    visite ; `public/documents/palais/modeles/`, allégés avec gltf-transform : simplification, textures WebP 512, géométrie
    quantifiée donc `garder`) : haltères (la plante est dessinée dans le code depuis le tour 17), souris (Viper Mini, même famille que la sienne). **Ses objets exacts**
    (donnés le 2026-12-26) : écran ASUS ROG Strix OLED XG27AQWMG (605 × 368 × 63 mm), casque Razer BlackShark V2 Pro (2023),
    souris Razer Viper V4 Pro (127 × 64 × 40 mm), tapis Artisan Ninja FX Zero XXL Soft (500 × 490 × 4 mm, **noir** : il paraît
    brun sur les photos parce qu'il est un peu sale, dit le 2026-12-27), clavier AULA F75 Max (328 × 143 mm, molette et petit
    écran ; coloris « Gradient Gray », touches gravées sur le côté, gris clair en haut → foncé en bas, couleur des sommets
    par rangée, maillage gardé hors de `fusionner()`, qui retire les couleurs de sommet) ; fond d'écran : « Ascension Sora »
    de WALLHACK (illustration de SOLANI, fond animé Wallpaper Engine, version sombre ; plus sur wallhack.com, seule la
    claire « Awakening » y reste : on garde le recadrage de sa photo dans l'atlas privé) ; boîte en plastique du bas de la bibliothèque = deux
    tupperwares pleins de cartes Pokémon debout (dos bleu dessiné sans logo, hasard local pour ne pas décaler `alea()`) ; bureau « plus de 1,65 m » (à mesurer) ; le reste, il ne sait pas. Testés et écartés : chaise (une DSW a des
    fils d'acier), manette (pas sa couleur olive), PC, suspension, casque : les versions sur mesure sont plus fidèles. Jeton
    Sketchfab = secret réseau de l'environnement (api.sketchfab.com) ; jamais d'objet IKEA ni de modèle payant. Le juge décide.
    Développement : `window.__palais` (`voir`, `cadrer`, `photos`,
    `lumiere`, `infos`, `stats`, `exposition`, `exporterLumiere` ; exposé une fois la préparation finie), `?cuisson=0` pour
    des captures rapides sans lumière indirecte. **Évaluation** : agent
    `.claude/agents/evaluateur-palais.md` (juge impitoyable, note chaque objet sur 10 d'après captures et photos) ;
    demandé : recommencer jusqu'à 9/10 pour chaque objet (tour 1 : 5,0 de moyenne ; tour 2 après refonte des 51 objets par trois agents). Le mur de la fenêtre est une baie de 4 fenêtres (dit le
    2026-12-26) : `BAIE` de `chambre-structure.ts`, les trois autres derrière le grand rideau, la dernière derrière l'armoire
    (largeur des fenêtres estimée, photo rideaux ouverts demandée). Le rideau passe derrière le bord du bureau (le tissu part
    en arrière dès 1,60 m). **Exposition comme un téléphone** (`exposer()` de `Visite3D.tsx`) : plus basse face à la fenêtre,
    plus haute dos à elle ; lumière directe en carré de la distance, lumière rebondie à 0,55 : le fond de la pièce est
    sombre, comme sur ses photos. Ombres de contact cuites pièce par pièce (jamais l'enveloppe d'un objet), plus l'ombre douce
    des planches de la bibliothèque et de la plante sur le mur (planches retrouvées par leurs faces tournées vers le bas, car la
    bibliothèque est fondue en un maillage). Ombres PCF à petit rayon (VSM essayé : ombres fantômes sur les murs). **Tissus simulés
    dans Blender** (tour 4) : couette et oreiller lâchés en simulation de tissu (Blender 5.3 en module Python, `pip install bpy`,
    sans interface), exportés en glb **déjà à leur place** (coordonnées de la pièce, UV en mètres, quantifiés en gardant les UV :
    `prune({ keepAttributes: true })`) ; `NOS_MODELES` et `enPlace()` de `modeles.ts` (pas de crédit ; casque refait dans Blender au tour 8, d'après les
    dimensions du BlackShark V2 Pro ; chaise et suspension au tour 9 : coque de 8 mm à taille de 29 cm, UV v = avant de
    l'assise → haut du dossier pour le dégradé d'ombre ; boule à 15 tours irréguliers dont le fil est redessiné sur la
    texture par `jnModele()` (hélice penchée d'environ 10° au tour 10) ; ombre des plis de la couette et de l'oreiller cuite
    dans Blender en couleur de sommet, lue par `habiller()` (`vertexColors` seulement si l'attribut existe : absent, il se lit en noir) ; un modèle dont plusieurs pièces sont fondues en un maillage porte `userData.sansContact`
    sur ses maillages et `userData.contacts` [[x, z]…] sur son groupe pour les ombres de contact), matières de Luno posées par
    nom de matériau (`habiller()` de `chambre-lit.ts`) ; sans le fichier, la nappe calculée reste. Scripts dans le dossier de travail
    (`agents/blender/`), pas dans le dépôt. Tour 5 (chambre rangée) : couette du lit fait et oreiller entier dans sa taie
    **dessinés** dans Blender (la simulation froissait le coin ou donnait une taie vide), élastiques enroulés et sac
    (`chambre-simules.ts`, qui retire les tracés dessinés du groupe `elastiques`) ; le chiffon de la BD est fait dans le code depuis le tour 15. Deux mécanismes de
    `Visite3D.tsx` : `materiau.userData.refletLocal = [x, y, z]` (caméra cube en ce point : laque de la bibliothèque, parquet
    vu au ras du sol) et `objet.userData.horsCuisson` (caché pendant la cuisson ; une lumière est éteinte, pas cachée, sinon tout
    recompile) pour les lueurs du PC. Ciel couvert gris (un ciel bleu teintait rideaux et couette par les sondes) ; projecteur
    reculé d'un mètre sur son axe (le mur près de la fenêtre était brûlé). Dos de livres photographiés dans l'atlas v3.
    **Tour 11** : pull noir de la penderie **simulé** dans Blender (`pull` de `NOS_MODELES`, matériau `tricot`, cintres vides
    reculés derrière lui) ; lumière de la pièce cuite en couleur de sommet sur couette, taie et pull, **stockée divisée par
    1,25** (une couleur de sommet ne dépasse pas 1) : `remonterCouleurCuite()` de `chambre-lit.ts` rend le facteur à la
    couleur du matériau ; élastiques posés par empilement (pas une simulation : le tissu explosait sur des rubans de
    quelques mm), ombre de contact en couleur de sommet ; papier de la suspension : ombre des plis en couleur de sommet,
    appliquée aussi à l'émissif, boule tournée de `TOUR_SUSPENSION`. `refletEnBoite()` (reflet projeté dans la boîte de la
    pièce) est dans `outils.ts`, sur la laque de la bibliothèque et le parquet. **Points blancs du grand rideau** (tours 8 à
    10) : défaut du rendu logiciel des captures (SwiftShader avec anticrénelage), pas de la scène ; ils restent avec un
    matériau uni sans lumière et disparaissent sans anticrénelage : ne plus rien changer pour eux.
    **Tour 12** : jamais d'ombre de plis en couleur de sommet sur un maillage lâche (la suspension sortait tachée,
    « sali ») : plis à arêtes vives par `plisPapier()` de `textures.ts` (segments en toit → normales), sur la suspension,
    la lampe et le sachet de dés ; lueur de la suspension d'après la normale dans la pièce (indépendante du tour donné au
    modèle). `userData.refletVitre` d'un matériau à reflet local : la vue du dehors plus claire dans ce seul cube (parquet
    3,5). Ombres de contact du sol appliquées aussi à la lumière directe (shader du parquet). **Ressaut du mur de la
    porte** (2,5 cm, de la bibliothèque à 10 cm après l'interrupteur, vu sur vers_porte) : face avec la matière et les UV
    du mur de la porte, porte et interrupteur avancés, chevet décollé de 2 cm. **Intensité du reflet local** : elle
    multiplie aussi l'éclairage diffuse venu de la caméra cube (irradiance), donc un blanc à 2 ou 3 sort délavé et cache
    son propre reflet ; pour un vernis, intensité 1 et `clearcoatRadiance` multiplié dans le shader (dessus de la
    bibliothèque, × 3,5, vernis ondulé par `froisse()`). Retombée de la couette : lumière rebondie × 1,6 sur ses faces
    verticales (shader). **Parquet (tour 13)** : il tenait 40 % de sa valeur du reflet flou du bois, qui voyait la vitre
    éclaircie et l'étalait même dos à la fenêtre ; irradiance de la caméra cube retirée (les sondes la donnent déjà),
    reflet du bois au quart, et à la place un satiné de Fresnel teinté par le bois, seulement quand le reflet part vers
    la fenêtre (`SATINE_SOL`) : sol / mur 0,61 vers la fenêtre, 0,47 vers le lit, 0,38 vers la porte. Avant d'empiler
    des réglages, tester avec `regler` (envMapIntensity 0, couleur noire…) ce qui fait vraiment la valeur. **Tour 14** :
    même éclat calculé vers la vitre (`FENETRE`, lobe autour de sa direction, avec la normale de la surface) sur les
    feuilles des boîtes (`ECLAT_FEUILLE`) et le dessus laqué (`ECLAT_LAQUE`), là où la caméra cube ne voit pas la vitre ;
    couleur diffuse de la feuille changée sur la feuille seule (avant, tout le carton était éclairci et désaturé) ;
    intérieur des tiroirs assombri par le voile du verre (opacité 0,42) ; vernis du dessus laqué à relief 0,07 et reflet
    désaturé (à 0,12, des auréoles beiges comme des traces d'eau). **Dans three.js 0.188, la diffuse passe par
    `material.diffuseContribution`** (`material.diffuseColor` ne sert qu'au reflet du métal) : écrire là pour régler une
    diffuse ; et retirer l'éclairement de la caméra cube partout où les sondes éclairent déjà (le carton des boîtes le
    compte encore deux fois : corrigé au tour 15, pile à 0,60). Outils de développement `__palais.quoi(x, y)` (ce qui est sous un point de l'image) et
    `__palais.regler(x, y, { … })` (essai d'un matériau en direct). `SPOT_JOUR` (`chambre-ao.ts`) : place du
    projecteur `jour`, partagée avec `Visite3D.tsx`.
    **Tour 15** : parquet en lames d'environ 18 cm (le scan Poly Haven posé sur 2,4 m), joints longs repérés dans la texture
    et joints de bout dans le shader (`lamesDuParquet()` : morceaux de 1 à 1,5 m décalés, teinte et veinage par morceau) ;
    couette refaite dans Blender (garnie, plis obliques, trois drapés, arrêtée avant le pied) ; trousse en modèle Blender
    (`trousse` de `NOS_MODELES`) ; ombre des tiroirs selon la profondeur (`ombreTiroir()`) ; boîtes de cartes sans double
    comptage de la lumière rebondie, éclat propre à chaque figure (`flash` dans `FEUILLES`).
    **Tour 16** : couette, sac et trousse refaits dans Blender, percale, suspension à 12 tours, première vraie vue par la
    fenêtre (atlas v8). Juge A 8,46, juge B 8,31 (plus sévères : les défauts restants venaient des dimensions fausses).
    **Dimensions vraies (tour 17)** : neuf photos calibrées ensemble (focale, position et angle de l'appareil, à 1 ou 2 cm
    près) ; poses dans `scripts/palais-lumiere/poses.json`. `__palais.photo(c, m, f, l, h)` rend la 3D depuis la pose exacte
    d'une photo : **comparer toujours ainsi**, côte à côte, jamais de mémoire. `?croquis&cuisson=0` : rendu rapide sans
    matières pour vérifier les places. Cotes des meubles dans `etageres.ts` (bibliothèque) et les constantes de
    `chambre-structure.ts` (`PIECE`, `FENETRE`, `BAIE`, `BUREAU`, `ARMOIRE`, `LIT`, `CHEVET_VRAI`) ; beaucoup d'objets restent
    modelés dans les coordonnées de la première chambre et sont déplacés par `places.ts` (`placer(scene)` ; `userData.repos`
    = place finale déjà bonne, ne pas déplacer). Lit mesuré à 2,06 m et bureau à 1,86 m d'après les photos (il pensait
    1,85 à 1,90 m et « plus de 1,65 m » : à confirmer au mètre). Le Vault X du bas est posé à plat sur la pile de classeurs ;
    il n'y a qu'une multiprise.
    **Lumière calculée (tour 17)** : la lumière diffuse n'est plus faite par three.js mais par Blender Cycles, à partir de la
    scène exportée et d'un ciel ajusté sur les murs des photos. Deux fichiers dans `public/documents/palais/` : `murs.png`
    (murs, plafond, sol, porte, plinthes : la couleur que la surface doit avoir à l'écran, divisée par 1,25) et `sondes.bin`
    (grille de points tous les 18 cm pour les objets). `lumiere-murs.ts` : un matériau marqué `userData.lumiereMur = "biblio" |
    "lit" | "porte" | "fenetre" | "plafond" | "sol"` prend sa lumière dans `murs.png` ; `lampesSansDiffus()` : la vitre ne
    donne plus que son reflet, le projecteur « jour » que ses ombres portées, les photos à 360° que des reflets. Donc **un
    objet se règle par sa vraie couleur**, jamais par un émissif ou un reflet ajouté pour l'éclaircir. **À refaire après tout
    changement de la pièce** : voir `scripts/palais-lumiere/LISEZMOI.md` (une dizaine de minutes). `?murs=0` remet
    l'ancienne lumière. Ombres de contact fines (moins de 2,5 cm) : `cuireOmbres(…, fin)` ; sur les plateaux, deux couches
    (`ombresPosees`). Le dessus du bureau et des quatre planches de la bibliothèque ont aussi leur case dans `murs.png`
    (`lumiereMur = "plateau"`, table `PLATEAUX`, à garder égale à celle d'`atlas_gi.py`) : les points de mesure, tous les
    18 cm, y étaient trop grossiers ; leur ombre de contact suit la vraie empreinte des objets (`empreintes()`).
    **Exposition** : `posemetre()` lit dans les points de mesure la lumière reçue par l'appareil dans la direction visée,
    comme un téléphone, et éclaircit d'un tiers au plus quand la bibliothèque remplit l'image de près.
    **Vraie vue par la fenêtre (tour 17)** : l'immeuble d'en face, reprojeté de trois photos calibrées sur un plan à 20 m
    (atlas privé v9, zone `dehors`) : elle glisse quand on marche. Bruit de capteur léger (`bruitDeCapteur()`), champ de
    vision d'un téléphone (54° en paysage, 71° en portrait). `fusionner()` fond tous les maillages d'un groupe : un maillage
    qu'on veut cacher ou garder à part porte `userData.garder = true`.
    Tour 17 : juge A 8,50, juge B 8,23 ; `photo-vers_porte` et `photo-biblio_gone` « passent pour des photos ».
    **Lumière du miroir (tour 18)** : Blender ne trouve pas la fenêtre reflétée dans le miroir de l'armoire (0,3 % des rayons),
    alors qu'elle donne 60 % de la lumière du mur de la bibliothèque côté porte et toutes ses ombres nettes (longueurs mesurées
    sur depuis_lit). `scripts/palais-lumiere/miroir.py` la calcule à part (lancer de rayons vers l'image de la fenêtre) ;
    `cuire.py` en reçoit les rebonds ; le ciel a été réajusté ensuite. Points de mesure collés à une surface écartés à 6 cm
    (tache brune sur la chaise), plinthes éclairées comme le bas du mur. `exporter.py` : la courbe du téléphone (exposant
    0,7) porte sur la lumière moyenne à 30 cm, **les ombres locales gardent toute leur force**, les blancs sont serrés.
    **Image de téléphone (tour 18)** : `courbeDeTelephone()` (`outils.ts`) remplace l'épaule de la courbe neutre de three.js,
    mesurée en comparant photo et 3D point par point (médianes égales à quelques niveaux près, saturations égales ; le pied de
    la courbe ne se touche pas) ; `ombresSansGrain()` (16 points, 9 sur téléphone, au lieu de 5) ; `lumiereRecue(m, force,
    teinte)` pour un matériau dont le point de mesure voisin est faux (cadre de la fenêtre, dos contre un mur) ; la rue suit
    l'exposition (`userData.vueDehors`) ; `JOUR_PAR_DEHORS` éclaire le dos des meubles dans la vue d'ensemble seulement.
    **Tour 18, le dernier (demandé : s'arrêter ensuite)** : juge A 8,71, juge B 8,62 ; 33 objets sur 50 à 9, les 17 autres à 8.
    Puis petits réglages des juges, publiés sans nouvelle note : `exporter.py` (`OMBRES` 1,3, dégradé des murs plus sombres en
    haut, un peu plus de lumière du miroir), pot, trousse, couette, niche du chevet, vitre brûlée vue de la porte. À 8, dans
    l'attente de photos ou d'un autre moyen : poster, dés, plante, boîtes en métal, Cherub, tupperwares, caisse, sac, fenêtre,
    rideaux, trousse, tiroirs, penderie (poignets en pointe), lit, oreiller, prises, chevet. Ombres murales trop floues : il
    faudrait cuire à 1 cm par point au lieu de 2. Photos utiles : rideaux ouverts, vue par la fenêtre, lit fait, dos des livres
    du bas, une face de chaque boîte en métal, pulls de face, chevet de face ; mètre : lit, bureau, armoire, pièce.
    **Coffrets, logos, déplacement (2026-12-27, demandé)** : les 11 coffrets Pokémon (« ETB ») sont des objets séparés
    `etb-…` (`COFFRETS` de `chambre-bibliotheque.ts`, dans l'ordre des figures 0 à 8, + 2 seconds exemplaires sur l'étagère),
    59 objets au parcours : Aventures Ensemble, Évolutions Prismatiques, Faille Paradoxe (Rugit-Lune ; pris avant pour
    Ho-Oh, identifié d'après sa photo) et (Garde-de-Fer), Étincelles Déferlantes, Fable Nébuleuse, Zénith Suprême, Couronne
    Stellaire, Mascarade Crépusculaire. **Doublons toujours distingués par leur place** (2026-12-28, demandé) : EV8.5 et EV9
    « , en haut » (pile) et « , en bas » (étagère) dans le nom, le détail renvoie à l'autre. `logos.ts` : œil ROG en contours vectoriels (Simple Icons, CC0) sur le socle, sous le
    bandeau et au dos de l'écran ; logo Artisan du tapis sur son propre petit plan (lettrage approché, photo de près demandée).
    **Niveaux de détail** : les triangles seuls ne changent rien ; ×2 et ×4 doublent les segments **et** affinent les images
    (téléphone : 2048 px en ×2, aucune réduction en ×4 ; `Atlas` à `echelle` 2 pour les coffrets, couvercles en 800 × 400 dans
    une image privée à part, `palais/coffrets-hd-v1.jpg`). **Se balader** : `Manette.tsx` (joystick au pouce, l'autre doigt
    regarde), raccourcis `COINS_CHAMBRE` (Entrée, Biblio, Bureau, Armoire, Lit), deux doigts ou molette pour avancer, flèches
    gauche et droite pour tourner, meubles hauts qu'on ne traverse pas (on glisse le long, `avancerDe()`), plein écran d'office
    en entrant sur téléphone.
    **Page figée pendant le chargement (2026-12-28, capture : page à moitié vide en défilant)** : la construction de la pièce
    tournait d'une traite. `construireChambre()`, `cuireOmbres()`, `appliquerPhotos()` et les constructions de chaque coin sont
    des générateurs (`Etapes`, `tranches.ts`) déroulés par `parTranches()` ; **tout nouvel objet ou long calcul met un `yield`**
    (ici, aucun pas de construction au-delà d'un quart de seconde), et l'annulation s'y vérifie. Formes envoyées par lots de 12, une vue
    à 360° des reflets par image, barre de 0 à 40 % pour la construction. Jamais `ctx.filter = "blur"` dans une boucle de traits
    (20 s sur ordinateur pour le bois du chevet, et Safari l'ignore) : dessiner petit puis agrandir.
    **Interface (critique de design du 2026-12-27)** : fiche d'un objet « Objet N sur 59 » avec Précédent / Suivant (le
    parcours se fait dans l'ordre), Échap la ferme ; sur téléphone la fiche prend toute la largeur, donc l'image remonte de
    la moitié de ce qu'elle cache (`setViewOffset`, ref `couvert` mesurée sur la fiche, glissé dans la boucle) et la caméra
    recule de ×1,35 au plus ; un meuble haut (armoire) arrête la caméra avant lui au lieu de la coller au plafond (la
    bibliothèque se voyait derrière le dessus de l'armoire), les objets posés sur l'objet regardé ne comptent pas comme
    obstacles ; vue imposée de la fenêtre, de face à hauteur d'yeux. Consignes selon l'appareil (`pointer-coarse` : glisse,
    pince, touche ; sinon molette et clique) ; pendant la préparation, ni consigne ni bouton de mode, seulement la barre
    de progression. Parcours en trois côtés (`ZONES` : bibliothèque, fenêtre, lit) ; « Test de fluidité » replié sous le
    parcours, la durée du dernier chargement dans son titre. **Une grille qui contient un tableau ou une rangée
    qui défile porte `grid-cols-1`** (2026-12-27, capture : le tableau des mesures élargissait toute la page) : sans colonnes
    données, la grille prend la largeur du contenu. Tester les panneaux dépliés avec des données dedans. À faire : accrocher une notion à chaque objet, les autres pièces.
    **Sources sauvées (2026-12-28)** : scripts Blender, poses, captures et atlas dans `scripts/palais-atelier/` (lire son
    `LISEZMOI.md` ; « dossier de travail » plus haut = là) ; ses photos et les rapports des tours 17 et 18 dans son
    stockage privé (`palais/photos/`, `palais/archive/`), à prendre là au lieu de les lui redemander.
    **En attente de lui** : la page ne se fige plus sur son iPhone ? (sinon détails ×1, et à quel % de la barre) ; mesures au
    mètre et photos listées au tour 18, plus le coin du tapis avec le logo Artisan ; Rugit-Lune est-il le bon coffret ?
  - `ZoneAction` (`components/ui.tsx`) : entoure le bouton principal d'un écran ; s'il
    apparaît sous la barre du bas, la page défile pour le montrer. À utiliser pour tout
    nouveau bouton d'action qui apparaît après une réponse.
  - Recherche : requête gardée dans l'adresse (`?q=`), une faute de frappe tolérée (6 lettres et plus).
  - **Hors ligne** (2026-11-30, demandé) : `npm run build` lance ensuite `scripts/hors-ligne.mjs`, qui écrit
    `out/sw.js` (d'après `scripts/sw-modele.js`) et `out/hors-ligne.json`. Le service worker copie tout le site
    (107 fichiers, ~5 Mo, cache `luno-site-<version>`) à l'installation ; pages servies depuis la copie (sans
    `?…`), le reste copie d'abord ; `documents/` (PDF et images, ~10 Mo) gardés à l'ouverture dans `luno-documents`,
    ou tous par « Tout télécharger pour le hors-ligne » (`SectionHorsLigne` de `components/HorsLigne.tsx`, dans Mes
    données, `storage.persist()`). Une nouvelle version attend : « Recharger » (`passerALaNouvelleVersion()`)
    l'active puis recharge. Pastille « Hors ligne · tes révisions marchent » sous la barre du haut ; envoi raté
    hors ligne : `messageReseau()`. pdf.js sans requêtes partielles (`disableRange`) pour lire la copie. **Un document republié à la
    même adresse** (2026-12-27) : la copie gardée passait toujours devant, donc son iPhone affichait les anciens modèles 3D
    avec le nouveau code (couette, oreiller et casque déplacés). `sw.js` porte maintenant l'empreinte de chaque document
    (`DOCUMENTS`) et efface à l'activation les copies périmées (`effacerPerimes()`). Pas de
    file d'attente des demandes à Claude. Testé avec Playwright (`setOffline`), pas encore sur son iPhone.
  - `components/MiseAJour.tsx` : message « Nouvelle version de Luno —
    Recharger » quand `version.json` (écrit à chaque build par
    `next.config.ts`, hash du commit) diffère de la version chargée. Ajouté le
    2026-11-11 : son iPhone gardait l'ancienne version (cache de 10 min de
    GitHub Pages, app de l'écran d'accueil restée ouverte).
    « Recharger » garde la séance de flashcards en cours (2026-12-02, demandé) : `lib/reprise.ts` note la
    séance dans `sessionStorage` à chaque réponse, `passerALaNouvelleVersion()` pose une marque, et la même
    page (révision du jour, d'un DST ou d'un chapitre) la rouvre à la même carte ; un rechargement normal
    repart d'une séance neuve.
  - `lib/contenu.ts` : outils sans IA (repérage des lignes « Terme :
    définition », QCM tirés des flashcards, texte des demandes à Claude).
  - `lib/liens.ts` : l'onglet Travail garde matière, chapitre et sous-onglet
    dans l'adresse (`/travail?m=…&c=…&o=…`, `r=tout` pour la révision du
    jour), pour que le bouton retour du téléphone remonte d'un niveau.
  - `contenu/` : ce que Claude rédige (voir « Ajouter du contenu »).
- Modèle de données (`lib/types.ts`) : un DST liste ses chapitres à réviser
  (`chapitreIds`) ; une flashcard a une échéance (`echeance`, `intervalle`) :
  le délai est calculé par FSRS (voir ci-dessous), et une erreur, y compris à un QCM
  tiré de cette carte, la fait revenir le jour même ; un point de
  fiche porte `n`, la plus petite taille (1 à 5) à laquelle il apparaît, ce
  qui rend le curseur instantané.
  **Répétition espacée FSRS, l'algorithme d'Anki** (2026-11-15, demandé ; `lib/fsrs.ts`,
  FSRS-4.5 avec ses paramètres par défaut, appelé par `prochaineRevision()` dans
  `lib/store.ts`) : chaque carte a une `stabilite` (jours), une `difficulte` (1 à 10) et
  `revueLe` ; à chaque réponse, elles sont recalculées selon le temps écoulé, et le délai
  vise 90 % de chances de s'en souvenir. Quatre réponses (À revoir / Difficile / Je savais /
  Facile, délai affiché sous chaque bouton ; carte neuve : tout à l'heure, demain, 4 j,
  14 j ; « Je savais » en dégradé cuivré de la pastille d'onglet en thème clair, classe
  `bouton-je-savais`, choisi le 2026-11-16 parmi 6 couleurs : la terracotta tirait sur le
  rouge ; thème sombre inchangé). Les cartes de l'ancien système reprennent leur intervalle comme stabilité et leur
  `facilite` (SM-2, plus utilisée) comme difficulté. Une carte
  ratée repasse une fois dans la séance ; le recto reste visible au verso ; champ facultatif
  pour écrire sa réponse avant de retourner. Le quota de 20 nouvelles cartes saute pour les
  chapitres d'un DST dans 3 jours au plus (`lib/revision.ts`).
  **« La totale » d'Anki** (2026-11-18, demandé) :
  - Historique `revisions` des données (`EntreeRevision` : carte « recto|verso », chapitre,
    date, note 0-3, intervalle, `nouvelle` ; 6000 dernières, synchronisé, union par id),
    écrit par `noterFlashcard` (révision, Apprendre palier 3, QCM raté).
  - Réglages `reglages` (synchronisés) : `retention` (taux visé 80–95 %), `nouvellesParJour`
    (5–50, remplace `QUOTA_NOUVELLES` partout), `poids` (17 poids FSRS ajustés), `ajusteLe`,
    `ajusteSur`. `prochaineRevision(f, note, optionsDe(reglages) + charge)`.
  - Ajustement de FSRS sur l'historique (`ajuster()` dans `lib/fsrs.ts`) : rejoue chaque carte
    (une révision par jour), perte logarithmique, Adam avec gradient par différences finies,
    rappel vers les poids par défaut, bornes de FSRS-4.5 ; dès 400 révisions évaluables ;
    gardé seulement s'il prédit mieux. Testé sur un élève simulé (retrouve un oubli plus
    rapide, ~1 s sur iPhone).
  - Étalement de la charge (`etaler()`) : délai ≥ 3 j décalé de 5–10 % vers le jour le moins
    chargé (`chargeParJour()`).
  - **Importance d'une carte** (2026-11-30, demandé : « choisir l'importance de la flashcard ») : curseur à trois
    crans sous la carte retournée (Secondaire / Normale / Essentielle, `importance` 1 | 3 d'une `Flashcard`,
    synchronisée, `importanceCarte` du store) ; `retentionCarte()` vise 95 % pour une essentielle (revient environ
    deux fois plus souvent), 80 % pour une secondaire ; les délais sous les boutons changent aussitôt. Anki n'a qu'un
    taux par paquet : c'est une extension de Luno. **Importance de départ** posée par Claude (`lib/importance.ts`,
    `importanceDe()`) : essentielle = un terme de l'onglet Déf du chapitre (recto égal ou qui le contient) ou une
    carte de `ESSENTIELLES` (formules de dérivation, méthode générale de rédaction, personnages principaux de
    Pot-Bouille…) ; secondaire = `SECONDAIRES` (anecdotes, sondage, ressort, personnages de second plan) ; le choix
    de l'élève (`importance` 1 | 2 | 3) passe devant, avec « Choisie par Luno » tant qu'il n'a rien changé. Critère :
    « est-ce que ça tombera ? », pas la difficulté. Toute nouvelle carte : la marquer si elle n'est pas normale.
  - **« Mot pour mot du cours »** (2026-11-30, demandé : un mini signe pour les vraies définitions du cours) :
    `estDefinitionDuCours()` (`lib/parties.ts`, verso égal à une définition de l'onglet Déf ou passage exact de
    celle-ci), `components/MotPourMot.tsx` (guillemets cuivrés, 11,5 px) sous la carte dans la liste et au dos en
    révision. Les 46 cartes-définitions qui reformulaient le cours ont été alignées le même jour (voir ci-dessous).
  - **Fiche « Express » en résumé** (2026-11-30, demandé : « l'entièreté du contenu, mais beaucoup plus brève ») :
    `court` d'un `PointFiche` (une ligne tirée du seul texte du point, rien d'ajouté) ; quand une fiche en a, la
    première taille montre tout le chapitre en `court` (`enResume` dans `VueChapitre.tsx`, repère « Tout, en bref »).
    Fait pour le H1 seulement, à l'essai (`contenu/express-h1.ts`, `COURTS_H1[section][point]`, `null` = hors
    Express ; `avecCourts()` l'ignore si la fiche change de forme). Si l'essai plaît : les autres chapitres.
  - **Définitions mot pour mot sur les cartes** (2026-11-30, demandé) : `definitionsMotPourMot()` dans
    `contenu/bibliotheque.ts` remplace le verso d'une carte dont le recto est un terme de l'onglet Déf par le texte
    exact du cours (43 cartes) ; un chapitre changé prend une demi-version de plus (ex. 12,5). Écrire désormais
    les cartes de définition mot pour mot, **sauf si la définition du prof ne tient pas seule** (morceau d'une liste
    qui suppose son titre : « Ou le Marais, le plus modéré… », jugé « pas clair » le 2026-11-30) : la carte garde
    alors une version complète (`NE_TIENNENT_PAS_SEULES` : Girondins, Montagnards, Plaine).
  - **Toujours une révision avant l'éval** (2026-11-30, demandé) : `limiteAvantEval()` borne le délai à la veille de
    la prochaine éval d'un de ses chapitres (message sous la carte) ; la veille, `revisionDuJour()` reprend aussi
    les cartes déjà sues de ces chapitres prévues après l'éval et pas revues depuis 3 jours.
  - **Révision des flashcards, aides à l'essai** (2026-11-30, demandé « on va tester ») : jauge « 0/3 … Sue » au-dessus
    de la carte (`joursReussis()` de `lib/parties.ts` : jours différents réussis de tête depuis le dernier oubli,
    réussite répétée de Rawson et Dunlosky) ; mots clés retrouvés et oubliés sous « Tu as écrit » (`comparer()`,
    seulement si l'élève a écrit, zéro effort sinon) ; « Dans ta fiche » repliable sous la carte retournée
    (`contexteCarte()` : section la plus proche par mots rares, deux points ; ouvert d'office pour une carte ratée
    qui revient), sans quitter la séance ; « Avant de te noter : peux-tu le justifier par un
    exemple daté ? » seulement en histoire, géo ou HGGSP, sur une question générale (En quoi, Pourquoi, Comment, Quelles
    sont…) sans année dans la question (`demandeUnExemple()` ; 2026-12-02 : n'avait pas de sens sur la Bastille, déjà datée,
    ni sur Pot-Bouille).
  - Oublis (`oublis` d'une carte, « À revoir » sur une carte déjà sue) ; **sangsue** à 6
    (`estSangsue()`) : bandeau dans la révision (Demander une explication, Suspendre) et liste
    dans les statistiques.
  - **Suspendre** (`suspendue`, `estDue` l'exclut ; étiquette « Suspendue » dans le chapitre,
    réactivation dans les statistiques) et **Annuler** la dernière réponse (pile en mémoire
    dans le store, `annulerRevision()`, 30 au plus ; bouton ↶ dans la révision et sur l'écran
    de fin).
  - Page **`/statistiques`** (`app/statistiques/page.tsx`, liens depuis Travail, l'accueil et la
    fin d'une séance) : aujourd'hui, série, réussite réelle 30 j, à revoir cette semaine,
    calendrier de 18 semaines (une teinte cuivre, colonnes élastiques), prévision 30 jours en
    barres (toucher une barre), répartition solides / en cours / nouvelles, révisions sur
    mesure (`/travail?r=ratees`, `r=avance` : `cartesRateesAujourdhui()`, `cartesEnAvance()`),
    sangsues, suspendues, réglages et ajustement.
  - Pas fait (dit à l'utilisateur) : étapes d'apprentissage en minutes, textes à trous et
    cartes inversées créés par l'élève, images masquées, audio.
  Les flashcards sont mélangées à chaque séance (`melanger()` dans
  `components/travail/Revision.tsx`, demandé le 2026-11-14), quelle que soit
  l'entrée (chapitre, révision du jour, préparer un DST).
- Design : deux thèmes définis par des variables CSS dans `app/globals.css`
  (`:root` = clair M5, `:root[data-theme="dark"]` = sombre M4), exposées à
  Tailwind (`bg-bg`, `bg-surface`, `text-ink`, `text-muted`, `bg-accent`,
  `text-on-accent`, `bg-blush`…). Ne jamais coder `text-white` ou une couleur
  en dur : utiliser ces jetons pour que les deux thèmes fonctionnent.
  - Clair : blush `#f8f1ee`, blanc, anthracite `#2a2a2d`, terracotta
    `#b5573d`, rose `#e6bfb5`, cuivre `#c98b6b`. Sombre : fond `#242426`,
    cartes `#2f2f32`, texte `#f4e7e2`, accent cuivre `#dba283`.
  - Titres en Fraunces (graisse 500), texte en Outfit, touches manuscrites en
    Caveat (classe `font-hand`), petits titres en capitales (classe
    `surtitre`), dégradé cuivré (`copper-bg`, `copper-text`).
  - Le thème choisi est gardé dans `localStorage` (`luno-theme`) et appliqué
    par un script en ligne dans `app/layout.tsx` avant l'affichage.
  - Changement de thème (`changerTheme()` dans `AppShell.tsx`, 2026-11-11) :
    sur ordinateur, le nouveau thème s'ouvre en cercle depuis le bouton (View
    Transitions) ; sur téléphone (et sans cette API), les couleurs glissent (classe `theme-glisse`). Le logo (disque
    blush + disque anthracite décalé) fait un tour en passant par la pleine
    lune, avec un halo cuivré, en animations natives (`element.animate`,
    transform et opacity seulement), décalé pour attendre le cercle. Sur
    téléphone, n'animer que transform et opacity.
    **Sur téléphone, plus de View Transitions** (2026-11-27, vidéo de l'utilisateur) : la barre d'état de Safari
    se teinte d'après la vraie page, cachée sous les captures pendant le fondu, et changeait une demi-seconde
    après Luno ; les couleurs glissent donc dans la vraie page (`theme-glisse` : les variables du thème sont déclarées en `@property` et animées sur la racine seule, transitions des éléments coupées ; animer `color` sur chaque élément faisait traîner le texte hérité). Safari ne relit pas la barre quand seules les variables glissent (barre restée claire) : `rafraichirBarre()` pose le fond final en dur deux images et remplace les metas à la fin. La meta `theme-color` suit le
    thème choisi (`couleurBarre()`, et dans le script de `layout.tsx`), pas celui du système. Disque du logo
    découpé par `clip-path`, pas `overflow-hidden` (Safari perd l'arrondi quand l'ombre est animée).
    Pour filmer une animation, ralentir la page (`Animation.setPlaybackRate`
    et `requestAnimationFrame`) : les captures sont trop lentes sinon.
  - Couleurs de matière : `pastel()` et `var(--mix-fg)` les adaptent au thème.
  - Emoji de matière : toujours par `<Emoji e={…} />` (`components/Emoji.tsx`),
    qui dessine les drapeaux 🇬🇧 (LVA) et 🇪🇸 (LVB) en SVG, car Windows ne les
    affiche pas.
  - `html` et `body` ont `overflow-x: clip` : le glissement d'entrée d'une page
    (24 px) faisait dézoomer le téléphone.
  Interface entièrement en français, noms de code en français.

## Principes des contenus et des quiz (tirés de nos échanges, valables partout)

1. **Penser comme le prof** : sa méthode, ses notations, ses conversions (chaque unité
   convertie, jamais « × 3,6 ») ; une méthode générale fixe, plus une méthode par type
   d'exercice, jamais fondues.
2. **Pertinence d'abord** : ne garder que ce qu'un prof peut demander. Pas de carte sur
   les logiciels de TP, les anecdotes, les chiffres de sondage ; méthodes dans la fiche,
   pas en Déf ni en quiz (`hors-quiz.ts`).
3. **Une question se comprend seule** : un terme à définir ou une vraie question qui
   nomme son sujet (« Que signifie concrètement la 2e loi de Newton ? »), jamais un
   titre elliptique ni une date nue.
   **Le verso dit d'abord ce que c'est** (2026-12-02, « Les Montagnards » : « pas bcp de sens ») : « Groupe de
   députés de la Convention… », « Application qui… », puis les traits ; jamais seulement des détails (bancs,
   date d'invention). Fait pour Girondins, Montagnards, Plaine, World Wide Web, puis le 2026-12-13 « Loi des suspects »
   (« Loi votée par la Convention qui… ») et « Tableau d'avancement » (« Tableau qui donne… », gardé hors du mot pour mot).
   **Pas de description spatiale sans image** (2026-12-02 : « soit tu mets la photo à côté, soit rien du tout ») :
   où l'on siège, ce qui est en haut ou à gauche d'un plan, d'une carte ou d'un tableau, seulement avec le
   schéma ou l'image à côté ; sinon on l'enlève (bancs de la Convention retirés des cartes, fiche et QCM ;
   l'onglet Déf garde le texte de la prof mot pour mot).
4. **La réponse ne se devine pas** : le verso ne redit pas le recto ; les mauvaises
   réponses d'un QCM viennent du même chapitre, sont de forme proche et jamais des
   paraphrases de la bonne ; le mot caché est un mot du cours.
5. **Une notion, une seule fois** : notion commune à deux chapitres = même entrée de Déf
   et même carte ; pas deux cartes qui disent la même chose.
6. **Juger le fond, pas la forme** : une formule juste (Δv⃗ = 0⃗, a/b, indices tapés)
   vaut une bonne réponse ; une reformulation qui garde le sens est acceptée ; l'élève
   valide lui-même.
7. **Faire ressortir l'essentiel** : `==…==` (gras), une ou deux fois par section ;
   textes longs acceptés.
8. **Généraliser les erreurs** : « Mes erreurs » donne la règle réutilisable, pas
   seulement la faute.
9. **Vérifier** : refaire chaque calcul et chaque bonne réponse (« les IA font des
   erreurs »), signaler les coquilles du prof sans les recopier.
10. **Ne jamais faire un devoir noté à sa place** : méthode et exemples parallèles.
11. **Ne pas rassurer à tort** (élève testeur, 2026-11-15) : se tester vaut mieux que relire ;
    une notion n'est sue qu'après un rappel de tête un autre jour ; l'élève qui se note
    elle-même est guidée par les mots clés ; un QCM dont la réponse se devine à sa forme ne
    mesure rien (mieux vaut pas de QCM que de mauvais intrus).
12. **Fidèle au prof jusqu'au programme** : ce que le prof dit hors DST (le ressort) sort de
    Déf et des flashcards et reste en détail de fiche.
14. **Ne jamais inventer une citation** (2026-11-26 : « n'invente SURTOUT pas des citations ») : une citation
    d'un texte littéraire vient du texte étudié recopié dans Luno ou des notes de cours de l'élève ; sinon elle est
    marquée « à vérifier dans ton recueil » (`origineCitation()` de `contenu/dissertations.ts`, étiquette sous chaque
    citation de la dissertation). Vérifier sur le texte intégral quand c'est possible (fr.wikisource.org est autorisé
    dans l'environnement depuis le 2026-11-26 ; toutes les citations de Rimbaud ont été vérifiées ce jour-là).
15. **Estimer le temps de façon réaliste** (2026-11-30 : « 51 notions en 10 min », « faut que tu apprennes à
    estimer le temps ») : toute durée se calcule d'après la quantité de travail (1,5 min par notion, 30 s par date,
    40 s par point de fiche, 1,5 min par définition ; un exercice = le temps de le chercher plus la moitié pour la
    correction ; un sujet blanc = la durée de l'épreuve + 20 min), jamais une durée fixe ; un titre dit ce qui tient
    dans ce temps (« 7 notions sur 51 »), et si le temps choisi ne suffit pas, on le dit. Vaut aussi pour la `duree`
    des leçons (environ 2 à 3 min par étape).
17. **Copier la mise en page et les phrases du prof** (2026-12-13, tableau d'avancement : « le but, c'est que Luno
    soit pareil que mon prof ») : quand il montre une copie corrigée, reprendre sa notation (nᵢ), sa disposition
    (lignes et colonnes du tableau) et ses phrases types, dans les grilles comme dans les corrigés.
16. **Dates en calendrier grégorien** (2026-11-30 : « enlève floréal, thermidor… ; si je connais 28 juillet 1794,
    ça devrait être assez ») : jamais de date du calendrier républicain (ni « 9 thermidor an II », ni « 18 floréal
    an II », ni « 28 floréal an XII ») ; seulement la date grégorienne. Exceptions : quand c'est le nom de
    l'événement (« coup d'État du 18 brumaire », avec sa date grégorienne), le nom d'une constitution (« de l'an
    III ») ou d'un groupe (« thermidoriens »). Appliqué le jour même au H1 (fiches, Express, cartes, Déf, dates,
    exercices, sujets corrigés ; version 13).
13ter. **Accorder les mots de l'interface** avec ce qu'ils désignent (2026-11-24 : « Ce qu'il fait »
    pour Mme Juzeur) : féminin, pluriel pour un couple ou une famille (`pronoms()` dans `Oeuvre.tsx`).
13bis. **Fiches : une par sujet seulement si le chapitre est lourd** (2026-11-24) : sinon une seule
    fiche ; titres de fiches courts, sans emoji.
13. **Commenter un texte (français, et toute analyse de document)** (tiré de son DST de
    français corrigé, 2026-11-19) : une idée = une citation analysée (procédé exact, puis
    pourquoi, comment, quel effet), jamais un relevé seul ni une généralité ; analyser ensemble
    ce que le texte relie ; rien sans preuve dans le texte (pas de surinterprétation : d'abord
    le sens simple) ; mesurer l'héritage avant de dire « original » ; toujours commenter la fin ;
    chaque partie répond à la problématique, la conclusion rappelle le contexte.
    Quand le prof propose **deux lectures** d'un texte (la plus simple, puis une autre, ex. Vénus
    parodiée / prostitution et critique des bourgeois, 2026-11-20), les garder séparées et
    nommées (« Première lecture », « Deuxième lecture »), sans les fondre dans une seule idée
    ni dans la problématique.
    **Expliquer une citation** (2026-12-04, fiches imprimables) : le procédé en quelques mots seulement ; l'essentiel est
    **l'effet produit et ce que l'auteur veut dire** (« → … »), mis en avant. Vaut pour toute fiche, carte ou corrigé.
    **Pas de remplissage** (2026-12-04) : quand il demande « plus de matière », n'ajouter qu'une remarque qui apporte une
    idée absente de la fiche ; retirer ce qui redit une autre remarque ou surinterprète (ex. « tête nue » = convenances).

## Ajouter du contenu (cours envoyés par l'utilisateur)

L'utilisateur transmet une demande qui commence par `[Luno] Nouveau cours`
ou `[Luno] Nouvelle leçon` : collée dans le chat (bouton « Copier la
demande » du site), ou déposée en ticket GitHub (lire avec
`gh api "repos/pe4kk/project-luno/issues?state=open"`). Il peut aussi envoyer
un PDF ou une photo directement dans le chat.

- **Cours** : ajouter une entrée à `contenu/bibliotheque.ts` au format de
  `contenu/physique-mouvement.ts` : `id` stable, `version: 1`, matière (reprendre
  exactement le nom indiqué, la reprise compare les noms), titre du chapitre,
  `definitions` (onglet « Déf », entre Cours et Flashcards, recopiées mot pour
  mot dans l'ordre du cours, format `DefinitionCours`, modèles dans
  `contenu/definitions.ts` ; voir la **règle de Déf** ci-dessous), 10 à 20 flashcards, fiche dont chaque
  point porte `n` de 1 (essentiel) à 5 (détail), et 15 à 20 exercices variés (types dans `lib/types.ts`) : QCM à
  quatre choix, `vraiFaux`, `trou` (texte avec « ___ », réponses acceptées),
  `ordre` (éléments donnés dans le bon ordre, idéal pour les chronologies),
  `ouverte` (question et corrigé, l'élève s'auto-évalue). Une série pioche
  tour à tour dans chaque type. **Notation des formules**
  (`components/Formule.tsx`) : vecteur = flèche combinante U+20D7 après la
  lettre (« v⃗ᵢ », « MM'⃗ »), dessinée en SVG ; fraction =
  `{{numérateur // dénominateur}}` (sans parenthèses autour), affichée
  superposée ; indice en lettres = `v_f`, aussi après une flèche (`R⃗_N`,
  `F⃗_A→B`) ou une lettre grecque (`ρ_fluide`). Ne pas utiliser ces notations dans
  les réponses acceptées d'un `trou`. Tout nouvel affichage de contenu doit
  passer par `formule()`, et tout texte brut (aria-label…) par `texteBrut()`.
  Les unités restent en ligne (m·s⁻¹, N/kg). Une nouvelle `version` met à jour
  le verso et le schéma des flashcards déjà reprises, en gardant la progression.
  **Schémas** (demandé le 2026-11-11 : il les trouve essentiels pour
  comprendre) : redessiner les schémas des PDF du prof, minimalistes, en
  données (`Schema` dans `lib/types.ts`, dessiné par `components/Schema.tsx`) :
  `fleche`, `point` (rond ou croix de chronophotographie), `trait` (courbe
  lissée), `cercle`, `rect`, `texte` (`main: true` = annotation manuscrite),
  `axes`, `sol`, `ressort`. On les met sur un point de fiche (`schema`), une
  flashcard (affiché avec la réponse) ou une étape de leçon. Couleurs :
  vitesses en `encre`, Δv⃗ en `accent`, forces en `cuivre`, constructions en
  `doux`. Ceux de physique sont dans `contenu/schemas-physique.ts` (21
  schémas). Toujours les vérifier en capture, clair et sombre, ordinateur et
  téléphone : les textes manuscrits débordent vite. **PDF du prof** : les copier dans
  `public/documents/<matière>/` et les déclarer dans `documents` du chapitre ;
  ils sont publics (le dépôt l'est). Rester
  fidèle au cours fourni, niveau lycée. Pour corriger un chapitre publié,
  augmenter `version`.
- **Règle de Déf** (tirée de ses réponses sur des exemples du chap. 9 et 13, le
  2026-11-14) :
  - Dans Déf, en `definition` : les **termes qu'un prof peut demander de définir**
    (système, référentiel, chronophotographie, vecteur déplacement, force…).
  - Une notion qui n'est qu'un **cas ou une précision d'une autre** se fond dans sa
    définition (« point matériel » fait partie de « système » ; « système ponctuel »
    aussi).
  - **Formules, lois et constructions qui s'écrivent en formule** (vitesse moyenne,
    2e loi de Newton, méthode d'Euler) : type `formule` ou `loi`, triées à part
    (filtre « Formules et lois »). Propriétés et théorèmes : filtre « Propriétés ».
  - **Flashcard seulement, pas dans Déf** : les mots-catégories (« cinématique ») et
    les classements ou listes de cas (« caractérisation du mouvement »).
  - **Méthodes** (Euler comme démarche, méthode générale de rédaction, méthode
    descendante…) : dans la **fiche**, jamais dans Déf (`DEF_PC_METHODE` est vide).
  - Une **notion commune à deux chapitres** = une seule entrée, la même constante
    mise dans les deux (`SYSTEME`, `REFERENTIEL`, `TRAJECTOIRE` dans
    `definitions.ts`), et une seule carte identique (même recto, même verso :
    `CARTE_SYSTEME`, `CARTE_REFERENTIEL`). Deux cartes identiques avancent ensemble
    (`majCarte` dans `lib/store.ts`) et ne passent qu'une fois quand on révise
    plusieurs chapitres (révision, Apprendre, interro blanche). Pour retirer une carte
    publiée, `cartesRetirees` du chapitre (rectos) et augmenter `version`.
  - Son prof tolère sans doute de légers changements de formulation si le sens est
    gardé (à confirmer après l'interro du 16/11).
- **Rectos des flashcards : compréhensibles seuls** (demandé le 2026-11-14 : en QCM,
  « Ce que signifie la 2e loi » ne disait pas de quoi on parlait). Un recto est soit
  un terme à définir (« Système », « Référentiel galiléen »), soit une vraie question
  qui nomme son sujet (« Que signifie concrètement la 2e loi de Newton ? », « Quelle
  est l'unité d'une force ? »), jamais un titre elliptique (« Unité de force », « La
  Lune et la 2e loi »). Éviter deux cartes qui disent presque la même chose. Pour
  reformuler une carte publiée sans perdre la progression : l'ajouter à
  `contenu/renommages.ts` (ancien recto → nouveau) et augmenter `version`. Le QCM du
  mode Apprendre prend ses mauvaises réponses dans le même chapitre d'abord, de
  longueur proche, et écarte les versos trop proches de la bonne réponse. Pour une
  carte de vocabulaire (recto qui n'est pas une question), le QCM est **inversé** si
  le verso redit le mot (sinon une fois sur trois) : la définition, mots du recto
  cachés par « … », et quatre notions au choix, les voisines d'abord. Le mot caché du
  texte à trous est un mot du vocabulaire du chapitre (mots des rectos), jamais un mot
  du recto de la carte, un adverbe ou un mot banal ; s'il n'y en a pas, la carte saute
  le palier « Compléter ». Pas de carte sur ce qui ne tombe pas en éval (logiciels de
  TP comme Aviméca, Regressi : carte retirée le 2026-11-14, « typiquement inutile »). Éviter quand même qu'un verso redise son
  recto (« … : c'est la vitesse limite »).
- **Quiz : seulement ce qui est pertinent** (demandé le 2026-11-14) : avant de poser une
  carte en quiz (mode Apprendre), se demander « le prof peut-il le demander en interro
  de cours ? ». Dans le quiz : définitions, lois, formules, propriétés. Hors quiz
  (restent en flashcards) : méthodes de rédaction, astuces d'exercices, applications,
  reformulations d'une carte déjà posée, détails hors DST. Liste dans
  `contenu/hors-quiz.ts` (`CHAPITRES_HORS_QUIZ`, `CARTES_HORS_QUIZ`) ou `horsQuiz: true`
  sur la carte (format des réponses de la tâche planifiée).
- **Leçon** : ajouter une entrée à `contenu/lecons.ts` (étapes courtes, un
  exemple, une question « Vérifie-toi » par étape).
- Contenus publiés : `hggsp-theme4.ts`, `francais-rimbaud.ts`,
  `physique-mouvement.ts`, `physique-methode.ts` (fiche « Rédiger comme ton
  prof l'attend » et leçon guidée du même nom), `maths-derivation.ts`
  (chapitre et leçon guidée ; schémas calculés dans `schemas-maths.ts`),
  fiche d'exercices de M. de Vismes « Fonction dérivée » (29 énoncés : produit, quotient, problèmes ; 2026-12-01) et
  la feuille « Exercices dérivation et tangentes » (photo recadrée en PDF, 8 énoncés, 2026-12-02) dans
  `documents` du chapitre (`public/documents/maths/`, version 9 ; ne pas la corriger à sa place),
  `maths-calculatrice.ts` (leçon méthode « Calculatrice · TI-83 Premium CE », 2026-11-30 : sa calculatrice est une
  TI-83 Premium CE Édition Python ; chaque étape refaite par lui sur photos et vidéo : touche (−), PlySmlt2, menu
  « CALCULER » (image, racine, minimum, maximum, dy/dx ; « Borne gauche ? », « Borne droite ? », « Valeur initiale ? »,
  résultat « Zéro »), dessin › Tangente( ; taper la valeur au clavier plutôt que les flèches ; touche « résol », table et
  effacement des dessins pas encore testés), `histoire-terreur.ts` (Histoire-Géo, « La Convention et la Terreur
  (1792-1794) », 2026-11-13, d'une vidéo du PDF du prof : 18 définitions, 16 dates,
  18 flashcards, 19 exercices, carte du manuel et 4 gravures ; précisions signalées :
  calendrier républicain décrété le 5 octobre 1793, esclavage rétabli le 20 mai
  1802, Directoire en octobre 1795 seulement), `physique-oxydoreduction.ts`
  (Physique-Chimie, « Chap. 4 · Les réactions d'oxydoréduction », 2026-11-13, de 3
  photos du polycopié : 10 définitions et méthodes, 16 flashcards, fiche, 18
  exercices, 2 problèmes et 1 calcul sur d'autres couples que ceux du cours, 2
  schémas `SCHEMA_COUPLE` et `SCHEMA_TRANSFERT` ; formules chimiques en Unicode,
  Cr₂O₇²⁻, jamais `_`). **Méthodes** (demandé le 2026-11-12 : dans Apprendre, pas dans Travail) :
  leçons avec `methode: true`, rangées sous « Méthodes » dans Apprendre, avec
  `documents` (PDF du prof, affichés au début) et `entrainement` (lien de fin vers
  S'exercer). `hggsp-methode.ts` : « L'étude critique de document(s) » et
  « Réussir la dissertation » (fiches du prof dans `public/documents/hggsp/`) ;
  leurs problèmes à rédiger (étude critique de l'article 11 de 1789, 1789 / 1881,
  dissertation « L'État face à la liberté de l'information », atelier de
  problématique) sont rattachés au chapitre « Thème 4 · Axe 2 ». Les anciens
  chapitres « Méthode · … » d'HGGSP sont dans `PUBLIES_RETIRES`
  (`contenu/bibliotheque.ts`) : effacés au chargement et à la synchro. Pour une
  nouvelle méthode, écrire une leçon, pas un chapitre.
- **Dates publiées** (`contenu/evenements.ts`) : chaque entrée crée un DST
  `pub-<id>` chez tous les utilisateurs, rattaché aux chapitres publiés
  indiqués par leur `id`. Une date supprimée par l'utilisateur ne revient
  pas, sauf si sa `version` augmente. Publiées : interro de PC et DM du
  16/11/2026.
- Ses anciennes fiches faites dans d'autres conversations sont des documents
  Claude Docs visibles avec l'outil Artifact (`action: list`), à lire avec le
  connecteur Claude Docs. Déjà repris : « HGGSP Thème 4 » (fiches courtes et
  complètes) dans `contenu/hggsp-theme4.ts` ; « Rimbaud, Cahiers de Douai »
  dans `contenu/francais-rimbaud.ts`. Pas encore repris, à proposer : « La
  cellule » (SVT), « Éléments chimiques & cristaux », « Dilution et
  absorbance », carnet de vocabulaire EN·ES.
- **Tâches (« À faire »)** : elles vivent dans le navigateur de l'utilisateur,
  Claude ne peut pas y écrire. Quand il dicte ses tâches dans le chat, lui
  répondre par une liste propre (une tâche par ligne, dans un bloc de code)
  qu'il colle dans l'onglet avec « Coller une liste ». Une date entre
  parenthèses en fin de ligne, « (13/11) » ou « (ven. 13/11) », devient
  l'échéance. Depuis le 2026-11-14 (maquette A choisie), l'échéance est aussi
  reconnue dans le texte (`lib/echeance.ts`, `reconnaitreDate()` : jours entiers ou
  abrégés avec point ou numéro, « demain », « après-demain », « 20/11 » ; un jour =
  le prochain de ce nom, aujourd'hui exclu sauf « ce samedi » ; la mention la plus
  à droite l'emporte) : la page groupe par jour (En retard, Demain, « Lundi 16 »…,
  Sans date), souligne le mot reconnu en cuivre, montre l'échéance reconnue sous le
  champ, et propose « Mettre au jeu. 19/11 » pour les anciennes tâches sans date
  (pas d'attribution automatique : on ne sait pas quand elles ont été écrites).
- **Calendrier du lycée** : `contenu/calendrier.ts` contient les DST de
  Première 2026-2027 relevés sur une photo du document du lycée (sans les
  heures). Relevé revérifié le 2026-11-10 sur la photo agrandie, ligne par
  ligne : dates et durées conformes. Les DST de Première tombent le jeudi ;
  les autres jours sont des rattrapages, oraux blancs ou semaine de bac blanc.
  **Ajouté tout seul à la première visite** (chaque navigateur a ses propres
  données : rien ne passe du téléphone à l'ordinateur), avec les matières
  `parDefaut` : tronc commun, bac blanc, HGGSP et Physique-Chimie. Chacun
  change ses matières dans la page Calendrier ;
  les DST repris ont un identifiant `cal-<rang>` : ne pas réordonner la liste,
  ajouter à la fin, sinon les ajouts des utilisateurs (heure, chapitres liés)
  se décalent. Les EAF de juin n'y sont pas, faute de date.
- Pousser sur `main` : le site se redéploie et chaque navigateur reprend le
  nouveau contenu à la visite suivante. Tout le monde le reçoit.
- Fermer le ticket GitHub correspondant si la demande en venait.

## Environnement

- **Projet public séparé** (2026-11-29) : `pe4kk/luno-app` (privé), copie nettoyée du code
  pour une future appli publique (connecteur Claude / ChatGPT, bibliothèque commune). Il a
  son propre `CLAUDE.md` et n'aura pas le même Supabase. Ne rien y recopier sans demande.
- Sessions cloud Claude Code, dépôt `pe4kk/project-luno`, branche `main`
  (on pousse directement sur `main`, l'utilisateur travaille seul).
- Environnement cloud dédié : **`project-luno`** (créé le 2026-11-10), à
  sélectionner au lancement de chaque nouvelle session. Réseau limité aux
  registres de paquets ; son script de démarrage lance `npm ci` dans le dépôt.
  Le script n'a pas encore été éprouvé sur une session neuve : si
  `node_modules` est absent au démarrage, lancer `npm ci` à la main et le
  signaler.

## Commandes utiles

- `npm run dev` : serveur de développement (port 3000).
- `npm run build` : génère le site statique dans `out/`. Pour le tester :
  `cd out && python3 -m http.server 3210`.
- `npm run lint` et `npx tsc --noEmit` : vérifications.
- Vérification visuelle : script Playwright qui charge l'exemple et parcourt
  tous les onglets (à réécrire au besoin, il n'est pas dans le dépôt). Toujours
  vérifier aussi en téléphone (`devices['iPhone 13']`) : la barre du bas est
  fixe, donc tout bouton d'action doit rester visible au-dessus d'elle.

## Mise en ligne

- Adresse prévue : https://pe4kk.github.io/project-luno/ (GitHub Pages,
  branche `gh-pages`, dossier racine).
- `.github/workflows/deployer.yml` reconstruit le site et remplace la branche
  `gh-pages` à chaque push sur `main` (build avec `GITHUB_PAGES=true`, qui
  active le préfixe `/project-luno`). Rien à faire à la main.
- GitHub Pages s'est activé tout seul au premier push de `gh-pages`
  (2026-11-10) et les déploiements sont passés au vert (`gh run list`).
  L'adresse `github.io` n'est pas joignable depuis une session cloud : seul
  l'utilisateur peut confirmer que la page s'affiche. Non confirmé à ce jour.

## Décisions prises

| Date | Décision | Raison |
|------|----------|--------|
| 2026-11-10 | Mémoire du projet tenue dans `CLAUDE.md` à la racine | Chargé automatiquement à chaque session |
| 2026-11-10 | Données personnelles dans le navigateur (`localStorage`), avec sauvegarde et restauration par fichier | Pas de comptes pour l'instant |
| 2026-11-10 | Pas d'API payante : Claude rédige les contenus et les publie dans `contenu/` | Choix de l'utilisateur, pour ne rien payer en plus |
| 2026-11-10 | Site statique sur GitHub Pages, déploiement automatique | Gratuit, pas de serveur à gérer |
| 2026-11-10 | Suppression annulable plutôt que demande de confirmation | Critique de design, « corrige tout » demandé par l'utilisateur |
| 2026-11-11 | Grand écran : contenu élargi et panneau « Aujourd'hui » aligné | Choisi par l'utilisateur parmi 6 maquettes (A, B, C, A+B, A+C, A+B aligné) |
| 2026-11-11 | Fond du thème sombre uni, sans halo | Le halo terracotta en haut à droite le gênait |
| 2026-11-11 | Synchro par comptes Supabase (adresse + mot de passe, sans mail de confirmation), toutes les données | Choix de l'utilisateur ; le mot de passe évite les mails (limités par Supabase) et marche dans l'app installée sur l'iPhone |
| 2026-11-12 | Pas de style « Liquid Glass » (verre d'iOS 26) pour les onglets et curseurs | Maquettes A à D montrées, il n'a pas aimé |
| 2026-12-05 | Pas de lien avec École Directe | Ses profs n'y mettent presque rien ; API non officielle, mot de passe à stocker, double authentification : le jeu n'en vaut pas la chandelle |

## État d'avancement

- 2026-11-10 : site complet en ligne, deux thèmes, vérifié dans un navigateur
  sur ordinateur et en émulation iPhone 13 (aucune erreur) :
  - Accueil : prochain DST avec bouton « Réviser » vers le chapitre lié,
    cartes à revoir aujourd'hui, matières, bandeau pour effacer l'exemple.
  - Calendrier : toucher un jour ouvre le détail du jour ; DST liés à des
    chapitres ; suppression annulable.
  - Travail : matières et chapitres modifiables ; cours ; flashcards
    modifiables avec répétition espacée ; fiche à curseur instantané.
  - Apprendre : leçons rédigées (une leçon de démonstration, la
    photosynthèse) et formulaire de demande.
  - S'exercer : exercices rédigés, sinon QCM tirés des flashcards.
  - « Mes données » : sauvegarde, restauration, effacement.
  - Installable sur l'écran d'accueil du téléphone ; icône croissant cuivré.
- Suite à une critique de design (2026-11-10), tous les points relevés ont
  été corrigés. Rien n'a été testé avec de vrais utilisateurs ni sur un vrai
  téléphone.
- Contenus publiés : HGGSP Première, thème 4 (introduction, axe 1, axe 2 :
  64 flashcards, 27 exercices, fiches à cinq tailles). Le prochain DST de
  HGGSP est le 19/11/2026 ; rien ne dit qu'il porte sur ce thème.
- Français Première : Rimbaud, Cahiers de Douai (30 flashcards, 12
  exercices, fiche à cinq tailles).
- Calendrier des DST de Première 2026-2027 disponible à l'import (47 dates).
- Onglet « À faire » (`app/taches/`, 2026-11-10) : ajout direct, collage
  d'une liste, cocher et décocher, échéance facultative, aperçu à l'accueil.
- 2026-11-11 : données d'exemple retirées du site (boutons, bandeaux,
  chapitre « Dérivation ») ; `normaliser()` efface les anciennes données
  `ex-…` des navigateurs (format version 3), en gardant une matière d'exemple
  si un vrai DST ou chapitre s'y rattache. Le 2026-11-11, l'utilisateur
  voyait encore les exemples sur son ordinateur : ils venaient de la toute
  première version, sans préfixe (`m-maths`, `c-deriv`, `d1`…). Ils sont
  maintenant reconnus aussi (`ANCIENS_EXEMPLES`, format version 4). Leçon
  d'exemple « photosynthèse » retirée. Physique-Chimie : trois chapitres
  (Chap. 9, Chap. 13, les forces ; « Chap. 13 » et non « 11 » comme dans le mail du prof,
  corrigé le 2026-11-20 ; ids `pc-1re-chap11-*` gardés pour la progression) avec les cinq PDF du prof, 67 flashcards,
  55 exercices. Le mail du prof (reçu le 2026-11-11) confirme : interro de
  cours d'1 h le lundi 16/11/2026 sur chap. 9, chap. 13 et les trois fiches
  méthode ; DM à rendre le même jour (ex. 1 cas 2 et 3, ex. 4 de la fiche
  d'exercices du chap. 13, à rédiger sur feuille). Quatrième chapitre « Fiche
  d'exercices et DM » : énoncé (converti du .docx en PDF) et correction du
  prof, exercices tirés des parties corrigées, pistes de méthode pour le DM.
  **Ne pas rédiger le DM à sa place** : la correction du prof ne le contient
  pas, et il doit le faire lui-même. Coquille relevée dans la correction
  (ex. 6 : 1,6 × 10⁻² au lieu de 16 m·s⁻¹). Deux erreurs relevées dans les fiches du prof et
  signalées dans le contenu : Euler présenté comme allemand du XIXe siècle,
  et P⃗ = −R⃗N attribué à la 3e loi.
- 2026-11-11 : vraies flèches de vecteur et fractions superposées dans tous
  les contenus de physique ; 21 schémas explicatifs repris des cours et
  fiches méthode du prof (fiches, 21 flashcards, leçon de rédaction).
- 2026-11-11 : Mathématiques (spécialité), séquence 2 « Dérivation », repris
  de 15 photos (polycopié du prof, fiches d'exercices Transmath 1re,
  démonstrations du cahier) : 25 flashcards, fiche à cinq tailles avec 5
  schémas, 26 exercices parallèles (pas les corrigés de ses fiches), leçon
  guidée en 9 étapes. Coquille du polycopié signalée : |x − y| ≥ ||x| − |y||
  (écrit « > »). DST de maths au calendrier : 12/11 (1 h) et 03/12 (2 h) ;
  on ne sait pas s'ils portent sur la dérivation.
- 2026-11-12 : onglet « Déf » dans chaque chapitre, rempli pour les 9
  chapitres publiés (environ 100 définitions et propriétés, recopiées des PDF
  et polycopiés ; pas pour « Fiche d'exercices et DM »), cherchable dans
  Recherche. L'onglet Déf n'apparaît que si le chapitre a des définitions
  (demandé le 2026-11-12). Drapeaux pour LVA et LVB (matières existantes mises à jour au
  chargement). Bouton photo, appareil photo et PDF visibles dans Apprendre et
  Mes erreurs.
- 2026-11-11 : barre d'onglets mobile redessinée (fond translucide, pastille
  cuivrée qui glisse), page Recherche (sans accents ni casse, dans tout le
  contenu), exercices variés (cinq types), matières sur deux colonnes sur
  téléphone.
- Idées proposées le 2026-11-10 et pas encore demandées : planning de
  révision automatique avant un DST, export des DST vers le calendrier du
  téléphone, vacances scolaires, notes et moyennes, flashcards inversées,
  espace bac de français, impression PDF, hors connexion.
- 2026-11-11 : synchronisation entre appareils en ligne (table créée,
  confirmation par mail désactivée). Pas encore confirmée par l'utilisateur
  sur ses appareils.
- Pas encore fait : tests automatisés dans le dépôt.

## Prochaines étapes

- **Séances d'exercices corrigés** (2026-12-13, chimie chap. 3 et 4) : compte rendu, erreurs qui reviennent et
  exo en cours (énoncé, corrigé, où il s'est arrêté) dans `rapports/seances/2026-12-13-exos-chimie.md`. À relire
  avant toute nouvelle séance d'exercices ; il voulait reprendre l'exo 2 à la question 2.

0. Découverte du jour : vérifier après le passage de 6 h du 19/11 qu'elle s'affiche chez lui
   (il doit d'abord toucher « Activer » sur l'accueil) et que l'image et les sources sont justes.
   Exos types : il enverra peut-être les exercices de ses profs ; si oui, les mettre à
   la place des sujets inspirés de manuels (`source: "Exercice du prof"`). Tester une
   explication de bout en bout avec son compte (réponse de la tâche planifiée affichée).

1. Proposer de reprendre ses autres fiches existantes (voir « Ajouter du
   contenu ») et traiter les nouveaux cours qu'il envoie.
2. Obtenir sa confirmation que le site en ligne s'affiche bien sur son
   téléphone, et ses retours.
3. Lui faire vérifier la synchro entre son téléphone et son ordinateur.
4. Tâche planifiée des demandes : vérifier qu'elle tourne (`list_triggers`)
   et que les réponses arrivent bien chez lui.

## Préférences de l'utilisateur

- (2026-12-28) **Annoncer le coût d'une grosse tâche avant de la lancer**, en part de sa limite d'abonnement (plusieurs
  agents, boucle de tours, long travail) : dire en une phrase combien d'agents et de tours, l'ordre de grandeur en
  tokens, si ça risque d'entamer sérieusement sa limite hebdomadaire, une version moins chère, puis attendre son accord.
  Claude ne voit pas son compteur : ne jamais inventer un pourcentage. Repères mesurés sur les 18 tours du palais mental :
  3,08 milliards de tokens en deux jours (98 % de relectures du cache), 76 agents ; un agent modeleur ≈ 43 M, un juge
  ≈ 19 M, un tour avec 3 ou 4 agents et deux juges ≈ 210 à 275 M, un tour presque sans modeleurs ≈ 50 M.
- (2026-12-27) **Ne pas s'excuser** quand il rappelle une information déjà donnée : corriger, sans excuses.
- (2026-11-30) **Être honnête sur ses idées** (« si tu penses que mon idée n'est pas une bonne idée et qu'il y a des
  raisons précises, faut que tu me dises pourquoi », valable pour tout le projet) : avant de construire une demande,
  dire franchement ses limites ou ses risques, avec les raisons et les sources, et proposer mieux s'il y a mieux.
- (2026-11-11) Quand il transmet une consigne datée (mail d'un prof, DM,
  interro), **Claude ajoute lui-même la date au calendrier** dans
  `contenu/evenements.ts`, rattachée aux chapitres, au lieu de lui demander
  de le faire. Les tâches « À faire » restent à coller par lui (Claude n'y
  a pas accès) : lui fournir la liste prête à coller.
- (2026-11-26) **Dans le chat, jamais la notation de Luno** (`{{a // b}}`, `[[…]]`, `==…==`, `x_max`) : elle
  ne s'affiche pas dans l'app Claude (« je comprends rien avec tes crochets »). Écrire les fractions a / b avec
  des parenthèses, les indices en Unicode (x₀, n₀) ou en mots (x max), et dire « à encadrer » en toutes lettres.
- (2026-11-11) Il veut que Claude **utilise le skill « learn »** pour l'aider
  à apprendre : diagnostiquer avant d'expliquer, une question à la fois,
  exemples parallèles plutôt que la réponse à un travail noté. Les leçons de
  l'onglet Apprendre sont construites sur ce principe.
- Il veut des fiches qui reflètent **ce que son prof attend** (méthode de
  rédaction, encadrés, A.N.), pas seulement le contenu du cours.
- (2026-11-13) **Raisonner comme en classe, pas avec des raccourcis** : pour une
  conversion, on convertit chaque unité dans les données avant le calcul (90 km/h =
  90 × 10³ m / 3600 s), jamais « × 3,6 » ou « ÷ 3,6 » appris par cœur. Il l'a
  relevé dans la leçon sur la vitesse ; c'est général : toute méthode doit suivre
  celle du prof. Corrigé partout le 2026-11-13 (versions augmentées).
- (2026-11-13) **« Mes erreurs » : généraliser**. Pour une copie corrigée, ne pas
  décrire l'erreur ponctuelle seulement : en tirer la règle qui servira ailleurs
  (titre général, ce qui a été fait, la règle juste, une astuce). Fait pour le DST
  commun n°1 de physique (05/11, 15/20, macaron et E124) : 6 erreurs déposées par
  une demande `erreurs` prête dans son compte (chiffres significatifs des valeurs
  intermédiaires, justifier une dilution, puissances de dix, norme « par kg »,
  répondre à toute la question, lecture de graphique), avec `regle`, `rappel` et
  `theme` pour la vue « L'essentiel » (version 2 de la réponse, qui met à jour les
  erreurs déjà reprises de même titre).
- (2026-11-19) DST de français du 15/10 (commentaire de « Femme noire », 14/20) : 9 erreurs
  généralisées déposées dans « Mes erreurs » de Français (demande `erreurs` prête) et une note
  « Formulations du prof, réutilisables » dans Notes de Français (demande `cours` avec
  `meta.note`, prête). Points forts selon le prof : clarté, bonne expression, procédés cités.
- (2026-11-13) **« Mes erreurs » : deux vues, demandé** : « L'essentiel » (une ligne
  par erreur, la règle, un rappel et une étiquette, à relire en une minute avant
  l'éval ; toucher une ligne ouvre le détail) et « Détaillé » (la vue complète).
  Bascule dans `components/travail/Erreurs.tsx`, choix gardé dans `localStorage`
  (`luno-erreurs-vue`). Champs `regle`, `rappel`, `theme` d'`ErreurNotee` ; la tâche
  planifiée les remplit. Choisi parmi 4 maquettes (A).
- (2026-11-13) **Vérifier chaque exercice de physique** : il l'a demandé (« les IA
  font des erreurs »). Le 2026-11-13, les 111 exercices, 5 problèmes et 5 calculs de
  physique-chimie ont été refaits un par un : aucun résultat faux, quelques
  formulations corrigées. Chiffres significatifs d'une pente : une soustraction
  garde le nombre de décimales, une division le plus petit nombre de c.s. (k =
  1,40 / 45,0 = 3,11 × 10⁻², 3 c.s.). - (2026-11-13) **Physique : une méthode générale fixe, plus une méthode par type
  d'exercice.** Générale (ne change jamais) : titre souligné ; « Par définition de
  … » et la formule encadrée ; « avec » et les données ; « A.N. : » ; résultat final
  souligné. En plus, selon le chapitre : lois de Newton (système, bilan des forces,
  projection) ; **méthode descendante** pour les dilutions et dosages (partir de la
  formule de base, exprimer chaque inconnue, une seule expression littérale complète
  à la fin, une seule A.N.) ; demi-équations pour l'oxydoréduction (chap. 4). Ne
  jamais fondre une méthode de chapitre dans la méthode générale : chacune a sa
  section nommée dans `physique-methode.ts` (version 7), ou reste dans son chapitre.
  **Projeter sur deux axes (chap. 13, plan incliné)** (2026-11-27, cahier : exemple de Kylian en luge) : section de
  `physique-methode.ts` (version 13, fiche « Les lois de Newton ») et schéma `PLAN_INCLINE` ; 1. composantes par la
  trigonométrie (notation en colonne, zoom sur chaque vecteur), 2. ΣF⃗ = 0⃗ projetée sur (Ox) et (Oy), système de deux
  équations ; problème parallèle « La caisse sur la rampe » (f = 84 N, R_N = 2,3 × 10² N). Un DM suit : ne pas le faire.
  **Cahier recopié mot pour mot** (2026-12-03, demandé la veille du DST du 4/12 sur les composantes) : fiche « Composantes
  d'un vecteur » du chap. 13 (`pc-1re-chap11-newton` version 16, découpage « Le cours » / « Composantes d'un vecteur »,
  schémas `COMPOSANTES_V_U`, `ZOOM_F`, `ZOOM_RN`), 3 entrées de Déf, 8 cartes, photos du cahier en PDF
  (`fiche-methode-composantes.pdf`). Coquilles du cahier corrigées : ‖V⃗‖² (pas ‖V⃗‖) = Vx² + Vy² ; U⃗ = Ux i⃗ − Uy j⃗.
  DM chap. 13 (Paul à ski, m = 59 kg, R_N = 5,0 × 10² N, α = 30°, pente qui descend vers la droite : « Paul est-il
  animé d'un MRU ? ») : ne pas le faire.
  Le prof a dit que le DST du 4/12 ne sera **pas une pente** : 2 problèmes de tension de fil ajoutés le 2026-12-03
  (`pb-lampe-deux-fils` : β avec la verticale, T = mg / (2 cos β) = 19 N ; `pb-luge-corde` : f = T cos α = 52 N,
  R_N = mg − T sin α = 2,2 × 10² N < P), schémas `LAMPE_FILS`, `ZOOM_T2`, `LUGE_CORDE`, `ZOOM_T_LUGE` ; une étape de
  problème peut porter un `schema` (zoom), affiché sous « Ce que ton prof attend ».
- (2026-11-12) **Fiches et leçons : les textes peuvent être longs**, et il veut
  qu'on **fasse ressortir l'essentiel** : entourer les phrases les plus importantes de
  `==…==`, dessiné en **gras simple** (choisi le 2026-11-13 parmi 8 styles : il
  n'aimait pas le surligneur jaune ; classe `mark.surligne` dans `app/globals.css`,
  bouton « Gras » dans la bulle de `SaisieFormule`), sans
  en abuser (une ou deux par section ou par étape). Valable pour tout nouveau
  contenu, y compris les réponses de la tâche planifiée. Fait le 2026-11-12 pour toutes les
  fiches publiées (74 points, le point de niveau le plus bas de chaque section,
  deux si la section en a six ou plus ; versions augmentées).
