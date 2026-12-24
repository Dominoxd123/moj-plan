import { parsujLiczbe } from './liczby.js';
import { pustyStan } from './stan.js';

export const KLUCZ_STARY = 'mojplan-v1';
export const KLUCZ_NAJSTARSZY = 'mojdzien-v1';

const ZADANIA = { jedz: 'jedzenie', czyt: 'czytanie', tr: 'trening', domA: 'treningDom', domB: 'treningDom', trad: 'trading', kor: 'korepetycje' };
const WPISY = { waga: 'waga', sen: 'sen', czyt: 'czytanieMin', trad: 'tradingH', robot: 'robotH' };
const PORY = { sn: 'sniadanie', ds: 'drugieSniadanie', ob: 'obiad', pr: 'przekaska', ko: 'kolacja' };
const ZNANE_POLA = ['done', 'logs', 'eaten', 'meals'];

const przemianuj = (obiekt, nazwy) => Object.fromEntries(Object.entries(obiekt || {}).map(([k, v]) => [nazwy[k] || k, v]));

function dzien(stary) {
  const nowy = { zrobione: {} };
  for (const [id, v] of Object.entries(stary.done || {})) if (v) nowy.zrobione[ZADANIA[id] || id] = true;
  const wpisy = {};
  for (const [id, v] of Object.entries(stary.logs || {})) {
    const n = parsujLiczbe(v);
    if (n != null) wpisy[WPISY[id] || id] = n;
  }
  if (Object.keys(wpisy).length) nowy.wpisy = wpisy;
  if (stary.eaten) nowy.zjedzone = przemianuj(stary.eaten, PORY);
  if (stary.meals) nowy.zamiany = przemianuj(stary.meals, PORY);
  // Jedyna flaga dnia poza znanymi polami to tryb „tylko minimum”.
  if (Object.entries(stary).some(([k, v]) => v === true && !ZNANE_POLA.includes(k))) nowy.tylkoMinimum = true;
  // Stare minimum miało trzy rzeczy. Dzień, który je miał, dalej się liczy.
  if (['sen', 'jedz', 'oczy'].every((id) => stary.done?.[id])) nowy.wynik = { minimum: true };
  return nowy;
}

// Czyta starą wersję i niczego w niej nie zmienia. Cały oryginał zostaje w polu „stare”.
export function przeniesStare(stary, start, najstarszy = null) {
  const stan = pustyStan(start);
  const dni = { ...(stary?.migrated ? {} : najstarszy || {}) };
  for (const k in stary?.days || {}) dni[k] = { ...dni[k], ...stary.days[k] };
  for (const k in dni) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) stan.dni[k] = dzien(dni[k]);
  stan.zakupy = { kupione: { ...stary?.shop?.checked }, ilosci: { ...stary?.shop?.q }, ceny: { ...stary?.shop?.p } };
  stan.pieniadze = {
    ...stan.pieniadze, start: stary?.money?.start ?? null,
    budzety: stary?.money?.bud ? { ...stary.money.bud } : null,
    wpisy: (stary?.money?.list || []).map((w) => ({
      id: String(w.id), data: w.date, typ: w.type === 'in' ? 'zarobek' : 'wydatek',
      kategoria: w.cat, co: w.what || '', kwota: parsujLiczbe(w.amt) ?? 0,
    })),
  };
  stan.stare = structuredClone({ v1: stary ?? null, v0: najstarszy });
  return stan;
}

const dzienMs = (k) => Date.UTC(...k.split('-').map((n, i) => (i === 1 ? n - 1 : +n)));
export const tenSam = (a, b) => Math.abs(a.kwota - b.kwota) < 0.005 && Math.abs(dzienMs(a.data) - dzienMs(b.data)) <= 86400000;

// Dodaje wydatki z danych, ale pomija te, które już są (ta sama kwota, najwyżej dzień różnicy).
// Każdy bierzemy tylko raz, więc usunięty albo poprawiony nie wraca.
export function dolaczWydatki(stan, dane) {
  const wolne = stan.pieniadze.wpisy.filter((w) => w.typ === 'wydatek'), wziete = stan.pieniadze.zDanych;
  const wynik = { dodane: 0, pominiete: 0 };
  (dane.pieniadze?.wydane || []).forEach((w, i) => {
    const id = `dane-${w.data}-${i}`;
    if (wziete.includes(id)) { wynik.pominiete++; return; }
    wziete.push(id);
    const j = wolne.findIndex((x) => tenSam(x, w));
    if (j >= 0) { wolne.splice(j, 1); wynik.pominiete++; return; }
    stan.pieniadze.wpisy.push({ id, data: w.data, typ: 'wydatek', kategoria: w.kategoria, co: w.co, kwota: w.kwota, przyblizone: !!w.przyblizone });
    wynik.dodane++;
  });
  return wynik;
}

// Dokłada wpisy ze starej kopii. To, co już jest w nowej wersji, ma pierwszeństwo.
export function dolaczStare(stan, stary) {
  let dni = 0;
  for (const [k, d] of Object.entries(stary.dni)) {
    const jest = stan.dni[k];
    if (!jest) { stan.dni[k] = d; dni++; continue; }
    const wpisy = Object.fromEntries(Object.entries(jest.wpisy || {}).filter(([, v]) => v != null));
    if (d.wpisy || jest.wpisy) jest.wpisy = { ...d.wpisy, ...wpisy };
    for (const [id, v] of Object.entries(d.zrobione)) jest.zrobione[id] ??= v;
  }
  const znane = new Set(stan.pieniadze.wpisy.map((w) => w.id));
  const nowe = stary.pieniadze.wpisy.filter((w) => !znane.has(w.id));
  // Zakup, który przyszedł już z danych, liczymy raz.
  for (const w of nowe.filter((x) => x.typ === 'wydatek')) {
    const i = stan.pieniadze.wpisy.findIndex((x) => x.id.startsWith('dane-') && tenSam(x, w));
    if (i >= 0) stan.pieniadze.wpisy.splice(i, 1);
  }
  stan.pieniadze.wpisy.push(...nowe);
  stan.pieniadze.start ??= stary.pieniadze.start;
  stan.pieniadze.budzety ??= stary.pieniadze.budzety;
  if (!Object.keys(stan.zakupy.kupione).length) stan.zakupy = stary.zakupy;
  stan.stare = stary.stare;
  return dni;
}
