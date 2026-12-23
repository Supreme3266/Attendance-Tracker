const C = 'attendance-v6';
const FILES = ['./', './index.html', './app.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
// Network first: online users always get the newest version. The cache is only the offline fallback.
self.addEventListener('fetch', e => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/_vercel/')) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, {ignoreSearch: true}).then(hit => hit || caches.match('./index.html'))));
});

// ---- Attendance alerts (best effort: Chrome decides when background checks run) ----
function missingDays(last, today) {
  if (!last) return 0;
  const t = new Date(today + 'T00:00:00');
  let n = 0;
  for (let d = new Date(last + 'T00:00:00'), i = 0; i < 400; i++) {
    d.setDate(d.getDate() + 1);
    if (d >= t) break;
    if (d.getDay() !== 0) n++;
  }
  return n;
}
function compose(sum, today) {
  if (!sum || sum.off || !sum.subs || !sum.subs.length) return null;
  const low = sum.subs.filter(s => s.t && s.p * 100 / s.t < s.g);
  const miss = missingDays(sum.last, today);
  const parts = [];
  if (low.length) {
    const s = low[0];
    parts.push(s.n + ' is at ' + (s.p * 100 / s.t).toFixed(1) + '%, below your ' + s.g + '% minimum' + (low.length > 1 ? ' (and ' + (low.length - 1) + ' more)' : '') + '.');
  }
  if (miss > 0) parts.push('You haven\u2019t marked attendance for ' + miss + ' day' + (miss > 1 ? 's' : '') + '.');
  return parts.length ? parts.join(' ') : null;
}
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('att', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const idbGet = (db, k) => new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
const idbPut = (db, k, v) => new Promise(res => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => res(); });
async function check() {
  const db = await idb();
  const n = new Date(), z = x => String(x).padStart(2, '0');
  const today = n.getFullYear() + '-' + z(n.getMonth() + 1) + '-' + z(n.getDate());
  if (await idbGet(db, 'notified') === today) return;
  const body = compose(await idbGet(db, 'sum'), today);
  if (!body) return;
  await idbPut(db, 'notified', today);
  await self.registration.showNotification('Attendance Tracker', { body, icon: 'icon-192.png', tag: 'att-alert' });
}
self.addEventListener('periodicsync', e => { if (e.tag === 'att-check') e.waitUntil(check()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : clients.openWindow('./')));
});
