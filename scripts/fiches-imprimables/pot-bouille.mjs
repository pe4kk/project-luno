/**
 * Fiches imprimables de Pot-Bouille : `node scripts/fiches-imprimables/pot-bouille.mjs`.
 * Le texte de Zola vient de `contenu/bac-pot-bouille.ts` (une seule source) ; les remarques
 * courtes sont ici : [citation, procédé bref, effet et sens, en plus du cours ?].
 * Écrit un PDF par fiche et le PDF complet dans `public/documents/francais/`.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, "../..");
const tmp = mkdtempSync(path.join(tmpdir(), "fiches-"));
const source = readFileSync(path.join(racine, "contenu/bac-pot-bouille.ts"), "utf8");
writeFileSync(path.join(tmp, "d.mjs"), ts.transpileModule(source, { compilerOptions: { module: 99, target: 99 } }).outputText);
const { JOSSERAND_VABRE, DISCUSSION_ADULTERE } = await import(pathToFileURL(path.join(tmp, "d.mjs")).href);

// Espaces insécables de la ponctuation française, pour ne jamais commencer une ligne par « ? ».
const fr = (s) => s.replace(/« /g, "«\u00a0").replace(/ ([»?!:;])/g, "\u00a0$1").replace(/^— /, "—\u00a0");

const page = (corps, pied, classe = "") =>
  `<section class="a4 ${classe}"><div class="corps">${corps}</div><div class="pied"><span>${pied}</span><span>Luno</span></div></section>`;

function fiche(t, f) {
  let n = 0;
  const vus = f.remarques.map(() => false);
  const texte = t.mouvements
    .map((m, k) => {
      const ps = m.passages.flatMap((p) => p.lignes).map((l) => {
        const trouves = f.remarques
          .map((r, i) => ({ i, c: r[0], d: vus[i] ? -1 : l.indexOf(r[0]) }))
          .filter((x) => x.d >= 0)
          .sort((a, b) => a.d - b.d);
        let html = "", cur = 0;
        for (const x of trouves) {
          vus[x.i] = true;
          if (x.i !== n || x.d < cur) throw new Error(`Remarque mal placée : ${x.c}`);
          html += l.slice(cur, x.d) + `<mark>${x.c}</mark><span class="n">${++n}</span>`;
          cur = x.d + x.c.length;
        }
        return `<p>${fr(html + l.slice(cur))}</p>`;
      });
      return `<div class="mvt">${["I", "II", "III"][k]}. ${fr(f.mouvements[k])}</div>${ps.join("")}`;
    })
    .join("");
  if (vus.includes(false)) throw new Error(`Citation absente du texte : ${f.remarques[vus.indexOf(false)][0]}`);
  return page(
    `<div><div class="sur">Pot-Bouille · texte du bac</div><h1>${t.titre}</h1><div class="sous">${f.sous}</div>
    <div class="boite"><span class="t">À sortir pour</span>${f.sortir.join(" · ")}<hr>
    <div style="margin-bottom:5px"><span class="t">Problématique</span>${fr(t.problematique)}</div><hr>
    <div class="trois">${f.idees.map(([a, b]) => `<div><b>${a}</b> : ${fr(b)}</div>`).join("")}</div></div></div>
    <div class="texte" style="font-size:${f.corps}px">${texte}</div>
    <div class="rem">${f.remarques
      .map(([c, p, e, plus], i) => `<div class="r${plus ? " plus" : ""}"><span class="n">${i + 1}</span><span class="c">«\u00a0${fr(c)}\u00a0»</span> <span class="p">${fr(p)}</span><div class="e">→ ${fr(e)}</div></div>`)
      .join("")}</div>`,
    `Zola · Pot-Bouille, chapitre V${f.remarques.some((r) => r[3]) ? " · en pointillés : en plus de l’analyse du prof" : ""}`,
  );
}

const josserand = fiche(JOSSERAND_VABRE, {
  sous: "Zola · 1882 · chapitre V, la réception des Duveyrier · Josserand doit flatter le propriétaire",
  sortir: ["l’argent", "la bêtise bourgeoise", "le mariage arrangé", "la caricature", "l’ironie du narrateur", "l’art méprisé"],
  idees: [
    ["Vabre, la bêtise", "un riche qui se plaint et met la peinture en statistiques."],
    ["Josserand, la soumission", "à sa femme et à son propriétaire."],
    ["Un malentendu", "chacun suit son intérêt, seul le lecteur voit le vide."],
  ],
  mouvements: ["Un bourgeois obsédé par l’argent, un petit-bourgeois servile", "Deux hommes ridicules, un monde privé de poésie"],
  corps: 10.6,
  remarques: [
    ["désireux de satisfaire sa femme", "adjectif, sous-entendu sexuel", "il désire ce que désire sa femme : la servilité."],
    ["dormait", "imparfait de durée", "annonce la mort, et rend comique ce « travailleur »."],
    ["Petit et gros", "portrait caricatural, tout est péjoratif", "le corps dément le rang : un bourgeois repu, aux « yeux ronds » de la bêtise."],
    ["quatre ou cinq idées", "discours narrativisé, ironique", "un ancien notaire qui récite : une pensée mécanique."],
    ["le roman de son existence", "métaphore dérisoire", "toute une vie réduite à la construction d’un immeuble."],
    ["J’ai englouti là trois cent mille francs", "hyperbole tragique, discours direct", "le riche joue la victime devant un caissier pauvre, et prépare l’absence d’héritage."],
    ["avec une énergie désespérée", "ton tragique, décalé", "de grands mots pour un esprit vide : c’est grotesque."],
    ["son grand ouvrage", "antiphrase", "le narrateur se moque : dix ans à recopier un catalogue."],
    ["il y succombait", "métaphore de la mort", "il s’occupe pour ne pas penser à sa mort (Pascal), et elle revient."],
    ["comment pouvait-il s’y reconnaître ?", "discours indirect libre, question rhétorique", "un problème nul présenté comme grave : un frère de Bouvard et Pécuchet."],
    ["pour le flatter", "complément de but", "dévoile le calcul : on est aimable pour marier sa fille."],
    ["je n’ai pas besoin de voir les tableaux", "chute, retardée au maximum", "l’art devient « statistique » : l’esprit bourgeois compte et ne regarde pas."],
    ["il n’avait pas très bien compris", "litote ironique", "il n’a rien compris et se croit le plus bête des deux : servile jusqu’au bout."],
  ],
});

const adultere = fiche(DISCUSSION_ADULTERE, {
  sous: "Zola · 1882 · chapitre V, la réception des Duveyrier · des bourgeois jugent les romans d’adultère",
  sortir: ["l’hypocrisie", "l’adultère", "la religion", "la place des femmes", "à quoi sert le roman", "la mise en abyme"],
  idees: [
    ["Tous concernés", "victimes, coupables ou complices de ce qu’ils condamnent."],
    ["Les femmes accusées", "à la religion de les tenir."],
    ["Zola justifié", "il dénonce moins l’adultère que le mensonge sur l’adultère."],
  ],
  mouvements: ["L’hypocrisie des convives, passée en revue", "Duveyrier, le faux idéaliste", "La révélation de Trublot"],
  corps: 11.2,
  remarques: [
    ["Avez-vous lu ce nouveau roman ?", "question d’ouverture, réflexive", "un roman qui parle du roman : à quoi doit-il servir ?"],
    ["encore un adultère", "double sens, mise en abyme", "Léon y voit un cliché ; le lecteur tient justement un roman d’adultères, et Léon est l’amant de Mme Dambreville."],
    ["Tous approuvèrent", "phrase brève, sèche", "l’unanimité d’une « morale immorale »."],
    ["on s’arrangeait quand même", "discours indirect libre", "Campardon excuse sa liaison avec Gasparine : l’essentiel est de sauver les apparences."],
    ["sans s’expliquer davantage", "implicite", "Théophile pense à Valérie, sa femme infidèle ; tout le monde le sait, personne ne le dit."],
    ["lui, mettait la vertu dans la santé", "pronom en emphase, esquive", "le docteur sait et se tait ; le romancier, lui, dénonce."],
    ["très rare parmi les classes bien élevées", "superlatif, préjugé de classe", "plus on est riche, plus on serait vertueux : le roman prouve l’inverse."],
    ["a dans l’âme une fleur", "métaphore usée", "romantisme niais : l’idéal sert à ne pas voir le réel."],
    ["À titre de police", "aparté du docteur", "la religion ne sert qu’à tenir la société, et les femmes d’abord."],
    ["sévèrement", "adverbe, ironique après coup", "sévère avec les autres, indulgent avec lui-même."],
    ["la religion moralise le mariage", "fausse maxime, présent de vérité générale", "un « fait prouvé » que les adultères du roman démentent."],
    ["Au même instant", "montage des deux scènes", "la vérité tombe juste après la leçon de morale.", true],
    ["Sa maîtresse.", "deux mots, après un suspense", "oblige à relire tout le discours de Duveyrier : hypocrite, ou aveugle."],
    ["Pas possible !", "phrase sans verbe", "Octave perd ses illusions sur Paris, et le lecteur avec lui."],
  ],
});

const cit = (c, p) => `<div class="cit"><div class="c">«\u00a0${fr(c)}\u00a0»</div><div class="p">${fr(p)}</div></div>`;
const carte = (t, s, cs, e) =>
  `<div class="carte"><h3>${t}</h3><div class="p">${s}</div>${cs.map(([c, p]) => cit(c, p)).join("")}<div class="e">→ ${fr(e)}</div></div>`;

const oeuvre1 = page(
  `<div><div class="sur">Bac de français · l’œuvre et le parcours · page 1 sur 2</div><h1>Zola, Pot-Bouille</h1>
  <div class="sous">Parcours « Dévoiler les rouages de la société » · roman naturaliste, 1882 · dixième des Rougon-Macquart</div>
  <div class="boite">${fr("<b>L’essentiel.</b> Octave Mouret, 22 ans, arrive de Plassans dans un immeuble neuf de la rue de Choiseul. Derrière <b>la façade honnête</b>, il découvre l’argent, les mariages arrangés et les adultères. Zola fait <b>une satire féroce de la bourgeoisie</b> du Second Empire. Le titre : la « pot-bouille », c’est la cuisine ordinaire du ménage, donc l’envers du décor. L’idée à garder en tête : Zola dénonce <b>moins l’adultère que le mensonge</b> sur l’adultère.")}</div></div>
  <div><h2>L’immeuble : la société en coupe</h2>
  <table class="imm"><thead><tr><th></th><th>Sur la rue (le plus beau)</th><th>Sur la cour</th></tr></thead>
  <tr class="toit"><th>Toits</th><td colspan="2"><b>Les bonnes</b> : Adèle (Josserand), Lisa (Campardon), Julie et Clémence (Duveyrier), Rachel (Berthe)…</td></tr>
  <tr><th>4<sup>e</sup></th><td><b>Les Josserand</b> : la mère cherche des maris à Berthe et Hortense ; le père, caissier, recopie des bandes la nuit</td><td><b>Les Pichon</b> (Marie, maîtresse d’Octave) et <b>la chambre d’Octave</b></td></tr>
  <tr><th>3<sup>e</sup></th><td><b>Les Campardon</b> : Achille, Rose, puis Gasparine, sa maîtresse et la cousine de Rose</td><td><b>Mme Juzeur</b> et le « monsieur distingué »</td></tr>
  <tr><th>2<sup>e</sup></th><td><b>L’écrivain</b>, « des gens qu’on ne voit pas » : un double de Zola</td><td><b>Auguste Vabre et Berthe</b>, après leur mariage</td></tr>
  <tr><th>1<sup>er</sup></th><td><b>Les Duveyrier</b> (le magistrat et Clotilde, née Vabre) et le vieux <b>Vabre</b>, propriétaire</td><td><b>Théophile Vabre et Valérie</b></td></tr>
  <tr><th>Rez-de-ch.</th><td>La soierie d’Auguste</td><td>La loge de <b>M. Gourd</b>, gardien de la « moralité »</td></tr></table>
  <div class="txt" style="margin-top:5px">${fr("<b>Deux escaliers, deux vérités</b> : le grand, chauffé, en faux marbre (tapis rouge jusqu’au 3e) ; celui de service et la cour des cuisines, « comme la déverse d’un égout », où les bonnes crient les secrets des maîtres.")}</div></div>
  <div><h2>L’intrigue en neuf étapes</h2><div class="deux"><ul class="frise">
  <li class="f"><i>I</i> Octave arrive ; Campardon lui présente la maison.</li>
  <li><i>II</i> Mme Josserand, furieuse d’un mariage manqué, gifle Berthe.</li>
  <li><i>IV</i> Marie Pichon devient la maîtresse d’Octave.</li>
  <li class="f"><i>V</i> Réception des Duveyrier : <b>tes deux textes</b>. Berthe et Auguste, cachés par un rideau, sont compromis.</li>
  <li><i>VIII</i> Mariage de Berthe et d’Auguste, sur une dot mensongère.</li></ul>
  <ul class="frise"><li class="f"><i>XI</i> Mort de Vabre, ruiné à la Bourse ; Duveyrier rachète la maison.</li>
  <li><i>XII-XIV</i> Berthe et Octave amants, puis surpris par Auguste.</li>
  <li><i>XVI-XVII</i> M. Josserand s’effondre, puis meurt ; Duveyrier rate son suicide ; Auguste reprend Berthe.</li>
  <li class="f"><i>XVIII</i> Octave a épousé Mme Hédouin. Adèle accouche seule. Au salon, tout recommence comme avant.</li></ul></div></div>
  <div><h2>Trois rouages, dévoilés</h2><div class="trois" style="gap:12px">
  ${carte("L’argent", "le mariage est un marché", [["Il vaut mieux faire envie que pitié.", "Mme Josserand, II · vivre pour paraître"], ["J’ai englouti là trois cent mille francs", "Vabre, V · le riche qui se plaint"]], "Sous les sentiments, un calcul : dot, loyers, héritage.")}
  ${carte("La morale", "l’adultère et la religion", [["la religion moralise le mariage", "Duveyrier, V · il a une maîtresse"], ["Amuse-toi bien, et ne prends pas froid, à la sortie.", "Rose, IV · à son mari, qui sort avec Gasparine"]], "La faute est permise, à condition qu’on n’en parle pas.")}
  ${carte("Les classes", "maîtres et domestiques", [["il ne faut pas de femmes, et surtout pas de ces femmes qui travaillent !", "M. Gourd, XIII · l’ouvrière chassée"], ["C’est cochon et compagnie.", "Julie, XVIII · le mot de la fin"]], "On chasse les pauvres pour des fautes que les riches cachent.")}
  </div></div>`,
  "Zola · Pot-Bouille",
  "ample",
);

const colonnes = ["Argent et mariage", "Morale et adultère", "Religion", "Maîtres et domestiques", "Pouvoir du roman"];
const lignes = [
  ["I · la visite de l’immeuble", 0, 1, 0, 1, 1],
  ["II · la colère de Mme Josserand", 1, 0, 0, 0, 0],
  ["V · Josserand et Vabre (ton texte)", 1, 0, 0, 0, 1],
  ["V · la discussion (ton texte)", 0, 1, 1, 0, 1],
  ["VII-VIII · la fausse dot, la noce", 1, 1, 1, 0, 0],
  ["IX · Gasparine chez les Campardon, l’abbé bénit", 0, 1, 1, 0, 0],
  ["XI · la succession du vieux Vabre", 1, 0, 0, 0, 0],
  ["XIII · la cour des bonnes, l’ouvrière chassée", 0, 1, 0, 1, 1],
  ["XVII · la réconciliation, l’abbé en larmes", 1, 1, 1, 0, 0],
  ["XVII · le roman de l’écrivain du 2e", 0, 1, 0, 0, 1],
  ["XVIII · Adèle accouche, le salon reprend", 0, 1, 1, 1, 1],
];
const oeuvre2 = page(
  `<div><div class="sur">Bac de français · l’œuvre et le parcours · page 2 sur 2</div><h1 style="font-size:32px">Utiliser Pot-Bouille en dissertation</h1></div>
  <div><h2>Le parcours : « dévoiler les rouages de la société »</h2><div class="deux txt">
  <div>${fr("<b>Dévoiler</b> : ôter le voile, montrer ce qu’on cache exprès. Il faut donc quelqu’un qui cache (la bourgeoisie) et quelqu’un qui montre (le romancier).")}</div>
  <div>${fr("<b>Les rouages</b> : les pièces d’une machine, invisibles de l’extérieur. Zola ne montre pas que des fautes, il montre <b>le mécanisme</b> : argent, mariage, religion, domesticité.")}</div></div></div>
  <div><h2>Quel passage pour quel sujet</h2><table class="tab"><tr><th></th>${colonnes.map((c) => `<th>${c}</th>`).join("")}</tr>
  ${lignes.map(([t, ...v]) => `<tr><td>${fr(t)}</td>${v.map((x) => `<td>${x ? "<u></u>" : ""}</td>`).join("")}</tr>`).join("")}</table></div>
  <div><h2>Comment Zola dévoile</h2><div class="deux"><ul class="liste">
  <li>${fr("<b>L’immeuble en coupe</b> : façade et grand escalier d’un côté, cour des cuisines de l’autre.")}</li>
  <li>${fr("<b>Un regard neuf</b> : Octave arrive de province, le lecteur découvre avec lui.")}</li>
  <li>${fr("<b>Des révélateurs</b> : Trublot (« Sa maîtresse. »), les bonnes dans la cour.")}</li></ul><ul class="liste">
  <li>${fr("<b>L’ironie</b> : le discours indirect libre répète les idées des bourgeois pour s’en moquer.")}</li>
  <li>${fr("<b>La caricature</b> : le corps trahit la bêtise (Vabre, « Petit et gros »).")}</li>
  <li>${fr("<b>La mise en abyme</b> : des bourgeois jugent les romans ; un écrivain vit au 2e.")}</li></ul></div></div>
  <div><h2>D’autres citations</h2><div class="deux">
  ${cit("Eau et gaz à tous les étages.", "Campardon, I · la façade moderne et propre")}
  ${cit("Je le veux et je l’aurai.", "Hortense, II · le mari comme une proie")}
  ${cit("Moralisons le mariage, messieurs, moralisons le mariage.", "Duveyrier, V · pendant qu’on dévoile sa maîtresse")}
  ${cit("Ah ! ma chère, je vous souhaite plus de chance qu’à moi !", "Valérie à Berthe, VIII · le mariage raté, le soir des noces")}
  ${cit("Elles m’ont tué.", "M. Josserand, XVI · la victime honnête")}
  ${cit("Eh ! tuez-vous dehors !", "Clotilde à son mari, XVII · les apparences avant tout")}
  </div></div>
  <div class="cadre"><h3>Nuancer : dévoiler ne suffit pas (ta 3<sup>e</sup> partie)</h3><ul>
  <li>${fr("<b>Rien ne change</b> : à la fin, le salon des Duveyrier reprend, « aujourd’hui répétait hier » (XVIII). La machine est montrée, pas arrêtée.")}</li>
  <li>${fr("<b>Dire la vérité dérange</b> : l’écrivain du 2e est méprisé, son roman jugé « plein de cochonneries » (XVII).")}</li>
  <li>${fr("<b>La satire grossit</b> : Vabre est une caricature. Zola choisit et force le trait, ce n’est pas un simple constat.")}</li>
  <li>${fr("<b>Tous ne se valent pas</b> : M. Josserand est un brave homme, capable de culpabilité ; Mme Hédouin réussit par le travail.")}</li>
  <li>${fr("<b>Zola ne fait pas la leçon</b> : il décrit les faits, au lecteur d’en tirer une morale.")}</li></ul></div>`,
  "Zola · Pot-Bouille",
);

const police = (f, nom, style) =>
  `@font-face{font-family:"${nom}";font-weight:100 900;font-style:${style};src:url(data:font/woff2;base64,${readFileSync(path.join(racine, "node_modules/@fontsource-variable", f)).toString("base64")})}`;
const css =
  police("outfit/files/outfit-latin-wght-normal.woff2", "Outfit", "normal") +
  police("fraunces/files/fraunces-latin-wght-normal.woff2", "Fraunces", "normal") +
  police("fraunces/files/fraunces-latin-wght-italic.woff2", "Fraunces", "italic") +
  readFileSync(path.join(ici, "style.css"), "utf8");

const sorties = [
  ["fiches/zola-pot-bouille.pdf", [oeuvre1, oeuvre2]],
  ["fiches/josserand-et-vabre.pdf", [josserand]],
  ["fiches/discussion-sur-l-adultere.pdf", [adultere]],
  ["fiches-imprimables-pot-bouille.pdf", [oeuvre1, oeuvre2, josserand, adultere]],
];
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  // Playwright est installé globalement dans les sessions cloud, pas dans le dépôt.
  ({ chromium } = require(path.join(execFileSync("npm", ["root", "-g"]).toString().trim(), "playwright")));
}
const nav = await chromium.launch();
await Promise.all(
  sorties.map(async ([nom, pages]) => {
    const p = await nav.newPage();
    await p.setContent(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Pot-Bouille</title><style>${css}</style></head><body>${pages.join("")}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    const trop = await p.evaluate(() =>
      [...document.querySelectorAll(".corps")].map((c) => [...c.children].reduce((h, e) => h + e.getBoundingClientRect().height, 0) + 9 * (c.children.length - 1) - c.clientHeight),
    );
    console.log(nom, trop.map((x) => (x > 0 ? `DÉBORDE de ${Math.round(x)} px` : `reste ${Math.round(-x)} px`)).join(", "));
    await p.pdf({ path: path.join(racine, "public/documents/francais", nom), format: "A4", printBackground: true });
  }),
);
await nav.close();
