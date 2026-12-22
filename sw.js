// Internetsiz ishlash. Internet bo'lsa doim eng yangi fayl olinadi, shuning uchun bu yerda hech narsani o'zgartirish shart emas.
const V = 'tetriz-1', FILES = ["./", "board.js", "boss.js", "club.js", "game.js", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "land.js", "letters.js", "levels.js", "manifest.webmanifest", "nunito.woff2", "par.js", "place.js", "rules.js", "scene.js", "sound.js", "three.core.min.js", "three.module.min.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tetriz-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const heavy = /three\.|\.woff2$|\.png$/.test(u.pathname);
  const net = () => fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; });
  const saved = () => caches.open(V).then(c => c.match(e.request, { ignoreSearch: true }));
  if (heavy) return e.respondWith(saved().then(r => r || net()));
  e.respondWith(new Promise(ok => { let done = false; const give = r => { if (r && !done) { done = true; ok(r); } }; const slow = setTimeout(() => saved().then(give), 3500); net().then(r => { clearTimeout(slow); give(r); }).catch(() => saved().then(r => give(r || Response.error()))); }));
});
