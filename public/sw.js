/* Service worker CONSERVADOR do Meu cantinho.
 * Guarda só o essencial estático. Nunca guarda páginas HTML, login, sessão,
 * nem respostas de outras origens ou de API: dados financeiros não ficam em cache. */
const VERSAO = "v1";
const CACHE = "meu-cantinho-" + VERSAO;
const PRE = ["/offline.html", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("meu-cantinho-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Só estes caminhos estáticos podem ir para o cache (cache-first). */
function cacheavel(url) {
  const p = url.pathname;
  return p.startsWith("/_next/static/") || p.startsWith("/adesivos/") || /\.(?:woff2?|ttf|otf)$/.test(p);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // outras origens (banco, APIs): direto na rede
  const p = url.pathname;
  if (p.startsWith("/auth") || p === "/entrar" || p === "/sair" || p.startsWith("/api")) return;

  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/offline.html")));
    return;
  }
  if (cacheavel(url)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copia = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copia));
            }
            return res;
          }),
      ),
    );
  }
});
