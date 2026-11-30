/**
 * Mots à ne plus cacher dans le texte à trous (palier « Compléter »), pour tout le monde, tirés des
 * signalements « Mots pas pertinents » du journal du quiz (demandé le 2026-11-30 : « récupère les
 * données, change-les, et demande-toi pourquoi ces mots ne sont pas les bons, pour en tirer des
 * règles »). Clé : recto en minuscules ; valeur : mots sans accents, en minuscules.
 *
 * Règles déjà tirées (appliquées par `trousPour()` dans lib/apprendre.ts) :
 * - jamais un mot entre parenthèses : c'est un détail ou un exemple, pas ce qu'on doit savoir
 *   (« serments du roi et de La Fayette à la Constitution ») ;
 * Hypothèses à confirmer avec d'autres signalements :
 * - un adjectif qui ne fait que qualifier (« unité nationale ») se devine mal et compte peu.
 */
export const TROUS_EXCLUS: Record<string, string[]> = {
  // Signalé le 2026-11-30 (capture) : « unité ___ » et « à la ___ ».
  "pourquoi organise-t-on la fête de la fédération (14 juillet 1790) ?": ["nationale", "constitution"],
};
