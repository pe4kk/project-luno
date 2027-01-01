/**
 * Fiches d'oral des textes du bac (10 minutes) : `node scripts/fiches-imprimables/textes-du-bac.mjs`.
 * L'explication est dans `oral.mjs`, le texte de l'auteur dans `contenu/bac-*.ts`. Le script retrouve
 * chaque citation dans le texte (surlignage, numéro de vers) et liste celles qui n'y sont pas : ce
 * doivent être des titres ou des citations d'autres œuvres. Il estime aussi la durée à l'oral.
 * Écrit un PDF par texte dans `public/documents/francais/fiches/`, et les six réunis dans le
 * fichier donné en argument (facultatif). Nouveau texte : l'ajouter à `ORAL`.
 * Texte protégé (`extraits`) : écrit aussi un gabarit dans `public/documents/francais/gabarits/`, la même
 * fiche avec un cadre vide à la place du texte ; Luno y met le poème collé par l'élève, sur son appareil.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { ORAL } from "./oral.mjs";

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, "../..");
const tmp = mkdtempSync(path.join(tmpdir(), "fiches-"));
for (const nom of ["bac-pot-bouille", "bac-francais"]) {
  const js = ts.transpileModule(readFileSync(path.join(racine, `contenu/${nom}.ts`), "utf8"), { compilerOptions: { module: 99, target: 99 } }).outputText;
  writeFileSync(path.join(tmp, `${nom}.mjs`), js.replace('"./bac-pot-bouille"', '"./bac-pot-bouille.mjs"'));
}
const lire = (nom) => import(pathToFileURL(path.join(tmp, nom)).href);
const textes = Object.values({ ...(await lire("bac-francais.mjs")), ...(await lire("bac-pot-bouille.mjs")) }).filter((t) => t?.mouvements);

const esc = (s) => s.replaceAll("'", "’");
// Espaces insécables de la ponctuation française, pour ne jamais commencer une ligne par « ? ».
const fr = (s) => esc(s).replace(/« /g, "«\u00a0").replace(/ ([»?!:;])/g, "\u00a0$1").replace(/^(\s*)— /, "$1—\u00a0").replace(/\b(v\.|l\.|M\.|Mme) /g, "$1\u00a0");
const riche = (s) => fr(s).replace(/==(.+?)==/g, "<b>$1</b>").replace(/__(.+?)__/g, '<span class="proc">$1</span>');
const mots = (s) => s.replace(/==|__|[«»]/g, "").split(/\s+/).filter((m) => /[\wÀ-ÿ]/.test(m)).length;
const ROMAINS = ["I", "II", "III", "IV"];
const MOTS_PAR_MINUTE = 120; // oral posé, citations comprises
const minutes = (n) => { const d = Math.max(1, Math.round((n / MOTS_PAR_MINUTE) * 2)); return d === 1 ? "30 s" : `${Math.floor(d / 2)} min${d % 2 ? " 30" : ""}`; };

function fiche(f) {
  const t = textes.find((x) => x.id === f.id);
  if (!t || t.mouvements.length !== f.mouvements.length || f.transitions.length !== f.mouvements.length - 1) throw new Error(`Plan à revoir : ${f.id}`);
  const poeme = t.genre !== "roman", numeroter = poeme && !t.extraits;
  // Toutes les lignes du texte, avec leur numéro de vers et les citations à surligner.
  let v = 0;
  const lignes = t.mouvements.flatMap((m, k) => m.passages.flatMap((p, j) => p.lignes.map((l, i) => {
    const suite = /^\s/.test(l);
    if (!p.chapeau && !suite) v++;
    return { l, k, p, debut: i === 0 && j + k > 0, suite, v: p.chapeau ? 0 : v, marques: [] };
  })));
  const inconnues = [];
  let n = 0;
  const developper = (texte, k, num, marquer) => riche(esc(texte).replace(/« (.+?) »/g, (tout, c) => {
    const trouves = c.split(/ \/ | \[…\] /).map((bout) => {
      const cand = lignes.filter((x) => x.l.includes(bout));
      const x = cand.find((y) => y.k === k) ?? cand[0];
      if (marquer && x?.k === k) {
        const d = x.l.indexOf(bout), fin = d + bout.length;
        if (!x.marques.some((q) => d < q.fin && fin > q.d)) x.marques.push({ d, fin, num });
      }
      return x;
    });
    if (!trouves[0]) { inconnues.push(c); return tout; }
    const vers = numeroter && trouves[0].v ? `<span class="vers">\u00a0v.\u00a0${trouves[0].v}</span>` : "";
    return `<span class="${marquer ? "cit" : "cit2"}">${tout}</span>${vers}`;
  }));

  const compte = f.mouvements.map((args, k) => mots(args.flat().join(" ") + " " + (f.transitions[k] ?? "")));
  const nIntro = mots(f.intro.flat().join(" ") + t.problematique + f.plan.flat().join(" ")), nFin = mots(f.conclusion.flat().join(" "));
  const fil = [];
  const corps = f.mouvements.map((args, k) => {
    const html = args.map(([titre, texte, plus, lien]) => {
      n++;
      fil.push({ k, n, titre });
      return `<div class="arg"><h3><span class="n">${n}</span>${fr(titre)}</h3><p>${developper(texte, k, n, true)}</p><p class="suite2">${developper(plus, k, n, false)}</p></div>${lien ? `<div class="lien">${fr(lien)}</div>` : ""}`;
    }).join("");
    return `<section><h2 class="mvt"><span>${ROMAINS[k]}. ${fr(f.plan[k][1].replace(/^(jusqu'à|de) « .+? : /, "").replace(/^« Et ce fut adorable » : /, "").replace(/^(les quatrains|les tercets) : /, "").replace(/^./, (c) => c.toUpperCase()))}</span><span class="t">${minutes(compte[k])}</span></h2>${html}${f.transitions[k] ? `<div class="transition"><b>Transition</b> ${fr(f.transitions[k])}</div>` : ""}</section>`;
  }).join("");

  const ligne = (x) => {
    let html = "", cur = 0;
    for (const q of x.marques.sort((a, b) => a.d - b.d)) {
      html += `${x.l.slice(cur, q.d)}<mark>${x.l.slice(q.d, q.fin)}</mark><sup>${q.num}</sup>`;
      cur = q.fin;
    }
    html = fr(html + x.l.slice(cur)).trim();
    const num = numeroter && x.v && !x.suite && (x.v === 1 || x.v % 5 === 0) ? x.v : "";
    return `<p class="${x.suite ? "suite" : ""} ${x.debut && poeme ? "debut" : ""} ${x.p.chapeau ? "chapeau" : ""} ${x.p.nonEtudie ? "non" : ""}">${numeroter ? `<i>${num}</i>` : ""}${html}</p>`;
  };
  const leTexte = t.mouvements.map((_, k) => `<div class="mv"><div class="nom">${ROMAINS[k]}</div>${lignes.filter((x) => x.k === k).map(ligne).join("")}</div>`).join("");
  const total = nIntro + compte.reduce((a, b) => a + b, 0) + nFin;
  const bloc = (l) => l.map(([a, b]) => `<p><b class="ou">${fr(a)}</b> ${riche(b)}</p>`).join("");

  const mode = '<div class="mode"><b>Mode d’emploi.</b> Sous chaque idée, le premier paragraphe est l’essentiel ; le second, en retrait, l’approfondit pour tenir dix minutes. Les phrases en italique ↳ relient les idées : elles se disent aussi à l’oral.</div>';
  const cadre = (vide) => vide ? `${mode}<h2 class="haut">Le texte <small>les numéros renvoient aux arguments</small></h2><div style="break-after:page"></div>` : `<h2 class="haut">Le texte${t.extraits ? " <small>mots commentés seulement : le poème entier est sur le polycopié</small>" : " <small>les numéros renvoient aux arguments</small>"}</h2>
  <div class="texte ${poeme ? "poeme" : "prose"} ${lignes.length > 30 ? "long" : poeme && lignes.length < 20 && !t.extraits ? "court" : ""} ${t.extraits ? "extraits" : ""}">${leTexte}</div>
  ${mode}`;
  const page = (vide) => `<header><div class="sur">${fr(f.sur)}</div><h1>${fr(t.titre)}</h1><div class="sous">${fr(f.sous)}</div></header>
  <div class="boite"><div><span class="t">Problématique</span>${fr(t.problematique.replace(/ \(Autre.*$/, ""))}</div></div>
  <h2 class="haut">Le fil de l'explication</h2>
  <div class="fil c${f.mouvements.length}">${f.plan.map(([ou, titre], k) => `<div><div class="fm"><b>${ROMAINS[k]}.</b> ${fr(titre.replace(/^./, (c) => c.toUpperCase()))} <span>${fr(ou)}</span></div><ol start="${fil.find((x) => x.k === k).n}">${fil.filter((x) => x.k === k).map((x) => `<li value="${x.n}">${fr(x.titre)}</li>`).join("")}</ol></div>`).join("")}</div>
  ${cadre(vide)}
  <section><h2 class="mvt"><span>Introduction</span><span class="t">${minutes(nIntro)}</span></h2><div class="arg plein">${bloc(f.intro)}<p><b class="ou">Puis</b> lire le texte, poser la problématique, annoncer le plan.</p></div>
  <div class="voix"><b>Lire à voix haute.</b> ${fr(t.lecture.replace(/^Lecture expressive : /, "").replace(/^./, (c) => c.toUpperCase()))}</div></section>
  ${corps}
  <section class="fin"><h2 class="mvt"><span>Conclusion</span><span class="t">${minutes(nFin)}</span></h2><div class="arg plein">${bloc(f.conclusion)}</div></section>`;
  // Ce que Luno doit surligner dans le poème collé : les mots cités et le numéro de leur argument, rien d'autre.
  const marques = t.mouvements.map((m, k) => m.passages.map((p) => lignes.filter((x) => x.k === k && x.p === p).flatMap((x) => x.marques.map((q) => ({ extrait: x.l.slice(q.d, q.fin), n: q.num })))));
  const html = page(false);
  return { html: html.replaceAll("'", "’"), gabarit: t.extraits ? { html: page(true).replaceAll("'", "’"), marques } : null, pied: fr(f.pied), titre: t.titre, sortie: path.join(racine, "public", t.imprimable), info: `${total} mots, ${(total / MOTS_PAR_MINUTE).toFixed(1)} min`, inconnues };
}

const police = (f, nom, style) =>
  `@font-face{font-family:"${nom}";font-weight:100 900;font-style:${style};src:url(data:font/woff2;base64,${readFileSync(path.join(racine, "node_modules/@fontsource-variable", f)).toString("base64")})}`;
const css =
  police("outfit/files/outfit-latin-wght-normal.woff2", "Outfit", "normal") +
  police("fraunces/files/fraunces-latin-wght-normal.woff2", "Fraunces", "normal") +
  police("fraunces/files/fraunces-latin-wght-italic.woff2", "Fraunces", "italic") +
  readFileSync(path.join(ici, "style.css"), "utf8") +
  readFileSync(path.join(ici, "style-long.css"), "utf8");

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  // Playwright est installé globalement dans les sessions cloud, pas dans le dépôt.
  ({ chromium } = require(path.join(execFileSync("npm", ["root", "-g"]).toString().trim(), "playwright")));
}
mkdirSync(path.join(racine, "public/documents/francais/gabarits"), { recursive: true });
const nav = await chromium.launch();
const faites = ORAL.map(fiche);
await Promise.all(
  [...faites, ...faites.filter((x) => x.gabarit).map((x) => ({ ...x, html: x.gabarit.html, sortie: path.join(racine, "public/documents/francais/gabarits", path.basename(x.sortie)) }))].map(async ({ html, pied, titre, sortie }) => {
    const p = await nav.newPage();
    await p.setContent(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title><style>${css}</style></head><body class="long">${html}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.pdf({
      path: sortie, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>",
      footerTemplate: `<div style="width:100%;margin:0 15mm;padding-top:5px;border-top:1px solid #e8dedb;display:flex;justify-content:space-between;font:9px Outfit,sans-serif;color:#948889"><span>${pied}</span><span>Luno · <span class="pageNumber"></span>/<span class="totalPages"></span></span></div>`,
    });
  }),
);
await nav.close();
for (const x of faites.filter((y) => y.gabarit)) {
  // Le cadre du poème, en points : de sous le titre « Le texte » au pied de la première page.
  const pdf = path.join(racine, "public/documents/francais/gabarits", path.basename(x.sortie));
  const bbox = execFileSync("pdftotext", ["-bbox", "-l", "1", pdf, "-"]).toString();
  const titre = bbox.match(/yMax="([\d.]+)">renvoient/);
  const [, l, h] = bbox.match(/<page width="([\d.]+)" height="([\d.]+)"/).map(Number);
  const cm = 72 / 2.54;
  writeFileSync(pdf.replace(/pdf$/, "json"), JSON.stringify({ cadre: { x: 1.6 * cm, haut: Number(titre[1]) + 10, l: l - 3.2 * cm, bas: h - 1.6 * cm }, marques: x.gabarit.marques }));
}
for (const { sortie, info, inconnues } of faites) console.log(path.basename(sortie), execFileSync("pdfinfo", [sortie]).toString().match(/Pages:\s+(\d+)/)[1], "pages,", info, "\n   pas dans le texte :", inconnues.join(" | "));
if (process.argv[2]) execFileSync("pdfunite", [...faites.map((x) => x.sortie), process.argv[2]]);
