/* 한 번 본 내용을 인터넷 없이도 열어 줍니다.
   글과 화면은 새 파일을 먼저 받고, 안 되면 저장해 둔 것을 씁니다. 그림과 글꼴은 저장해 둔 것을 바로 쓰고 뒤에서 새로 받습니다. */
var CACHE = "wh100-2";
var CORE = ["./", "index.html", "css/style.css", "js/app.js", "js/space.js", "js/solid.js", "js/models.js", "js/vendor/three.js", "js/data/earth.js", "js/data/places.js", "js/data/models.js", "js/data/events.js", "js/data/era-1.js", "js/data/era-2.js", "js/data/era-3.js",
  "js/data/era-4.js", "js/data/era-5.js", "js/data/era-6.js", "fonts/hahmlet-600.woff2", "fonts/exhibit-sans-kr-400.woff2",
  "fonts/exhibit-sans-kr-600.woff2", "images/world.svg", "images/solid/globe.webp", "images/solid/globe-wide.webp", "images/solid/hall.webp", "images/solid/43.webp", "manifest.webmanifest", "icons/icon-192.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("wh100-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    var net = fetch(r).then(function (a) { if (a.status === 200) return c.put(r, a.clone()).then(function () { return a; }); return a; });
    if (/\/(images|fonts|icons)\//.test(r.url)) {
      return c.match(r).then(function (hit) {
        if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
        return net;
      });
    }
    return net.catch(function () {
      return c.match(r).then(function (hit) { return hit || (r.mode === "navigate" ? c.match("index.html") : Response.error()); });
    });
  }));
});
