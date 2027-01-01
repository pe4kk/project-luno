/* Service worker de Luno, écrit par scripts/hors-ligne.mjs à chaque build. */
const VERSION = "3ce88e283912";
const BASE = "/project-luno";
const COQUILLE = ["/project-luno/404/","/project-luno/404.html","/project-luno/__next.__PAGE__.txt","/project-luno/__next._full.txt","/project-luno/__next._tree.txt","/project-luno/_next/static/chunks/0-_ewcw3jqa-r.js","/project-luno/_next/static/chunks/01tben1-2mdoy.js","/project-luno/_next/static/chunks/091nco3-_mzvf.js","/project-luno/_next/static/chunks/0bqaz8-stf937.js","/project-luno/_next/static/chunks/0cz1d0mv5g_q7.js","/project-luno/_next/static/chunks/0e72dwrw-3kjz.js","/project-luno/_next/static/chunks/0fx9trj_gbn5h.css","/project-luno/_next/static/chunks/0ip7bdmtc33s7.js","/project-luno/_next/static/chunks/11t76votk73xl.js","/project-luno/_next/static/chunks/1atadfpoxogso.js","/project-luno/_next/static/chunks/1e2wvadcesrfn.js","/project-luno/_next/static/chunks/1gax5q2mp95en.js","/project-luno/_next/static/chunks/1ilw8v4tkzsdc.js","/project-luno/_next/static/chunks/1jw0upt-98o5m.js","/project-luno/_next/static/chunks/1n_o1flizbw_y.js","/project-luno/_next/static/chunks/1r0goavpamxo8.js","/project-luno/_next/static/chunks/1t2yif7fvhd3t.js","/project-luno/_next/static/chunks/1ua2kfq9s-me6.js","/project-luno/_next/static/chunks/1yci-74ul1pb2.js","/project-luno/_next/static/chunks/1yq4emz0kiqzv.js","/project-luno/_next/static/chunks/2fsrgkdfjnr9a.js","/project-luno/_next/static/chunks/2gfr9_vkdjjmf.js","/project-luno/_next/static/chunks/2gg8-b20783t2.js","/project-luno/_next/static/chunks/2u_gfnex5m-e6.js","/project-luno/_next/static/chunks/2xytjt-rn1ou1.js","/project-luno/_next/static/chunks/310vm2bl3xxpt.js","/project-luno/_next/static/chunks/356-fejl75xtf.js","/project-luno/_next/static/chunks/39_j1bdzreq0m.js","/project-luno/_next/static/chunks/3bcuus83n7pke.js","/project-luno/_next/static/chunks/3dutz8v5s_9a9.js","/project-luno/_next/static/chunks/3lhgquafmzqki.js","/project-luno/_next/static/chunks/3usr3z5e72vao.js","/project-luno/_next/static/chunks/turbopack-0it1lkslmrbcx.js","/project-luno/_next/static/media/apple-icon.02buccg-6v6o2.png","/project-luno/_next/static/media/caveat-cyrillic-ext-wght-normal.17bnayzfa1gnx.woff2","/project-luno/_next/static/media/caveat-cyrillic-wght-normal.44316a7vuik0_.woff2","/project-luno/_next/static/media/caveat-latin-ext-wght-normal.351jt728fik4s.woff2","/project-luno/_next/static/media/caveat-latin-wght-normal.2akhzcw1o7bxs.woff2","/project-luno/_next/static/media/fraunces-latin-ext-wght-italic.0398zdsnbtl6o.woff2","/project-luno/_next/static/media/fraunces-latin-ext-wght-normal.0t2awsxbm3c7a.woff2","/project-luno/_next/static/media/fraunces-latin-wght-italic.0by3gh2t3oa9b.woff2","/project-luno/_next/static/media/fraunces-latin-wght-normal.1v4l5w6-86t-v.woff2","/project-luno/_next/static/media/fraunces-vietnamese-wght-italic.00j_b5ffkonkh.woff2","/project-luno/_next/static/media/fraunces-vietnamese-wght-normal.0i7lhkw2ij3q1.woff2","/project-luno/_next/static/media/icon.3234p20vhe_qz.png","/project-luno/_next/static/media/outfit-latin-ext-wght-normal.3tnx94v3g9ied.woff2","/project-luno/_next/static/media/outfit-latin-wght-normal.3l9rzm26h_u0r.woff2","/project-luno/_next/static/nzUU1NQlZPpZxu5yK4nIF/_buildManifest.js","/project-luno/_next/static/nzUU1NQlZPpZxu5yK4nIF/_clientMiddlewareManifest.js","/project-luno/_next/static/nzUU1NQlZPpZxu5yK4nIF/_ssgManifest.js","/project-luno/_not-found/__next._full.txt","/project-luno/_not-found/__next._not-found.__PAGE__.txt","/project-luno/_not-found/__next._tree.txt","/project-luno/_not-found/","/project-luno/_not-found/index.txt","/project-luno/apple-icon.png","/project-luno/apprendre/__next._full.txt","/project-luno/apprendre/__next._tree.txt","/project-luno/apprendre/__next.apprendre.__PAGE__.txt","/project-luno/apprendre/","/project-luno/apprendre/index.txt","/project-luno/calendrier/__next._full.txt","/project-luno/calendrier/__next._tree.txt","/project-luno/calendrier/__next.calendrier.__PAGE__.txt","/project-luno/calendrier/","/project-luno/calendrier/index.txt","/project-luno/decouvertes/__next._full.txt","/project-luno/decouvertes/__next._tree.txt","/project-luno/decouvertes/__next.decouvertes.__PAGE__.txt","/project-luno/decouvertes/","/project-luno/decouvertes/index.txt","/project-luno/exercices/__next._full.txt","/project-luno/exercices/__next._tree.txt","/project-luno/exercices/__next.exercices.__PAGE__.txt","/project-luno/exercices/","/project-luno/exercices/index.txt","/project-luno/icon.png","/project-luno/icone-192.png","/project-luno/icone-512.png","/project-luno/","/project-luno/index.txt","/project-luno/manifest.webmanifest","/project-luno/palais/__next._full.txt","/project-luno/palais/__next._tree.txt","/project-luno/palais/__next.palais.__PAGE__.txt","/project-luno/palais/","/project-luno/palais/index.txt","/project-luno/pdf.worker.min.mjs","/project-luno/preparer/__next._full.txt","/project-luno/preparer/__next._tree.txt","/project-luno/preparer/__next.preparer.__PAGE__.txt","/project-luno/preparer/","/project-luno/preparer/index.txt","/project-luno/recherche/__next._full.txt","/project-luno/recherche/__next._tree.txt","/project-luno/recherche/__next.recherche.__PAGE__.txt","/project-luno/recherche/","/project-luno/recherche/index.txt","/project-luno/statistiques/__next._full.txt","/project-luno/statistiques/__next._tree.txt","/project-luno/statistiques/__next.statistiques.__PAGE__.txt","/project-luno/statistiques/","/project-luno/statistiques/index.txt","/project-luno/taches/__next._full.txt","/project-luno/taches/__next._tree.txt","/project-luno/taches/__next.taches.__PAGE__.txt","/project-luno/taches/","/project-luno/taches/index.txt","/project-luno/travail/__next._full.txt","/project-luno/travail/__next._tree.txt","/project-luno/travail/__next.travail.__PAGE__.txt","/project-luno/travail/","/project-luno/travail/index.txt","/project-luno/hors-ligne.json"];
// Empreinte (SHA-256) de chaque document de cette version : { "/…/documents/x.pdf": "ab12…" }.
const DOCUMENTS = {"/project-luno/documents/enseignement-scientifique/activite-1-machine-soleil.pdf":"9db4dc26f30f2d3c69895e2438db9ef15b167b05766fc1ec86c71557ea88715c","/project-luno/documents/enseignement-scientifique/activite-2-surface-du-soleil.pdf":"a894cfcc4723a5f5d21fa3cdf178297df9212e215bacf2e8f6507c00d34c3c5a","/project-luno/documents/enseignement-scientifique/activite-3-energie-inegalement-repartie.pdf":"b90a6db188d0e019040bfd3f2a7caa8fab4ba5317b2f806ce3af628a4ad7d50d","/project-luno/documents/enseignement-scientifique/activite-3-groupe-1-heure.pdf":"2dc659d5c70f0d302daaf8c4c87efe728132cbfd87998ba9ceed880b20b14fab","/project-luno/documents/enseignement-scientifique/activite-3-groupe-2-latitude.pdf":"2a24abcaf4c60a9fdd71015116cfe468c789b2131db9b8c394072986eeb5595d","/project-luno/documents/enseignement-scientifique/cours-rayonnement-solaire.pdf":"16776721e192b481f379f95576a51068fed1cdace225d3f7bd46b218289a3053","/project-luno/documents/enseignement-scientifique/fiche-rayonnement-solaire.pdf":"cdf7a4401efa17109dc97631f248c0344d00db5dd13d80fcf5e2405a2f3d4119","/project-luno/documents/enseignement-scientifique/livre-rayonnement-solaire.pdf":"849d04ea370d2a18b03eae9116bdc7ccdf9c7adf6f00dc8cc93f093747db192f","/project-luno/documents/francais/fiches/a-la-musique.pdf":"aba8ae7053b4e4229333a87c8b252b4957fccf545b46434530fb6674765c0764","/project-luno/documents/francais/fiches/au-cabaret-vert.pdf":"4356028233eabc17536a0f027e5897a1431bb725c25df6a88f09908e58e213b0","/project-luno/documents/francais/fiches/bal-des-pendus.pdf":"21f796b98ef0200509d7750276ed6a565175e40ee6630e47e0bf5835f095de9c","/project-luno/documents/francais/fiches/chatiment-de-tartufe.pdf":"894c7f461270ded888f1dce9eda24931314caa4a273a7b6cb7f2467c25bc9984","/project-luno/documents/francais/fiches/discussion-sur-l-adultere.pdf":"76af491ad6b727fc1958f7b63358546345440e415c5310c726a93171770ecb61","/project-luno/documents/francais/fiches/femme-noire.pdf":"f13708489d1c87cfc84375b45d868a5c2bf8279ad1e005a07c5ad61914a1e9db","/project-luno/documents/francais/fiches/josserand-et-vabre.pdf":"6b693b5ad58856c7296a15efd5b0be68fe322f5df8f0c2cd416d5e75030c61d4","/project-luno/documents/francais/fiches/les-effares.pdf":"3156fb6eaee15d7b3406dc668ab1bd3adac876c78fbe6b6335dc1436605a699f","/project-luno/documents/francais/fiches/ma-boheme.pdf":"6c2e0e8e46580be4ec7c2c6f5d67d3c0f21fbccc98a24889fe09452f553c4232","/project-luno/documents/francais/fiches/reparties-de-nina.pdf":"557d5b56417a8d759bd5a309df62e48c33d71c54f1cf8b9a1fd90cfd3aedee8c","/project-luno/documents/francais/fiches/rimbaud-cahiers-de-douai.pdf":"b6a879e2b8c05f28869cadfeddcf65014ca8cad86b3db6ebe25b738b3be0419d","/project-luno/documents/francais/fiches/sensation.pdf":"fb0d7b930628f8f194938f8c1fb777eecdd11e1d5dabbb2c095dc9de714e1b07","/project-luno/documents/francais/fiches/venus-anadyomene.pdf":"189d116b9451747789747e702a65f047349c88cd71b8fea6820600dd87824baa","/project-luno/documents/francais/fiches/zola-pot-bouille.pdf":"cc10461a11ab51aa2ae7fadc270487bcea3291c4856f909ca1506a7cba9a8b0b","/project-luno/documents/francais/fiches-imprimables-pot-bouille.pdf":"8c4124e85822a44c592783223468611b5ca7e2e907de80423e5e034aa2930cf7","/project-luno/documents/francais/fiches-imprimables-rimbaud.pdf":"a516cd138e960c92b72d2b8550d09701486ba02bb2be8184719394e2228feb97","/project-luno/documents/francais/gabarits/femme-noire.json":"8914a2ce8649884f6c58cabd1c1906730cfdc1ff29e72378b862de448fefe3bf","/project-luno/documents/francais/gabarits/femme-noire.pdf":"9279e516c863982cd8adbfab3c0c2c4a234e2d3397c237746abdb7eff3ed268d","/project-luno/documents/francais/gabarits/fraunces-gras.ttf":"46afb1e4bc381449e54dd26f7ff014fa923aa56b9e32d91d6598458222a676df","/project-luno/documents/francais/gabarits/fraunces-regulier.ttf":"56b675b566eb2d943892f694b9e93e8a2bfec5d5450b2c76795ce9fe0dff485d","/project-luno/documents/hggsp/methode-dissertation.pdf":"449a1d4cf54c3f481906ba64a37e09ab6cd35a574a86367d1a820be4c7823ee1","/project-luno/documents/hggsp/methode-etude-critique.pdf":"d35f399ae3b3cb22f4619d72f12c4056f859dad8e96660d1efb0a149e6c57663","/project-luno/documents/histoire-geo/methode-question-problematisee.pdf":"d710b6577400d62a726babc568e9c8c701e77f558af5b89d4646faf97a83acb5","/project-luno/documents/histoire-geo/revolution-societe-ordres.jpg":"4875b3dfa6d713c2212473ba3fdad2e019f86b435307debf8e0a60d525fbfb39","/project-luno/documents/histoire-geo/terreur-arrestation-robespierre.jpg":"040a496817073f2ac2f7306829c15eff1ed92d2f8b41e67f03617a2c8ec75ee9","/project-luno/documents/histoire-geo/terreur-carte-france-1793.jpg":"b4671aa1016863736a69f69a297fc0f7b7c948514211a262db033b7ffbc3f0dd","/project-luno/documents/histoire-geo/terreur-declaration-1793.jpg":"18353aef5d14e1a33c4471a54d79158f8fd509d5bf226402c773cc0bb339846d","/project-luno/documents/histoire-geo/terreur-etre-supreme.jpg":"c99282e6728379ca7ef51fa5c9e242f729d819be7a5363576c9710160eb78ca9","/project-luno/documents/histoire-geo/terreur-sceau-comite.jpg":"4edec93ed033e9be40dc87a26c4ab0f04fb610e0954f0cf6b9e87edc8db14160","/project-luno/documents/maths/exercices-derivation-tangentes.pdf":"0bd89ea914b2ac547d92e01d0fa628285c742a8c991c4f5925efd63ba3cc8c38","/project-luno/documents/maths/fiche-exercices-fonction-derivee.pdf":"3e5e4ec169f6fe87c97cac2ec88f51cc75aeb96883115c938df72c5e4e31ef15","/project-luno/documents/palais/lumiere.json":"6cfaaea0f1761214fb7f126a93d5a37f37230eeb2339f4c580347c2a341c62da","/project-luno/documents/palais/matieres/bois-bureau-couleur.jpg":"a82a210e48c1ac0fc291a830ef182fffe297eeb45ead7c69436290e27734a30d","/project-luno/documents/palais/matieres/bois-bureau-normale.jpg":"af598262931ae21d6e17257dc02e8dcec7d220f2c10550831802150444e2c266","/project-luno/documents/palais/matieres/bois-bureau-rugosite.jpg":"cb4b64b2ed86d005123ae783e4aea7e59eef19f0a23018404a0715f98f62795c","/project-luno/documents/palais/matieres/parquet-chene-couleur.jpg":"7954061f7abd69de1a33b72b8f34b22a4056605ef201d3806b3bb43e34a8d139","/project-luno/documents/palais/matieres/parquet-chene-normale.jpg":"d4bd098be108afa3018b8ba8e37d1e0204da7ee19af59db90ec178192e4ad6ec","/project-luno/documents/palais/matieres/parquet-chene-rugosite.jpg":"3eecb41db70f1dcc79d4bfcc0372d8b8660ac20569cae2276c1faccb98660180","/project-luno/documents/palais/matieres/velours-normale.jpg":"b444caf1570e904cb83c63589e0723deeea06496cfa4984e3609c7125d149964","/project-luno/documents/palais/matieres/velours-rugosite.jpg":"bea03d1c0287292a0f6aabffe254d7b7a367634452612592f4a408895352ec1e","/project-luno/documents/palais/modeles/casque.glb":"bf0f8b835e9a9dd40d8c9f7e160d58db28c0e34c6d8b6a556dec11c853f7c46a","/project-luno/documents/palais/modeles/chaise.glb":"f381fd9b46d6c1d65e7b66e78b73e61df89a0a2f8e418b4c59793dfb4c1bff6a","/project-luno/documents/palais/modeles/couette.glb":"79a5dfd6a6243dae2feef1f9291ceb467c3e20d53dd0fae02960753d133c366a","/project-luno/documents/palais/modeles/elastiques.glb":"772b43bc1a561d2fba3b8dae32bb8ac96b68aa7ccd8a5107b7e9938db44e62d0","/project-luno/documents/palais/modeles/haltere.glb":"bbe49578cf9ca4e8a3c951fa0362847ea9b4b78f1679272dd7d1d78aecc9e694","/project-luno/documents/palais/modeles/manette.glb":"780418ffaa2af682950f8474059db615d3320c46d0493719c3bdc15304611f13","/project-luno/documents/palais/modeles/oreiller.glb":"f3bc517086f1943bd5c9fcccc3714ebbd5e76bb395d118b9b71e6507140c5425","/project-luno/documents/palais/modeles/pull.glb":"ba0bc9948593266ebb27e5853413d81096212cb9fcb3175e3381bce6307e32ca","/project-luno/documents/palais/modeles/sac-elastiques.glb":"9e2557944498af790ead7dc3357181859f544cf51636e910fa4a78cb873bf916","/project-luno/documents/palais/modeles/sac.glb":"f12043949358296f515099cf0e2276762de5b11e706304d4ac14e5a75127551b","/project-luno/documents/palais/modeles/souris.glb":"557d0c5fe499762d63b451ddc3c0fdf7abb8010d1aaff6d16222f79d7479d0a6","/project-luno/documents/palais/modeles/suspension.glb":"e04f23cd73341755f778ac904a601e5db46cc1a2c7504ad389e7f8b03f3aa13e","/project-luno/documents/palais/modeles/trousse.glb":"16dfd32ec8fdab2ffbcfbe92161f41acc04a84c801134489a9ba13b8cac862b7","/project-luno/documents/palais/murs.png":"a3b9ab5da6411f0d49692aaaf93a638f65ebb6bcc5e9795f12ee4748ccf7387a","/project-luno/documents/palais/sondes.bin":"3c3ad64a4f65bbf874dcb9458fa3589863062c182b10e3966df19f30b529867a","/project-luno/documents/physique-chimie/chap11-mouvement-d-un-systeme.pdf":"cfbe4dad20f917e3cc07a72c9cf62fbfad7343dabd6c95ee1e1a2e3e9f90d1a5","/project-luno/documents/physique-chimie/chap9-decrire-un-mouvement.pdf":"484808f320c664899991d84fb876a57882f90fdaca01bdc4814ce027d1658a07","/project-luno/documents/physique-chimie/correction-exercices-chap11.pdf":"5eca9d28e0195025876aa3a47c68eb5ba7653bf2fa66a1b8afef46c4139f3b81","/project-luno/documents/physique-chimie/exercices-chap11.pdf":"4834713487df855e396d2c15ce2254f8c1ca3983858ef20cfe7af74e9cb7b332","/project-luno/documents/physique-chimie/fiche-methode-composantes.pdf":"faede9014d9d5469bbc0bab88521d1f6c7bcd441933d5eac0ba2576c8207578b","/project-luno/documents/physique-chimie/fiche-methode-euler.pdf":"66a7e004e2fea7af7246830b81afe355800c6e18ddb281579bf6369e3c7b743a","/project-luno/documents/physique-chimie/fiche-methode-forces.pdf":"d517a3d3cbd89c603843308036aa06e0cdad155c2bc621e671e4394805aa5d04","/project-luno/documents/physique-chimie/fiche-methode-variation-de-vitesse.pdf":"3b5649e24fffd4d6c475ea46de4d4e06308f8d0e74f6b756751a76a0f1845890"};
const CACHE_SITE = `luno-site-${VERSION}`;
const CACHE_DOCS = "luno-documents";

// Installation : toute la copie du site, d'un coup. Si un fichier manque, l'installation échoue
// et l'ancienne version reste en place (on réessaiera à la visite suivante).
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_SITE).then((cache) => cache.addAll(COQUILLE.map((u) => new Request(u, { cache: "reload" })))),
  );
});

// La nouvelle version attend que la page la demande (bouton « Recharger » de MiseAJour.tsx),
// pour ne pas changer les fichiers sous une page ouverte.
self.addEventListener("message", (e) => {
  if (e.data === "activer") self.skipWaiting();
});

// Une copie de document qui n'est plus celle de cette version est effacée : sinon un fichier
// republié à la même adresse resterait l'ancien pour toujours (vu le 2026-12-27 : anciens modèles
// 3D du palais mental avec le nouveau code, couette et oreiller déplacés).
async function effacerPerimes() {
  const cache = await caches.open(CACHE_DOCS);
  for (const cle of await cache.keys()) {
    const attendue = DOCUMENTS[new URL(cle.url).pathname];
    const r = attendue && (await cache.match(cle));
    const empreinte = r && [...new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer()))]
      .map((o) => o.toString(16).padStart(2, "0")).join("");
    if (!r || empreinte !== attendue) await cache.delete(cle);
  }
}

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const nom of await caches.keys())
        if (nom.startsWith("luno-site-") && nom !== CACHE_SITE) await caches.delete(nom);
      await effacerPerimes().catch(() => {});
      await self.clients.claim();
    })(),
  );
});

const dansLeSite = (url) => url.origin === self.location.origin && url.pathname.startsWith(`${BASE}/`);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!dansLeSite(url)) return; // Supabase, Wikimedia… : le réseau, comme d'habitude.
  const chemin = url.pathname.slice(BASE.length);
  if (chemin === "/version.json" || chemin === "/sw.js") return;
  // La liste des documents : le réseau d'abord (elle change à chaque version), sinon la copie.
  if (chemin === "/hors-ligne.json") {
    e.respondWith(fetch(req).catch(async () => (await caches.match(url.pathname)) ?? Response.error()));
    return;
  }
  if (req.headers.has("range")) return;

  // PDF et images des cours : la copie si on l'a, sinon le réseau, gardé pour la prochaine fois.
  if (chemin.startsWith("/documents/")) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_DOCS);
        const garde = await cache.match(url.pathname);
        if (garde) return garde;
        // « no-cache » : la copie du navigateur (10 min sur GitHub Pages) peut être l'ancienne version.
        const r = await fetch(req, { cache: "no-cache" });
        if (r.ok && r.status === 200) await cache.put(url.pathname, r.clone());
        return r;
      })(),
    );
    return;
  }

  // Pages : la copie de cette version (sans « ?m=… »), sinon le réseau, sinon l'accueil.
  if (req.mode === "navigate") {
    e.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_SITE);
        const page = chemin.endsWith("/") ? url.pathname : `${url.pathname}/`;
        const garde = (await cache.match(page)) ?? (await cache.match(url.pathname));
        if (garde) return garde;
        try {
          return await fetch(req);
        } catch {
          return (await cache.match(`${BASE}/`)) ?? Response.error();
        }
      })(),
    );
    return;
  }

  // Scripts, styles, polices, données des pages : la copie d'abord (toutes versions confondues,
  // pour une page restée ouverte sur l'ancienne), sinon le réseau.
  e.respondWith(
    (async () => {
      const garde = (await caches.match(req, { ignoreSearch: true }));
      if (garde) return garde;
      return fetch(req);
    })(),
  );
});
