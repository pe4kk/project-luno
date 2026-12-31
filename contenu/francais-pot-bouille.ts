import type { ChapitrePublie, Exercice, PointFiche } from "@/lib/types";
import { ROMAINS, questionsQuiz } from "@/lib/oeuvre";
import { DISCUSSION_ADULTERE, JOSSERAND_VABRE } from "./bac-pot-bouille";
import { CARTES_TEXTES_POT_BOUILLE } from "./cartes-textes-bac";
import { POT_BOUILLE as O } from "./pot-bouille";
import { ficheTexte } from "./rimbaud-poemes";

/**
 * Chapitre « Pot-Bouille » de Français : flashcards, fiche et exercices pour l'évaluation
 * de lecture (QCM) du 25/11/2026. Les cartes des personnages et les QCM sont tirés des
 * données de `pot-bouille.ts` (une seule source) ; l'exploration de l'œuvre (immeuble,
 * familles) est dans l'onglet Bac.
 * Changer les données ou ce fichier : augmenter `version`.
 */


/** Une carte par personnage à connaître : « Qui est … ? ». */
const cartesPersonnages = O.personnages
  .filter((p) => p.importance <= 2)
  .map((p) => {
    const ou = p.adresses.filter((a) => (a.de ?? 1) <= O.luJusqua).at(-1);
    const lieu = ou && ou.lieu !== "dehors" ? O.logements.find((l) => l.id === ou.lieu)?.nom : p.ailleurs;
    return {
      recto: `Qui est ${p.nom} dans Pot-Bouille ?`,
      verso: `${p.role}.${lieu ? ` Où : ${lieu.charAt(0).toLowerCase()}${lieu.slice(1)}.` : ""} ${p.traits[0]}.`,
    };
  });

/** Où et comment réutiliser chaque texte du bac en dissertation (rédigé par Claude ; citations du texte étudié). */
const REUTILISER: Record<string, PointFiche[]> = {
  [JOSSERAND_VABRE.id]: [
    { t: "==Pour la dissertation== (proposé par Luno, pas par ton prof) : à sortir pour l’argent, la bêtise bourgeoise, le mariage arrangé, la caricature et l’ironie du narrateur.", n: 2 },
    { t: "==Rouage de l’argent== : « J’ai englouti là trois cent mille francs » (hyperbole) prouve que la bourgeoisie se plaint d’être riche. Tout se compte, même la famille, logée « avec l’idée de ne pas me payer ».", n: 2 },
    { t: "==Rouage du mariage== : « désireux de satisfaire sa femme », « pour le flatter » (complément de but). Même une conversation de salon sert à marier une fille.", n: 3 },
    { t: "==Comment Zola dévoile== : « son grand ouvrage » (antiphrase) et « comment pouvait-il s’y reconnaître ? » (discours indirect libre). Le narrateur ne juge pas ouvertement : il laisse Vabre se ridiculiser.", n: 2 },
    { t: "==Pour nuancer== : la satire grossit le trait. Vabre est une caricature, mais Josserand reste un brave homme. Zola ne met donc pas tous les bourgeois au même niveau.", n: 4 },
  ],
  [DISCUSSION_ADULTERE.id]: [
    { t: "==Pour la dissertation== (proposé par Luno, pas par ton prof) : à sortir pour l’hypocrisie, l’adultère, la religion, la place des femmes et surtout ==à quoi sert le roman==.", n: 2 },
    { t: "==Rouage de la morale== : « la religion moralise le mariage » (fausse maxime), puis « Sa maîtresse. » (deux mots). La règle sert à juger les autres, et la faute reste permise si l’on n’en parle pas.", n: 2 },
    { t: "==Rouage des classes== : « très rare parmi les classes bien élevées » (préjugé). La vertu serait un privilège de riches ; tout le roman prouve l’inverse.", n: 3 },
    { t: "==Le pouvoir du roman== : « encore un adultère » (mise en abyme). Les bourgeois accusent les romanciers d’exagérer, et la scène donne raison à Zola. C’est ton meilleur exemple pour le mot « dévoiler » du parcours.", n: 2 },
    { t: "==Pour nuancer== : dévoiler ne corrige personne. Après « Sa maîtresse. », seul Octave est « stupéfait », et le salon continue. Zola montre, au lecteur de conclure.", n: 4 },
  ],
};

/** Une fiche par texte du bac, comme pour les poèmes de Rimbaud (demandé le 2026-12-31). */
const TEXTES = [
  { texte: JOSSERAND_VABRE, resume: "L’argent, la bêtise, la servilité" },
  { texte: DISCUSSION_ADULTERE, resume: "L’hypocrisie, et le roman justifié" },
].map(({ texte, resume }) => {
  const f = ficheTexte(texte);
  return { resume, section: { ...f, points: [...f.points, ...REUTILISER[texte.id]], imprimable: texte.imprimable } };
});

/** Le parcours et l'œuvre en dissertation (même contenu que la page 2 de la fiche à imprimer). */
const EN_DISSERTATION: PointFiche[] = [
  { t: "==Dévoiler== : ôter le voile, montrer ce qu’on cache exprès. Il faut donc quelqu’un qui cache (la bourgeoisie) et quelqu’un qui montre (le romancier).", n: 1 },
  { t: "==Les rouages== : les pièces d’une machine, invisibles de l’extérieur. Zola montre un mécanisme : l’argent, le mariage, la religion, la domesticité.", n: 1 },
  { t: "Rouage 1, ==l’argent== : le mariage est un marché. La fausse dot de Berthe (chap. VII-VIII), Vabre qui se plaint (V), la succession (XI).", n: 2 },
  { t: "Rouage 2, ==la morale== : la faute est permise, à condition qu’on n’en parle pas. Duveyrier et sa maîtresse (V), Gasparine chez les Campardon (IX), Berthe reprise par Auguste (XVII).", n: 2 },
  { t: "Rouage 3, ==les classes== : on chasse les pauvres pour des fautes que les riches cachent. L’ouvrière renvoyée par M. Gourd (XIII), Adèle qui accouche seule (XVIII).", n: 2 },
  { t: "Comment Zola dévoile : l’immeuble en coupe (façade, puis cour des cuisines), le regard neuf d’Octave, les révélateurs (Trublot, les bonnes), l’ironie du discours indirect libre, la caricature, la mise en abyme.", n: 3 },
  { t: "==Pour nuancer (troisième partie)== : dévoiler ne suffit pas. À la fin, le salon des Duveyrier reprend et rien n’a changé (XVIII) ; l’écrivain du 2e, qui dit la vérité, est méprisé (XVII) ; et la satire force le trait.", n: 3 },
];

const cartesImmeuble = [
  {
    recto: "Qui occupe le rez-de-chaussée et l’entresol de l’immeuble de Pot-Bouille ?",
    verso: "La soierie d’Auguste Vabre, le fils aîné du propriétaire, qui loge à l’entresol avant son mariage. La loge des Gourd est sous le porche.",
  },
  {
    recto: "Qui habite le 1er étage de l’immeuble de Pot-Bouille ?",
    verso: "Sur la rue : les Duveyrier (le conseiller et Clotilde), qui logent le vieux Vabre, le propriétaire. Sur la cour : Théophile et Valérie Vabre.",
  },
  {
    recto: "Qui habite le 2e étage de l’immeuble de Pot-Bouille ?",
    verso: "Sur la rue : « les gens du second », un écrivain et sa femme que personne ne connaît. Sur la cour : Auguste et Berthe après leur mariage (chap. VIII).",
  },
  {
    recto: "Qui habite le 3e étage de l’immeuble de Pot-Bouille ?",
    verso: "Sur la rue : les Campardon (Achille, Rose, Angèle), rejoints par Gasparine au chap. IX. Sur la cour : Mme Juzeur et la chambre du « monsieur distingué ».",
  },
  {
    recto: "Qui habite le 4e étage de l’immeuble de Pot-Bouille ?",
    verso: "Sur la rue : les Josserand. Sur la cour : les Pichon (Jules, Marie, Lilie) et, au fond du couloir, la chambre d’Octave.",
  },
  {
    recto: "Qui vit sous les toits, à l’étage des bonnes, dans Pot-Bouille ?",
    verso: "Les domestiques (Adèle, Lisa, Julie, Clémence et Hippolyte, Rachel…), et une chambre louée : le menuisier (chassé au chap. VI), puis la piqueuse de bottines (chassée au chap. XIII).",
  },
  {
    recto: "Que montre l’escalier de l’immeuble de Pot-Bouille ?",
    verso: "Le grand escalier, chauffé, en faux marbre, fait la façade honnête de la maison ; le tapis rouge s’arrête au 3e. L’escalier de service et la cour des cuisines en montrent l’envers.",
  },
];

const cartesFamilles = [
  {
    recto: "Quels sont les trois enfants du vieux Vabre dans Pot-Bouille ?",
    verso: "Auguste (l’aîné, soierie, épouse Berthe), Clotilde (épouse du conseiller Duveyrier) et Théophile (le cadet, mari de Valérie).",
  },
  {
    recto: "Quels sont les quatre enfants des Josserand dans Pot-Bouille ?",
    verso: "Léon (l’aîné, amant de Mme Dambreville), Hortense (veut épouser Verdier), Berthe (épouse Auguste Vabre) et Saturnin (resté enfant, violent).",
  },
  {
    recto: "Quel lien unit Bachelard aux Josserand dans Pot-Bouille ?",
    verso: "Narcisse Bachelard est le frère de Mme Josserand, donc l’oncle de Berthe et d’Hortense. Gueulin est son neveu par alliance.",
  },
  {
    recto: "Qui est Gasparine par rapport aux Campardon ?",
    verso: "La cousine de Rose et la maîtresse d’Achille Campardon, qui l’avait quittée pour épouser Rose et sa dot. Elle s’installe chez eux au chap. IX.",
  },
];

const cartesIntrigue = [
  {
    recto: "Que signifie le titre « Pot-Bouille » ?",
    verso: "La « pot-bouille », c’est la cuisine ordinaire, le ragoût du ménage : le quotidien sans éclat et sale de ces bourgeois, dont les bonnes crient les secrets dans la cour des cuisines.",
  },
  {
    recto: "Comment Berthe est-elle mariée à Auguste Vabre dans Pot-Bouille ?",
    verso: "Au concert des Duveyrier (chap. V), Hortense laisse retomber un rideau : Berthe et Auguste restent cachés derrière, à la fenêtre. Compromis, il doit l’épouser ; la dot de 50 000 F est un mensonge.",
  },
  {
    recto: "Pourquoi Octave quitte-t-il le Bonheur des Dames dans Pot-Bouille ?",
    verso: "Mme Hédouin le repousse calmement quand il veut la prendre (chap. IX). Vexé, il démissionne et entre chez Auguste Vabre, à la soierie.",
  },
  {
    recto: "Que découvre-t-on à la mort du vieux Vabre dans Pot-Bouille ?",
    verso: "Il n’y a ni testament ni fortune : il a tout perdu en secret à la Bourse et hypothéqué la maison. Duveyrier la rachète pour 149 000 F (chap. XI).",
  },
  {
    recto: "Qui dénonce Berthe et Octave à Auguste dans Pot-Bouille ?",
    verso: "Rachel, la bonne de Berthe, qui se faisait payer son silence. Auguste revient de Lyon et frappe la nuit à la porte d’Octave (chap. XIV).",
  },
  {
    recto: "Qui sont les maîtresses d’Octave dans Pot-Bouille ?",
    verso: "Marie Pichon, sa voisine (chap. IV), puis Berthe Vabre (chap. XII). Valérie et Mme Hédouin l’ont repoussé ; il finit par épouser Mme Hédouin.",
  },
  {
    recto: "Qui Octave épouse-t-il à la fin de Pot-Bouille ?",
    verso: "Mme Hédouin (Caroline), sa patronne du Bonheur des Dames, devenue veuve : le mariage a lieu en novembre (chap. XVIII). Il réussit par le commerce, plus par les femmes.",
  },
  {
    recto: "Comment Berthe et Auguste se réconcilient-ils dans Pot-Bouille ?",
    verso: "Le jour de l’enterrement de M. Josserand (chap. XVII), poussé par Clotilde et l’abbé Mauduit, Auguste la reprend sans la dot. La maison fait croire que leur brouille venait d’une « querelle d’argent ».",
  },
  {
    recto: "Que fait Duveyrier quand Clarisse le chasse, dans Pot-Bouille ?",
    verso: "Il se tire une balle dans la bouche dans les toilettes et se rate : la mâchoire reste de travers (chap. XVII). Guéri, il fait condamner la piqueuse de bottines pour infanticide (chap. XVIII).",
  },
  {
    recto: "Comment finit Pot-Bouille ?",
    verso: "Au samedi des Duveyrier, tout le monde se réconcilie comme si rien ne s’était passé ; Adèle a accouché seule la nuit d’avant. Dans la cour, les bonnes se moquent des maîtres : « C’est cochon et compagnie. »",
  },
];

/** QCM tirés des données, graine fixe : les mêmes à chaque build. */
const qcm: Exercice[] = questionsQuiz(O, 2, 20261125)
  .filter((q, i, t) => t.findIndex((x) => x.type === q.type && x.personnage === q.personnage) === i)
  .slice(0, 16)
  .map((q) => ({ type: "qcm", consigne: q.consigne, question: q.question, choix: q.choix, bonneReponse: q.bonne, explication: q.explication }));

const exercices: Exercice[] = [
  ...qcm,
  {
    type: "ordre",
    consigne: "Remets ces événements dans l’ordre du roman",
    elements: [
      "Octave arrive rue de Choiseul",
      "Marie Pichon devient la maîtresse d’Octave",
      "Berthe et Auguste cachés derrière le rideau",
      "Le mariage de Berthe et d’Auguste",
      "Octave quitte le Bonheur des Dames",
      "La mort du vieux Vabre",
      "Berthe devient la maîtresse d’Octave",
      "Auguste surprend Berthe chez Octave",
      "La mort de M. Josserand",
      "Octave épouse Mme Hédouin",
    ],
    explication: "Chap. I, IV, V, VIII, IX, XI, XII, XIV, XVII, XVIII.",
  },
  {
    type: "vraiFaux",
    affirmation: "Dans Pot-Bouille, Valérie Vabre devient la maîtresse d’Octave.",
    vrai: false,
    explication: "Elle le repousse, glacée, pendant sa crise de nerfs (chap. IV). Théophile accuse quand même Octave à la noce (chap. VIII).",
  },
  {
    type: "vraiFaux",
    affirmation: "Dans Pot-Bouille, l’oncle Bachelard paie la dot de Berthe.",
    vrai: false,
    explication: "Il ne donne rien : il conseille de parler d’une assurance et de payer par morceaux (chap. VII).",
  },
  {
    type: "trou",
    texte: "Dans Pot-Bouille, le concierge de la maison s’appelle M. ___.",
    reponses: ["Gourd"],
    explication: "M. Gourd, ancien valet de chambre d’un duc.",
  },
  {
    type: "trou",
    texte: "La patronne d’Octave au Bonheur des Dames s’appelle Mme ___.",
    reponses: ["Hédouin", "Hedouin"],
    explication: "Mme Hédouin (Caroline), qui le repousse au chap. IX.",
  },
  {
    type: "ouverte",
    question: "Pourquoi peut-on dire que l’immeuble de Pot-Bouille est un personnage à part entière ?",
    corrige:
      "Sa structure montre la société : les étages classent les gens (le tapis rouge s’arrête au 3e, les bonnes sous les toits), la façade et le grand escalier font l’honnêteté apparente, la cour des cuisines et l’escalier de service révèlent les secrets. M. Gourd en garde la « moralité » en chassant les pauvres.",
  },
];

export const FRANCAIS_POT_BOUILLE: ChapitrePublie = {
  id: "francais-1re-pot-bouille",
  version: 8,
  documents: [
    {
      titre: "Zola, Pot-Bouille",
      fichier: "documents/francais/fiches/zola-pot-bouille.pdf",
      detail: "L'œuvre, l'immeuble, le parcours et la dissertation · 2 pages A4, recto-verso",
      imprimable: true,
    },
    {
      titre: "Toutes les fiches, d'un coup",
      fichier: "documents/francais/fiches-imprimables-pot-bouille.pdf",
      detail: "L'œuvre (2 pages), puis une page par texte : M. Josserand et M. Vabre, La discussion sur l'adultère · 4 pages A4",
      imprimable: true,
    },
  ],
  matiere: { nom: "Français", couleur: "#d98a8a", emoji: "📚" },
  titre: O.luJusqua < O.chapitres ? `Zola, Pot-Bouille (chap. I à ${ROMAINS[O.luJusqua]})` : "Zola, Pot-Bouille",
  flashcards: [...cartesImmeuble, ...cartesFamilles, ...cartesPersonnages, ...cartesIntrigue, ...CARTES_TEXTES_POT_BOUILLE],
  fiche: {
    sections: [
      {
        titre: "L’œuvre et le décor",
        points: [
          { t: `==${O.presentation}==`, n: 1 },
          ...O.decor.map((t, i) => ({ t, n: i < 2 ? 1 : 2 })),
        ],
      },
      {
        titre: "Qui habite où",
        points: cartesImmeuble.slice(0, 6).map((c) => {
          const lieu = c.recto.replace(/^Qui (habite|occupe|vit) /, "").replace(/,? (de l’immeuble de|dans) Pot-Bouille \?/, "");
          return { t: `==${lieu.charAt(0).toUpperCase()}${lieu.slice(1)}== : ${c.verso}`, n: 1 };
        }),
      },
      {
        titre: "Les familles",
        points: cartesFamilles.map((c, i) => ({
          t: `==${["Les Vabre", "Les Josserand", "L’oncle Bachelard", "Gasparine"][i]}== : ${c.verso}`,
          n: 1,
        })),
      },
      {
        titre: "L’intrigue, chapitre par chapitre",
        points: O.resumes.flatMap((r) =>
          r.resume.map((t, i) => ({ t: i === 0 ? `Chap. ${ROMAINS[r.n]}, ${r.titre} : ${t}` : t, n: i === 0 ? 2 : 4 })),
        ),
      },
      { titre: "L’œuvre en dissertation", points: EN_DISSERTATION, imprimable: "documents/francais/fiches/zola-pot-bouille.pdf" },
      ...TEXTES.map((t) => t.section),
    ],
    decoupage: [
      { titre: "L’immeuble", sujet: "Le décor et qui habite à quel étage.", sections: [0, 1], groupe: "L’œuvre", resume: "Le décor, qui habite où" },
      { titre: "Les familles", sujet: "Qui est parent de qui.", sections: [2], groupe: "L’œuvre", resume: "Qui est parent de qui" },
      { titre: "L’intrigue", sujet: "Les 18 chapitres en quelques lignes.", sections: [3], groupe: "L’œuvre", resume: "Les 18 chapitres en bref" },
      { titre: "En dissertation", sujet: "Le parcours « Dévoiler les rouages de la société », et comment utiliser l’œuvre.", sections: [4], groupe: "L’œuvre", resume: "Le parcours, trois rouages, la nuance" },
      ...TEXTES.map((t, i) => ({
        titre: t.section.titre.replace(/[«»]/g, "").trim(),
        sujet: "L’analyse du texte, ses citations clés et comment les réutiliser en dissertation.",
        sections: [5 + i],
        groupe: "Textes du bac",
        resume: t.resume,
      })),
    ],
    aRetenir: [
      "rue de Choiseul",
      "tapis rouge jusqu’au 3e",
      "la cour des cuisines",
      "Vabre · Josserand · Campardon · Pichon",
      "Octave épouse Mme Hédouin",
      "« C’est cochon et compagnie »",
    ],
  },
  exercices,
};
