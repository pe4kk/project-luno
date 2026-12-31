import type { TexteBac } from "@/lib/bac";

/**
 * Les deux explications linéaires de « Pot-Bouille » (chapitre V, la réception des Duveyrier),
 * d'après les analyses écrites du prof (2 × 8 pages, reçues le 2026-12-31). Le texte de Zola
 * (domaine public) est recopié de ces documents. Signalé, pas recopié : le prof cite « La Faute
 * de l'abbé Mouret » pour l'Église complice de l'Empire ; c'est plutôt « La Conquête de Plassans ».
 */

const ZOLA =
  "Émile Zola (1840-1902), écrivain naturaliste, auteur des ==Rougon-Macquart==, « Histoire naturelle et sociale d’une famille sous le Second Empire » (vingt romans). Influencé par Balzac, le journalisme et les sciences (Claude Bernard, Darwin, le docteur Lucas), il montre des personnages déterminés par ==leur hérédité, leur milieu et leur tempérament==.";
const OEUVRE =
  "==Dans Pot-Bouille (1882), Zola fait une satire féroce de la bourgeoisie==, à travers les habitants d’un immeuble de standing, rue de Choiseul à Paris : l’hypocrisie commande tous leurs comportements.";

const CATEGORIES = {
  narration: "Paroles rapportées et ironie",
  description: "Portrait et satire",
  temps: "Rythme et effets d’attente",
  figure: "Figures et mots à double sens",
};

export const JOSSERAND_VABRE: TexteBac = {
  id: "zola-josserand-vabre",
  imprimable: "documents/francais/fiches/josserand-et-vabre.pdf",
  genre: "roman",
  titre: "M. Josserand et M. Vabre",
  auteur: "Émile Zola",
  date: "1882",
  forme: "Pot-Bouille, chapitre V : un dialogue de salon, chez les Duveyrier",
  categories: CATEGORIES,
  essentiel: [
    "Pendant la réception des Duveyrier, ==M. Josserand, envoyé par sa femme, doit flatter le propriétaire==, M. Vabre, pour marier Berthe à son fils Auguste.",
    "==Deux portraits satiriques== : Vabre, riche, obsédé par l’argent, incarne ==la bêtise== ; Josserand, petit-bourgeois servile, incarne ==la soumission à l’ordre social==.",
    "Vabre parle de lui comme un héros tragique (« énergie désespérée », « il y succombait », « c’est ce qui me tue ») pour ==une besogne absurde== : mettre en fiches le catalogue du Salon.",
    "La chute, retardée au maximum : ==« je n’ai pas besoin de voir les tableaux. Il s’agit d’un travail de statistique… »== L’art est réduit à des chiffres.",
    "Le comique naît du ==décalage== entre ce que Josserand admire et ce que le lecteur comprend, grâce à l’ironie du narrateur.",
    "Un ==malentendu complet== : chacun poursuit son intérêt, personne ne s’écoute.",
  ],
  lecture:
    "Lecture expressive : faire entendre la plainte exagérée de Vabre (« Toujours, toujours, monsieur ! »), la politesse gênée de Josserand, et marquer un temps avant la chute (« Mais non, je n’ai pas besoin de voir les tableaux »).",
  introduction: [
    ZOLA,
    OEUVRE,
    "Le passage est au chapitre V : lors d’une réception donnée au premier étage chez les Duveyrier, ==M. Josserand est chargé par sa femme Éléonore de courtiser le propriétaire, M. Vabre==, père de Clotilde, de Théophile et d’Auguste, pour favoriser le mariage de Berthe avec ce dernier.",
    "C’est l’occasion pour Zola de faire ==la caricature d’une bourgeoisie obsédée par l’argent et privée de toute ouverture d’esprit==.",
  ],
  problematique:
    "Comment Zola fait-il la satire de la bourgeoisie à travers le portrait de M. Vabre, incarnation de la bêtise, et celui de M. Josserand, incarnation de la soumission à l’ordre social bourgeois ?",
  mouvements: [
    {
      titre: "Du début à « le quinze… » : un bourgeois fortuné obsédé par l’argent, un petit-bourgeois servile",
      fiche: [
        "==Josserand, pris entre deux peurs== : obéir à sa femme (« désireux de satisfaire sa femme ») et ne pas déranger son propriétaire (« il n’osait le réveiller »). Ce dilemme comique montre sa servilité.",
        "==Vabre dort== : le verbe lance le thème de la mort, filé dans tout le texte, et prépare un effet comique, car ce dormeur va se dire infatigable travailleur.",
        "==Un portrait physique caricatural== (« Petit et gros », « face rougeaude », « bouche lippue », « yeux ronds ») : tout est péjoratif, à l’opposé de son rang et du respect de Josserand.",
        "==Un esprit mécanique== : « quatre ou cinq idées […] toujours dans le même ordre ». Le discours narrativisé résume ses paroles et laisse passer l’ironie du narrateur.",
        "==L’argent et la mauvaise foi== : au discours direct, il joue la victime (« J’ai englouti là trois cent mille francs ») alors qu’il touche ses loyers. Il cherche la pitié et prépare ses proches à l’absence d’héritage (chapitre XI : il a tout perdu à la Bourse).",
      ],
      passages: [
        {
          lignes: [
            "Dans le petit salon, M. Josserand, désireux de satisfaire sa femme, était resté devant M. Vabre, très embarrassé, car le vieillard dormait, et il n’osait le réveiller pour se montrer aimable.",
          ],
          annotations: [
            { extrait: "le petit salon", cat: "description", titre: "Un lieu discret", texte: "Un lieu de moindre exposition, pour deux personnages effacés du roman : le riche propriétaire et le modeste caissier du quatrième." },
            { extrait: "désireux de satisfaire sa femme", cle: true, cat: "figure", titre: "Le désir d’un autre", texte: "Josserand désire ce que désire sa femme : position servile. « Satisfaire » a sans doute un sous-entendu sexuel : au chapitre II, il fuit sa « nudité terrifiante ».", retenir: "il obéit à sa femme" },
            { extrait: "très embarrassé", cat: "description", titre: "Hyperbole comique", texte: "« Très » souligne un embarras ridicule : c’est un timide." },
            { extrait: "dormait", cle: true, cat: "figure", titre: "Le thème de la mort", texte: "L’imparfait de durée ouvre un thème filé dans tout le texte : la mort. Et l’image prépare le comique : ce dormeur se dira grand travailleur.", retenir: "sommeil, puis mort" },
            { extrait: "il n’osait le réveiller pour se montrer aimable", cat: "figure", titre: "Un dilemme comique", texte: "D’un côté les ordres de sa femme, de l’autre la crainte du propriétaire : des injonctions contradictoires, et une amabilité qui n’est qu’un rôle à jouer." },
          ],
        },
        {
          lignes: [
            "Mais, quand la musique cessa, M. Vabre ouvrit les paupières. Petit et gros, complètement chauve, avec deux touffes de cheveux blancs sur les oreilles, il avait une face rougeaude, à la bouche lippue, aux yeux ronds et à fleur de tête. M. Josserand s’étant informé poliment de sa santé, la conversation s’engagea.",
          ],
          annotations: [
            { extrait: "Petit et gros", cle: true, cat: "description", titre: "La caricature", texte: "Un portrait tout en termes péjoratifs : « petit » réduit son importance sociale, « gros » est l’attribut du bourgeois qui se repaît de sa fortune.", retenir: "le corps dément le rang" },
            { extrait: "face rougeaude", cat: "description", titre: "Un visage dégradé", texte: "La rougeur évoque l’alcool, plutôt associé au peuple ; la « bouche lippue » (grosse lèvre inférieure), l’appétit et la difformité." },
            { extrait: "yeux ronds", cat: "description", titre: "La bêtise", texte: "Un étonnement perpétuel, donc la bêtise." },
            { extrait: "poliment", cat: "narration", titre: "Deux regards", texte: "Josserand suit les rituels de la vie mondaine et ne voit rien de la caricature que le narrateur montre au lecteur : le comique vient de cet écart." },
          ],
        },
        {
          lignes: [
            "L’ancien notaire, dont les quatre ou cinq idées se déroulaient toujours dans le même ordre, lâcha d’abord une phrase sur Versailles, où il avait exercé pendant quarante ans ; ensuite, il parla de ses fils, regrettant encore que ni l’aîné ni le cadet ne se fût montré assez capable pour reprendre son étude, ce qui l’avait décidé à vendre et à venir habiter Paris ; enfin, arriva l’histoire de sa maison, dont la construction restait le roman de son existence.",
          ],
          annotations: [
            { extrait: "quatre ou cinq idées", cle: true, cat: "narration", titre: "Discours narrativisé ironique", texte: "Le narrateur résume les paroles. Un ancien notaire devrait savoir parler ; lui récite, « toujours dans le même ordre ».", retenir: "un esprit mécanique" },
            { extrait: "lâcha d’abord une phrase sur Versailles", cat: "narration", titre: "Une fausse désinvolture", texte: "Citer la ville royale et ses « quarante ans » d’exercice sert à s’anoblir et à marquer sa supériorité sur Josserand." },
            { extrait: "regrettant encore", cat: "description", titre: "Un égocentrique", texte: "Il dénigre ses fils : lucidité, ou plutôt égocentrisme, car il ne parle que de lui." },
            { extrait: "le roman de son existence", cle: true, cat: "figure", titre: "Une métaphore dérisoire", texte: "Un roman suppose mille péripéties ; le sien se réduit à la construction d’un immeuble. La grandeur du mot souligne la platitude de l’homme.", retenir: "une vie = un immeuble" },
          ],
        },
        {
          lignes: [
            "— J’ai englouti là trois cent mille francs, monsieur. Une spéculation superbe, disait mon architecte. Aujourd’hui, j’ai bien de la peine à retrouver mon argent ; d’autant plus que tous mes enfants sont venus se loger chez moi, avec l’idée de ne pas me payer, et que je ne toucherais jamais un terme, si je ne me présentais moi-même, le quinze…",
          ],
          annotations: [
            { extrait: "J’ai englouti là trois cent mille francs", cle: true, cat: "figure", titre: "Hyperbole tragique", texte: "Le passage au discours direct varie le récit et fait entendre sa plainte. « Englouti » : comme s’il avait tout perdu, alors qu’il possède cet immeuble cossu. Il parle d’argent à un caissier qui travaille la nuit pour ses filles : c’est indélicat.", retenir: "le riche qui se plaint" },
            { extrait: "Une spéculation superbe", cat: "narration", titre: "Paroles rapportées", texte: "Il cite son architecte pour passer pour un naïf trompé. Or il a acheté le terrain à bas prix après un incendie : il a profité du malheur des autres." },
            { extrait: "avec l’idée de ne pas me payer", cle: true, cat: "narration", titre: "La mauvaise foi", texte: "Il accuse ses enfants d’être des profiteurs, puis avoue qu’il touche ses loyers. Il décourage aussi les Josserand et prépare l’absence d’héritage (chapitre XI).", retenir: "il attire la pitié" },
          ],
        },
      ],
    },
    {
      titre: "De « Heureusement » à la fin : deux hommes ridicules dans un monde privé de poésie",
      fiche: [
        "==« Travail » répété, « toujours » martelé== : une emphase suspecte chez un rentier qui dormait au début. ==Le narrateur retarde l’explication== et crée l’attente.",
        "==Le « grand ouvrage » est une antiphrase== : depuis dix ans, il recopie sur des fiches le catalogue du Salon de peinture. Les virgules miment une besogne fastidieuse.",
        "==Un ton tragique pour une tâche nulle== (« lassitude et […] angoisse », « il y succombait », « ce qui me tue ») : c’est grotesque. Il occupe son temps pour ne pas penser à la mort (le divertissement, au sens de Pascal).",
        "==La chute== : « je n’ai pas besoin de voir les tableaux ». L’art devient « statistique » : esprit bourgeois, calculateur, fermé à la beauté.",
        "==Josserand encore plus ridicule== : il flatte, ne comprend pas, et croit que c’est lui le sot. Sa stratégie échoue.",
      ],
      passages: [
        {
          lignes: [
            "Heureusement, le travail me console.",
            "— Vous travaillez toujours beaucoup ? demanda M. Josserand.",
            "— Toujours, toujours, monsieur ! répondit le vieillard avec une énergie désespérée. Le travail, c’est ma vie.",
          ],
          annotations: [
            { extrait: "me console", cat: "figure", titre: "Encore la pitié", texte: "Fin surprenante de la tirade : ce retraité travaille ? Et « console » cherche toujours la compassion." },
            { extrait: "Toujours, toujours, monsieur !", cat: "temps", titre: "Répétition", texte: "L’adverbe répété rend le propos emphatique, pendant que le narrateur retarde l’explication." },
            { extrait: "avec une énergie désespérée", cle: true, cat: "figure", titre: "Un tragique grotesque", texte: "Placé juste après « le vieillard », le complément est comique : il sent que l’âge l’empêchera de finir. De grands mots pour un esprit vide.", retenir: "grands mots, esprit vide" },
            { extrait: "Le travail, c’est ma vie", cle: true, cat: "figure", titre: "Une équivalence suspecte", texte: "Troisième emploi de travail / travailler (polyptote) : travail = vie, chez un rentier à la retraite. Le lecteur se méfie.", retenir: "un rentier qui « travaille »" },
          ],
        },
        {
          lignes: [
            "Et il expliqua son grand ouvrage. Depuis dix ans, il dépouillait chaque année le catalogue officiel du Salon de peinture, portant sur des fiches, à chaque nom de peintre, les tableaux exposés. Il en parlait d’un air de lassitude et d’angoisse ; l’année lui suffisait à peine, c’était une besogne si ardue souvent, qu’il y succombait : ainsi, par exemple, lorsqu’une femme artiste se mariait et qu’elle exposait ensuite sous le nom de son mari, comment pouvait-il s’y reconnaître ?",
          ],
          annotations: [
            { extrait: "son grand ouvrage", cle: true, cat: "figure", titre: "Antiphrase", texte: "L’épithète élogieuse dit le contraire de ce que pense le narrateur : l’œuvre est dérisoire.", retenir: "grand = dérisoire" },
            { extrait: "il dépouillait chaque année", cat: "temps", titre: "Le rythme de l’ennui", texte: "« Dépouillait » : un travail minutieux, mais une simple recension. Les nombreuses virgules miment la besogne, et cela dure « depuis dix ans »." },
            { extrait: "d’un air de lassitude et d’angoisse", cat: "description", titre: "L’obsession", texte: "L’angoisse de la mort est rabaissée à la peur de ne pas finir ses fiches. Son travail est un divertissement (au sens de Pascal) qui n’empêche pas l’effroi." },
            { extrait: "il y succombait", cle: true, cat: "figure", titre: "Métaphore de la mort", texte: "Le thème de la mort revient, disproportionné : la tâche serait trop énorme pour lui, alors qu’elle est risible.", retenir: "mourir… de ses fiches" },
            { extrait: "comment pouvait-il s’y reconnaître ?", cle: true, cat: "narration", titre: "Discours indirect libre", texte: "Le narrateur glisse les mots de Vabre dans son récit pour s’en moquer. La question rhétorique présente comme grave un problème insignifiant. On pense à Bouvard et Pécuchet (Flaubert, 1881).", retenir: "DIL = ironie" },
          ],
        },
        {
          lignes: [
            "— Jamais mon travail ne sera complet, c’est ce qui me tue, murmura-t-il.",
            "— Vous vous intéressez aux arts ? reprit M. Josserand, pour le flatter.",
            "M. Vabre le regarda, plein de surprise.",
            "— Mais non, je n’ai pas besoin de voir les tableaux. Il s’agit d’un travail de statistique… Tenez ! il vaut mieux que je me couche, j’aurai la tête plus libre demain. Bonsoir, monsieur.",
          ],
          annotations: [
            { extrait: "c’est ce qui me tue", cat: "figure", titre: "Emphase", texte: "« Jamais » en tête de phrase et une métaphore disproportionnée pour une manie de classement vaine et absurde." },
            { extrait: "pour le flatter", cle: true, cat: "narration", titre: "L’insincérité servile", texte: "Le complément de but dévoile la mission de Josserand : il croit avoir affaire à un amateur de peinture et flatte par intérêt.", retenir: "flatter pour marier" },
            { extrait: "je n’ai pas besoin de voir les tableaux", cle: true, cat: "temps", titre: "La chute", texte: "Retardée au maximum, elle éclaire tout : dix ans de travail sur la peinture sans regarder un tableau. « Mais non » montre la condescendance du propriétaire.", retenir: "la peinture sans les tableaux" },
            { extrait: "un travail de statistique", cle: true, cat: "description", titre: "L’esprit bourgeois", texte: "Les œuvres, toutes singulières, sont réduites à des chiffres : un esprit calculateur, affairiste, fermé à l’art.", retenir: "l’art réduit à des chiffres" },
          ],
        },
        {
          lignes: [
            "Il s’appuya sur une canne, qu’il gardait même dans l’appartement, et se retira d’une marche pénible, les reins déjà gagnés par la paralysie. M. Josserand restait perplexe : il n’avait pas très bien compris, il craignait de ne pas avoir parlé des fiches avec assez d’enthousiasme.",
          ],
          annotations: [
            { extrait: "une canne", cat: "description", titre: "Comédie ou présage", texte: "Il la garde « même dans l’appartement » : pour apitoyer sa famille, ou parce que sa fin approche, comme l’annonce la « paralysie »." },
            { extrait: "il n’avait pas très bien compris", cle: true, cat: "narration", titre: "Litote ironique", texte: "Il n’a rien compris du tout, d’où « perplexe » : il se croit plus bête que Vabre, alors que le narrateur montre la bêtise de celui-ci.", retenir: "litote : rien compris" },
            { extrait: "avec assez d’enthousiasme", cle: true, cat: "narration", titre: "Trop peu servile ?", texte: "Il craint de ne pas avoir assez flatté. Il ne voit pas la médiocrité de Vabre, que le narrateur et le lecteur partagent dans son dos.", retenir: "servile jusqu’au bout" },
          ],
        },
      ],
    },
  ],
  conclusion: [
    "==Une satire féroce de la bêtise bourgeoise==, où aucun des deux n’est épargné. La conversation est un malentendu : l’un flatte pour marier sa fille, l’autre surjoue l’abandon pour attirer la pitié.",
    "==Vabre n’a ni âme ni générosité== ; Josserand reste ==un brave homme==, écrasé par sa femme et capable de culpabilité : il a un sens moral, et il est bien le seul.",
    "Ouverture 1 : la manie de classer rapproche Vabre de ==Bouvard et Pécuchet== (Flaubert, posthume, 1881), à qui Zola semble rendre hommage.",
    "Ouverture 2 : au chapitre XI, à sa mort, ses héritiers découvrent qu’il s’est ruiné à la Bourse. Josserand, lui, rappelle ==le père Goriot== de Balzac, qui se sacrifie pour des filles ingrates.",
  ],
};

export const DISCUSSION_ADULTERE: TexteBac = {
  id: "zola-discussion-adultere",
  imprimable: "documents/francais/fiches/discussion-sur-l-adultere.pdf",
  genre: "roman",
  titre: "La discussion sur l’adultère",
  auteur: "Émile Zola",
  date: "1882",
  forme: "Pot-Bouille, chapitre V : une conversation d’hommes, chez les Duveyrier",
  categories: CATEGORIES,
  essentiel: [
    "Au salon des Duveyrier, on condamne l’adultère dans les romans, alors que ==tous en sont victimes, coupables ou complices==.",
    "==Une mise en abyme== : un roman plein d’adultères montre des bourgeois qui se plaignent des romans pleins d’adultères. Zola justifie ainsi le roman naturaliste.",
    "==Chacun se défend sans le dire== : Léon, Campardon, Théophile, Juillerat ; et la faute retombe sur les femmes.",
    "==Duveyrier idéalise== (« dans l’âme une fleur ») et tranche : « la religion moralise le mariage ».",
    "==Trublot fait tout tomber en deux mots== : « Sa maîtresse. » Il faut relire tout le discours de Duveyrier comme de l’hypocrisie, ou de l’aveuglement.",
    "Zola dénonce ==moins l’adultère que le mensonge== que la bourgeoisie entretient sur lui.",
  ],
  lecture:
    "Lecture expressive : ton blasé de Léon, ton rêveur puis sévère de Duveyrier, voix basse pour les apartés (le docteur, Trublot), et un silence avant « Sa maîtresse ».",
  introduction: [
    ZOLA,
    OEUVRE,
    "Le passage est au chapitre V : pendant une réception au premier étage, chez les Duveyrier, ==la conversation glisse sur l’adultère dans les romans==. Tous le condamnent, alors que tous en sont soit victimes, soit coupables, soit complices.",
    "Zola montre ainsi ==l’étendue de l’hypocrisie bourgeoise== et affirme ==la nécessité du roman naturaliste==, pour amorcer une prise de conscience.",
  ],
  problematique:
    "Comment Zola crée-t-il une mise en abyme propre à justifier la pertinence de sa démarche de romancier naturaliste ?",
  mouvements: [
    {
      titre: "Du début à « la vertu dans la santé » : l’hypocrisie des convives, passée en revue",
      fiche: [
        "==Une question sur un « nouveau roman »== : le thème devient la littérature et sa fonction. La Revue des deux mondes, conservatrice sur les mœurs, attaquait Zola (Brunetière) : il règle ses comptes.",
        "==Léon à double sens== : « encore un adultère » juge un cliché littéraire ; mais il est l’amant de Mme Dambreville, et le lecteur tient justement un roman d’adultères. ==Mise en abyme.==",
        "==Campardon== parle de « femmes très honnêtes » et de « s’entendre » : au discours indirect libre, il justifie sa liaison avec Gasparine, la cousine de sa femme.",
        "==Théophile== accuse les femmes « sans s’expliquer davantage » : on sait que la sienne, Valérie, le trompe.",
        "==Le docteur Juillerat== sourit, comprend tout et esquive : « la vertu dans la santé ». Proche de Zola par son matérialisme, il se tait pour respecter les convenances.",
      ],
      passages: [
        {
          lignes: [
            "— Avez-vous lu ce nouveau roman ? demanda Léon, en train de feuilleter un exemplaire de la Revue des deux mondes, traînant sur une table. Il est bien écrit ; mais encore un adultère, ça finit vraiment par être fastidieux !",
          ],
          annotations: [
            { extrait: "Avez-vous lu ce nouveau roman ?", cle: true, cat: "narration", titre: "La littérature en question", texte: "La question d’ouverture donne au passage un tour réflexif : à quoi sert le roman contemporain ?", retenir: "un roman qui parle du roman" },
            { extrait: "la Revue des deux mondes", cat: "description", titre: "Un effet de réel, et un règlement de comptes", texte: "Une vraie revue, conservatrice sur les mœurs, dont le critique Brunetière éreintait Zola. « Traînant sur une table » : c’est la lecture courante des Duveyrier." },
            { extrait: "encore un adultère", cle: true, cat: "figure", titre: "Un double sens", texte: "Pour Léon, un cliché d’auteurs sans imagination, et immoral. Pour le lecteur, une mise en abyme : Pot-Bouille multiplie les adultères. Et Léon est lui-même l’amant de Mme Dambreville.", retenir: "mise en abyme" },
            { extrait: "ça finit vraiment par être fastidieux !", cat: "temps", titre: "La lassitude", texte: "« Finir par être » dit l’effet d’une longue répétition, l’exclamation condamne. Mais si l’adultère revient, c’est qu’il est une réalité que ces bourgeois refusent de voir." },
          ],
        },
        {
          lignes: [
            "Et la conversation tomba sur la morale. Il y avait des femmes très honnêtes, dit Campardon. Tous approuvèrent. D’ailleurs, selon l’architecte, on s’arrangeait quand même, dans un ménage, lorsqu’on savait s’entendre.",
          ],
          annotations: [
            { extrait: "Et la conversation tomba sur la morale", cat: "narration", titre: "Une transition malicieuse", texte: "« Et » souligne une pente banale vers le sujet préféré d’une bourgeoisie qui se croit gardienne de la morale." },
            { extrait: "des femmes très honnêtes", cat: "narration", titre: "La faute aux femmes", texte: "Campardon pense sans doute à Rose, sa femme, avec qui il n’a plus de rapports. Le pluriel généralise, et l’adultère ne semble dépendre que des femmes." },
            { extrait: "Tous approuvèrent", cle: true, cat: "temps", titre: "Une phrase sèche", texte: "La sobriété montre l’unanimité des convives et dénonce leur « morale immorale » : leurs idées contredisent leurs pratiques.", retenir: "l’unanimité hypocrite" },
            { extrait: "on s’arrangeait quand même", cle: true, cat: "narration", titre: "Discours indirect libre", texte: "Un faux bon sens, au pronom « on » : l’architecte justifie sa liaison avec Gasparine. L’important est que la morale soit sauve en apparence. Le narrateur semble approuver : c’est de l’ironie.", retenir: "s’arranger avec la morale" },
          ],
        },
        {
          lignes: [
            "Théophile Vabre fit remarquer que cela dépendait de la femme, sans s’expliquer davantage. On voulut avoir l’avis du docteur Juillerat, qui souriait ; mais il s’excusa : lui, mettait la vertu dans la santé.",
          ],
          annotations: [
            { extrait: "cela dépendait de la femme", cat: "narration", titre: "Le mari trompé accuse", texte: "Lui aussi rejette la faute sur les femmes, comme si les hommes ne trompaient pas, et sans se remettre en question." },
            { extrait: "sans s’expliquer davantage", cle: true, cat: "figure", titre: "L’implicite", texte: "Il pense à Valérie : au chapitre IV, Octave a appris que leur enfant serait d’un garçon boucher. Octave, le lecteur et presque tous les convives comprennent.", retenir: "tout le monde sait" },
            { extrait: "qui souriait", cat: "description", titre: "Le sourire du médecin", texte: "Il soigne Valérie et connaît l’état du couple : il saisit le sous-entendu, mais ne veut pas gêner Théophile." },
            { extrait: "lui, mettait la vertu dans la santé", cle: true, cat: "figure", titre: "Une esquive comique", texte: "Pronom en emphase. Position matérialiste, proche de Zola, mais réductrice : déformation professionnelle. Le romancier dénonce l’hypocrisie, le médecin fait semblant de l’ignorer.", retenir: "il sait, il se tait" },
          ],
        },
      ],
    },
    {
      titre: "De « Cependant, Duveyrier » à « moralise le mariage » : le faux idéaliste",
      fiche: [
        "==Duveyrier se distingue== : « songeur », il murmure, comme s’il était plus fin et plus respectueux que les autres.",
        "==Un préjugé de classe== : l’adultère serait « très rare parmi les classes bien élevées ». Plus on est haut dans la société, plus on serait vertueux.",
        "==Un romantisme niais== (« âme », « fleur », « grands sentiments », « idéal ») : Zola se moque de ces mots usés.",
        "==La religion, garde-fou== : avec l’abbé Mauduit, elle tient la femme, la famille et le gouvernement. Le docteur corrige tout bas : « À titre de police ».",
        "==Une maxime solennelle== : « la religion moralise le mariage », un « fait prouvé »… que tout le roman contredit.",
      ],
      passages: [
        {
          lignes: [
            "Cependant, Duveyrier restait songeur.",
            "— Mon Dieu ! murmura-t-il enfin, ces auteurs exagèrent, l’adultère est très rare parmi les classes bien élevées… Une femme, lorsqu’elle est d’une bonne famille, a dans l’âme une fleur…",
            "Il était pour les grands sentiments, il prononçait le mot d’idéal avec une émotion qui lui voilait le regard.",
          ],
          annotations: [
            { extrait: "restait songeur", cat: "description", titre: "Une pose", texte: "L’imparfait de durée et l’air rêveur : il prend de la hauteur, se donne une allure retenue et respectueuse des femmes." },
            { extrait: "ces auteurs exagèrent", cat: "narration", titre: "Le procès des romanciers", texte: "Il accuse la « mode » des romans d’adultère. C’est ce qu’on reproche à Zola, que la suite va justifier. (Remarque en plus de l’analyse du prof.)" },
            { extrait: "très rare parmi les classes bien élevées", cle: true, cat: "figure", titre: "Un préjugé de classe", texte: "Plus on s’élève dans la société, plus on serait vertueux : vieux cliché de la noblesse, repris par la bourgeoisie.", retenir: "riche = vertueux ?" },
            { extrait: "a dans l’âme une fleur", cle: true, cat: "figure", titre: "Une métaphore niaise", texte: "Un romantisme de pacotille, aux mots usés (âme, fleur, idéal). Les points de suspension prolongent la rêverie et cherchent la connivence.", retenir: "romantisme niais" },
            { extrait: "une émotion qui lui voilait le regard", cat: "figure", titre: "Une émotion ridicule", texte: "Émotion décalée, donc comique : le magistrat s’émeut d’un mot, « idéal »." },
          ],
        },
        {
          lignes: [
            "Et il donna raison à l’abbé Mauduit, quand ce dernier parla de la nécessité des croyances religieuses, chez l’épouse et chez la mère. La conversation fut ainsi ramenée vers la religion et la politique, au point où ces messieurs l’avaient laissée. Jamais l’Église ne disparaîtrait, parce qu’elle était la base de la famille, comme elle était le soutien naturel des gouvernements.",
            "— À titre de police, je ne dis pas, murmura le docteur.",
          ],
          annotations: [
            { extrait: "chez l’épouse et chez la mère", cat: "narration", titre: "Contrôler les femmes", texte: "La pureté de la femme n’est donc pas naturelle : la religion doit la contraindre. Les femmes sont associées au désordre." },
            { extrait: "Jamais l’Église ne disparaîtrait", cle: true, cat: "narration", titre: "Discours indirect libre", texte: "« Jamais » en tête, par emphase : l’idéologie bourgeoise lie religion, famille et pouvoir. Le narrateur la répète avec malice.", retenir: "religion, famille, pouvoir" },
            { extrait: "À titre de police", cle: true, cat: "narration", titre: "Un aparté lucide", texte: "Murmuré, non repris : pour le docteur athée, la religion ne sert qu’à tenir la société. Il est proche ici de Zola, positiviste.", retenir: "la religion = police" },
          ],
        },
        {
          lignes: [
            "Duveyrier n’aimait point, du reste, qu’on parlât politique chez lui, et il se contenta de déclarer sévèrement, en jetant un coup d’œil dans la salle à manger, où Berthe et Hortense bourraient Auguste de sandwichs :",
            "— Il y a, messieurs, un fait prouvé qui tranche tout : la religion moralise le mariage.",
          ],
          annotations: [
            { extrait: "sévèrement", cle: true, cat: "figure", titre: "Un adverbe à retardement", texte: "Il condamne le laisser-aller des deux sœurs. Après la révélation de Trublot, l’adverbe devient très ironique : sévère avec les autres seulement.", retenir: "sévère… pour les autres" },
            { extrait: "bourraient Auguste de sandwichs", cat: "description", titre: "La chasse au mari", texte: "Verbe familier et anglicisme : la scène, vulgaire, se joue en parallèle. Les sœurs soignent le futur mari de Berthe." },
            { extrait: "la religion moralise le mariage", cle: true, cat: "figure", titre: "Une fausse maxime", texte: "Apostrophe solennelle, présent de vérité générale, allitérations en « r » et « m ». Ce « fait prouvé » est contredit par tous les adultères du roman.", retenir: "maxime démentie" },
          ],
        },
      ],
    },
    {
      titre: "De « Au même instant » à la fin : la révélation de Trublot",
      fiche: [
        "==Trublot et Octave, spectateurs== sur leur canapé : Trublot dévoile au provincial (et au lecteur) l’envers de la société parisienne.",
        "==Un effet de surprise bien réglé== : d’abord « une dame où l’on s’amuse », puis un signe vers le magistrat, puis « Sa maîtresse. »",
        "==Des répliques très courtes== : la stupeur d’Octave (« Pas possible ! ») est aussi celle du lecteur. Il perd ses illusions sur Paris.",
        "==Une relecture complète== : Duveyrier est hypocrite, ou aveugle jusqu’à la bêtise. Les romanciers n’« exagèrent » donc pas : ==le roman de Zola est justifié==.",
      ],
      passages: [
        {
          lignes: [
            "Au même instant, Trublot, assis sur un canapé, près d’Octave, se penchait vers celui-ci.",
            "— À propos, demanda-t-il, voulez-vous que je vous fasse inviter chez une dame où l’on s’amuse ?",
            "Et, comme son compagnon désirait savoir quel genre de dame, il ajouta, en désignant d’un signe le conseiller à la cour :",
            "— Sa maîtresse.",
            "— Pas possible ! dit Octave stupéfait.",
          ],
          annotations: [
            { extrait: "Au même instant", cle: true, cat: "temps", titre: "La coïncidence ironique", texte: "La vérité arrive juste après la maxime de Duveyrier : le montage suffit à le démentir. (Remarque en plus de l’analyse du prof.)", retenir: "la vérité tombe aussitôt" },
            { extrait: "se penchait vers celui-ci", cat: "narration", titre: "Le guide et le naïf", texte: "Trublot ouvre les yeux d’Octave sur les mœurs parisiennes. Son nom évoque le trouble : un personnage pas net, sans valeurs." },
            { extrait: "une dame où l’on s’amuse", cat: "temps", titre: "Le suspense", texte: "D’abord une femme légère, un lieu de débauche ; ensuite seulement, le magistrat. Trublot met en scène son scoop." },
            { extrait: "le conseiller à la cour", cat: "description", titre: "La fonction, pas le nom", texte: "Désigné par son titre de magistrat, Duveyrier tombe de plus haut. (Remarque en plus de l’analyse du prof.)" },
            { extrait: "Sa maîtresse.", cle: true, cat: "temps", titre: "Deux mots", texte: "Réplique la plus courte, effet le plus fort : elle oblige à relire tout ce que Duveyrier vient de dire.", retenir: "deux mots renversent tout" },
            { extrait: "Pas possible !", cle: true, cat: "narration", titre: "La stupeur", texte: "Phrase sans verbe : l’ambitieux venu de Plassans perd ses illusions sur ce monde qu’il convoite, et le lecteur avec lui.", retenir: "fin des illusions" },
          ],
        },
      ],
    },
  ],
  conclusion: [
    "==La bourgeoisie est incapable de recul sur elle-même== : elle s’arrange avec la morale, rejette la faute sur les femmes ou s’aveugle. Et elle accuse la littérature d’inventer.",
    "==La mise en abyme donne raison à Zola== : une œuvre doit dévoiler sans relâche une vérité qui se dérobe. Il dénonce moins l’adultère que ==le mensonge== sur l’adultère. ==Le naturaliste décrit les faits, au lecteur d’en tirer une morale.==",
    "Ouverture 1 : ce que devient Duveyrier, sa déchéance et son suicide manqué (chapitre XVII).",
    "Ouverture 2 : la littérature idéaliste, éloignée du réel, que lit Marie Pichon.",
    "Ouverture 3 : ==l’écrivain du deuxième étage==, double de Zola : d’après M. Gourd, il a critiqué la bourgeoisie dans son nouveau roman.",
  ],
};
