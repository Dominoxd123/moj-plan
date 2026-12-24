// Zdjęcia sylwetki. Są tylko w tej przeglądarce (IndexedDB) i nigdzie nie są wysyłane.
const BAZA = 'mojplan-zdjecia', SKLAD = 'zdjecia', NAJWIEKSZY_BOK = 1600;

const obietnica = (r) => new Promise((ok, zle) => { r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });
let baza;
const otworz = () => (baza ||= (() => {
  const r = indexedDB.open(BAZA, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(SKLAD, { keyPath: 'id' });
  return obietnica(r).catch((e) => { baza = null; throw e; });
})());
async function sklad(tryb, co) {
  const t = (await otworz()).transaction(SKLAD, tryb), wynik = await obietnica(co(t.objectStore(SKLAD)));
  if (tryb === 'readwrite') await new Promise((ok, zle) => { t.oncomplete = ok; t.onerror = t.onabort = () => zle(t.error); });
  return wynik;
}

// Telefon robi zdjęcia po kilka MB, a do porównania wystarczy mniejsze.
async function zmniejsz(plik) {
  const url = URL.createObjectURL(plik);
  try {
    const obraz = new Image();
    obraz.src = url;
    await obraz.decode();
    const skala = Math.min(1, NAJWIEKSZY_BOK / Math.max(obraz.naturalWidth, obraz.naturalHeight));
    const plotno = document.createElement('canvas');
    plotno.width = Math.round(obraz.naturalWidth * skala);
    plotno.height = Math.round(obraz.naturalHeight * skala);
    plotno.getContext('2d').drawImage(obraz, 0, 0, plotno.width, plotno.height);
    return await new Promise((ok, zle) => plotno.toBlob((b) => (b ? ok(b) : zle(new Error('Nie da się zapisać obrazu'))), 'image/jpeg', 0.86));
  } finally { URL.revokeObjectURL(url); }
}

export async function dodajZdjecie(plik, data) {
  const blob = await zmniejsz(plik);
  // Bajty zamiast pliku, bo starsze Safari gubi pliki trzymane w bazie.
  const wpis = { id: `z${Date.now().toString(36)}`, data, typ: blob.type, bajty: await blob.arrayBuffer() };
  await sklad('readwrite', (s) => s.put(wpis));
}
export const usunZdjecie = (id) => sklad('readwrite', (s) => s.delete(id));

const adresy = new Map();
export async function wczytajZdjecia() {
  const lista = await sklad('readonly', (s) => s.getAll()), sa = new Set(lista.map((z) => z.id));
  for (const [id, url] of adresy) if (!sa.has(id)) { URL.revokeObjectURL(url); adresy.delete(id); }
  for (const z of lista) if (!adresy.has(z.id)) adresy.set(z.id, URL.createObjectURL(new Blob([z.bajty], { type: z.typ })));
  return lista.map((z) => ({ id: z.id, data: z.data, url: adresy.get(z.id) })).sort((a, b) => (a.data + a.id < b.data + b.id ? -1 : 1));
}
