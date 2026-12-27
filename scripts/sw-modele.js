/* Service worker de Luno, écrit par scripts/hors-ligne.mjs à chaque build. */
const VERSION = __VERSION__;
const BASE = __BASE__;
const COQUILLE = __COQUILLE__;
// Empreinte (SHA-256) de chaque document de cette version : { "/…/documents/x.pdf": "ab12…" }.
const DOCUMENTS = __DOCUMENTS__;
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
