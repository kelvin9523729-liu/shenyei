/* 巡邑營造工具箱：離線快取
 * - 安裝時預先快取全部程式檔（含 PDF 元件），之後完全離線可用
 * - 程式檔：網路優先（3 秒逾時改用快取），有網路時自動同步到最新版
 * - 外部函式庫（pdf.js）：快取優先
 * 每次修改程式後請把 VERSION 加一（js/version.js 的 XY.BUILD 也要同步），手機端才會偵測到新版本
 */
const VERSION = '2026.12.15-09';
const CACHE = 'xunyi-' + VERSION;
const FILES = [
  './', 'index.html', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest',
  'css/app.css', 'css/print.css',
  'js/version.js', 'js/store.js', 'js/ui.js', 'js/viewer.js', 'js/data-checklists.js', 'js/changelog.js', 'js/xlsx.js', 'js/i18n-check.js', 'js/input-history.js', 'js/tour.js', 'js/scan.js', 'js/ocr.js', 'js/auth.js', 'js/backup.js',
  'js/pages/home.js', 'js/pages/self-check.js', 'js/pages/defects.js', 'js/pages/plan-notes.js',
  'js/pages/overlay.js', 'js/pages/rebar.js', 'js/pages/daily-log.js', 'js/pages/schedule.js',
];
const CDN = [
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 一律向伺服器取最新檔（避開瀏覽器 HTTP 快取）
    await c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
    // 外部元件：盡力快取，失敗不影響安裝；舊快取有的就沿用
    await Promise.all(CDN.map(async (u) => {
      const old = await caches.match(u);
      if (old) return c.put(u, old);
      try { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await c.put(u, r); } catch (_) { /* 離線安裝時略過 */ }
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => k.startsWith('xunyi-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'version' && e.source) e.source.postMessage({ type: 'version', version: VERSION });
});

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 外部函式庫：快取優先
  if (CDN.includes(req.url)) {
    e.respondWith(caches.match(req.url).then((hit) => hit || fetch(req.url, { mode: 'cors' }).then((r) => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req.url, cp)); }
      return r;
    })));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // 本站檔案：網路優先＋逾時備援
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = req.mode === 'navigate' ? 'index.html' : req;
    const net = fetch(req, { cache: 'no-cache' }).then((r) => {
      if (r.ok && r.type === 'basic') cache.put(key, r.clone());
      return r;
    });
    try {
      return await Promise.race([net, timeout(3000)]);
    } catch (_) {
      const hit = await cache.match(key, { ignoreSearch: true });
      if (hit) { net.catch(() => {}); return hit; }
      return net; // 沒快取就只能等網路
    }
  })());
});
