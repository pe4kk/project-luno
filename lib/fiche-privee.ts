import type { PDFFont } from "pdf-lib";
import type { TexteBac } from "./bac";
import { lienFichier } from "./liens";
import { annoterPoeme } from "./poeme-prive";

/**
 * La fiche d'oral d'un texte protégé avec le poème complet dedans. Le gabarit publié a un cadre vide
 * à la place du texte ; le poème collé par l'élève y est écrit sur son appareil, avec les passages
 * surlignés et le numéro de leur argument. Rien n'est envoyé ni publié.
 * Gabarit : `scripts/fiches-imprimables/textes-du-bac.mjs`.
 */
type Gabarit = {
  /** En points, depuis le haut de la page. */
  cadre: { x: number; haut: number; l: number; bas: number };
  /** Par mouvement, puis par passage : les mots à surligner et le numéro de l'argument. */
  marques: { extrait: string; n: number }[][][];
};

/** Un mot à écrire : surligné ou non, avec le numéro qui suit le passage. */
type Mot = { t: string; l: number; marque: boolean; lie: boolean; n?: string };
type Ligne = { mots: Mot[]; retrait: number; avant: number; nom?: string };

const ROMAINS = ["I", "II", "III", "IV", "V", "VI"];
const INTERLIGNE = 1.5;
const MARGE = 20;
const RETRAIT = 12;

const charger = async (fichier: string) => {
  const r = await fetch(lienFichier(fichier));
  if (!r.ok) throw new Error(`Introuvable : ${fichier}`);
  return r;
};

/** Le PDF de la fiche, ou `null` si le texte collé n'est pas ce poème. */
export async function fichePrivee(texte: TexteBac, colle: string): Promise<Blob | null> {
  if (!texte.gabarit) return null;
  const [pdfLib, fontkit, modele, gabarit, regulier, gras] = await Promise.all([
    import("pdf-lib"),
    import("@pdf-lib/fontkit"),
    charger(`${texte.gabarit}.pdf`).then((r) => r.arrayBuffer()),
    charger(`${texte.gabarit}.json`).then((r) => r.json() as Promise<Gabarit>),
    charger("documents/francais/gabarits/fraunces-regulier.ttf").then((r) => r.arrayBuffer()),
    charger("documents/francais/gabarits/fraunces-gras.ttf").then((r) => r.arrayBuffer()),
  ]);

  // Les mêmes recherches que le texte annoté (œ = oe, mot différent), avec les mots de la fiche.
  const pose = annoterPoeme(
    {
      ...texte,
      mouvements: texte.mouvements.map((m, k) => ({
        ...m,
        passages: m.passages.map((p, j) => ({
          ...p,
          annotations: gabarit.marques[k][j].map((q) => ({ extrait: q.extrait, cat: "", titre: String(q.n), texte: "" })),
        })),
      })),
    },
    colle,
  );
  if (!pose) return null;

  const doc = await pdfLib.PDFDocument.load(modele);
  doc.registerFontkit(fontkit.default);
  const police = await doc.embedFont(regulier);
  const forte = await doc.embedFont(gras);
  const { cadre } = gabarit;
  const couleur = (hex: string) => pdfLib.rgb(...([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]));

  // La plus grande taille qui tient dans le cadre.
  let taille = 11.5;
  let lignes = composer(pose.texte, police, forte, taille, cadre.l - MARGE);
  while (hauteur(lignes, taille) > cadre.bas - cadre.haut && taille > 6) {
    taille -= 0.25;
    lignes = composer(pose.texte, police, forte, taille, cadre.l - MARGE);
  }

  const page = doc.getPage(0);
  const H = page.getHeight();
  let y = H - cadre.haut;
  for (const ligne of lignes) {
    y -= ligne.avant * taille;
    const base = y - taille * 1.05;
    if (ligne.nom) page.drawText(ligne.nom, { x: cadre.x, y: base, size: taille * 0.85, font: forte, color: couleur("#9c4630") });
    let x = cadre.x + MARGE + ligne.retrait;
    ligne.mots.forEach((m, i) => {
      const suivant = ligne.mots[i + 1];
      const espace = suivant && !suivant.lie ? police.widthOfTextAtSize(" ", taille) : 0;
      if (m.marque) {
        // Le fond couvre aussi l'espace entre deux mots d'un même passage.
        const large = m.l + (suivant?.marque && !m.n ? espace : 0);
        page.drawRectangle({ x: x - 0.8, y: base - taille * 0.26, width: large + 1.6, height: taille * 1.2, color: couleur("#f4dacd") });
      }
      page.drawText(m.t, { x, y: base, size: taille, font: m.marque ? forte : police, color: couleur("#2a2a2d") });
      x += m.l;
      if (m.n) {
        page.drawText(m.n, { x: x + 1.2, y: base + taille * 0.38, size: taille * 0.62, font: forte, color: couleur("#9c4630") });
        x += largeurNumero(m.n, forte, taille);
      }
      x += espace;
    });
    y -= taille * INTERLIGNE;
  }
  doc.setTitle(texte.titre);
  return new Blob([(await doc.save()) as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
}

const largeurNumero = (n: string, police: PDFFont, taille: number) => police.widthOfTextAtSize(n, taille * 0.62) + 1.8;
const hauteur = (lignes: Ligne[], taille: number) => lignes.reduce((h, l) => h + (l.avant + INTERLIGNE) * taille, 0);

/** Le poème en lignes : un verset trop long passe à la ligne, en retrait. */
function composer(texte: TexteBac, police: PDFFont, forte: PDFFont, taille: number, large: number): Ligne[] {
  const lignes: Ligne[] = [];
  const espace = police.widthOfTextAtSize(" ", taille);
  texte.mouvements.forEach((mvt, k) => {
    let nom: string | undefined = ROMAINS[k];
    mvt.passages.forEach((p) => {
      let debut = lignes.length > 0;
      const restantes = [...p.annotations];
      for (const verset of p.lignes) {
        const marques: { d: number; f: number; n: string }[] = [];
        let curseur = 0;
        while (restantes.length) {
          const d = verset.indexOf(restantes[0].extrait, curseur);
          if (d < 0) break;
          const a = restantes.shift()!;
          curseur = d + a.extrait.length;
          marques.push({ d, f: curseur, n: a.titre });
        }
        // Découpé aux espaces et aux bords des passages surlignés (sans espace : `lie`).
        const mots: Mot[] = [];
        for (const m of verset.matchAll(/\S+(?:[ \u00a0\u202f][?!:;»]+)*/g)) {
          const fin = m.index + m[0].length;
          const bords = [m.index, ...marques.flatMap((q) => [q.d, q.f]).filter((b) => b > m.index && b < fin), fin];
          bords.slice(0, -1).forEach((a, i) => {
            const b = bords[i + 1];
            const q = marques.find((z) => a >= z.d && b <= z.f);
            const t = verset.slice(a, b).replace(/\s/g, "\u00a0").replace(/'/g, "’");
            mots.push({ t, l: (q ? forte : police).widthOfTextAtSize(t, taille), marque: Boolean(q), lie: i > 0, n: q && b === q.f ? q.n : undefined });
          });
        }
        let ligne: Ligne = { mots: [], retrait: 0, avant: debut ? 0.7 : 0, nom };
        nom = undefined;
        debut = false;
        let x = 0;
        for (let i = 0; i < mots.length; ) {
          // Les morceaux liés vont ensemble à la ligne.
          let j = i + 1;
          while (j < mots.length && mots[j].lie) j++;
          const groupe = mots.slice(i, j);
          const l = groupe.reduce((s, m) => s + m.l + (m.n ? largeurNumero(m.n, forte, taille) : 0), 0);
          if (ligne.mots.length && ligne.retrait + x + espace + l > large) {
            lignes.push(ligne);
            ligne = { mots: [], retrait: RETRAIT, avant: 0 };
            x = 0;
          }
          x += (ligne.mots.length ? espace : 0) + l;
          ligne.mots.push(...groupe);
          i = j;
        }
        lignes.push(ligne);
      }
    });
  });
  return lignes;
}
