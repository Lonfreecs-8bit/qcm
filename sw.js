// Stratégie : on sert le cache tout de suite (rapide, hors-ligne), et on le met à jour en arrière-plan.
// Une mise à jour du code est donc appliquée au lancement suivant, sans avoir à changer cette version.
// Changer CACHE reste utile pour forcer un nettoyage complet (ajout ou retrait de fichiers).
const CACHE = 'qcm-trainer-v32';
const FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'app.js', 'suggest.js', 'colorui.js', 'errors.js', 'combo.js', 'comboui.js', 'drag.js', 'reports.js', 'loot.js', 'anim.js', 'doudou-brain.js', 'themev2.js', 'pixel.js', 'gifdec.js', 'layers.js', 'studio.js', 'market.js', 'marketui.js', 'admin.js', 'doudou-lines.js', 'catalog.js', 'gacha.js', 'events.js', 'shopx.js', 'gachaui.js', 'guide.js', 'guideui.js', 'db.js', 'scoring.js', 'scheduler.js', 'validate.js', 'select.js',
  'icons.js', 'motion.js', 'stats.js', 'analytics.js', 'backup.js', 'history.js', 'palette.js', 'config.js', 'cloud.js', 'group.js', 'gamify.js', 'recommend.js', 'train.js', 'fx.js', 'intro.js', 'intro-scenes.js', 'themes.js', 'bgfx.js', 'shop.js', 'study.js', 'fsrs.js', 'traps.js', 'search.js', 'learn.js', 'plan.js', 'pipeline.js', 'pdf.js', 'pipeline-data.js', 'pipeline-data-auto.js', 'predict.js', 'print.js', 'quests.js', 'doudou.js', 'focus.js', 'playtime.js', 'sync.js', 'duel.js', 'examguard.js', 'profile.js', 'fonts/inter-500.woff2', 'fonts/inter-600.woff2', 'fonts/inter-700.woff2',
  'fonts/atkinson-hyperlegible-400.woff2', 'fonts/atkinson-hyperlegible-700.woff2', 'fonts/opendyslexic-400.woff2', 'fonts/opendyslexic-700.woff2', 'fonts/lexend-400.woff2', 'fonts/lexend-700.woff2', 'fonts/literata-400.woff2', 'fonts/literata-700.woff2'];

self.addEventListener('install', e => {
  // cache: 'reload' : on ne copie pas une version périmée du cache HTTP du navigateur
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const sameOrigin = new URL(req.url).origin === self.location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    const refresh = fetch(sameOrigin ? new Request(req.url, { cache: 'no-cache' }) : req)
      .then(r => { if (r && r.ok && sameOrigin) cache.put(req, r.clone()); return r; })
      .catch(() => null);
    if (hit) { e.waitUntil(refresh); return hit; }
    return (await refresh) || Response.error();
  })());
});
