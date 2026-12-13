/* Service worker de Luno, écrit par scripts/hors-ligne.mjs à chaque build. */
const VERSION = "3ea7ef316c03";
const BASE = "/project-luno";
const COQUILLE = ["/project-luno/404/","/project-luno/404.html","/project-luno/__next.__PAGE__.txt","/project-luno/__next._full.txt","/project-luno/__next._tree.txt","/project-luno/_next/static/blC7FJeFD3t1QIH8KpNqU/_buildManifest.js","/project-luno/_next/static/blC7FJeFD3t1QIH8KpNqU/_clientMiddlewareManifest.js","/project-luno/_next/static/blC7FJeFD3t1QIH8KpNqU/_ssgManifest.js","/project-luno/_next/static/chunks/00ddq94b6tg9-.js","/project-luno/_next/static/chunks/07p76_lw200uu.js","/project-luno/_next/static/chunks/0cz1d0mv5g_q7.js","/project-luno/_next/static/chunks/0h_h8355vuezw.css","/project-luno/_next/static/chunks/0ip7bdmtc33s7.js","/project-luno/_next/static/chunks/0jx7wtx2xcn7t.js","/project-luno/_next/static/chunks/0w5vqgqofm2hk.js","/project-luno/_next/static/chunks/103id2-7a6g54.js","/project-luno/_next/static/chunks/11t76votk73xl.js","/project-luno/_next/static/chunks/1co5q82e3vn9n.js","/project-luno/_next/static/chunks/1t2yif7fvhd3t.js","/project-luno/_next/static/chunks/1ua2kfq9s-me6.js","/project-luno/_next/static/chunks/1yci-74ul1pb2.js","/project-luno/_next/static/chunks/27e3fw7u957u1.js","/project-luno/_next/static/chunks/2_doqoi0sn4gb.js","/project-luno/_next/static/chunks/2fsrgkdfjnr9a.js","/project-luno/_next/static/chunks/2gzi_mx4hro_l.js","/project-luno/_next/static/chunks/310vm2bl3xxpt.js","/project-luno/_next/static/chunks/373lmf7k82rbt.js","/project-luno/_next/static/chunks/39_j1bdzreq0m.js","/project-luno/_next/static/chunks/3bq0j8usejwcy.js","/project-luno/_next/static/chunks/3ily34lm98fl5.js","/project-luno/_next/static/chunks/3mgsxy7rez_fq.js","/project-luno/_next/static/chunks/3usr3z5e72vao.js","/project-luno/_next/static/chunks/3v3mn0yt2ck-q.js","/project-luno/_next/static/chunks/41zrq-w07o3ml.js","/project-luno/_next/static/chunks/turbopack-0it1lkslmrbcx.js","/project-luno/_next/static/media/apple-icon.02buccg-6v6o2.png","/project-luno/_next/static/media/caveat-cyrillic-ext-wght-normal.17bnayzfa1gnx.woff2","/project-luno/_next/static/media/caveat-cyrillic-wght-normal.44316a7vuik0_.woff2","/project-luno/_next/static/media/caveat-latin-ext-wght-normal.351jt728fik4s.woff2","/project-luno/_next/static/media/caveat-latin-wght-normal.2akhzcw1o7bxs.woff2","/project-luno/_next/static/media/fraunces-latin-ext-wght-italic.0398zdsnbtl6o.woff2","/project-luno/_next/static/media/fraunces-latin-ext-wght-normal.0t2awsxbm3c7a.woff2","/project-luno/_next/static/media/fraunces-latin-wght-italic.0by3gh2t3oa9b.woff2","/project-luno/_next/static/media/fraunces-latin-wght-normal.1v4l5w6-86t-v.woff2","/project-luno/_next/static/media/fraunces-vietnamese-wght-italic.00j_b5ffkonkh.woff2","/project-luno/_next/static/media/fraunces-vietnamese-wght-normal.0i7lhkw2ij3q1.woff2","/project-luno/_next/static/media/icon.3234p20vhe_qz.png","/project-luno/_next/static/media/outfit-latin-ext-wght-normal.3tnx94v3g9ied.woff2","/project-luno/_next/static/media/outfit-latin-wght-normal.3l9rzm26h_u0r.woff2","/project-luno/_not-found/__next._full.txt","/project-luno/_not-found/__next._not-found.__PAGE__.txt","/project-luno/_not-found/__next._tree.txt","/project-luno/_not-found/","/project-luno/_not-found/index.txt","/project-luno/apple-icon.png","/project-luno/apprendre/__next._full.txt","/project-luno/apprendre/__next._tree.txt","/project-luno/apprendre/__next.apprendre.__PAGE__.txt","/project-luno/apprendre/","/project-luno/apprendre/index.txt","/project-luno/calendrier/__next._full.txt","/project-luno/calendrier/__next._tree.txt","/project-luno/calendrier/__next.calendrier.__PAGE__.txt","/project-luno/calendrier/","/project-luno/calendrier/index.txt","/project-luno/decouvertes/__next._full.txt","/project-luno/decouvertes/__next._tree.txt","/project-luno/decouvertes/__next.decouvertes.__PAGE__.txt","/project-luno/decouvertes/","/project-luno/decouvertes/index.txt","/project-luno/exercices/__next._full.txt","/project-luno/exercices/__next._tree.txt","/project-luno/exercices/__next.exercices.__PAGE__.txt","/project-luno/exercices/","/project-luno/exercices/index.txt","/project-luno/icon.png","/project-luno/icone-192.png","/project-luno/icone-512.png","/project-luno/","/project-luno/index.txt","/project-luno/manifest.webmanifest","/project-luno/pdf.worker.min.mjs","/project-luno/preparer/__next._full.txt","/project-luno/preparer/__next._tree.txt","/project-luno/preparer/__next.preparer.__PAGE__.txt","/project-luno/preparer/","/project-luno/preparer/index.txt","/project-luno/recherche/__next._full.txt","/project-luno/recherche/__next._tree.txt","/project-luno/recherche/__next.recherche.__PAGE__.txt","/project-luno/recherche/","/project-luno/recherche/index.txt","/project-luno/statistiques/__next._full.txt","/project-luno/statistiques/__next._tree.txt","/project-luno/statistiques/__next.statistiques.__PAGE__.txt","/project-luno/statistiques/","/project-luno/statistiques/index.txt","/project-luno/taches/__next._full.txt","/project-luno/taches/__next._tree.txt","/project-luno/taches/__next.taches.__PAGE__.txt","/project-luno/taches/","/project-luno/taches/index.txt","/project-luno/travail/__next._full.txt","/project-luno/travail/__next._tree.txt","/project-luno/travail/__next.travail.__PAGE__.txt","/project-luno/travail/","/project-luno/travail/index.txt","/project-luno/hors-ligne.json"];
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

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const nom of await caches.keys())
        if (nom.startsWith("luno-site-") && nom !== CACHE_SITE) await caches.delete(nom);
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
        const r = await fetch(req);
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
