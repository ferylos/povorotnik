// Поворотник: офлайн-режим. При установке кладёт в кэш всё приложение и все билеты с картинками.
const CACHE = 'povorotnik-v1';
const PACKS = Array.from({ length: 40 }, (_, i) => `pack/${i + 1}.json`);
const CORE = ['./', 'index.html', 'tickets.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    // картинки билетов докачиваем по одной, чтобы сбой одного файла не ломал установку
    for (const p of PACKS) { try { await c.add(p); } catch (err) { /* докачается при открытии билета */ } }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    // страница: сначала сеть, чтобы обновления приходили сразу; без сети — из кэша
    if (req.mode === 'navigate') {
      try { const r = await fetch(req); if (r.ok) c.put('index.html', r.clone()); return r; }
      catch (err) { return hit || (await c.match('index.html')) || Response.error(); }
    }
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok) c.put(req, r.clone());
    return r;
  })());
});
