const C = 'mochi-v17';
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches
      .open(C)
      .then((c) =>
        c.addAll([
          './',
          'index.html',
          'styles.css',
          'manifest.json',
          'icon-192.png',
          'icon-512.png',
          'apple-touch-icon.png',
          'js/assets.js',
          'js/data.js',
          'js/app.js',
          'js/extras.js',
          'js/more.js',
          'js/login.js',
          'js/live.js',
          'js/ui.js',
          'js/sections.js',
          'js/modals.js',
          'js/v3.js',
          'js/jars.js',
          'js/motion.js',
          'js/firebase.js',
          'js/calendar.js',
          'assets/idle.png',
          'assets/happy.png',
          'assets/e1.png',
          'assets/e2.png',
          'assets/e3.png',
          'assets/p1.png',
          'assets/p2.png',
          'assets/s1.png',
          'assets/s2.png',
          'assets/crystal.png',
          'assets/wiz.png',
          'assets/books.png',
          'assets/sun.png',
          'assets/fav.png',
          'assets/night.png',
          'assets/day.png',
        ]),
      ),
  );
});
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));
// network first, so new deploys show up; cache when offline
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (
    e.request.method != 'GET' ||
    u.pathname.startsWith('/__/') ||
    ![location.hostname, 'www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(
      u.hostname,
    )
  )
    return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copy = r.clone();
        caches.open(C).then((c) => c.put(e.request, copy));
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
});
