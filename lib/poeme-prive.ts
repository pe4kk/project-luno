import type { AnnotationBac, MouvementBac, PassageBac, TexteBac } from "./bac";

/**
 * Remet les remarques d'un texte protégé (`extraits`) dans le poème complet que l'élève a
 * collé : chaque `extrait` est cherché dans son texte, d'après ses lettres seules (ni majuscules,
 * ni accents, ni ponctuation, œ = oe), puis à quelques lettres près. Rien n'est publié : tout se passe chez l'élève.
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

/** Les lettres seules (« cœur » = « coeur », « Tam-tam » = « tamtam »), et la place de chacune dans `t`. */
function lettresDe(t: string) {
  let s = "";
  const place: number[] = [];
  aplatir(t).split("").forEach((c, i) => {
    const l = c === "œ" ? "oe" : c === "æ" ? "ae" : /[\p{L}\p{N}]/u.test(c) ? c : "";
    s += l;
    for (let k = 0; k < l.length; k++) place.push(i);
  });
  return { s, place };
}

/**
 * Le passage de `s` le plus proche de `cible` (une lettre changée, ajoutée ou oubliée = 1),
 * s'il s'en écarte d'un cinquième des lettres au plus : une autre édition, une faute de frappe.
 */
function plusProche(s: string, cible: string): { debut: number; fin: number } | null {
  if (cible.length < 8) return null;
  // cout[j], depart[j] : meilleur alignement de cible[0..i] finissant en s[j].
  let cout = new Array<number>(s.length + 1).fill(0);
  let depart = cout.map((_, j) => j);
  for (let i = 1; i <= cible.length; i++) {
    const c = [i];
    const d = [0];
    for (let j = 1; j <= s.length; j++) {
      const egal = cout[j - 1] + (s[j - 1] === cible[i - 1] ? 0 : 1);
      const min = Math.min(egal, cout[j] + 1, c[j - 1] + 1);
      c.push(min);
      d.push(min === egal ? depart[j - 1] : min === cout[j] + 1 ? depart[j] : d[j - 1]);
    }
    cout = c;
    depart = d;
  }
  const min = Math.min(...cout);
  const fin = cout.indexOf(min);
  return min <= cible.length / 5 && depart[fin] < fin ? { debut: depart[fin], fin } : null;
}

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
    const plat = lettresDe(net);
    const coupes = new Set<number>();
    for (const debut of regle.debuts) {
      const cible = lettresDe(debut).s;
      for (let k = plat.s.indexOf(cible); k >= 0; k = plat.s.indexOf(cible, k + 1)) {
        const d = plat.place[k];
        const majuscule = net[d] !== net[d].toLowerCase();
        if (majuscule && (d === 0 || !/[\p{Lu}'’]/u.test(net[d - 1]))) coupes.add(d);
      }
    }
    net = [...coupes].sort((a, b) => b - a).reduce((s, d) => `${s.slice(0, d)}\n${s.slice(d)}`, net);
  }
  // Tous les vers reconnus : une ligne qui n'en ouvre aucun est la suite du précédent.
  const debuts = (regle?.debuts ?? []).map((d) => lettresDe(d).s);
  const tout = lettresDe(net).s;
  const tousTrouves = debuts.length > 0 && debuts.every((d) => tout.includes(d));
  const titres = [aplatir(texte.titre), aplatir(texte.auteur)];
  const lignes: string[] = [];
  for (const brute of net.split("\n")) {
    const l = brute.replace(/\s+/g, " ").trim().replace(/^\d{1,3}[.)]?\s+(?=\S)/, "");
    const p = aplatir(l);
    // Titre, signature, adresse de la page : copiés avec le poème, pas des vers.
    if (p === titres[0] || (p.includes(titres[1]) && p.length < 90) || /https?:|www\.|©/.test(p) || /^\d+$/.test(p)) continue;
    const derniere = lignes.length - 1;
    // Une ligne qui commence par une minuscule est la suite du vers précédent.
    if (regle && l && (/^\p{Ll}/u.test(l) || (tousTrouves && !debuts.some((d) => lettresDe(l).s.startsWith(d))))) {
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

/** Un passage où le texte de l'élève n'a pas tout à fait les mots du prof. */
export type Ecart = { sien: string; prof: string };

/** Le texte avec le poème complet annoté, ou `null` si le texte collé n'est pas ce poème. */
export function annoterPoeme(
  texte: TexteBac,
  colle: string,
): { texte: TexteBac; perdues: number; ecarts: Ecart[] } | null {
  const net = mettreEnForme(texte, colle);
  const plat = lettresDe(net);

  const mot = (i: number) => i >= 0 && i < net.length && /[\p{L}\p{N}]/u.test(net[i]);
  // Un passage s'arrête à la fin d'un mot (« gronde sous » n'est pas « grondes »).
  const entier = (d: number, l: number) => {
    const [a, b] = [plat.place[d], plat.place[d + l - 1] + 1];
    const colles = (i: number) => mot(i - 1) && mot(i) && !/\p{Lu}/u.test(net[i]);
    return !colles(a) && !colles(b);
  };

  // Positions dans les lettres seules, le temps de la recherche.
  const trouvees: (Place & { rang: number })[] = [];
  const absentes: { m: number; a: AnnotationBac; rang: number }[] = [];
  let rangs = 0;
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
      const rang = rangs++;
      const cible = lettresDe(a.extrait).s;
      const libre = (d: number) => entier(d, cible.length) && !trouvees.some((x) => d < x.fin && d + cible.length > x.debut);
      let d = plat.s.indexOf(cible, curseur);
      while (d >= 0 && !libre(d)) d = plat.s.indexOf(cible, d + 1);
      if (d < 0) d = plat.s.indexOf(cible);
      while (d >= 0 && !libre(d)) d = plat.s.indexOf(cible, d + 1);
      if (d < 0) {
        absentes.push({ m, a, rang });
        continue;
      }
      trouvees.push({ m, a, rang, debut: d, fin: d + cible.length });
      curseur = Math.max(curseur, d + cible.length);
    }
  });

  // Les autres : le passage le plus proche, entre les remarques d'avant et d'après.
  const perdues: typeof absentes = [];
  const ecarts: Ecart[] = [];
  for (const x of absentes) {
    const min = Math.max(0, ...trouvees.filter((p) => p.rang < x.rang).map((p) => p.fin));
    const max = Math.min(plat.s.length, ...trouvees.filter((p) => p.rang > x.rang).map((p) => p.debut));
    const t = min < max ? plusProche(plat.s.slice(min, max), lettresDe(x.a.extrait).s) : null;
    if (!t) {
      perdues.push(x);
      continue;
    }
    // Des mots entiers, sans mordre sur les remarques voisines.
    let [debut, fin] = [min + t.debut, min + t.fin];
    while (debut > min && mot(plat.place[debut] - 1)) debut--;
    while (fin < max && mot(plat.place[fin - 1] + 1)) fin++;
    trouvees.push({ ...x, debut, fin });
    ecarts.push({
      sien: net.slice(plat.place[debut], plat.place[fin - 1] + 1).replace(/\s+/g, " "),
      prof: x.a.extrait,
    });
  }
  const places: Place[] = trouvees.map((p) => ({ ...p, debut: plat.place[p.debut], fin: plat.place[p.fin - 1] + 1 }));
  if (trouvees.length - ecarts.length < rangs / 2) return null;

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
            .sort((x, y) => x.debut - y.debut)
            .map((p) => ({ ...p.a, extrait: propre.slice(p.debut, p.fin) })),
        });
      }
    }
    // Passages introuvables (faute de frappe, autre édition) : gardés à la fin du mouvement.
    if (oubliees.length) passages.push({ lignes: oubliees.map((a) => `[…] ${a.extrait}`), annotations: oubliees });
    return { ...mvt, passages };
  });
  return { texte: { ...texte, mouvements }, perdues: perdues.length, ecarts };
}
