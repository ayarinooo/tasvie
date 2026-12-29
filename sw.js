// کار بدون اینترنت. صفحه و خود اپ همیشه اول از سایت پرسیده می‌شود تا نسخهٔ اصلاح‌شده فوری برسد
const V = 'a8ed0e4b67', C = 'tasvie-' + V, LIVE = ['./', 'app.dat'], ALL = [...LIVE, ...["gate.css", "gate.js", "app.webmanifest", "ask.webp", "bars.webp", "calc.webp", "cards.webp", "cards3.webp", "cheque.webp", "coins.webp", "doc.webp", "estedad-en.woff2", "estedad-fa.woff2", "gear.webp", "gem.webp", "hero.webp", "icon-180.png", "icon-192.png", "icon-512.png", "icon-mask.png", "ingots.webp", "limit.webp", "moon.webp", "person.webp", "plane.webp", "receipt.webp", "ring.webp", "safe.webp", "scale.webp", "swap.webp"]];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => Promise.all(ALL.map(u => c.add(new Request(u, { cache: 'no-cache' }))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('tasvie-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const base = new URL('./', self.location).href;
self.addEventListener('fetch', e => {
  const r = e.request, u = r.url.split(/[?#]/)[0]; if (r.method !== 'GET' || !u.startsWith(base)) return; const n = u.slice(base.length); if (n === 'ver.json' || n === 'sw.js') return;
  const key = n === '' || n === 'index.html' || r.mode === 'navigate' ? './' : n;
  e.respondWith((async () => {
    const c = await caches.open(C), had = await c.match(key); if (had && !LIVE.includes(key)) return had;
    const net = fetch(key, { cache: 'no-cache' }).then(async x => { if (x.ok) await c.put(key, x.clone()); else if (x.status === 404 && key === 'app.dat') await c.delete(key); return x; });
    if (!had) return net; net.catch(() => {});
    return Promise.race([net.then(x => x.status >= 500 ? had : x), new Promise(k => setTimeout(k, 5000, had))]).catch(() => had);
  })());
});
