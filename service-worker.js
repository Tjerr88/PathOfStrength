// Change RELEASE when publishing a new set of offline files.
const RELEASE = "final-edition-r4";
const base = self.registration.scope;
const prefix = "path-of-strength:" + encodeURIComponent(base) + ":";
const cacheName = prefix + RELEASE;
const files = [
  "app.js",
  "brand-logo.png",
  "ex-b-stance-deadlift.webp",
  "ex-b-stance-hip-thrust.webp",
  "ex-bicep-curl.webp",
  "ex-box-pistol.webp",
  "ex-bridge-floor-press.webp",
  "ex-bulgarian-split-squat.webp",
  "ex-calf-raise.webp",
  "ex-chin-up.webp",
  "ex-cook-drill-march.webp",
  "ex-crunch.webp",
  "ex-double-clean.webp",
  "ex-double-front-squat.webp",
  "ex-double-push-press.webp",
  "ex-double-sumo-deadlift.webp",
  "ex-false-grip-pull-up.webp",
  "ex-front-rack-carry.webp",
  "ex-front-rack-march.webp",
  "ex-get-up-sit-up.webp",
  "ex-get-up.webp",
  "ex-goblet-squat.webp",
  "ex-gorilla-row.webp",
  "ex-hack-squat.webp",
  "ex-half-kneeling-press.webp",
  "ex-half-kneeling-windmill.webp",
  "ex-hand-to-hand-swing.webp",
  "ex-high-pull.webp",
  "ex-hip-thrust.webp",
  "ex-lateral-raise.webp",
  "ex-military-press.webp",
  "ex-one-arm-swing.webp",
  "ex-overhead-carry.webp",
  "ex-pull-up.webp",
  "ex-push-jerk.webp",
  "ex-push-up.webp",
  "ex-rear-delt-fly.webp",
  "ex-reverse-crunch.webp",
  "ex-reverse-lunge.webp",
  "ex-side-bend.webp",
  "ex-side-lunge-cossack.webp",
  "ex-single-leg-deadlift.webp",
  "ex-single-leg-hip-thrust.webp",
  "ex-skater-squat.webp",
  "ex-small-row.webp",
  "ex-snatch.webp",
  "ex-step-up.webp",
  "ex-suitcase-carry.webp",
  "ex-top-down-press.webp",
  "ex-tricep-extension.webp",
  "ex-two-arm-swing.webp",
  "ex-viking-push-press.webp",
  "ex-wide-row.webp",
  "ex-wood-chopper.webp",
  "favicon-64.png",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "index.html",
  "manifest.json",
  "path-background.webp",
  "path-header.webp",
  "practice-opening.webp",
  "reader.html",
  "register-offline.js",
  "scene-carry.jpg",
  "scene-temple.jpg",
  "sound-countdown.wav",
  "sound-gong.wav",
  "sound-rest-end.wav",
  "sound-ting.wav",
  "storage.js",
  "style.css",
  "widget-lessons.json"
];
const urls = new Set(files.map(file => new URL(file, base).href));
const indexURL = new URL("index.html", base).href;

self.addEventListener("install", event => {
  // Stage the complete release. Existing tabs finish on their current version.
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...urls].map(url => new Request(url, {cache: "reload"})))
  ));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    // Version 3 used an origin-wide cache. Only retire this project's known URLs.
    if (names.includes("path-of-strength-v31")) {
      const old = await caches.open("path-of-strength-v31");
      const legacyFiles = ["./", "path-header.png", "path-background.png", "practice-opening.png",
        "mode-progression.png", "mode-zen.png"];
      const own = new Set([...urls, ...legacyFiles.map(file => new URL(file, base).href)]);
      const requests = await old.keys();
      await Promise.all(requests.filter(request => own.has(request.url)).map(request => old.delete(request)));
    }
    await self.clients.claim();
  })());
});

async function audioRange(response, header) {
  const range = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!range || (!range[1] && !range[2])) return response;
  const audio = await response.blob();
  const size = audio.size;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    return new Response(null, {status: 416, headers: {"Content-Range": "bytes */" + size}});
  }
  return new Response(audio.slice(start, end + 1), {status: 206, headers: {
    "Content-Type": response.headers.get("Content-Type") || "audio/wav",
    "Content-Length": String(end - start + 1),
    "Content-Range": "bytes " + start + "-" + end + "/" + size,
    "Accept-Ranges": "bytes"
  }});
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  const key = url.href === base ? indexURL : url.href;
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const response = await cache.match(key);
    if (!response) return fetch(request);
    const range = request.headers.get("Range");
    return range && key.endsWith(".wav") ? audioRange(response, range) : response;
  })());
});
