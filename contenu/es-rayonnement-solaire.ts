import type { Calcul, ChapitrePublie, DefinitionCours, ElementSchema, ExosTypes, PointSchema, Probleme, Schema } from "@/lib/types";

/**
 * Enseignement scientifique Première, partie physique-chimie (M. Afzali), chap. 4 : « Le
 * rayonnement solaire ». Rédigé le 2027-01-01 d'après ses sept PDF (cours, activités 1, 2, 3
 * et groupes 1 et 2, trois pages du livre) et l'annonce du DST n°2 du 07/01/2027. Notations et
 * valeurs du prof : M = σ × T⁴, λ_max = b / T, E = P × Δt, P = 3,85e26 W, 4,28e9 kg par seconde.
 * Coquilles de ses documents, corrigées ici et signalées dans la fiche (« Attention ») :
 * angle d'incidence « avec la surface » (c'est avec la normale, sinon i = 0° ne serait pas
 * perpendiculaire) ; groupe 1, « plus la latitude est élevée, plus l'angle est petit »
 * (l'inverse) ; ²H appelé hélium-2 (c'est du deutérium) et positon oublié dans la première
 * réaction ; livre, « deux noyaux d'hydrogène » (quatre) et constante solaire 342 W·m⁻²
 * (moyenne sur toute la Terre ; 1 360 face au Soleil) ; équinoxe « axe incliné de 0° ».
 */
const matiere = { nom: "Enseignement scientifique", couleur: "#7d9a84", emoji: "🔬" };

// ———————————————————— Schémas ————————————————————

const c = (x: number, y: number, t: string, o: { taille?: number; ton?: "encre" | "accent" | "cuivre" | "doux" | "ok"; ancre?: "start" | "middle" | "end" } = {}): ElementSchema => ({
  f: "texte",
  en: [x, y],
  t,
  taille: o.taille ?? 11,
  ancre: o.ancre ?? "middle",
  ton: o.ton ?? "encre",
});
const rayon = (de: PointSchema, a: PointSchema): ElementSchema => ({ f: "fleche", de, a, ton: "cuivre" });
const rad = (deg: number) => (deg * Math.PI) / 180;
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Arc épais (trois traits) sur la sphère : la surface éclairée par un faisceau. */
const arc = (cx: number, cy: number, r: number, y1: number, y2: number): ElementSchema[] =>
  [0, 1, 2].map((e) => ({
    f: "trait" as const,
    courbe: true,
    ton: "accent" as const,
    points: [0, 1, 2, 3, 4, 5, 6].map((i): PointSchema => {
      const a1 = Math.asin(y1 / r), a2 = Math.asin(y2 / r);
      const a = a1 + ((a2 - a1) * i) / 6;
      return [r1(cx - (r - e) * Math.cos(a)), r1(cy - (r - e) * Math.sin(a))];
    }),
  }));
const bord = (cx: number, r: number, dy: number) => r1(cx - Math.sqrt(r * r - dy * dy) - 2);

/** Deux faisceaux de même largeur : l'un arrive à l'équateur, l'autre près du pôle. */
export const SCHEMA_LATITUDE: Schema = {
  l: 340,
  h: 206,
  legende:
    "Le schéma à savoir refaire : deux faisceaux de même largeur transportent la même puissance. À l'équateur, elle arrive sur une petite surface ; aux hautes latitudes, elle s'étale sur une surface plus grande.",
  elements: [
    { f: "cercle", centre: [236, 108], r: 80, ton: "doux", plein: true },
    { f: "trait", points: [[156, 108], [316, 108]], ton: "doux", pointille: true, fin: true },
    { f: "trait", points: [[236, 16], [236, 200]], ton: "doux", fin: true },
    c(246, 23, "N", { ton: "doux", ancre: "start" }),
    c(240, 102, "équateur", { ton: "doux", taille: 10.5, ancre: "start" }),
    ...[52, 64, 76].map((dy) => rayon([20, 108 - dy], [bord(236, 80, dy), 108 - dy])),
    ...[-12, 0, 12].map((dy) => rayon([20, 108 - dy], [bord(236, 80, dy), 108 - dy])),
    ...arc(236, 108, 80, 52, 76),
    ...arc(236, 108, 80, -12, 12),
    c(20, 22, "Haute latitude : grande surface", { ancre: "start" }),
    c(20, 84, "Équateur : petite surface", { ancre: "start" }),
    c(20, 146, "Rayons du Soleil,", { ton: "cuivre", ancre: "start" }),
    c(20, 160, "parallèles entre eux", { ton: "cuivre", ancre: "start" }),
  ],
};

/** Le même faisceau sur un sol horizontal, à la verticale puis incliné de 50°. */
const I = rad(50);
const incline = (x: number, l = 96): [PointSchema, PointSchema] => [[r1(x - l * Math.sin(I)), r1(146 - l * Math.cos(I))], [x, 145]];
export const SCHEMA_INCIDENCE: Schema = {
  l: 340,
  h: 182,
  legende:
    "L'angle d'incidence i est l'angle entre les rayons du Soleil et la normale (la perpendiculaire) à la surface. Plus i est grand, plus le faisceau s'étale.",
  elements: [
    { f: "sol", de: [10, 147], a: [110, 147] },
    { f: "sol", de: [176, 147], a: [330, 147] },
    ...[36, 60, 84].map((x) => rayon([x, 50], [x, 145])),
    ...[222, 261, 300].map((x) => rayon(...incline(x))),
    { f: "trait", points: [[261, 145], [261, 50]], ton: "encre", pointille: true },
    c(266, 56, "normale", { ancre: "start", taille: 10.5 }),
    { f: "trait", courbe: true, ton: "accent", points: [0, 1, 2, 3, 4].map((k): PointSchema => [r1(261 - 26 * Math.sin((I * k) / 4)), r1(145 - 26 * Math.cos((I * k) / 4))]) },
    c(244, 115, "i", { ton: "accent", taille: 14 }),
    { f: "trait", points: [[36, 147], [84, 147]], ton: "accent" },
    { f: "trait", points: [[222, 147], [300, 147]], ton: "accent" },
    c(60, 30, "i = 0° : concentré", { taille: 11.5 }),
    c(250, 30, "i = 50° : étalé", { taille: 11.5 }),
    c(60, 173, "petite surface", { ton: "accent" }),
    c(261, 173, "grande surface", { ton: "accent" }),
  ],
};

/** Les saisons : l'axe garde la même direction des deux côtés du Soleil. */
const P = rad(23.4);
const terre = (x: number): ElementSchema[] => {
  const y = 84, s = Math.sin(P), k = Math.cos(P);
  return [
    { f: "cercle", centre: [x, y], r: 27, ton: "encre", plein: true },
    { f: "trait", points: [[r1(x - 40 * s), r1(y + 40 * k)], [r1(x + 40 * s), r1(y - 40 * k)]], ton: "accent" },
    { f: "trait", points: [[r1(x - 27 * k), r1(y - 27 * s)], [r1(x + 27 * k), r1(y + 27 * s)]], ton: "doux", pointille: true },
    c(r1(x + 47 * s), r1(y - 44 * k), "N", { ton: "accent" }),
  ];
};
export const SCHEMA_SAISONS: Schema = {
  l: 340,
  h: 170,
  legende:
    "L'axe de la Terre est incliné de 23,4° et garde la même direction toute l'année (tailles et distances non respectées). Ce n'est pas la distance au Soleil qui fait les saisons.",
  elements: [
    { f: "cercle", centre: [170, 84], r: 22, ton: "cuivre", plein: true },
    c(170, 88, "Soleil", { taille: 10.5 }),
    rayon([142, 84], [88, 84]),
    rayon([198, 84], [252, 84]),
    ...terre(54),
    ...terre(286),
    c(54, 142, "21 juin", { taille: 12 }),
    c(54, 158, "été au nord", { ton: "doux" }),
    c(286, 142, "21 décembre", { taille: 12 }),
    c(286, 158, "hiver au nord", { ton: "doux" }),
  ],
};

/** Spectres de corps noirs (loi de Planck), normalisés au maximum de celui à 5 800 K. */
const planck = (nm: number, T: number) => 1 / ((nm / 500) ** 5 * (Math.exp(1.4388e7 / (nm * T)) - 1));
const MAXI = planck(499.7, 5800);
const X0 = 34, Y0 = 158;
const px = (nm: number) => r1(X0 + (nm / 2000) * 290);
const py = (v: number) => r1(Y0 - (v / MAXI) * 128);
const courbe = (T: number, ton: "accent" | "cuivre" | "encre"): ElementSchema => ({
  f: "trait",
  courbe: true,
  ton,
  points: [150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 700, 800, 900, 1000, 1200, 1400, 1600, 1800, 1950].map((nm): PointSchema => [px(nm), py(planck(nm, T))]),
});
const sommet = (T: number): ElementSchema => {
  const nm = 2.898e6 / T;
  return { f: "trait", points: [[px(nm), py(planck(nm, T))], [px(nm), Y0]], ton: "doux", pointille: true, fin: true };
};
export const SCHEMA_SPECTRE: Schema = {
  l: 340,
  h: 192,
  legende:
    "Spectres de trois corps noirs. Plus la température est élevée, plus λ_max est petite (loi de Wien) et plus la puissance rayonnée est grande (loi de Stefan-Boltzmann).",
  elements: [
    { f: "rect", de: [px(400), 22], a: [px(800), Y0], ton: "cuivre", plein: true, arrondi: 2 },
    c(px(600), 16, "visible", { ton: "cuivre", taille: 10.5 }),
    { f: "axes", origine: [X0, Y0], x: 296, y: 140, noms: [" ", " "], o: " " },
    c(6, 12, "puissance", { ton: "doux", ancre: "start", taille: 10 }),
    sommet(5800), sommet(5000), sommet(4000),
    courbe(5800, "accent"), courbe(5000, "cuivre"), courbe(4000, "encre"),
    c(px(940), 42, "5 800 K (Soleil) : λ_max ≈ 500 nm", { ton: "accent", ancre: "start", taille: 10.5 }),
    c(px(940), 59, "5 000 K : λ_max ≈ 580 nm", { ton: "cuivre", ancre: "start", taille: 10.5 }),
    c(px(940), 76, "4 000 K : λ_max ≈ 725 nm", { ancre: "start", taille: 10.5 }),
    ...[400, 800, 1200, 1600].map((n) => c(px(n), 172, String(n), { ton: "doux", taille: 10 })),
    c(328, 187, "longueur d'onde (nm)", { ton: "doux", taille: 10, ancre: "end" }),
  ],
};

/** Bilan de la fusion : quatre noyaux d'hydrogène donnent un noyau d'hélium. */
const proton = (x: number, y: number): ElementSchema[] => [{ f: "cercle", centre: [x, y], r: 10, ton: "accent", plein: true }, c(x, y + 4, "p", { ton: "accent" })];
const neutron = (x: number, y: number): ElementSchema[] => [{ f: "cercle", centre: [x, y], r: 10, ton: "encre", plein: true }, c(x, y + 4, "n")];
export const SCHEMA_FUSION: Schema = {
  l: 340,
  h: 138,
  legende:
    "Bilan de la fusion dans le Soleil : la masse du noyau d'hélium (et des deux positons) est un peu plus petite que celle des quatre noyaux d'hydrogène. La masse perdue est libérée sous forme d'énergie.",
  elements: [
    ...proton(34, 42), ...proton(74, 42), ...proton(34, 80), ...proton(74, 80),
    c(54, 114, "4 noyaux d'hydrogène", { taille: 10.5 }),
    c(54, 129, "(4 protons)", { taille: 10.5, ton: "doux" }),
    { f: "fleche", de: [102, 61], a: [176, 61], ton: "encre" },
    c(139, 48, "fusion", { taille: 12 }),
    ...proton(206, 52), ...neutron(224, 52), ...neutron(206, 70), ...proton(224, 70),
    c(215, 114, "1 noyau d'hélium", { taille: 10.5 }),
    c(215, 129, "(2 protons, 2 neutrons)", { taille: 10.5, ton: "doux" }),
    c(252, 66, "+", { taille: 14 }),
    c(302, 58, "énergie", { ton: "cuivre", taille: 13 }),
    c(302, 76, "E = m × c²", { ton: "cuivre", taille: 12 }),
    c(302, 114, "et 2 positons", { ton: "doux", taille: 10.5 }),
  ],
};

// ———————————————————— Définitions, formules et lois ————————————————————

const d = (terme: string, texte: string, precision?: string): DefinitionCours => ({ type: "definition", terme, texte, ...(precision ? { precision } : {}) });

/** Recopiées du cours et des activités ; les `precision` (unités, erreurs à éviter) sont de Claude. */
const DEFINITIONS: DefinitionCours[] = [
  d("Fusion nucléaire", "Les réactions nucléaires du Soleil sont des réactions de fusion : elles transforment des noyaux légers en noyaux plus lourds, en libérant de l'énergie.", "Dans le Soleil, des noyaux d'hydrogène donnent à terme des noyaux d'hélium. Cela se passe dans le noyau du Soleil, à environ 15 millions de degrés Celsius."),
  d("Noyau d'hydrogène", "Noyau atomique composé d'un proton."),
  d("Noyau d'hélium", "Noyau atomique composé de deux protons et deux neutrons."),
  {
    type: "formule",
    terme: "Relation d'Einstein",
    texte: "E = m × c²\nLa relation d'Einstein établit une équivalence entre énergie et masse. La variation de masse observée lors d'une transformation nucléaire est proportionnelle à l'énergie libérée (ou absorbée) avec un facteur de proportionnalité c².",
    precision: "E en joules (J), m en kilogrammes (kg), c = 3,00 × 10⁸ m·s⁻¹. m est la masse perdue (le livre écrit E = |Δm| × c²), pas la masse du Soleil.",
  },
  d("Puissance", "Grandeur physique mesurant la vitesse à laquelle l'énergie est transférée. Unité : watt (W)."),
  {
    type: "formule",
    terme: "Énergie transférée",
    texte: "E = P × Δt\nE : énergie transférée en joule (J)\nP : puissance en watt (W)\nΔt : durée du transfert en seconde (s)",
    precision: "Ne pas confondre puissance et énergie : en une seconde, une puissance de 1 W transfère 1 J.",
  },
  d("Rayonnement électromagnétique", "Transfert d'énergie sous forme d'ondes électromagnétiques, qui se propagent dans le vide ou dans un milieu matériel. La lumière visible et le rayonnement infrarouge en sont des exemples."),
  d("Énergie solaire", "Énergie émise par le Soleil sous forme de rayonnement électromagnétique. Une partie de cette énergie atteint la Terre et contribue notamment à son éclairage et à son réchauffement."),
  d("Température de surface du Soleil", "Température des couches visibles du Soleil, appelées photosphère, d'environ 5 800 K (soit environ 5 500 °C).", "Ne pas confondre avec la température interne, environ 15 millions de degrés Celsius au cœur."),
  {
    type: "loi",
    terme: "Loi de Stefan-Boltzmann",
    texte: "Loi selon laquelle la puissance rayonnée par unité de surface d'un corps noir est proportionnelle à la quatrième puissance de sa température absolue :\nM = σ × T⁴\nM est la puissance rayonnée par unité de surface, T la température en kelvins, σ la constante de Stefan-Boltzmann.",
    precision: "Unités : M en W·m⁻², T en K, σ = 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴. Le cours l'écrit aussi I = σ × T⁴.",
  },
  {
    type: "propriete",
    terme: "Spectre d'un corps noir",
    texte: "Dans le cadre du modèle du corps noir, le spectre du rayonnement émis par le Soleil dépend uniquement de la valeur de la température à sa surface.",
  },
  d("Spectre d'émission", "Répartition de l'intensité du rayonnement émis par un corps en fonction de la longueur d'onde."),
  d("Longueur d'onde", "Distance entre deux points successifs d'une onde qui vibrent en phase, par exemple deux crêtes consécutives. Elle se note généralement λ et s'exprime en mètres.", "1 nm = 10⁻⁹ m. Lumière visible : environ 400 nm (violet) à 800 nm (rouge)."),
  {
    type: "loi",
    terme: "Loi de Wien",
    texte: "Pour un corps assimilable à un corps noir, la longueur d'onde λ_max à laquelle l'intensité spectrale est maximale est inversement proportionnelle à la température absolue T :\nλ_max = {{b // T}}",
    precision: "λ_max en m, T en K, b = 2,898 × 10⁻³ m·K. Plus une étoile est chaude, plus λ_max est petite, plus elle est bleue.",
  },
  d("Classification de Harvard", "Système de classification spectrale des étoiles fondé principalement sur les caractéristiques de leurs raies spectrales, liées notamment à leur température de surface. Les classes principales, de la plus chaude à la plus froide, sont O, B, A, F, G, K et M.", "Le Soleil (5 800 K) est de type G : entre 5 200 et 6 000 K."),
  {
    ...d("Angle d'incidence", "L'angle formé entre le rayon solaire et la normale à la surface terrestre.", "La normale est la perpendiculaire à la surface. D'autres pages du cours disent « avec la surface » : c'est une erreur, car i = 0° correspond à des rayons perpendiculaires."),
    schema: SCHEMA_INCIDENCE,
  },
  d("Latitude", "La latitude est l'angle mesuré en degrés entre l'équateur et un point sur la Terre, mesuré vers le nord ou le sud."),
  d("Puissance surfacique", "Quantité d'énergie reçue par unité de surface et par unité de temps, exprimée en W·m⁻²."),
  {
    type: "propriete",
    terme: "Ce dont dépend la puissance reçue du Soleil",
    texte: "La puissance reçue du Soleil par unité de surface dépend du moment de la journée, du jour de l'année (saisons) et de l'emplacement sur Terre (latitude).",
    precision: "Les trois agissent de la même façon : ils changent l'angle d'incidence.",
  },
  d("Révolution et rotation de la Terre", "La révolution correspond au déplacement de la Terre autour du Soleil. La rotation de la Terre sur elle-même se fait autour d'un axe incliné par rapport au plan de l'écliptique."),
];

// ———————————————————— Problèmes (S'exercer → Rédiger) ————————————————————

const PROBLEMES: Probleme[] = [
  {
    id: "pb-es-masse-soleil",
    titre: "Le Soleil va-t-il disparaître ?",
    duree: "12 min",
    enonce:
      "Le Soleil rayonne une puissance P = 3,85 × 10²⁶ W. Cette énergie vient de la fusion de l'hydrogène dans son cœur.\nDonnées : c = 3,00 × 10⁸ m·s⁻¹ ; masse du Soleil : 1,99 × 10³⁰ kg ; âge du Soleil : 4,6 × 10⁹ ans ; 1 an = 3,16 × 10⁷ s.\nRappel : un watt correspond à un joule par seconde.",
    question: "Calculer la masse perdue par le Soleil chaque seconde, puis depuis sa naissance, et conclure.",
    etapes: [
      {
        titre: "L'énergie libérée en une seconde",
        consigne: "Exprime l'énergie E en fonction de P et de la durée Δt, puis calcule-la pour Δt = 1,00 s.",
        attendu: "Relation entre énergie et puissance : [[E = P × Δt]], avec E en J, P en W et Δt en s.\nA.N. : E = 3,85 × 10²⁶ × 1,00 = __3,85 × 10²⁶ J__\nLe Soleil libère 3,85 × 10²⁶ J chaque seconde.",
        criteres: ["Formule E = P × Δt", "Unités des grandeurs écrites", "A.N. posée et résultat en J"],
        encadrer: true,
        points: 2,
      },
      {
        titre: "La masse perdue en une seconde",
        consigne: "Utilise la relation d'Einstein.",
        attendu: "D'après la relation d'Einstein, E = Δm × c², donc [[Δm = {{E // c²}}]], avec E en J, c en m·s⁻¹ et Δm en kg.\nA.N. : Δm = {{3,85 × 10²⁶ // (3,00 × 10⁸)²}} = __4,28 × 10⁹ kg__\nLe Soleil perd 4,28 × 10⁹ kg par seconde, soit 4,28 millions de tonnes (1 t = 10³ kg).",
        criteres: ["Relation d'Einstein écrite avec les unités", "Δm isolée avant l'A.N.", "c au carré dans le calcul", "Résultat juste, en kg, 3 c.s."],
        encadrer: true,
        points: 3,
      },
      {
        titre: "La masse perdue depuis sa naissance",
        consigne: "Convertis l'âge en secondes, puis calcule la masse totale perdue, en supposant la puissance constante.",
        attendu: "Âge en secondes : 4,6 × 10⁹ × 3,16 × 10⁷ = 1,45 × 10¹⁷ s.\n[[m(perdue) = (masse perdue par seconde) × (durée en s)]]\nA.N. : m(perdue) = 4,28 × 10⁹ × 1,45 × 10¹⁷ = __6,2 × 10²⁶ kg__ (2 c.s., comme l'âge).",
        criteres: ["Âge converti en secondes", "Produit masse par seconde × durée", "Résultat juste avec son unité"],
        points: 2,
      },
      {
        titre: "Conclure",
        consigne: "Compare cette masse à celle du Soleil et réponds à la question du titre.",
        attendu: "{{m(perdue) // m(Soleil)}} = {{6,2 × 10²⁶ // 1,99 × 10³⁰}} = 3,1 × 10⁻⁴, soit 0,031 %.\n==En 4,6 milliards d'années, le Soleil n'a perdu que 0,03 % environ de sa masse : cette perte est négligeable==, il ne disparaîtra pas à cause d'elle.",
        criteres: ["Rapport des deux masses calculé", "Phrase de conclusion qui répond à la question"],
        points: 2,
      },
    ],
  },
  {
    id: "pb-es-betelgeuse",
    titre: "Bételgeuse, l'étoile rouge",
    duree: "12 min",
    enonce:
      "La surface de Bételgeuse, dans la constellation d'Orion, rayonne une puissance par unité de surface M = 8,51 × 10⁶ W·m⁻². On la modélise par un corps noir.\nDonnées : σ = 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴ ; constante de Wien : 2,898 × 10⁻³ m·K ; température de surface du Soleil : 5 800 K.",
    question: "Déterminer la température de surface de Bételgeuse, puis expliquer sa couleur.",
    etapes: [
      {
        titre: "La loi et la température isolée",
        consigne: "Énonce la loi de Stefan-Boltzmann avec les unités, puis exprime T en fonction de M et σ.",
        attendu: "D'après la loi de Stefan-Boltzmann, M = σ × T⁴, avec M en W·m⁻², σ en W·m⁻²·K⁻⁴ et T en K.\nDonc T⁴ = {{M // σ}}, et [[T = ⁴√(M / σ)]] (racine quatrième).",
        criteres: ["Loi écrite avec T⁴", "Les trois unités", "T isolée avant le calcul"],
        encadrer: true,
        points: 3,
      },
      {
        titre: "Calculer la température",
        consigne: "Fais l'application numérique. À la calculatrice, tape deux fois la touche racine carrée, ou la puissance (1/4) entre parenthèses.",
        attendu: "A.N. : T⁴ = {{8,51 × 10⁶ // 5,67 × 10⁻⁸}} = 1,50 × 10¹⁴, donc T = ⁴√(1,50 × 10¹⁴) = __3,50 × 10³ K__\nVérification : 5,67 × 10⁻⁸ × (3,50 × 10³)⁴ = 8,51 × 10⁶ W·m⁻². On retrouve la donnée.",
        criteres: ["A.N. posée", "T = 3,50 × 10³ K, avec l'unité"],
        points: 2,
      },
      {
        titre: "La longueur d'onde du maximum",
        consigne: "Calcule λ_max en mètres, puis en nanomètres.",
        attendu: "D'après la loi de Wien, [[λ_max = {{2,898 × 10⁻³ // T}}]], avec λ_max en m et T en K.\nA.N. : λ_max = {{2,898 × 10⁻³ // 3,50 × 10³}} = __8,28 × 10⁻⁷ m__ = 828 nm (1 nm = 10⁻⁹ m).",
        criteres: ["Loi de Wien avec les unités", "Résultat juste en m", "Conversion en nm"],
        encadrer: true,
        points: 2,
      },
      {
        titre: "Expliquer la couleur",
        consigne: "Dans quel domaine est λ_max ? Pourquoi voit-on l'étoile rouge, alors que le Soleil ne l'est pas ?",
        attendu: "828 nm est plus grand que 800 nm : ==le maximum est dans l'infrarouge==, juste après le rouge. Dans la partie visible de son spectre, Bételgeuse émet donc surtout du rouge.\nLe Soleil est plus chaud (5 800 K) : son maximum est à 500 nm, au milieu du visible, et il émet toutes les couleurs en quantités proches.",
        criteres: ["Comparaison à 800 nm, infrarouge", "Le rouge domine dans le visible", "Lien avec la température"],
        points: 2,
      },
    ],
  },
  {
    id: "pb-es-saisons-paris",
    titre: "Pourquoi fait-il plus froid à Paris en décembre ?",
    duree: "12 min",
    enonce:
      "Au-dessus de l'atmosphère, une surface perpendiculaire aux rayons du Soleil reçoit E = 1,36 × 10³ W·m⁻². Une surface horizontale reçoit, par mètre carré, E × cos(i), où i est l'angle d'incidence (c'est le calcul qui donne le tableau « rayonnement intercepté » de l'activité 3).\nÀ Paris, à midi solaire, i = 25,5° le 21 juin et i = 72,3° le 21 décembre. On ne tient pas compte de l'atmosphère.",
    question: "Comparer la puissance reçue par mètre carré en juin et en décembre, et expliquer la différence.",
    schema: SCHEMA_INCIDENCE,
    etapes: [
      {
        titre: "Le 21 juin",
        consigne: "Calcule la puissance reçue par unité de surface. Vérifie que ta calculatrice est en degrés.",
        attendu: "[[P_reçue = E × cos(i)]], avec P_reçue et E en W·m⁻².\nA.N. : P_reçue = 1,36 × 10³ × cos(25,5°) = __1,23 × 10³ W·m⁻²__",
        criteres: ["Formule et unités", "A.N. posée avec cos(25,5°)", "Résultat juste avec W·m⁻²"],
        points: 2,
      },
      {
        titre: "Le 21 décembre",
        consigne: "Même calcul, puis compare les deux valeurs.",
        attendu: "A.N. : P_reçue = 1,36 × 10³ × cos(72,3°) = __413 W·m⁻²__\nComparaison : {{1,23 × 10³ // 413}} = 2,98. À midi, un mètre carré de sol reçoit ==environ trois fois plus de puissance en juin qu'en décembre==.",
        criteres: ["Résultat juste avec son unité", "Rapport calculé", "Phrase de comparaison"],
        points: 2,
      },
      {
        titre: "Expliquer",
        consigne: "Explique cette différence avec l'angle d'incidence, puis avec la position de la Terre. Un schéma est le bienvenu.",
        attendu: "En décembre, l'angle d'incidence est plus grand : le même faisceau s'étale sur une surface plus grande, donc chaque mètre carré reçoit moins de puissance.\nC'est parce que ==l'axe de rotation de la Terre est incliné de 23,4° et garde la même direction== : en juin, l'hémisphère nord penche vers le Soleil ; en décembre, il penche du côté opposé. Les jours y sont aussi plus courts.\nCe n'est pas la distance : la Terre est au plus près du Soleil début janvier.",
        criteres: ["Faisceau étalé sur une plus grande surface", "Axe incliné, direction fixe", "L'hémisphère nord penche à l'opposé du Soleil", "La distance n'est pas la cause"],
        points: 4,
        schema: SCHEMA_SAISONS,
      },
    ],
  },
];

// ———————————————————— Calculs à valeurs changeantes ————————————————————

const CALCULS: Calcul[] = [
  {
    id: "calc-es-wien",
    titre: "Loi de Wien : longueur d'onde du maximum",
    enonce: "Une étoile, modélisée par un corps noir, a une température de surface T = {T} × 10³ K.\nDonnée : constante de Wien, 2,898 × 10⁻³ m·K.",
    question: "Calcule λ_max, en nanomètres.",
    variables: [{ nom: "T", min: 2.8, max: 9.9, pas: 0.01 }],
    cs: 3,
    litterale: "λ_max = {{2,898 × 10⁻³ // T}}",
    formule: "2898 / T",
    inconnue: "λ_max",
    unite: "nm",
    unitesProposees: ["nm", "m", "K", "W·m⁻²"],
    methode: "D'après la loi de Wien, λ_max = {{2,898 × 10⁻³ // T}}, avec λ_max en m et T en K.\nA.N. : λ_max = {{2,898 × 10⁻³ // {T} × 10³}} m.\nOr 1 nm = 10⁻⁹ m, donc λ_max = {resultat} nm.\nSous 400 nm : ultraviolet ; de 400 à 800 nm : visible ; au-dessus : infrarouge.",
  },
  {
    id: "calc-es-wien-inverse",
    titre: "Trouver la température d'une étoile",
    enonce: "Le spectre d'une étoile est maximal pour λ_max = {L} nm. On la modélise par un corps noir.\nDonnée : constante de Wien, 2,898 × 10⁻³ m·K.",
    question: "Calcule sa température de surface T, en kelvins.",
    variables: [{ nom: "L", min: 290, max: 990, pas: 1 }],
    cs: 3,
    litterale: "T = {{2,898 × 10⁻³ // λ_max}}",
    formule: "2.898 * 1000000 / L",
    inconnue: "T",
    unite: "K",
    unitesProposees: ["K", "°C", "nm", "W·m⁻²"],
    methode: "D'après la loi de Wien, λ_max = {{2,898 × 10⁻³ // T}}, donc T = {{2,898 × 10⁻³ // λ_max}}, avec λ_max en m : {L} nm = {L} × 10⁻⁹ m.\nA.N. : T = {{2,898 × 10⁻³ // {L} × 10⁻⁹}} = {resultat} K.",
  },
  {
    id: "calc-es-stefan",
    titre: "Loi de Stefan-Boltzmann : puissance surfacique",
    enonce: "Une étoile, modélisée par un corps noir, a une température de surface T = {T} × 10³ K.\nDonnée : σ = 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴.",
    question: "Calcule la puissance rayonnée par unité de surface M, en W·m⁻².",
    variables: [{ nom: "T", min: 2.8, max: 9.9, pas: 0.01 }],
    cs: 3,
    litterale: "M = σ × T⁴",
    formule: "5.67 * 10000 * T ^ 4",
    inconnue: "M",
    unite: "W·m⁻²",
    unitesProposees: ["W·m⁻²", "W", "J", "K"],
    methode: "D'après la loi de Stefan-Boltzmann, M = σ × T⁴, avec M en W·m⁻² et T en K.\nA.N. : M = 5,67 × 10⁻⁸ × ({T} × 10³)⁴ = {resultat} W·m⁻².\nPiège : mets {T} × 10³ entre parenthèses, sinon la puissance 4 ne porte que sur une partie du nombre.",
  },
  {
    id: "calc-es-einstein",
    titre: "Masse perdue par une étoile en une seconde",
    enonce: "Une étoile libère une énergie E = {E} × 10²⁶ J chaque seconde grâce à la fusion nucléaire.\nDonnée : c = 3,00 × 10⁸ m·s⁻¹.",
    question: "Calcule la masse Δm perdue chaque seconde, en kg.",
    variables: [{ nom: "E", min: 1.5, max: 9.5, pas: 0.01 }],
    cs: 3,
    litterale: "Δm = {{E // c²}}",
    formule: "E * 10 ^ 10 / 9",
    inconnue: "Δm",
    unite: "kg",
    unitesProposees: ["kg", "J", "W", "K"],
    methode: "D'après la relation d'Einstein, E = Δm × c², donc Δm = {{E // c²}}, avec E en J et c en m·s⁻¹.\nA.N. : Δm = {{{E} × 10²⁶ // (3,00 × 10⁸)²}} = {resultat} kg.\nPiège : c est au carré, (3,00 × 10⁸)² = 9,00 × 10¹⁶.",
  },
];

// ———————————————————— Exos types : un DST blanc, exercice par exercice ————————————————————

/** Clé `es-1re-rayonnement-solaire` d'`EXOS_TYPES`. Même barème et mêmes thèmes que l'annonce du prof. */
export const EXOS_RAYONNEMENT: ExosTypes = {
  types: [
    { id: "mots", court: "vocabulaire", titre: "Compléter un texte à trous avec les mots du cours", rappel: "Place d'abord les mots sûrs, barre-les, puis vérifie l'accord et le genre." },
    { id: "fusion", court: "fusion nucléaire", titre: "Expliquer la machine Soleil (fusion, réaction nucléaire)", rappel: "Hydrogène → hélium, au cœur, 15 millions de °C, énergie libérée." },
    { id: "einstein", court: "E = m × c²", titre: "Calculer une masse perdue ou une énergie", rappel: "m est la masse perdue, en kg ; c est au carré." },
    { id: "stefan", court: "Stefan-Boltzmann", titre: "Énoncer et appliquer la loi de Stefan-Boltzmann", rappel: "M = σ × T⁴, avec T en kelvins." },
    { id: "schema", court: "schéma", titre: "Faire le schéma de la répartition de l'énergie solaire", rappel: "Deux faisceaux de même largeur, rayons parallèles, deux surfaces différentes." },
    { id: "repartition", court: "latitude et saisons", titre: "Expliquer les effets de la latitude et de la saison", rappel: "Angle d'incidence plus grand, donc faisceau étalé, donc moins de puissance par m²." },
    { id: "wien", court: "loi de Wien", titre: "Appliquer la loi de Wien à une étoile", rappel: "λ_max = {{2,898 × 10⁻³ // T}}, puis compare à 400 et 800 nm." },
  ],
  exos: [
    {
      id: "dst-1-trous",
      titre: "Texte à trous (3 points)",
      duree: "5 min",
      source: "DST blanc écrit par Claude, avec les mots annoncés par ton prof",
      enonce:
        "Mots proposés : rayonnement électromagnétique, fusion nucléaire, énergie, température, spectre, nucléaire, proton, neutron, hélium, lumière, kelvin, loi de Wien, Stefan-Boltzmann.\n\nAu cœur du Soleil se produit la (1). Des noyaux d'hydrogène, formés chacun d'un seul (2), s'y transforment en noyaux d'(3), qui contiennent deux protons et deux (4). Cette réaction modifie les noyaux : elle est dite (5). Elle libère une énorme quantité d'(6).\n\nLe Soleil envoie cette énergie dans l'espace sous forme de (7), dont la partie visible est appelée (8). Quand on la décompose en fonction de la longueur d'onde, on obtient son (9).\n\nCe dernier dépend seulement de la (10) de surface de l'étoile, qui s'exprime en (11). La (12) relie cette grandeur à la longueur d'onde du maximum d'émission. La loi de (13) donne la puissance rayonnée par unité de surface.",
      questions: [
        {
          texte: "Recopie les numéros de 1 à 13 avec le mot qui convient. Chaque mot sert une seule fois.",
          types: ["mots"],
          correction:
            "1. fusion nucléaire\n2. proton\n3. hélium\n4. neutrons (à mettre au pluriel)\n5. nucléaire\n6. énergie\n7. rayonnement électromagnétique\n8. lumière\n9. spectre\n10. température\n11. kelvin (symbole K)\n12. loi de Wien\n13. Stefan-Boltzmann\n==Piège : « fusion nucléaire » est le nom de la réaction, « nucléaire » est l'adjectif.==",
          points: 3,
        },
      ],
    },
    {
      id: "dst-2-machine",
      titre: "Comprendre la machine Soleil (7 points)",
      duree: "15 min",
      source: "DST blanc écrit par Claude, d'après l'annonce de ton prof",
      enonce:
        "Le bilan des réactions au cœur du Soleil est : 4 ¹₁H → ⁴₂He + 2 ⁰₁e. Le symbole ⁰₁e désigne un positon, une particule très légère.\nDonnées : m(¹₁H) = 1,6726 × 10⁻²⁷ kg ; m(⁴₂He) = 6,6447 × 10⁻²⁷ kg ; m(⁰₁e) = 0,0009 × 10⁻²⁷ kg ; c = 3,00 × 10⁸ m·s⁻¹ ; puissance rayonnée par le Soleil : P = 3,85 × 10²⁶ W.",
      questions: [
        {
          texte: "Comment s'appelle cette réaction ? Pourquoi dit-on qu'elle est nucléaire et non chimique ? Où se produit-elle, et à quelle température ?",
          types: ["fusion"],
          correction:
            "C'est une ==réaction de fusion nucléaire== : des noyaux légers d'hydrogène s'unissent pour former un noyau plus lourd d'hélium.\nElle est nucléaire car elle modifie les noyaux : l'élément hydrogène devient l'élément hélium. Dans une réaction chimique, les éléments seraient conservés.\nElle se produit au cœur du Soleil, où la température est de l'ordre de 15 millions de degrés Celsius.",
          points: 2,
          schema: SCHEMA_FUSION,
        },
        {
          texte: "Calcule la masse perdue Δm au cours de cette réaction.",
          types: ["einstein"],
          correction:
            "[[Δm = m(avant) − m(après) = 4 × m(¹₁H) − (m(⁴₂He) + 2 × m(⁰₁e))]], avec les masses en kg.\nA.N. : Δm = 4 × 1,6726 × 10⁻²⁷ − (6,6447 + 2 × 0,0009) × 10⁻²⁷ = (6,6904 − 6,6465) × 10⁻²⁷\n__Δm = 4,39 × 10⁻²⁹ kg__\nLa masse après la réaction est plus petite : cette masse a été convertie en énergie.",
          points: 1.5,
        },
        {
          texte: "Calcule l'énergie E libérée par cette réaction.",
          types: ["einstein"],
          correction:
            "D'après la relation d'Einstein : [[E = Δm × c²]], avec E en J, Δm en kg et c en m·s⁻¹.\nA.N. : E = 4,39 × 10⁻²⁹ × (3,00 × 10⁸)²\n__E = 3,95 × 10⁻¹² J__\nC'est très peu pour une réaction, mais il s'en produit un nombre gigantesque chaque seconde.",
          points: 1.5,
        },
        {
          texte: "Calcule la masse perdue par le Soleil chaque seconde, en kg puis en tonnes.",
          types: ["einstein"],
          correction:
            "Énergie rayonnée en une seconde : [[E = P × Δt]], avec E en J, P en W et Δt en s.\nA.N. : E = 3,85 × 10²⁶ × 1 = __3,85 × 10²⁶ J__\nD'après la relation d'Einstein, E = m × c², donc [[m = {{E // c²}}]], avec m en kg, E en J et c en m·s⁻¹.\nA.N. : m = {{3,85 × 10²⁶ // (3,00 × 10⁸)²}}\n__m = 4,28 × 10⁹ kg__\nOr 1 t = 10³ kg, donc m = 4,28 × 10⁶ t : le Soleil perd ==plus de 4 millions de tonnes par seconde==.",
          points: 2,
        },
      ],
    },
    {
      id: "dst-3-stefan",
      titre: "Loi de Stefan-Boltzmann (4 points)",
      duree: "8 min",
      source: "DST blanc écrit par Claude, d'après l'annonce de ton prof",
      enonce: "On modélise le Soleil par un corps noir de température de surface T = 5 800 K.\nDonnée : σ = 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴.",
      questions: [
        {
          texte: "Énonce la loi de Stefan-Boltzmann. Précise l'unité de chaque grandeur.",
          types: ["stefan"],
          correction:
            "La puissance rayonnée par unité de surface d'un corps noir est proportionnelle à la puissance quatrième de sa température :\n[[M = σ × T⁴]]\nM en W·m⁻², T en K, et σ, la constante de Stefan-Boltzmann, en W·m⁻²·K⁻⁴.",
          points: 1.5,
        },
        {
          texte: "Calcule la puissance rayonnée par chaque mètre carré de la surface du Soleil.",
          types: ["stefan"],
          correction:
            "D'après la loi de Stefan-Boltzmann : M = σ × T⁴\nA.N. : M = 5,67 × 10⁻⁸ × (5 800)⁴\n__M = 6,42 × 10⁷ W·m⁻²__\nChaque mètre carré de la surface du Soleil rayonne 64,2 millions de watts.",
          points: 1.5,
        },
        {
          texte: "Une autre étoile est deux fois plus chaude en surface. Par combien sa puissance surfacique est-elle multipliée ? Justifie.",
          types: ["stefan"],
          correction:
            "M' = σ × (2T)⁴ = 2⁴ × σ × T⁴ = 16 × M.\n==Elle est multipliée par 16==, et non par 2 : c'est l'effet de la puissance quatrième.",
          points: 1,
        },
      ],
    },
    {
      id: "dst-4-repartition",
      titre: "Répartition inégale de l'énergie solaire (6 points)",
      duree: "12 min",
      source: "DST blanc écrit par Claude, d'après l'annonce de ton prof",
      enonce:
        "L'énergie solaire n'est pas répartie également à la surface de la Terre. Au-dessus de l'atmosphère, une surface perpendiculaire aux rayons reçoit E = 1,36 × 10³ W·m⁻². Selon l'angle d'incidence i, le sol n'en intercepte qu'une partie :\ni = 0° : 100 % · i = 30° : 86,6 % · i = 60° : 50,0 % · i = 80° : 17,4 %",
      questions: [
        {
          texte: "Fais un schéma légendé qui montre pourquoi un faisceau de même largeur n'éclaire pas la même surface à l'équateur et près des pôles.",
          types: ["schema"],
          correction:
            "À faire figurer : la Terre, l'équateur et l'axe des pôles ; des rayons parallèles entre eux ; deux faisceaux de même largeur ; les deux surfaces éclairées, repassées en couleur ; un titre et des légendes.",
          points: 2,
          schema: SCHEMA_LATITUDE,
        },
        {
          texte: "Explique à l'aide de ton schéma pourquoi il fait plus chaud à l'équateur qu'aux pôles.",
          types: ["repartition"],
          correction:
            "Les deux faisceaux ont la même largeur, donc transportent la même puissance.\nÀ l'équateur, les rayons arrivent presque perpendiculairement au sol (angle d'incidence petit) : cette puissance est concentrée sur une petite surface.\nAux hautes latitudes, les rayons sont inclinés (angle d'incidence grand) : la même puissance s'étale sur une plus grande surface.\n==Plus la latitude est élevée, moins le sol reçoit de puissance par mètre carré==, donc moins il est chauffé.",
          points: 1.5,
        },
        {
          texte: "Un jour d'équinoxe à midi, l'angle d'incidence est égal à la latitude. Calcule la puissance reçue par mètre carré à l'équateur (0°), puis à 60° de latitude. Compare.",
          types: ["repartition"],
          correction:
            "[[P_reçue = (rayonnement intercepté) × E]], avec P_reçue et E en W·m⁻².\nÀ l'équateur, i = 0° : 100 % du rayonnement est intercepté.\nA.N. : P_reçue = 1,00 × 1,36 × 10³ = __1,36 × 10³ W·m⁻²__\nÀ 60° de latitude, i = 60° : 50,0 % est intercepté.\nA.N. : P_reçue = 0,500 × 1,36 × 10³ = __680 W·m⁻²__\nÀ 60° de latitude, chaque mètre carré reçoit deux fois moins de puissance qu'à l'équateur.",
          points: 1.5,
        },
        {
          texte: "Cite un autre facteur qui fait varier l'énergie reçue en un même lieu au cours de l'année, et explique-le.",
          types: ["repartition"],
          correction:
            "==La saison.== L'axe de rotation de la Terre est incliné de 23,4° et garde la même direction dans l'espace. En juin, l'hémisphère nord penche vers le Soleil : l'angle d'incidence y est plus petit et les jours plus longs, donc il reçoit plus d'énergie. C'est l'inverse en décembre.\nPiège : la distance Terre-Soleil n'explique pas les saisons (la Terre est au plus près du Soleil début janvier).",
          points: 1,
          schema: SCHEMA_SAISONS,
        },
      ],
    },
    {
      id: "dst-5-proxima",
      titre: "Proxima Centauri (bonus, 2 points)",
      duree: "5 min",
      source: "Données de ton prof, questions imaginées par Claude",
      enonce:
        "Proxima Centauri est une étoile située à environ 4,24 années-lumière de la Terre. Sa température de surface est de 3 000 K.\nDonnées : constante de Wien, 2,898 × 10⁻³ m·K ; σ = 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴ ; puissance surfacique du Soleil : 6,42 × 10⁷ W·m⁻² ; 1 année-lumière = 9,46 × 10¹² km.",
      questions: [
        {
          texte: "Calcule la longueur d'onde du maximum d'émission de Proxima Centauri. Dans quel domaine se trouve-t-elle ? De quelle couleur voit-on l'étoile ?",
          types: ["wien"],
          correction:
            "D'après la loi de Wien : [[λ_max = {{2,898 × 10⁻³ // T}}]], avec λ_max en m et T en K.\nA.N. : λ_max = {{2,898 × 10⁻³ // 3 000}}\n__λ_max = 9,66 × 10⁻⁷ m__ = 966 nm\n966 nm est plus grand que 800 nm : le maximum est dans ==l'infrarouge==. Dans le visible, l'étoile émet surtout du rouge : on la voit rougeâtre. C'est une « naine rouge », de type M, le plus froid de la classification de Harvard.",
          points: 1,
        },
        {
          texte: "Calcule sa puissance surfacique et compare-la à celle du Soleil.",
          types: ["stefan"],
          correction:
            "D'après la loi de Stefan-Boltzmann : [[M = σ × T⁴]]\nA.N. : M = 5,67 × 10⁻⁸ × (3 000)⁴ = __4,59 × 10⁶ W·m⁻²__\n{{6,42 × 10⁷ // 4,59 × 10⁶}} = 14,0 : chaque mètre carré du Soleil rayonne 14 fois plus que chaque mètre carré de Proxima Centauri.",
          points: 0.5,
        },
        {
          texte: "Combien de temps met sa lumière pour nous parvenir ? À quelle distance est-elle, en kilomètres ?",
          types: ["wien"],
          correction:
            "Une année-lumière est la distance parcourue par la lumière en un an : c'est une distance, pas une durée. La lumière de Proxima Centauri met donc ==4,24 ans== à nous parvenir.\nA.N. : d = 4,24 × 9,46 × 10¹² = __4,01 × 10¹³ km__",
          points: 0.5,
        },
      ],
    },
  ],
};

// ———————————————————— Le chapitre ————————————————————

const def = (t: string) => DEFINITIONS.find((x) => x.terme === t)!.texte;

export const ES_RAYONNEMENT: ChapitrePublie = {
  id: "es-1re-rayonnement-solaire",
  version: 1,
  matiere,
  titre: "Chap. 4 · Le rayonnement solaire",
  documents: [
    { titre: "Fiche de révision du DST", fichier: "documents/enseignement-scientifique/fiche-rayonnement-solaire.pdf", detail: "Recto verso, calée sur les cinq exercices", imprimable: true },
    { titre: "Cours : le rayonnement solaire", fichier: "documents/enseignement-scientifique/cours-rayonnement-solaire.pdf", detail: "Cours du prof, 4 pages" },
    { titre: "Activité 1 : la machine Soleil", fichier: "documents/enseignement-scientifique/activite-1-machine-soleil.pdf", detail: "Fusion, E = m × c² ; 5 pages, corrigé compris" },
    { titre: "Activité 2 : à la surface du Soleil", fichier: "documents/enseignement-scientifique/activite-2-surface-du-soleil.pdf", detail: "Loi de Wien, classification de Harvard ; 4 pages" },
    { titre: "Activité 3 : l'énergie solaire inégalement répartie", fichier: "documents/enseignement-scientifique/activite-3-energie-inegalement-repartie.pdf", detail: "Angle d'incidence ; 2 pages" },
    { titre: "Activité 3, groupe 1 : l'heure de la journée", fichier: "documents/enseignement-scientifique/activite-3-groupe-1-heure.pdf", detail: "3 pages" },
    { titre: "Activité 3, groupe 2 : la latitude", fichier: "documents/enseignement-scientifique/activite-3-groupe-2-latitude.pdf", detail: "5 pages" },
    { titre: "Livre : le rayonnement solaire", fichier: "documents/enseignement-scientifique/livre-rayonnement-solaire.pdf", detail: "3 pages" },
  ],
  definitions: DEFINITIONS,
  problemes: PROBLEMES,
  calculs: CALCULS,
  flashcards: [
    { recto: "Fusion nucléaire", verso: def("Fusion nucléaire"), schema: SCHEMA_FUSION },
    { recto: "Pourquoi dit-on que la fusion est une réaction nucléaire et non chimique ?", verso: "Parce qu'elle modifie les noyaux : l'hydrogène devient de l'hélium. Dans une réaction chimique, les éléments sont conservés." },
    { recto: "Noyau d'hydrogène", verso: def("Noyau d'hydrogène") },
    { recto: "Noyau d'hélium", verso: def("Noyau d'hélium") },
    { recto: "Quelle est la température au cœur du Soleil ?", verso: "De l'ordre de 15 millions de degrés Celsius." },
    { recto: "Relation d'Einstein", verso: def("Relation d'Einstein") },
    { recto: "Dans la relation E = m × c², quelles sont les unités ?", verso: "E en joules (J), m en kilogrammes (kg), c en mètres par seconde (m·s⁻¹)." },
    { recto: "Pourquoi la masse du Soleil diminue-t-elle ?", verso: "Les noyaux d'hélium formés ont une masse plus petite que celle des noyaux d'hydrogène consommés : la masse perdue est convertie en énergie." },
    { recto: "Quelle masse le Soleil perd-il chaque seconde ?", verso: "Environ 4 milliards de kilogrammes (4,28 × 10⁹ kg), soit 4 millions de tonnes." },
    { recto: "Énergie transférée", verso: def("Énergie transférée") },
    { recto: "Rayonnement électromagnétique", verso: def("Rayonnement électromagnétique") },
    { recto: "Température de surface du Soleil", verso: def("Température de surface du Soleil") },
    { recto: "Loi de Stefan-Boltzmann", verso: def("Loi de Stefan-Boltzmann") },
    { recto: "Dans la loi de Stefan-Boltzmann, quelles sont les unités ?", verso: "M en W·m⁻², T en K, σ en W·m⁻²·K⁻⁴." },
    { recto: "Si la température d'un corps noir double, que devient la puissance rayonnée par unité de surface ?", verso: "Elle est multipliée par 2⁴ = 16, car elle est proportionnelle à T⁴." },
    { recto: "Spectre d'émission", verso: def("Spectre d'émission"), schema: SCHEMA_SPECTRE },
    { recto: "De quoi dépend le spectre d'un corps noir ?", verso: "Uniquement de la température de sa surface." },
    { recto: "Loi de Wien", verso: def("Loi de Wien") },
    { recto: "Comment évolue la couleur d'une étoile quand sa température de surface augmente ?", verso: "Elle va du rouge vers le bleu : d'après la loi de Wien, λ_max diminue quand T augmente.", schema: SCHEMA_SPECTRE },
    { recto: "Comment passe-t-on des degrés Celsius aux kelvins ?", verso: "On ajoute 273,15 : T (K) = θ (°C) + 273,15." },
    { recto: "Classification de Harvard", verso: def("Classification de Harvard") },
    { recto: "Angle d'incidence", verso: def("Angle d'incidence"), schema: SCHEMA_INCIDENCE },
    { recto: "Latitude", verso: def("Latitude") },
    { recto: "De quels facteurs dépend la puissance solaire reçue par mètre carré de sol ?", verso: "De l'heure, de la saison et de la latitude : les trois changent l'angle d'incidence des rayons." },
    { recto: "Pourquoi l'équateur reçoit-il plus d'énergie solaire par mètre carré que les pôles ?", verso: "Un faisceau de même largeur y arrive presque perpendiculairement : il est concentré sur une petite surface. Près des pôles, les rayons sont inclinés et la même énergie s'étale sur une plus grande surface.", schema: SCHEMA_LATITUDE },
    { recto: "Pourquoi y a-t-il des saisons ?", verso: "L'axe de rotation de la Terre est incliné et garde la même direction : au cours de la révolution, l'angle d'incidence et la durée du jour changent. Ce n'est pas la distance au Soleil.", schema: SCHEMA_SAISONS },
  ],
  fiche: {
    sections: [
      {
        titre: "I. La machine Soleil : la fusion nucléaire (exercice 2)",
        points: [
          { t: "==Au cœur du Soleil, des noyaux d'hydrogène fusionnent et se transforment en noyaux d'hélium : c'est une réaction de fusion nucléaire, qui libère une énorme quantité d'énergie.==", n: 1, schema: SCHEMA_FUSION },
          { t: "La fusion demande une température très élevée : de l'ordre de 15 millions de degrés Celsius au cœur, contre environ 5 800 K à la surface.", n: 1 },
          { t: "C'est une réaction nucléaire, pas chimique : elle modifie les noyaux, et l'élément hydrogène devient l'élément hélium. Ce n'est donc pas une combustion : le Soleil ne « brûle » pas.", n: 2 },
          { t: "Bilan : 4 ¹₁H → ⁴₂He + 2 ⁰₁e. Le noyau d'hydrogène est un proton seul ; celui d'hélium contient deux protons et deux neutrons. ⁰₁e est un positon. L'énergie libérée est E = [4 × m_H − (m_He + 2 × m_positon)] × c².", n: 3 },
          { t: "Les produits ont une masse plus petite que les réactifs. ==La masse perdue Δm = m(avant) − m(après) est convertie en énergie : E = Δm × c²==, avec E en J, Δm en kg et c = 3,00 × 10⁸ m·s⁻¹.", n: 1 },
          { t: "Les trois étapes de l'activité 1 : ¹H + ¹H → ²H + e⁺ + ν_e ; ²H + ¹H → ³He + γ ; ³He + ³He → ⁴He + 2 ¹H. Attention : ²H est du deutérium (de l'hydrogène), pas de l'« hélium-2 », et le positon e⁺ manque dans le corrigé distribué.", n: 4 },
          { t: "Calcul de l'activité 1 : P = 3,85 × 10²⁶ W, donc en 1 s le Soleil rayonne E = P × Δt = 3,85 × 10²⁶ J. Il perd {{3,85 × 10²⁶ // (3,00 × 10⁸)²}} = 4,28 × 10⁹ kg par seconde, plus de 4 millions de tonnes.", n: 2 },
          { t: "Cette perte est négligeable : environ 0,03 % de sa masse en 4,6 milliards d'années.", n: 4 },
        ],
      },
      {
        titre: "II. Le rayonnement du Soleil et la loi de Wien (exercices 1 et 5)",
        points: [
          { t: "Le Soleil envoie son énergie dans l'espace sous forme de rayonnement électromagnétique : ultraviolets, lumière visible (environ 400 à 800 nm) et infrarouges.", n: 1 },
          { t: "Le spectre est la décomposition de ce rayonnement en fonction de la longueur d'onde. Une étoile est modélisée par un corps noir : ==son spectre dépend seulement de sa température de surface.==", n: 1, schema: SCHEMA_SPECTRE },
          { t: "==Loi de Wien : λ_max = {{b // T}}==, avec λ_max en m, T en K et b = 2,898 × 10⁻³ m·K. Plus l'étoile est chaude, plus λ_max est petite.", n: 1 },
          { t: "Pour le Soleil : λ_max = {{2,898 × 10⁻³ // 5 800}} = 5,00 × 10⁻⁷ m = 500 nm, au milieu du visible.", n: 2 },
          { t: "Pour Proxima Centauri (3 000 K) : λ_max = 9,66 × 10⁻⁷ m = 966 nm, dans l'infrarouge. Elle paraît rouge, car dans le visible elle émet surtout du rouge.", n: 2 },
          { t: "La loi sert aussi à l'envers : on lit λ_max sur le spectre et on calcule T = {{b // λ_max}}. Activité 2 : λ_max = 500 nm = 5 × 10⁻⁷ m, donc T = 5 796 K, environ 5 800 K.", n: 2 },
          { t: "Classification de Harvard, de la plus chaude à la plus froide : O, B, A, F, G, K, M. Le Soleil est de type G (5 200 à 6 000 K), Proxima Centauri de type M.", n: 3 },
          { t: "Kelvins et degrés : T (K) = θ (°C) + 273,15.", n: 2 },
        ],
      },
      {
        titre: "III. La loi de Stefan-Boltzmann (exercice 3)",
        points: [
          { t: "==La puissance rayonnée par unité de surface d'un corps noir est proportionnelle à la puissance quatrième de sa température : M = σ × T⁴.==", n: 1 },
          { t: "Unités : M en W·m⁻², T en K, σ = 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴. Le cours écrit aussi I = σ × T⁴ : c'est la même loi.", n: 1 },
          { t: "Pour le Soleil : M = 5,67 × 10⁻⁸ × (5 800)⁴ = 6,42 × 10⁷ W·m⁻².", n: 2 },
          { t: "Si T est multipliée par 2, M est multipliée par 2⁴ = 16. Le Soleil rayonne 14 fois plus par mètre carré que Proxima Centauri, alors qu'il n'est même pas deux fois plus chaud.", n: 2 },
          { t: "Pour trouver T à partir de M : T⁴ = {{M // σ}}, puis T est la racine quatrième du résultat. À la calculatrice, deux fois la racine carrée, ou la puissance (1/4) avec ses parenthèses.", n: 3 },
          { t: "La puissance totale d'une étoile s'obtient en multipliant M par l'aire de sa surface, 4 × π × R².", n: 4 },
        ],
      },
      {
        titre: "IV. Une énergie mal répartie sur la Terre (exercice 4)",
        points: [
          { t: "==Plus les rayons sont inclinés, plus le même faisceau s'étale sur une grande surface, et moins chaque mètre carré reçoit de puissance.==", n: 1, schema: SCHEMA_INCIDENCE },
          { t: "==L'angle d'incidence i est l'angle entre le rayon et la normale (la perpendiculaire) à la surface.== i = 0° : rayon perpendiculaire, énergie maximale. Attention : deux pages du cours disent « avec la surface », c'est une erreur.", n: 1 },
          { t: "La latitude : la Terre est ronde et les rayons arrivent parallèles. À l'équateur, ils sont presque perpendiculaires au sol ; près des pôles, ils sont très inclinés. D'où les climats : plus la latitude est élevée, plus i est grand, moins le sol reçoit d'énergie (le corrigé du groupe 1 dit l'inverse, c'est une coquille).", n: 1, schema: SCHEMA_LATITUDE },
          { t: "La saison : ==l'axe de la Terre est incliné de 23,4° et garde la même direction.== En juin, l'hémisphère nord penche vers le Soleil : angle d'incidence plus petit, jours plus longs, donc plus d'énergie reçue.", n: 1, schema: SCHEMA_SAISONS },
          { t: "L'heure : à midi solaire, le Soleil est au plus haut et l'angle d'incidence est le plus petit de la journée. La nuit, le lieu ne reçoit rien.", n: 2 },
          { t: "Piège classique : les saisons ne viennent pas de la distance au Soleil. La Terre en est au plus près début janvier, en plein hiver au nord.", n: 2 },
          { t: "Rayonnement intercepté selon i (activité 3) : 0° : 100 % ; 30° : 86,6 % ; 60° : 50,0 % ; 80° : 17,4 %. C'est cos(i), en pourcentage.", n: 2 },
          { t: "Face au Soleil, au-dessus de l'atmosphère, la Terre reçoit 1 360 W·m⁻². Les 342 W·m⁻² du livre sont la moyenne sur toute la Terre, nuit comprise (1 360 divisé par 4, environ).", n: 4 },
        ],
      },
      {
        titre: "V. Sur ta copie : les consignes de ton prof",
        points: [
          { t: "Numérote chaque réponse comme il le demande : E2_Q1 pour l'exercice 2, question 1. Refais-le si la réponse continue sur une autre page.", n: 1 },
          { t: "==Pour chaque calcul, quatre lignes : la formule, l'unité de chaque grandeur, l'A.N. écrite en entier, puis le résultat avec son unité dans une phrase.==", n: 1 },
          { t: "Relis la consigne avant de passer à la suite : « justifie », « compare », « précise l'unité » valent des points à part.", n: 1 },
          { t: "Trois vérifications : T est en kelvins, c est au carré, et le nombre élevé à la puissance 4 est entre parenthèses.", n: 2 },
          { t: "Temps conseillé sur 45 minutes : exercice 1, 5 min ; exercice 2, 15 min ; exercice 3, 8 min ; exercice 4, 12 min ; bonus et relecture, 5 min.", n: 2 },
        ],
      },
    ],
    aRetenir: ["fusion nucléaire", "hydrogène → hélium", "E = m × c²", "masse perdue", "rayonnement électromagnétique", "spectre", "corps noir", "loi de Wien", "loi de Stefan-Boltzmann", "angle d'incidence", "latitude", "axe incliné de 23,4°"],
  },
  exercices: [
    { question: "Quelle réaction produit l'énergie du Soleil ?", choix: ["La combustion de l'hydrogène", "La fusion de noyaux d'hydrogène", "La fission de noyaux d'hélium", "La fusion de noyaux d'hélium en hydrogène"], bonneReponse: 1, explication: "Des noyaux d'hydrogène fusionnent en noyaux d'hélium. Il n'y a pas de combustion : ce n'est pas une réaction chimique." },
    { question: "Dans E = m × c², appliquée au Soleil, que représente m ?", choix: ["La masse du Soleil", "La masse d'hydrogène consommée", "La masse perdue lors de la fusion", "La masse d'hélium formée"], bonneReponse: 2, explication: "Seule la masse qui a disparu, m(avant) − m(après), est convertie en énergie." },
    { question: "Quelle est l'unité de la puissance donnée par la loi de Stefan-Boltzmann ?", choix: ["W", "W·m⁻²", "J", "W·m⁻²·K⁻⁴"], bonneReponse: 1, explication: "C'est une puissance par unité de surface. W·m⁻²·K⁻⁴ est l'unité de la constante σ." },
    { question: "Une étoile A a une température de surface trois fois plus grande qu'une étoile B. Par unité de surface, A rayonne :", choix: ["3 fois plus", "9 fois plus", "12 fois plus", "81 fois plus"], bonneReponse: 3, explication: "M est proportionnelle à T⁴, et 3⁴ = 81." },
    { question: "L'étoile Sirius A a une température de surface de 9,94 × 10³ K. Quelle est la longueur d'onde de son maximum d'émission ?", choix: ["292 nm, dans l'ultraviolet", "500 nm, dans le visible", "966 nm, dans l'infrarouge", "343 nm, dans l'infrarouge"], bonneReponse: 0, explication: "λ_max = 2,898 × 10⁻³ / 9,94 × 10³ = 2,92 × 10⁻⁷ m = 292 nm. C'est moins de 400 nm : ultraviolet." },
    { question: "Pourquoi fait-il plus chaud en France en juillet qu'en janvier ?", choix: ["La Terre est plus près du Soleil en juillet", "Le Soleil rayonne plus en juillet", "L'hémisphère nord penche vers le Soleil", "L'axe de la Terre se redresse en été"], bonneReponse: 2, explication: "L'axe, incliné de 23,4°, garde la même direction. En juillet, la Terre est même presque au plus loin du Soleil." },
    { question: "Quand l'angle d'incidence des rayons augmente, la puissance reçue par mètre carré de sol :", choix: ["augmente", "diminue", "ne change pas", "double"], bonneReponse: 1, explication: "Le même faisceau s'étale sur une surface plus grande." },
    { type: "vraiFaux", affirmation: "La fusion de l'hydrogène en hélium est une réaction chimique.", vrai: false, explication: "Elle modifie les noyaux et change les éléments : c'est une réaction nucléaire." },
    { type: "vraiFaux", affirmation: "La masse du Soleil diminue au cours du temps.", vrai: true, explication: "Il perd plus de 4 millions de tonnes par seconde, converties en énergie." },
    { type: "vraiFaux", affirmation: "Une étoile rouge est plus chaude en surface qu'une étoile bleue.", vrai: false, explication: "D'après la loi de Wien, plus λ_max est grande (vers le rouge), plus la température est basse." },
    { type: "vraiFaux", affirmation: "Une année-lumière est une durée.", vrai: false, explication: "C'est une distance : celle que parcourt la lumière en un an." },
    { type: "vraiFaux", affirmation: "Le spectre d'un corps noir dépend seulement de sa température.", vrai: true, explication: "C'est ce qui permet de trouver la température d'une étoile à partir de sa lumière." },
    { type: "trou", texte: "Au cœur du Soleil, des noyaux d'hydrogène se transforment en noyaux d'___.", reponses: ["hélium", "helium"], explication: "C'est la fusion nucléaire." },
    { type: "trou", texte: "Dans les lois de Wien et de Stefan-Boltzmann, la température s'exprime en ___.", reponses: ["kelvin", "kelvins", "K"], explication: "T (K) = θ (°C) + 273,15." },
    { type: "trou", texte: "La loi de ___ relie la température d'une étoile à la longueur d'onde de son maximum d'émission.", reponses: ["Wien"], explication: "La loi de Stefan-Boltzmann, elle, donne la puissance par unité de surface." },
    { type: "trou", texte: "Le noyau d'hélium contient deux protons et deux ___.", reponses: ["neutrons", "neutron"], explication: "Le noyau d'hydrogène, lui, est un proton seul." },
    { type: "trou", texte: "L'angle d'incidence se mesure entre les rayons du Soleil et la ___ à la surface.", reponses: ["normale", "perpendiculaire"], explication: "La normale est la droite perpendiculaire à la surface." },
    { type: "ordre", consigne: "Remets dans l'ordre les lignes d'un calcul bien rédigé.", elements: ["Nommer la loi utilisée", "Écrire la formule littérale", "Donner l'unité de chaque grandeur", "Poser l'application numérique", "Écrire le résultat avec son unité", "Conclure par une phrase"], explication: "C'est le « étape par étape » demandé par ton prof." },
    { type: "ordre", consigne: "Classe ces étoiles de la plus froide à la plus chaude en surface, d'après leur longueur d'onde du maximum d'émission.", elements: ["λ_max = 966 nm", "λ_max = 725 nm", "λ_max = 500 nm", "λ_max = 292 nm"], explication: "Loi de Wien : plus λ_max est grande, plus l'étoile est froide." },
    { type: "ouverte", question: "Explique pourquoi les pôles reçoivent moins d'énergie solaire par mètre carré que l'équateur.", corrige: "Les rayons du Soleil arrivent parallèles sur une Terre sphérique. Deux faisceaux de même largeur transportent la même puissance. À l'équateur, l'angle d'incidence est petit : la puissance est concentrée sur une petite surface. Près des pôles, l'angle d'incidence est grand : elle s'étale sur une plus grande surface, donc chaque mètre carré en reçoit moins." },
    { type: "ouverte", question: "La température au cœur du Soleil est de 15 millions de degrés Celsius. Pourquoi peut-on dire aussi « 15 millions de kelvins » ?", corrige: "T (K) = θ (°C) + 273,15 = 15 000 000 + 273,15 = 15 000 273,15 K. L'écart de 273 est négligeable devant 15 millions. Ce n'est plus vrai à la surface de la Terre : 20 °C font 293 K." },
  ],
};
