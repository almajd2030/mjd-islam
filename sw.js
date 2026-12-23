/* Service Worker — أوفلاين */
const V = 'islam-v2';
const SHELL = [
  './', 'index.html', 'css/app.css', 'js/util.js', 'js/store.js', 'js/prayer.js',
  'js/quran.js', 'js/adhkar.js', 'js/hadith.js', 'js/media.js', 'js/app.js',
  'data/surahs.json', 'data/adhkar.json', 'data/reciters.json', 'data/radios.json',
  'data/hadith.json', 'manifest.webmanifest',
  'assets/fonts/amiri-quran.woff2', 'assets/fonts/naskh-400.woff2',
  'assets/fonts/cairo-400.woff2', 'assets/fonts/cairo-600.woff2',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'assets/img/splash.jpg', 'assets/img/poster.jpg',
];
const AUDIO_HOSTS = ['cdn.mp3quran.net', 'everyayah.com', 'backup.qurango.net', 'qurango.net', 'server6.mp3quran.net', 'server8.mp3quran.net', 'server11.mp3quran.net', 'server12.mp3quran.net', 'server13.mp3quran.net', 'server16.mp3quran.net'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))).catch(() => {})));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== V && k !== 'audio-v1' && k !== 'hadith-v1').map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // صوت التلاوات والإذاعات: كاش أولًا
  if (AUDIO_HOSTS.some(h => url.hostname.endsWith(h)) || url.pathname.endsWith('.mp3')) {
    e.respondWith(caches.open('audio-v1').then(async c => {
      const hit = await c.match(req.url);
      if (hit) return hit;
      const res = await fetch(req, { mode: 'no-cors' }).catch(() => null);
      if (res) c.put(req.url, res.clone()).catch(() => {});
      return res || new Response('', { status: 504 });
    }));
    return;
  }

  // الأحاديث من CDN: كاش أولًا
  if (url.hostname.includes('jsdelivr.net')) {
    e.respondWith(caches.open('hadith-v1').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      } catch (err) { return new Response('{}', { status: 504, headers: { 'Content-Type': 'application/json' } }); }
    }));
    return;
  }

  // التفسير: شبكة أولًا ثم كاش
  if (url.hostname.includes('api.quran.com')) {
    e.respondWith((async () => {
      const c = await caches.open('hadith-v1');
      try {
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      } catch (err) {
        const hit = await c.match(req);
        return hit || new Response('{}', { status: 504, headers: { 'Content-Type': 'application/json' } });
      }
    })());
    return;
  }

  // ملفات السور: كاش أولًا مع تحديث
  if (url.origin === location.origin && url.pathname.includes('/data/quran/')) {
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // الصفحة والملفات الثابتة: شبكة أولًا مع رجوع للكاش
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) { const c = await caches.open(V); c.put(req, res.clone()); }
        return res;
      } catch (err) {
        const hit = await caches.match(req);
        if (hit) return hit;
        if (req.mode === 'navigate') {
          const idx = await caches.match('index.html');
          if (idx) return idx;
        }
        return new Response('', { status: 504 });
      }
    })());
  }
});
