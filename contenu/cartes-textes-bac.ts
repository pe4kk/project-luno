import type { TexteBac } from "@/lib/bac";
import { AU_CABARET_VERT, A_LA_MUSIQUE, FEMME_NOIRE, VENUS_ANADYOMENE } from "./bac-francais";
import { DISCUSSION_ADULTERE, JOSSERAND_VABRE } from "./bac-pot-bouille";

/**
 * Cinq flashcards par texte de l'oral (évaluation du 2026-12-31 : rien n'entraînait les textes
 * eux-mêmes) : problématique, mouvements (repris du texte annoté, donc ceux du prof), deux
 * passages clés, une ouverture. Tout vient de l'analyse déjà publiée ; rien n'est ajouté.
 */
type Carte = { recto: string; verso: string; partie: string };

function cartes(t: TexteBac, partie: string, suite: [string, string][]): Carte[] {
  const nom = `« ${partie} »`;
  const problematique = t.problematique.split(" (Autre problématique")[0];
  return [
    { recto: `Quelle est la problématique de ${nom} ?`, verso: problematique, partie },
    {
      recto: `Quels sont les ${["", "", "deux", "trois", "quatre"][t.mouvements.length]} mouvements de ${nom} ?`,
      verso: t.mouvements.map((m, i) => `${i + 1}. ${m.titre}.`).join("\n"),
      partie,
    },
    ...suite.map(([recto, verso]) => ({ recto, verso, partie })),
  ];
}

export const CARTES_TEXTES_POESIE: Carte[] = [
  ...cartes(A_LA_MUSIQUE, "À la Musique", [
    ["Quel procédé dans « mesquines pelouses » (« À la Musique »), et quel effet ?", "Hypallage : l’adjectif porte sur les pelouses, mais ce sont les bourgeois qui sont mesquins. Le lieu ressemble à ceux qui l’occupent."],
    ["Que montre « gros bureaux bouffis » dans « À la Musique » ?", "La réification : les employés sont réduits à leur meuble de travail (métonymie). La satire vise une classe qui se confond avec ses objets."],
    ["Que change « Moi, je suis » dans « À la Musique » ?", "C’est la bascule du poème : après la caricature des bourgeois, le poète débraillé se place en marge. L’être s’oppose à l’avoir."],
  ]),
  ...cartes(VENUS_ANADYOMENE, "Vénus Anadyomène", [
    ["Quelles sont les deux lectures de « Vénus Anadyomène » ?", "Première lecture : une parodie misogyne de l’éloge de Vénus. Deuxième lecture : une critique sociale, qui dénonce le sort des prostituées et l’hypocrisie bourgeoise."],
    ["Quel procédé dans « Belle hideusement » (« Vénus Anadyomène »), et quel sens ?", "Oxymore. Première lecture : une ironie. Deuxième lecture : elle reste belle malgré sa laideur, ce qui suscite la pitié."],
    ["Que cache « Clara Venus » dans « Vénus Anadyomène » ?", "Une anagramme : en latin, où u s’écrit v, CLARA VENVS devient VLCERA ANVS. La rime Venus / anus est faite pour choquer le bourgeois."],
  ]),
  ...cartes(AU_CABARET_VERT, "Au Cabaret-Vert", [
    ["Quel est le double sens de « Verte », rejeté au vers 6 d’« Au Cabaret-Vert » ?", "La table verte rappelle le cabaret, et la « verdeur » du langage : dire les choses librement, de façon crue et grivoise. Le poète annonce son ton."],
    ["Que montre « tétons énormes » dans « Au Cabaret-Vert » ?", "La césure sépare le nom de l’adjectif et met « énormes » en valeur. Le mot familier mêle désir érotique et besoin de réconfort maternel."],
    ["Pourquoi le mot « jambon » est-il une audace dans « Au Cabaret-Vert » ?", "C’est un mot prosaïque dans un sonnet. Rimbaud prend Hugo au mot (« Je nommai le cochon par son nom ») et abolit la hiérarchie des niveaux de langue."],
  ]),
  ...cartes(FEMME_NOIRE, "Femme noire", [
    ["Pourquoi « Femme nue, femme noire » n’a-t-il pas de déterminant (Senghor) ?", "Senghor ne célèbre pas une femme en particulier, mais toutes les femmes noires."],
    ["Quel procédé dans « bouche qui fais lyrique ma bouche » (« Femme noire »), et quel sens ?", "Antanaclase : le même mot dans deux sens, la bouche sensuelle puis la voix du poète. La femme est sa muse."],
    ["Comment finit « Femme noire » de Senghor ?", "Le poète fixe « dans l’Éternel » une beauté qui passe : il immortalise la femme et fait l’éloge de la poésie. Les cendres nourrissent la vie : une vision cyclique, pas tragique."],
  ]),
];

export const CARTES_TEXTES_POT_BOUILLE: Carte[] = [
  ...cartes(JOSSERAND_VABRE, "M. Josserand et M. Vabre", [
    ["Que montre « son grand ouvrage » dans « M. Josserand et M. Vabre » ?", "Antiphrase : l’éloge dit le contraire de ce que pense le narrateur. Vabre recopie sur des fiches le catalogue du Salon de peinture."],
    ["Quel procédé dans « comment pouvait-il s’y reconnaître ? » (Vabre), et quel effet ?", "Discours indirect libre : le narrateur glisse les mots de Vabre dans son récit pour s’en moquer. Un problème insignifiant paraît grave."],
    ["Quelle est la chute de « M. Josserand et M. Vabre » ?", "« Je n’ai pas besoin de voir les tableaux » : dix ans de travail sur la peinture sans regarder un tableau. L’art est réduit à une « statistique »."],
  ]),
  ...cartes(DISCUSSION_ADULTERE, "La discussion sur l’adultère", [
    ["Pourquoi « encore un adultère » est-il une mise en abyme dans Pot-Bouille ?", "Dans un roman plein d’adultères, des bourgeois se plaignent des romans pleins d’adultères. Zola justifie ainsi le roman naturaliste."],
    ["Que montre « on s’arrangeait quand même » (Campardon, « La discussion sur l’adultère ») ?", "Discours indirect libre : Campardon justifie, au pronom « on », sa liaison avec Gasparine. La morale doit seulement être sauve en apparence."],
    ["Quel est l’effet de « Sa maîtresse. » à la fin de « La discussion sur l’adultère » ?", "Deux mots, la réplique la plus courte : ils obligent à relire tout le discours de Duveyrier sur la morale comme de l’hypocrisie, ou de l’aveuglement."],
  ]),
];
