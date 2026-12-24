// Najpierw sieć, potem pamięć. WERSJA to skrót z treści plików, a test pilnuje, żeby się zgadzał.
const WERSJA = '02ff9f1a7c';
const PAMIEC = `mojplan2-${WERSJA}`;
const PLIKI = [
  './',
  './css/baza.css',
  './css/dzis.css',
  './css/jedzenie.css',
  './css/kasa.css',
  './css/postep.css',
  './css/wyglad.css',
  './czcionki/czcionki.css',
  './czcionki/instrument-latin-ext.woff2',
  './czcionki/instrument-latin.woff2',
  './czcionki/newsreader-latin-ext.woff2',
  './czcionki/newsreader-latin.woff2',
  './ikony/ikona-180.png',
  './ikony/ikona-192.png',
  './ikony/ikona-512.png',
  './index.html',
  './js/aplikacja.js',
  './js/chmura.js',
  './js/magazyn.js',
  './js/silnik/cele.js',
  './js/silnik/cwiczenia.js',
  './js/silnik/daty.js',
  './js/silnik/historia.js',
  './js/silnik/import.js',
  './js/silnik/jedzenie.js',
  './js/silnik/kasa.js',
  './js/silnik/kosmetyki.js',
  './js/silnik/liczby.js',
  './js/silnik/migracja.js',
  './js/silnik/nauka.js',
  './js/silnik/opoznienia.js',
  './js/silnik/plan.js',
  './js/silnik/polaczenie.js',
  './js/silnik/postep.js',
  './js/silnik/raport.js',
  './js/silnik/rutyny.js',
  './js/silnik/scalanie.js',
  './js/silnik/skora.js',
  './js/silnik/sloik.js',
  './js/silnik/stan.js',
  './js/silnik/trening.js',
  './js/silnik/wnioski.js',
  './js/silnik/zadania.js',
  './js/silnik/zakupy.js',
  './js/silnik/zamykanie.js',
  './js/synchronizacja.js',
  './js/widoki/dymek.js',
  './js/widoki/dzis-model.js',
  './js/widoki/dzis.js',
  './js/widoki/gora.js',
  './js/widoki/jedzenie-model.js',
  './js/widoki/jedzenie.js',
  './js/widoki/kasa-model.js',
  './js/widoki/kasa.js',
  './js/widoki/okna.js',
  './js/widoki/polaczenie.js',
  './js/widoki/postep-model.js',
  './js/widoki/postep.js',
  './js/widoki/profil.js',
  './js/widoki/wspolne.js',
  './js/widoki/wyglad-model.js',
  './js/widoki/wyglad.js',
  './js/widoki/wykresy.js',
  './js/zdjecia.js',
  './manifest.json',
];
const CZEKAJ = 3500;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAMIEC).then((c) => c.addAll(PLIKI.map((p) => new Request(p, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// Kasujemy tylko własne starsze wersje. Pamięci pierwszej aplikacji nie ruszamy.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('mojplan2-') && n !== PAMIEC).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
async function zSieci(prosba) {
  const odp = await fetch(prosba.url, { cache: 'no-cache' });
  if (odp.ok) (await caches.open(PAMIEC)).put(prosba, odp.clone());
  return odp;
}
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const siec = zSieci(request);
    siec.catch(() => {});
    // Przy słabym zasięgu nie czekamy w nieskończoność.
    // Tylko z własnej pamięci: pierwsza aplikacja zapamiętuje też nasze pliki, ale już ich nie odświeża.
    const zPamieci = async () => { const c = await caches.open(PAMIEC); return (await c.match(request, { ignoreSearch: true })) || (request.mode === 'navigate' ? c.match('./index.html') : undefined); };
    try {
      const odp = await Promise.race([siec, new Promise((r) => { setTimeout(r, CZEKAJ); })]);
      return odp || (await zPamieci()) || siec;
    } catch {
      return (await zPamieci()) || Response.error();
    }
  })());
});
