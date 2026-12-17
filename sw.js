// Service worker: guarda os arquivos do jogo na instalação e serve do cache
// primeiro (cache-first), para o jogo abrir offline depois da primeira visita.
// `scripts/build-web.sh` preenche os marcadores de CACHE (hash do build) e
// FILES (lista de arquivos) abaixo; cada build novo muda o sw.js, o navegador instala a
// versão nova e `activate` apaga os caches antigos.
// Fonte (ciclo install/activate/fetch, Cache API):
// https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers
"use strict";

const CACHE = "roguelike-0dfdb956432b6d24";
const FILES = [
  "./",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "index.html",
  "manifest.webmanifest",
  "mq_js_bundle.js",
  "roguelike.wasm",
  "storage.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // cache: "reload" pula o cache HTTP: um host com max-age não entrega
      // o .wasm do build anterior para o cache novo.
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith("roguelike-") && k !== CACHE).map((k) => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request, { cacheName: CACHE })
      .then((hit) => hit || fetch(event.request)),
  );
});
