/**
 * Fiche « Express » du chapitre H1 en résumé très bref (demandé le 2026-11-30 : « l'entièreté du
 * contenu, mais de manière beaucoup plus brève et concise »). Une ligne par point de la fiche, dans
 * le même ordre (`COURTS_H1[section][point]`), tirée seulement du texte du point : rien d'ajouté.
 * `null` = point laissé hors de l'Express (précisions de date, « pas au DST »).
 * Si la fiche change, mettre ce tableau à jour (sinon il est ignoré : `avecCourts()`).
 */
export const COURTS_H1: (string | null)[][] = [
  // 0 · La frise du chapitre
  [
    "==Ancien Régime → monarchie constitutionnelle (1789-1792) → Ire République (1792-1799 : Terreur 1793-1794, Directoire 1795-1799) → Consulat (1799-1804) → Empire (1804-1815).==",
    "1789 : États généraux (mai), Jeu de paume (20 juin), Bastille (14 juillet), Grande Peur, nuit du 4 août, DDHC (26 août), marche sur Versailles (5-6 octobre).",
  ],
  // 1 · Avant 1789
  [
    "Société d'ordres injuste : clergé (0,5 %, pas d'impôts) et noblesse (1,5 %) privilégiés ; tiers état (98 %) paie les impôts.",
    "Noblesse d'épée et noblesse de robe ; des privilèges même dans le tiers état.",
    "Crise financière (la monarchie dépense trop) et économique (hiver 1788, disette).",
    "Lumières : Montesquieu (1748) veut séparer les trois pouvoirs.",
    "Modèles : indépendance des États-Unis (1776), monarchie parlementaire anglaise.",
  ],
  // 2 · I.A L'année 1789
  [
    "Déc. 1788 : le tiers a autant de députés que les deux autres ordres réunis ; cahiers de doléances.",
    "==20 juin 1789 : serment du Jeu de paume== : le tiers, devenu Assemblée nationale, veut une constitution.",
    "14 juillet : prise de la Bastille ; Grande Peur dans les campagnes.",
    "==4 août : abolition des privilèges ; 26 août : DDHC== (libres et égaux, souveraineté de la nation).",
    "5-6 octobre : les Parisiennes ramènent le roi à Paris ; il approuve la DDHC.",
    null,
  ],
  // 3 · I.B La monarchie constitutionnelle
  [
    "Liberté d'expression : journaux et clubs.",
    "==Constitution de 1791 : monarchie constitutionnelle, suffrage censitaire== (citoyens riches d'au moins 25 ans).",
    "Assemblée indissoluble : impôt, lois, guerre et paix.",
    "Roi héréditaire : ministres, exécution des lois, veto suspensif de 4 ans.",
    "Fête de la Fédération (14 juillet 1790) : unité nationale, roi réconcilié avec la nation.",
    "Échec : Varennes (juin 1791), guerre (avril 1792), Tuileries (10 août 1792) ; République le 21 septembre 1792.",
  ],
  // 4 · II.A La République divisée
  [
    "==21 septembre 1792 : la Convention proclame la République== (an I).",
    "Après la mort du roi (21 janvier 1793) : Girondins (modérés), Montagnards (radicaux), Plaine (la plus nombreuse).",
    "1793 : République menacée par les coalisés à l'extérieur, la Vendée et les fédéralistes à l'intérieur.",
    "24 juin 1793 : Constitution de l'an I, « le bonheur commun ».",
    "Elle prévoit suffrage universel masculin et éducation gratuite et obligatoire.",
    "2 juin 1793 : chefs girondins arrêtés.",
    "Jamais appliquée, mais une référence pour les républicains.",
    "Déclaration de 1793 : le bonheur commun, pas la formule de 1789.",
  ],
  // 5 · II.A La Terreur
  [
    "Début débattu : 6 avril 1793 (Comité de salut public) ou 17 septembre 1793 (loi des suspects).",
    "==Gouvernement révolutionnaire== (octobre 1793) : la Convention (lois) et le Comité de salut public (exécutif).",
    "Comité : 12 députés, dominé par Danton puis Robespierre (juillet 1793).",
    "==Loi des suspects (17 septembre 1793)== et tribunal révolutionnaire contre les opposants.",
    "Levée en masse contre l'ennemi extérieur.",
    "Aussi des lois sociales : maximum général (septembre 1793), abolition de l'esclavage (4 février 1794).",
    "La Constitution de l'an I reste suspendue.",
    "Déchristianisation : calendrier républicain (automne 1793).",
    "Culte de l'Être suprême (mai 1794).",
    null,
  ],
  // 6 · II.A Contre-révolution et fin de la Terreur
  [
    "Guerre de Vendée (1793-1796) : bleus contre blancs, gagnée par les républicains.",
    "Plus de 180 000 morts côté royaliste, 120 000 côté républicain.",
    "Danton (Indulgents) exécuté en avril 1794.",
    "==9-10 thermidor an II (28 juillet 1794) : Robespierre exécuté, fin de la Terreur.==",
    "Sont aussi poursuivis Girondins (Olympe de Gouges) et modérés (Danton).",
    "Puis la Convention thermidorienne, jusqu'au Directoire (octobre 1795).",
  ],
  // 7 · II.B Le Directoire
  [
    "==Directoire (1795-1799)== : République conservatrice, Constitution de l'an III.",
    "But : empêcher les excès ; cinq directeurs, Conseil des Cinq-Cents (propose les lois), Conseil des Anciens (les vote).",
    "Suffrage censitaire restreint ; misère, royalistes et jacobins menacent.",
    "==18 brumaire an VIII (9 novembre 1799) : coup d'État de Bonaparte== (Saint-Cloud, le 19).",
  ],
  // 8 · III.A Un nouvel ordre politique
  [
    "==Constitution de l'an VIII (1799) : Bonaparte Premier consul==, consul à vie en 1802.",
    "Art. 42 : « la décision du Premier consul suffit ».",
    "==18 mai 1804 : sénatus-consulte, Napoléon empereur des Français.==",
    "2 décembre 1804 : sacré par le pape à Notre-Dame.",
    "Propagande : peinture, symboles romains, regalia, Légion d'honneur.",
  ],
  // 9 · III.B Le Code civil
  [
    "==21 mars 1804 : Code civil==, des lois unifiées pour toute la France.",
    "Novateur : égalité devant la loi, liberté des contrats, propriété protégée.",
    "Conservateur : femmes mineures, héritage favorable aux riches, chef de famille et employeur dominent.",
    "Préfets dans chaque département, premiers lycées.",
    null,
  ],
];

/** Ajoute à chaque point de la fiche sa version « Express » (si le tableau correspond bien). */
export function avecCourts<S extends { points: { t: string; n: number; court?: string }[] }>(sections: S[], courts: (string | null)[][]): S[] {
  const correspond = courts.length === sections.length && sections.every((s, i) => courts[i].length === s.points.length);
  if (!correspond) return sections;
  return sections.map((s, i) => ({ ...s, points: s.points.map((p, j) => (courts[i][j] ? { ...p, court: courts[i][j]! } : p)) }));
}
