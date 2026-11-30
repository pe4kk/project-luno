import type { Lecon } from "@/lib/types";

/**
 * Leçon méthode « La calculatrice » (TI-83 Premium CE Édition Python), demandée le 2026-11-30.
 * Chaque étape a été refaite par l'élève sur sa calculatrice (photos et vidéo) : intitulés des
 * menus et messages recopiés de son écran (« CALCULER », « racine », « Borne gauche ? »…).
 * Exemple suivi : f(x) = −1,25x² + 5x − 3,75 (racines 1 et 3, sommet S(2 ; 1,25),
 * f′(1) = 2,5, tangente en 1 : y = 2,5x − 2,5 ; tout recalculé).
 */
export const LECON_CALCULATRICE: Lecon = {
  id: "maths-methode-calculatrice-ti83",
  methode: true,
  titre: "Calculatrice · TI-83 Premium CE",
  matiere: "Mathématiques",
  niveau: "Première",
  duree: "15 min",
  intro:
    "Taper un nombre négatif, trouver les racines d'un trinôme, son sommet, un nombre dérivé et une tangente, sur la TI-83 Premium CE Édition Python. Exemple suivi du début à la fin : f(x) = −1,25x² + 5x − 3,75. Fais chaque étape sur ta calculatrice en lisant.",
  etapes: [
    {
      titre: "Les trois pièges du clavier",
      texte: [
        "==Un nombre négatif se tape avec la touche (−)==, en bas du clavier, entre le point et « entrée ». On appuie dessus une seule fois, sans taper de parenthèses. La touche − de la colonne de droite sert seulement à soustraire : en début de nombre, elle donne une erreur (« ENTRÉE NON VALIDE » ou « ERREUR : SYNTAXE »).",
        "La virgule d'un nombre se tape avec le point : 1,25 s'écrit 1 . 2 5.",
        "Pour viser un point précis (x = 1), ==tape le nombre au clavier== au lieu de bouger avec les flèches : elles avancent par petits sauts et ne tombent presque jamais pile (on obtient x = 1,0606…).",
      ],
      exemple: "−1,25 se tape : (−)  1  .  2  5. L'écran affiche un petit moins, sans parenthèses.",
      question: {
        q: "Tu tapes « − 3.75 » au début d'une case avec la touche − de droite. Que se passe-t-il, et que fallait-il faire ?",
        r: "La calculatrice refuse (entrée non valide ou erreur de syntaxe) : la touche − de droite soustrait. Il fallait la touche (−) du bas, puis 3 . 7 5.",
      },
    },
    {
      titre: "Les racines en un coup : l'application PlySmlt2",
      texte: [
        "Touche « apps », puis PlySmlt2, puis le choix des racines d'un polynôme, degré 2. L'écran s'intitule « POLYNÔME – DEGRÉ 2 ».",
        "Entre les coefficients a, b et c (avec la touche (−) pour les négatifs), puis lance le calcul avec le bouton du bas de l'écran.",
        "==L'application donne les racines, mais ne trace rien.== Pour sortir : « 2nde » puis « mode » (quitter), ou le bouton QUIT en bas de l'écran.",
      ],
      exemple: "a = −1.25, b = 5, c = −3.75 → les racines sont 1 et 3.",
      question: {
        q: "Avec PlySmlt2, quelles sont les racines de 2x² − 3x − 2 ?",
        r: "x = 2 et x = −0,5. Vérification : Δ = 9 + 16 = 25, x = {{3 ± 5 // 4}}.",
      },
    },
    {
      titre: "Entrer la fonction et la tracer",
      texte: [
        "Touche « f(x) », ligne Y1, « annul » pour l'effacer, puis tape la fonction : x s'obtient avec la touche « X,T,θ,n », le carré avec « x² ». Avant 3,75, c'est la touche − de soustraction.",
        "Touche « graphe » pour tracer.",
        "==Si la courbe est trop petite, règle la fenêtre== : touche « fenêtre », puis Xmin, Xmax (de combien à combien va x) et Ymin, Ymax. Par défaut, tout va de −10 à 10.",
      ],
      exemple: "Y1 = −1.25X² + 5X − 3.75, fenêtre Xmin = −1, Xmax = 5, Ymin = −3, Ymax = 2 : la parabole, tournée vers le bas, remplit l'écran.",
      question: {
        q: "Tu traces 0,5x² − 30 et tu ne vois presque rien. Que règles-tu ?",
        r: "La fenêtre : la courbe descend jusqu'à −30, sous Ymin = −10. Mets par exemple Ymin = −35 et Xmin = −10, Xmax = 10.",
      },
    },
    {
      titre: "Trouver une racine sur le graphique",
      texte: [
        "Sur le graphique : « 2nde » puis « trace » ouvre le menu CALCULER (1 : image, 2 : racine, 3 : minimum, 4 : maximum, 5 : intersection, 6 : dy/dx). Choisis 2 : racine.",
        "La calculatrice pose trois questions : « Borne gauche ? » (place le curseur un peu avant la racine, ou tape une valeur, puis entrée), « Borne droite ? » (un peu après), « Valeur initiale ? » (entrée).",
        "Elle répond « Zéro », puis X = … et Y = 0. ==La réponse, c'est X.== « Zéro » et Y = 0 s'affichent toujours pour une racine : la courbe coupe l'axe, donc f vaut 0.",
        "Les deux bornes doivent encadrer la racine. Pour la deuxième racine, recommence autour d'elle.",
      ],
      exemple: "Bornes 0,5 et 1,5 → Zéro, X = 1, Y = 0. Bornes 2,5 et 3,5 → X = 3.",
      question: {
        q: "La calculatrice affiche « Zéro, X = −0.5, Y = 0 ». Quelle est la racine trouvée ?",
        r: "x = −0,5. Y = 0 dit seulement que f(−0,5) = 0.",
      },
    },
    {
      titre: "Le sommet de la parabole",
      texte: [
        "Menu CALCULER (« 2nde » puis « trace ») : ==4 : maximum si a < 0== (parabole tournée vers le bas), 3 : minimum si a > 0. Mêmes trois questions que pour une racine.",
        "Cette fois, les deux nombres comptent : X est l'abscisse du sommet, Y la valeur maximale (ou minimale) de la fonction.",
        "X s'affiche souvent avec un petit écart (2,00000023) : la calculatrice cherche par essais successifs. Sur la copie, on donne la valeur exacte : x = {{−b // 2a}}, puis f de cette valeur.",
        "Si la parabole touche l'axe sans le traverser (racine double, Δ = 0), « racine » échoue souvent : prends minimum ou maximum.",
      ],
      exemple: "Bornes 1,5 et 2,5 → X = 2,00000023, Y = 1,25. Exact : x = {{−5 // 2 × (−1,25)}} = 2 et f(2) = −5 + 10 − 3,75 = 1,25. Sommet S(2 ; 1,25).",
      question: {
        q: "Pour f(x) = 2x² − 8x + 3, choisis-tu minimum ou maximum, et quel sommet dois-tu trouver ?",
        r: "Minimum, car a = 2 > 0. x = {{8 // 4}} = 2 et f(2) = 8 − 16 + 3 = −5 : S(2 ; −5).",
      },
    },
    {
      titre: "Le nombre dérivé en un point",
      texte: [
        "Menu CALCULER (« 2nde » puis « trace »), 6 : dy/dx. ==Tape la valeur de x au clavier==, puis entrée.",
        "L'écran affiche le point (X et Y) et dy/dx = … : c'est le nombre dérivé f′(a), la pente de la tangente en ce point.",
        "C'est une valeur calculée à peu près : elle sert à vérifier ton calcul à la main de f′(x).",
      ],
      exemple: "On tape 1 → X = 1, Y = 0, dy/dx = 2,5. À la main : f′(x) = 2 × (−1,25)x + 5 = −2,5x + 5, donc f′(1) = 2,5.",
      question: {
        q: "Avec le même exemple, que doit afficher dy/dx en x = 2, et pourquoi ?",
        r: "0 : f′(2) = −2,5 × 2 + 5 = 0. La tangente au sommet est horizontale.",
      },
    },
    {
      titre: "Tracer une tangente",
      texte: [
        "Depuis le graphique : « 2nde » puis « prgm » (dessin), puis 5 : Tangente(. Tape la valeur de x au clavier, puis entrée.",
        "La tangente se trace et son équation s'affiche en bas de l'écran. Si tu bouges avec les flèches, tu obtiens la tangente en un point voisin (pente 2,348… au lieu de 2,5).",
        "==Elle vérifie la formule y = f′(a)(x − a) + f(a)==, que tu appliques à la main sur ta copie.",
      ],
      exemple: "On tape 1 → y = 2,5x − 2,5. À la main : y = 2,5(x − 1) + 0 = 2,5x − 2,5.",
      question: {
        q: "Quelle équation la calculatrice doit-elle donner pour la tangente en x = 3 ?",
        r: "f′(3) = −2,5 et f(3) = 0, donc y = −2,5(x − 3) = −2,5x + 7,5.",
      },
    },
    {
      titre: "Sur une copie : calculer, puis vérifier",
      texte: [
        "==La calculatrice vérifie, elle ne remplace pas le calcul.== Rédige à la main Δ et les racines, {{−b // 2a}} et le sommet, f′(x), f′(a) et la tangente, puis contrôle chaque résultat comme dans cette leçon.",
        "Si la calculatrice ne trouve pas comme toi, cherche d'abord un signe : une touche (−) oubliée, ou un carré d'un nombre négatif sans parenthèses (−1,25² vaut −1,5625 ; (−1,25)² vaut 1,5625).",
      ],
      question: {
        q: "À la main, tu trouves les racines 1 et −3 pour −1,25x² + 5x − 3,75 ; la calculatrice donne 1 et 3. Où est sans doute l'erreur ?",
        r: "Dans un signe : x₂ = {{−5 − 2,5 // −2,5}} = 3. Diviser par 2a = −2,5, négatif, change le signe.",
      },
    },
  ],
};
