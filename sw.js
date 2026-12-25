/* Suis-je un dindon ? : la page et les prix viennent du réseau s'il répond, sinon de la dernière visite.
   Les images viennent d'abord du téléphone. */
const CACHE = "dindon-1";
const COQUILLE = ["./", "magasins.json", "photos.json", "photos-a.webp", "manifest.webmanifest", "icone-192.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(COQUILLE)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith("dindon-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

const reseau = async (cache, requete, cle) => {
  const reponse = await fetch(requete);
  if (reponse.ok) await cache.put(cle, reponse.clone());
  return reponse;
};

self.addEventListener("fetch", (e) => {
  const requete = e.request;
  const url = new URL(requete.url);
  if (requete.method !== "GET" || url.origin !== location.origin) return;
  const cle = requete.mode === "navigate" ? "./" : requete;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const garde = await cache.match(cle);
    if (garde && /\.(webp|png)$/.test(url.pathname)) return garde;
    const frais = reseau(cache, requete, cle);
    if (!garde) return frais;
    // réseau trop lent : on affiche ce qu'on a, la mise à jour se termine derrière
    e.waitUntil(frais.catch(() => {}));
    const attente = new Promise((ok) => setTimeout(() => ok(garde), 4000));
    return Promise.race([frais.catch(() => garde), attente]);
  })());
});
