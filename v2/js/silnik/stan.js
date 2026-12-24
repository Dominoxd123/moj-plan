import { parsujLiczbe } from './liczby.js';

export const pustyStan = (start) => ({
  wersja: 2,
  start,
  ustawienia: { pominPierwszeDni: false, motyw: 'systemowy', dawkaD3: '', dlaClaude: { licznik: true, waga: true, zdania: true } },
  dni: {},
  szczyty: {},
  sloik: [],
  sloikPominiete: [],
  sprawdziany: [],
  potkniecia: [],
  zakupy: { kupione: {}, ilosci: {}, ceny: {} },
  pieniadze: { start: null, budzety: null, wpisy: [], zDanych: [] },
  rekordy: [],
  skora: [],
  polka: {},
  sciezki: {},
  sprawy: { zrobione: {}, wlasne: [] },
  raporty: {},
  stare: null,
});

// Starszy zapis albo kopia może nie mieć nowych pól.
export function uzupelnijStan(stan) {
  const pusty = pustyStan(stan.start);
  return { ...pusty, ...stan, ustawienia: { ...pusty.ustawienia, ...stan.ustawienia }, pieniadze: { ...pusty.pieniadze, ...stan.pieniadze } };
}

export const dzienZeStanu = (stan, k) => stan.dni[k] || {};
export const dzienDoZmiany = (stan, k) => (stan.dni[k] ||= { zrobione: {} });

// Rutyna wieczorna zawiera zęby, więc jedno stuknięcie załatwia obie rzeczy.
const POCIAGA = { wieczor: ['zeby'] };

export function przelacz(stan, k, id) {
  const d = dzienDoZmiany(stan, k);
  d.zrobione ||= {};
  const nowe = !d.zrobione[id];
  for (const x of [id, ...(POCIAGA[id] || [])]) d.zrobione[x] = nowe;
  // Poprawka po zamknięciu liczy wynik od nowa.
  delete d.wynik;
  return nowe;
}

const MIEJSCA = { waga: 1, sen: 2, energia: 0, nastroj: 0 };

export function zapiszWpis(stan, k, pole, wartosc) {
  const d = dzienDoZmiany(stan, k);
  d.wpisy ||= {};
  const v = pole === 'dziennik' ? String(wartosc).trim() || null : parsujLiczbe(wartosc, MIEJSCA[pole] ?? 2);
  d.wpisy[pole] = v;
  return v;
}
