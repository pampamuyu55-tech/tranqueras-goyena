// Service worker: deja la app y el mapa ya visto disponibles sin señal.
const APP = 'tranqueras-app-v5';
const TILES = 'tranqueras-mapa-v1';
const MAX_TILES = 4000;

const SHELL = [
  './', './index.html', './cargar.html', './escudo-escuela.png', './manifest.webmanifest',
  './icons/icon-192.png', './icons/apple-touch-icon.png',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js',
  'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== APP && k !== TILES).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function trimTiles(){
  const c = await caches.open(TILES);
  const keys = await c.keys();
  for(let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);

  // Datos de Supabase: siempre en vivo (la app ya guarda su propia copia)
  if(url.hostname.endsWith('supabase.co') || url.hostname.endsWith('open-meteo.com')) return;

  // Mosaicos del mapa satelital: primero lo guardado, si no, de internet y se guarda
  if(url.hostname === 'server.arcgisonline.com'){
    e.respondWith(caches.open(TILES).then(async c => {
      const key = url.href;
      const hit = await c.match(key);
      if(hit) return hit;
      try {
        const res = await fetch(key, {mode:'cors', credentials:'omit'});
        if(res.ok){ c.put(key, res.clone()); trimTiles(); }
        return res;
      } catch(err){ return fetch(req); }
    }));
    return;
  }

  // Páginas de la app: primero internet (para tener la última versión), si no hay señal, la guardada
  if(req.mode === 'navigate' || url.origin === location.origin){
    e.respondWith(fetch(req).then(res => {
      if(res.ok){ const copy = res.clone(); caches.open(APP).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch:true}).then(r => r || caches.match('./index.html'))));
    return;
  }

  // Librerías y tipografías: primero lo guardado
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if(res.ok || res.type === 'opaque'){ const copy = res.clone(); caches.open(APP).then(c => c.put(req, copy)); }
    return res;
  })));
});
