/**
 * Fiche de révision recto verso (2 pages A4) du DST « Le rayonnement solaire » :
 * `node scripts/fiches-imprimables/rayonnement-solaire.mjs [dossier d'aperçu]`.
 * Une rubrique par exercice annoncé par le prof. Les schémas viennent de
 * `contenu/es-rayonnement-solaire.ts` (une seule source).
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { svg } from "./schema-svg.mjs";

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, "../..");
const tmp = mkdtempSync(path.join(tmpdir(), "fiche-es-"));
writeFileSync(
  path.join(tmp, "d.mjs"),
  ts.transpileModule(readFileSync(path.join(racine, "contenu/es-rayonnement-solaire.ts"), "utf8"), { compilerOptions: { module: 99, target: 99 } }).outputText,
);
const { SCHEMA_FUSION, SCHEMA_LATITUDE, SCHEMA_INCIDENCE, SCHEMA_SAISONS } = await import(pathToFileURL(path.join(tmp, "d.mjs")).href);

/** Exposants et indices Unicode en vrais <sup>/<sub>, lettres grecques en italique, {{a // b}} en fraction. */
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺", SUB = "₀₁₂₃₄₅₆₇₈₉";
const m = (t) =>
  t
    .replace(/\{\{(.+?) \/\/ (.+?)\}\}/g, '<span class="fra"><span>$1</span><span>$2</span></span>')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (x) => `<sup>${[...x].map((c) => "0123456789−+"[SUP.indexOf(c)]).join("")}</sup>`)
    .replace(/[₀-₉]+/g, (x) => `<sub>${[...x].map((c) => SUB.indexOf(c)).join("")}</sub>`)
    .replace(/_(max|e)\b/g, "<sub>$1</sub>")
    .replace(/[λσθγν]/g, '<i class="g">$&</i>').replace(/Δ/g, '<span class="g">Δ</span>')
    .replace(/« /g, "«\u00a0")
    .replace(/ ([»?!:;])/g, "\u00a0$1")
    .replace(/(\d) (?=(%|°C|K\b|J\b|W\b|kg\b|ans\b|nm\b|m\b|t\b|s\b|000|millions|×))/g, "$1\u00a0")
    .replace(/'/g, "’")
    .replace(/·(?=[mKs])/g, "\u200a·\u200a")
    .replace(/ × /g, "\u00a0×\u00a0");

const ex = (n, titre, pts, corps, classe = "") =>
  `<section class="ex ${classe}"><header><span class="num">${n}</span><h2>${m(titre)}</h2><span class="pts">${pts}</span></header>${m(corps)}</section>`;
const calcul = (titre, lignes) => `<div class="calcul"><h3>${titre}</h3>${lignes.map(([e, t]) => `<div class="l"><span>${e}</span><div>${t}</div></div>`).join("")}</div>`;

const recto = `
<div class="tete"><div><div class="sur">Enseignement scientifique · DST n°2 · jeudi 7 janvier 2027</div><h1>Le rayonnement solaire</h1></div>
<div class="consigne"><b>45 min, calculatrice autorisée.</b><br>Numéroter chaque réponse : E1_Q1, E2_Q3…</div></div>
${ex("1", "Les mots du texte à trous", "3 points · 5 min", `
<div class="mots">
<dl><dt>Fusion nucléaire</dt><dd>des noyaux légers forment un noyau plus lourd, en libérant de l'énergie.</dd>
<dt>Nucléaire</dt><dd>adjectif : réaction qui modifie les noyaux (pas une réaction chimique).</dd>
<dt>Proton</dt><dd>le noyau d'hydrogène en contient un seul.</dd>
<dt>Neutron</dt><dd>absent du noyau d'hydrogène, présent dans celui d'hélium.</dd>
<dt>Hélium</dt><dd>noyau formé par la fusion : 2 protons et 2 neutrons.</dd>
<dt>Énergie</dt><dd>en joules (J). E = P × Δt.</dd></dl>
<dl><dt>Rayonnement électromagnétique</dt><dd>transfert d'énergie sous forme d'ondes, même dans le vide.</dd>
<dt>Lumière</dt><dd>la partie visible de ce rayonnement : de 400 à 800 nm.</dd>
<dt>Spectre</dt><dd>répartition de l'intensité selon la longueur d'onde.</dd>
<dt>Température</dt><dd>celle de la surface fixe le spectre d'une étoile.</dd>
<dt>Kelvin (K)</dt><dd>T (K) = θ (°C) + 273,15.</dd>
<dt>Loi de Wien</dt><dd>relie T à la longueur d'onde du maximum d'émission.</dd>
<dt>Stefan-Boltzmann</dt><dd>relie T à la puissance rayonnée par m².</dd></dl>
</div>`)}
${ex("2", "La machine Soleil", "7 points · 15 min", `
<div class="deux-ex"><div>
<div class="schema">${"@@FUSION@@"}</div>
<ul>
<li><b>Où ?</b> Au cœur du Soleil, à environ <b>15 millions de °C</b>. À la surface : 5 800 K seulement.</li>
<li><b>Quoi ?</b> L'hydrogène se transforme en hélium : c'est une réaction de <b>fusion nucléaire</b>.</li>
<li><b>Bilan :</b> 4 <span class="iso"><sup>1</sup><sub>1</sub></span>H → <span class="iso"><sup>4</sup><sub>2</sub></span>He + 2 <span class="iso"><sup>0</sup><sub>1</sub></span>e (deux positons).</li>
<li><b>Pourquoi de l'énergie ?</b> La masse après la fusion est plus petite qu'avant. <b>La masse perdue est convertie en énergie.</b></li>
</ul></div>
<div>
<div class="formule"><div class="f">E = m × c²</div><div>E : énergie libérée, en J<br>m : masse <b>perdue</b>, en kg<br>c = 3,00 × 10⁸ m·s⁻¹</div></div>
${calcul("Le calcul à savoir refaire : masse perdue en 1 s", [
  ["Énergie", "E = P × Δt, avec P en W et Δt en s"],
  ["A.N.", "E = 3,85 × 10²⁶ × 1 = <b>3,85 × 10²⁶ J</b>"],
  ["Masse", "E = m × c², donc m = {{E // c²}}"],
  ["A.N.", "m = {{3,85 × 10²⁶ // (3,00 × 10⁸)²}} = <b>4,28 × 10⁹ kg</b>"],
  ["Phrase", "Le Soleil perd environ 4 milliards de kg, soit 4 millions de tonnes, chaque seconde."],
])}
</div></div>
${calcul("Variante : les masses des noyaux sont données", [
  ["Données", "m(H) = 1,6726 × 10⁻²⁷ kg ; m(He) = 6,6447 × 10⁻²⁷ kg ; m(positon) = 0,0009 × 10⁻²⁷ kg"],
  ["Masse", "m(perdue) = m(avant) − m(après) = 4 × m(H) − [m(He) + 2 × m(positon)]"],
  ["A.N.", "m(perdue) = (6,6904 − 6,6465) × 10⁻²⁷ = <b>4,39 × 10⁻²⁹ kg</b>"],
  ["Énergie", "E = m × c² = 4,39 × 10⁻²⁹ × (3,00 × 10⁸)² = <b>3,95 × 10⁻¹² J</b> pour un seul noyau d'hélium formé."],
])}
<div class="piege"><b>Pièges.</b> Oublier le carré de c. Prendre la masse du Soleil pour m. Dire que le Soleil « brûle » : ce n'est pas une combustion.</div>`)}
${m(`<section class="ex copie"><header><h2>Sur la copie, à chaque calcul</h2><span class="pts">la rédaction est notée</span></header>
<ol><li><b>La loi</b>, avec son nom</li><li><b>La formule</b> et l'unité de chaque lettre</li><li><b>La grandeur cherchée</b>, isolée</li><li><b>L'A.N.</b>, écrite en entier</li><li><b>Le résultat</b> avec son unité</li><li><b>Une phrase</b> qui répond</li></ol>
<div class="verif"><b>Avant de rendre :</b><span>réponses numérotées</span><span>« justifie » traité</span><span>T en kelvins</span><span>c au carré</span><span>schéma légendé</span></div></section>`)}`;

const verso = `
${ex("3", "La loi de Stefan-Boltzmann", "4 points · 8 min", `
<div class="deux-ex"><div>
<p class="loi">La puissance rayonnée par unité de surface d'un corps noir est proportionnelle à la quatrième puissance de sa température absolue.</p>
<div class="formule"><div class="f">M = σ × T⁴</div><div>M en W·m⁻²<br>T en K<br>σ = 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴</div></div></div>
<div>${calcul("Pour la surface du Soleil, T = 5 800 K", [
  ["Loi", "M = σ × T⁴"],
  ["A.N.", "M = 5,67 × 10⁻⁸ × (5 800)⁴ = <b>6,42 × 10⁷ W·m⁻²</b>"],
  ["Phrase", "Chaque m² de la surface du Soleil rayonne 64,2 millions de watts."],
])}
<div class="piege"><b>Pièges.</b> T en °C au lieu de K. Et si T double, M est multipliée par 2⁴ = <b>16</b>, pas par 2.</div></div></div>`)}
${ex("4", "La répartition inégale de l'énergie solaire", "6 points · 12 min", `
<div class="deux-ex large"><div class="schema"><div class="leg">Le schéma à savoir refaire</div>${"@@LATITUDE@@"}</div>
<div><div class="reponse"><h3>La réponse rédigée</h3>Les rayons du Soleil arrivent parallèles sur une Terre ronde. Deux faisceaux de même largeur transportent la même énergie. À l'équateur, l'angle d'incidence est petit : l'énergie est <b>concentrée sur une petite surface</b>. Près des pôles, il est grand : la même énergie <b>s'étale sur une plus grande surface</b>. Chaque mètre carré en reçoit donc moins.</div>
<p class="inc"><b>Trois facteurs changent i :</b> la <b>latitude</b> (plus elle est élevée, plus i est grand : d'où les climats), la <b>saison</b> et l'<b>heure</b> (i est au plus petit vers midi).</p></div></div>
<div class="deux-ex large milieu"><div><h3>L'angle d'incidence i</h3><div class="schema">@@INCIDENCE@@</div>
<p>Entre le rayon et la <b>normale</b>, la perpendiculaire au sol.</p>
<table><tr><th>i</th><td>0°</td><td>30°</td><td>60°</td><td>80°</td></tr><tr><th>énergie interceptée</th><td>100 %</td><td>86,6 %</td><td>50,0 %</td><td>17,4 %</td></tr></table></div>
<div><h3>Les saisons</h3><div class="schema">@@SAISONS@@</div>
<p>L'axe de la Terre est <b>incliné et garde la même direction</b>. En juin, le nord penche vers le Soleil : i plus petit et jours plus longs, donc plus d'énergie reçue.</p></div></div>
<div class="piege"><b>Pièges.</b> Les saisons ne viennent pas de la distance au Soleil. Et les documents du cours se contredisent sur i : le mesurer depuis la normale, pas depuis le sol.</div>`)}
${ex("5", "Proxima Centauri", "bonus 2 points · 5 min", `
<div class="deux-ex"><div><div class="formule"><div class="f">λ_max = {{b // T}}</div><div><b>Loi de Wien</b><br>λ_max en m, T en K<br>b = 2,898 × 10⁻³ m·K</div></div>
<p>Plus une étoile est chaude, plus λ_max est petite : rouge = froide, bleue = chaude.</p>
<p class="inc"><b>4,24 années-lumière</b> est une distance : sa lumière met 4,24 ans à nous parvenir.</p></div>
${calcul("Avec T = 3 000 K", [
  ["Wien", "λ_max = {{2,898 × 10⁻³ // 3 000}} = <b>9,66 × 10⁻⁷ m</b> = 966 nm"],
  ["Phrase", "966 nm > 800 nm : maximum dans l'infrarouge. Elle paraît rouge, car plus froide que le Soleil."],
  ["Stefan", "M = 5,67 × 10⁻⁸ × (3 000)⁴ = <b>4,59 × 10⁶ W·m⁻²</b>"],
  ["Phrase", "Chaque m² rayonne 14 fois moins que sur le Soleil."],
])}</div>`)}`;

const css = `
@page { size: A4; margin: 0; } * { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Outfit; color: #2a2a2d; font-size: 12.4px; line-height: 1.4; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.a4 { width: 210mm; height: 297mm; padding: 10mm 13mm 7mm; background: #fffdfc; display: flex; flex-direction: column; overflow: hidden; break-after: page; }
.corps { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; }
.pied { border-top: 1px solid #e8dedb; margin-top: 8px; padding-top: 5px; display: flex; justify-content: space-between; font-size: 11px; color: #75696a; }
.g { font-family: "Liberation Serif"; font-size: 1.1em; }
sup, sub { font-size: .72em; line-height: 0; } b { font-weight: 600; }
.tete { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; }
.sur { font-size: 13px; color: #6f4a3a; } h1 { font: 600 36px/1.1 Fraunces; }
.consigne { font-size: 12.4px; text-align: right; color: #6f4a3a; }
header { display: flex; align-items: center; gap: 9px; border-bottom: 1.5px solid #b5573d; padding-bottom: 5px; margin-bottom: 8px; }
.num { width: 25px; height: 25px; border-radius: 50%; background: #b5573d; color: #fff; font: 600 15px/25px Outfit; text-align: center; flex: none; }
h2 { font: 600 19px/1.2 Fraunces; flex: 1; } .pts { font-weight: 600; color: #9c4630; font-size: 12.4px; white-space: nowrap; }
h3 { font: 600 13.6px/1.25 Fraunces; color: #9c4630; margin-bottom: 4px; }
.mots { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 5px 10px; align-content: start; } dt { font-weight: 600; max-width: 112px; } dd { }
.deux-ex { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; } .deux-ex.large { grid-template-columns: 1.02fr 1fr; }
ul { list-style: none; margin-top: 6px; } ul li { margin-top: 6px; }
.iso { display: inline-flex; flex-direction: column; vertical-align: middle; font-size: 1em; line-height: .8; margin: 0 1px; } .iso sup, .iso sub { line-height: .95; }
.formule { display: flex; align-items: center; gap: 16px; border: 1.6px solid #2a2a2d; border-radius: 12px; padding: 8px 14px; margin-bottom: 9px; }
.formule .f { font: 600 21px/1.2 Fraunces; white-space: nowrap; } .formule .f .g { font-weight: 700; }
.calcul { background: #f8f0ee; border-radius: 12px; padding: 9px 13px; }
.calcul .l { display: grid; grid-template-columns: 50px 1fr; align-items: baseline; margin-top: 4px; } .calcul .l > span { color: #6f4a3a; font-size: 11.6px; }
.fra { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; line-height: 1.3; margin: 0 2px; } .fra > span:first-child { border-bottom: 1px solid currentColor; padding: 0 3px; } .fra > span + span { padding: 0 3px; }
.piege { border-left: 3px solid #2a2a2d; padding: 1px 0 1px 10px; margin-top: 9px; } .variante { margin-top: 10px; }
.loi { font: italic 500 14px/1.35 Fraunces; margin-bottom: 9px; }
.reponse { background: #f8f0ee; border-radius: 12px; padding: 9px 13px; } .inc { margin-top: 8px; } .leg { font-weight: 600; margin-bottom: 3px; }
table { width: 100%; border-collapse: collapse; margin-top: 6px; } td, th { border: 1px solid #dcc4bb; padding: 3px 5px; text-align: center; } th { font-weight: 600; text-align: left; }
.ex > .calcul { margin-top: 11px; } .ex > .calcul .l { margin-top: 3px; } .calcul .l { grid-template-columns: 54px 1fr; }
.milieu { margin-top: 10px; } .milieu .schema { margin: 0 auto 4px; width: 90%; } .large:not(.milieu) .schema svg { width: 92% !important; }
.copie { background: #f8f0ee; border-radius: 12px; padding: 10px 14px 11px; }
ol { padding-left: 17px; display: grid; grid-template-columns: repeat(3, auto); gap: 3px 26px; } ol li { padding-left: 2px; }
.verif { margin-top: 9px; display: flex; gap: 14px; } .verif b { white-space: nowrap; } .verif span { padding-left: 11px; position: relative; white-space: nowrap; } .verif span::before { content: ""; position: absolute; left: 0; top: 6px; width: 5px; height: 5px; background: #b5573d; border-radius: 50%; }
`;
const police = (f, nom, style) =>
  `@font-face{font-family:"${nom}";font-weight:100 900;font-style:${style};src:url(data:font/woff2;base64,${readFileSync(path.join(racine, "node_modules/@fontsource-variable", f)).toString("base64")})}`;
const polices =
  police("outfit/files/outfit-latin-wght-normal.woff2", "Outfit", "normal") +
  police("fraunces/files/fraunces-latin-wght-normal.woff2", "Fraunces", "normal") +
  police("fraunces/files/fraunces-latin-wght-italic.woff2", "Fraunces", "italic");
const page = (c, n) => `<section class="a4"><div class="corps">${c}</div><div class="pied"><span>Le rayonnement solaire · d’après le cours de M. Afzali</span><span>Luno · ${n}</span></div></section>`;
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Le rayonnement solaire · fiche de révision</title><style>${polices}${css}</style></head><body>${page(recto, "recto")}${page(verso, "verso")}</body></html>`
  .replace("@@FUSION@@", svg(SCHEMA_FUSION, [-4, 24, 346, 112]))
  .replace("@@LATITUDE@@", svg(SCHEMA_LATITUDE, [14, 8, 308, 186]))
  .replace("@@INCIDENCE@@", svg(SCHEMA_INCIDENCE, [0, 18, 340, 162]))
  .replace("@@SAISONS@@", svg(SCHEMA_SAISONS, [14, 30, 312, 134]));

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  ({ chromium } = require(path.join(execFileSync("npm", ["root", "-g"]).toString().trim(), "playwright")));
}
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
const reste = await p.evaluate(() => [...document.querySelectorAll(".corps")].map((c) => Math.round(c.clientHeight - [...c.children].reduce((h, e) => h + e.getBoundingClientRect().height, 0))));
console.log("Place restante par page (px, négatif = déborde) :", reste.join(", "));
if (process.argv[2]) for (const [i, a] of (await p.$$(".a4")).entries()) await a.screenshot({ path: path.join(process.argv[2], `fiche-${i + 1}.png`) });
await p.pdf({ path: path.join(racine, "public/documents/enseignement-scientifique/fiche-rayonnement-solaire.pdf"), format: "A4", printBackground: true });
await nav.close();
