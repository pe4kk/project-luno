import type { AnnotationBac, MouvementBac, PassageBac, TexteBac } from "./bac";

/**
 * Remet les remarques d'un texte protégé (`extraits`) dans le poème complet que l'élève a
 * collé : chaque `extrait` est cherché dans son texte, sans tenir compte des majuscules, des
 * accents ni de la forme des apostrophes. Rien n'est publié : tout se passe chez l'élève.
 */

/** Même longueur que `t` : les positions trouvées valent aussi dans le texte d'origine. */
const aplatir = (t: string) =>
  [...t]
    .map((c) => {
      if (/\s/.test(c)) return " ".repeat(c.length);
      if ("’‘ʼ`´".includes(c)) return "'";
      const b = c.normalize("NFD")[0].toLowerCase();
      return b.length === c.length ? b : c;
    })
    .join("");

type Place = { m: number; a: AnnotationBac; debut: number; fin: number };

/**
 * Le poème collé, un vers par ligne et une ligne vide entre les strophes, quelle que soit la
 * façon dont il a été copié : d'un bloc, avec des vers coupés, ou une ligne vide après chaque vers.
 */
export function mettreEnForme(texte: TexteBac, colle: string): string {
  let net = colle.normalize("NFC").replace(/[\u00ad\u200b-\u200d\ufeff]/g, "").replace(/\r\n?|\u2028|\u2029/g, "\n");
  const regle = texte.miseEnForme;
  if (regle) {
    // Un vers commence à ses premiers mots connus, avec leur majuscule.
    const plat = aplatir(net);
    const coupes = new Set<number>();
    for (const debut of regle.debuts) {
      const cible = aplatir(debut);
      for (let d = plat.indexOf(cible); d >= 0; d = plat.indexOf(cible, d + 1)) {
        const majuscule = net[d] !== net[d].toLowerCase();
        if (majuscule && (d === 0 || !/[\p{Lu}'’]/u.test(net[d - 1]))) coupes.add(d);
      }
    }
    net = [...coupes].sort((a, b) => b - a).reduce((s, d) => `${s.slice(0, d)}\n${s.slice(d)}`, net);
  }
  // Tous les vers reconnus : une ligne qui n'en ouvre aucun est la suite du précédent.
  const debuts = (regle?.debuts ?? []).map(aplatir);
  const tousTrouves = debuts.length > 0 && debuts.every((d) => aplatir(net).includes(d));
  const titres = [aplatir(texte.titre), aplatir(texte.auteur)];
  const lignes: string[] = [];
  for (const brute of net.split("\n")) {
    const l = brute.replace(/\s+/g, " ").trim().replace(/^\d{1,3}[.)]?\s+(?=\S)/, "");
    const p = aplatir(l);
    // Titre, signature, adresse de la page : copiés avec le poème, pas des vers.
    if (p === titres[0] || (p.includes(titres[1]) && p.length < 90) || /https?:|www\.|©/.test(p) || /^\d+$/.test(p)) continue;
    const derniere = lignes.length - 1;
    // Une ligne qui commence par une minuscule est la suite du vers précédent.
    if (regle && l && (/^\p{Ll}/u.test(l) || (tousTrouves && !debuts.some((d) => p.startsWith(d))))) {
      let k = derniere;
      while (k >= 0 && !lignes[k]) k--;
      if (k >= 0) {
        lignes.length = k + 1;
        lignes[k] += ` ${l}`;
        continue;
      }
    }
    if (regle) {
      if (!l) continue;
      if (regle.strophe.test(p) && lignes.length) lignes.push("");
      lignes.push(l);
    } else if (l || lignes[derniere]) lignes.push(l);
  }
  return lignes.join("\n").trim();
}

/** Le texte avec le poème complet annoté, ou `null` si le texte collé n'est pas ce poème. */
export function annoterPoeme(texte: TexteBac, colle: string): { texte: TexteBac; perdues: number } | null {
  const net = mettreEnForme(texte, colle);
  const plat = aplatir(net);

  const places: Place[] = [];
  const perdues: { m: number; a: AnnotationBac }[] = [];
  let curseur = 0;
  texte.mouvements.forEach((mvt, m) => {
    // Dans l'ordre du poème, pour qu'une reprise (« Femme nue… ») tombe à la bonne strophe.
    const ordre = mvt.passages.flatMap((p) => {
      const rang = (a: AnnotationBac) => {
        const l = p.lignes.findIndex((x) => x.includes(a.extrait));
        return l * 1000 + (p.lignes[l]?.indexOf(a.extrait) ?? 0);
      };
      return [...p.annotations].sort((a, b) => rang(a) - rang(b));
    });
    for (const a of ordre) {
      const cible = aplatir(a.extrait);
      const libre = (d: number) => !places.some((x) => d < x.fin && d + cible.length > x.debut);
      let d = plat.indexOf(cible, curseur);
      if (d < 0) d = plat.indexOf(cible);
      while (d >= 0 && !libre(d)) d = plat.indexOf(cible, d + 1);
      if (d < 0) {
        perdues.push({ m, a });
        continue;
      }
      places.push({ m, a, debut: d, fin: d + cible.length });
      curseur = Math.max(curseur, d + cible.length);
    }
  });
  if (places.length < (places.length + perdues.length) / 2) return null;

  // Un verset coupé en deux lignes au collage est recollé là où une remarque le traverse.
  const lettres = net.split("");
  for (const p of places) for (let i = p.debut; i < p.fin; i++) if (lettres[i] === "\n") lettres[i] = " ";
  const propre = lettres.join("");

  // Début de chaque mouvement : la strophe de sa première remarque.
  const debuts = texte.mouvements.map((_, m) => {
    if (m === 0) return 0;
    const siens = places.filter((p) => p.m === m);
    if (!siens.length) return -1;
    const premier = Math.min(...siens.map((p) => p.debut));
    const avant = Math.max(0, ...places.filter((p) => p.m < m).map((p) => p.fin));
    const strophe = propre.lastIndexOf("\n\n", premier);
    const ligne = propre.lastIndexOf("\n", premier);
    return strophe >= avant ? strophe + 2 : Math.max(ligne + 1, 0);
  });

  const mouvements: MouvementBac[] = texte.mouvements.map((mvt, m) => {
    const debut = debuts[m];
    const oubliees = perdues.filter((p) => p.m === m).map((p) => p.a);
    const passages: PassageBac[] = [];
    if (debut >= 0) {
      const fin = debuts.slice(m + 1).find((d) => d >= 0) ?? propre.length;
      let i = debut;
      for (const strophe of propre.slice(debut, fin).split("\n\n")) {
        const [d, f] = [i, i + strophe.length];
        i = f + 2;
        const lignes = strophe.split("\n").filter(Boolean);
        if (!lignes.length) continue;
        passages.push({
          lignes,
          annotations: places
            .filter((p) => p.debut >= d && p.fin <= f)
            .map((p) => ({ ...p.a, extrait: propre.slice(p.debut, p.fin) })),
        });
      }
    }
    // Passages introuvables (faute de frappe, autre édition) : gardés à la fin du mouvement.
    if (oubliees.length) passages.push({ lignes: oubliees.map((a) => `[…] ${a.extrait}`), annotations: oubliees });
    return { ...mvt, passages };
  });
  return { texte: { ...texte, mouvements }, perdues: perdues.length };
}
