// Après `next build` : écrit `out/sw.js` (le service worker de Luno) et `out/hors-ligne.json`.
// Le service worker garde une copie de tout le site (pages, scripts, polices, contenu publié) pour
// que Luno s'ouvre sans réseau ; les PDF et images des cours (`documents/`, plusieurs Mo) sont
// gardés quand on les ouvre, ou tous d'un coup avec « Télécharger pour le hors-ligne » (Mes données).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const OUT = "out";
const BASE = process.env.GITHUB_PAGES === "true" ? "/project-luno" : "";
const { version } = JSON.parse(readFileSync(join(OUT, "version.json"), "utf8"));

const fichiers = [];
const parcourir = (dossier) => {
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) parcourir(chemin);
    else fichiers.push(relative(OUT, chemin).split("\\").join("/"));
  }
};
parcourir(OUT);

const ignores = new Set(["sw.js", "version.json", ".nojekyll"]);
const coquille = [];
const documents = [];
const empreintes = {};
let tailleDocuments = 0;
for (const f of fichiers) {
  if (ignores.has(f) || f.endsWith(".map")) continue;
  if (f.startsWith("documents/")) {
    documents.push(`${BASE}/${f}`);
    // Encodé comme dans une adresse (`URL.pathname`), pour les noms avec accents ou espaces.
    empreintes[encodeURI(`${BASE}/${f}`)] = createHash("sha256").update(readFileSync(join(OUT, f))).digest("hex");
    tailleDocuments += statSync(join(OUT, f)).size;
    continue;
  }
  // Une page « travail/index.html » est demandée en « travail/ » (trailingSlash).
  coquille.push(`${BASE}/${f.replace(/(^|\/)index\.html$/, "$1")}`);
}

coquille.push(`${BASE}/hors-ligne.json`);
writeFileSync(join(OUT, "hors-ligne.json"), JSON.stringify({ version, documents, tailleDocuments }));
const modele = readFileSync("scripts/sw-modele.js", "utf8");
writeFileSync(
  join(OUT, "sw.js"),
  modele
    .replace("__VERSION__", JSON.stringify(version))
    .replace("__BASE__", JSON.stringify(BASE))
    .replace("__COQUILLE__", JSON.stringify(coquille))
    .replace("__DOCUMENTS__", JSON.stringify(empreintes)),
);
console.log(`Hors ligne : ${coquille.length} fichiers dans la copie, ${documents.length} documents (${(tailleDocuments / 1e6).toFixed(1)} Mo) à la demande.`);
