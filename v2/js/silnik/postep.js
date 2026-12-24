import { dodajDni, ileDni, kluczDnia, zKlucza } from './daty.js';
import { dzienDoZmiany } from './stan.js';
import { wynikDnia, zadaniaDnia } from './zadania.js';

// Metry z każdego dnia sumują się w drogę na kolejne szczyty.
export const SZCZYTY = [
  { id: 'wiezyca', nazwa: 'Wieżyca', metry: 329 },
  { id: 'sniezka', nazwa: 'Śnieżka', metry: 1603 },
  { id: 'rysy', nazwa: 'Rysy', metry: 2499 },
  { id: 'montblanc', nazwa: 'Mont Blanc', metry: 4806 },
  { id: 'everest', nazwa: 'Mount Everest', metry: 8849 },
];

const dniZWpisami = (stan) => Object.keys(stan.dni).sort();

export const metry = (dane, stan) => dniZWpisami(stan).reduce((s, k) => s + wynikDnia(dane, stan, k).metry, 0);

export function droga(ile) {
  const i = SZCZYTY.findIndex((s) => ile < s.metry);
  const cel = i < 0 ? null : SZCZYTY[i];
  const od = i > 0 ? SZCZYTY[i - 1].metry : 0;
  return { metry: ile, cel, brakuje: cel ? cel.metry - ile : 0, postep: cel ? (ile - od) / (cel.metry - od) : 1 };
}

// Zapisuje datę zdobycia i liczbę dni drogi. Zwraca tylko nowe szczyty.
export function zapiszSzczyty(dane, stan, k) {
  const ile = metry(dane, stan);
  const start = dniZWpisami(stan).find((d) => wynikDnia(dane, stan, d).metry > 0) || k;
  const nowe = SZCZYTY.filter((s) => ile >= s.metry && !stan.szczyty[s.id]);
  for (const s of nowe) stan.szczyty[s.id] = { data: k, dni: ileDni(start, k) + 1, obejrzany: false };
  return nowe;
}

// Dzisiejszy, niedokończony dzień nie przerywa serii. Wczorajszy da się uzupełnić do południa.
export function seria(dane, stan, teraz) {
  const dobry = (k) => !!stan.dni[k] && wynikDnia(dane, stan, k).zaliczony;
  const dzis = kluczDnia(teraz);
  let n = dobry(dzis) ? 1 : 0;
  let k = dodajDni(dzis, -1);
  if (!dobry(k) && teraz.getHours() < 12) k = dodajDni(k, -1);
  while (dobry(k)) { n++; k = dodajDni(k, -1); }
  return n;
}

export function rekordSerii(dane, stan) {
  let rekord = 0, n = 0, poprzedni = null;
  for (const k of dniZWpisami(stan)) {
    if (!wynikDnia(dane, stan, k).zaliczony) continue;
    n = poprzedni && dodajDni(poprzedni, 1) === k ? n + 1 : 1;
    poprzedni = k;
    rekord = Math.max(rekord, n);
  }
  return rekord;
}

const zamroz = (dane, stan, k) => {
  const { procent, minimum, metry: ile } = wynikDnia(dane, stan, k);
  Object.assign(stan.dni[k], { wynik: { procent, minimum }, metry: ile });
};

// Zamyka dzień z listą rzeczy, które były zrobione. Wynik zostaje zamrożony,
// żeby późniejsza zmiana planu nie przepisała historii.
export function zamknijDzien(dane, stan, k, zrobione = null) {
  const d = dzienDoZmiany(stan, k);
  delete d.wynik;
  if (zrobione) for (const z of zadaniaDnia(dane, stan, k).zadania) d.zrobione[z.id] = zrobione.includes(z.id);
  d.zamkniety = true;
  zamroz(dane, stan, k);
  return { ...d.wynik, metry: d.metry, szczyty: zapiszSzczyty(dane, stan, k) };
}

// Minione dni zapisują się same. Wczorajszy czeka do południa, bo da się go jeszcze uzupełnić.
export function domknijMinione(dane, stan, teraz) {
  const dzis = kluczDnia(teraz), wczoraj = dodajDni(dzis, -1);
  const dni = dniZWpisami(stan).filter((k) => k < dzis && !(k === wczoraj && teraz.getHours() < 12) && (!stan.dni[k].wynik || stan.dni[k].metry == null));
  for (const k of dni) zamroz(dane, stan, k);
  if (dni.length) zapiszSzczyty(dane, stan, dni.at(-1));
  return dni.length > 0;
}

export function wczorajDoUzupelnienia(stan, teraz) {
  const k = dodajDni(kluczDnia(teraz), -1);
  return teraz.getHours() < 12 && k >= stan.start && !stan.dni[k]?.zamkniety ? k : null;
}

// „2030-01-05T19:00” jako czas lokalny
function lokalnie(tekst) {
  const [k, g = '0:00'] = tekst.split('T');
  const d = zKlucza(k);
  const [h, m] = g.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

// Pełne doby według kalendarza, więc zmiana czasu niczego nie przesuwa.
function pelneDoby(od, doo) {
  if (doo <= od) return { dni: 0, godziny: 0 };
  let dni = Math.round((Date.UTC(doo.getFullYear(), doo.getMonth(), doo.getDate()) - Date.UTC(od.getFullYear(), od.getMonth(), od.getDate())) / 86400000);
  const kotwica = new Date(od);
  kotwica.setDate(kotwica.getDate() + dni);
  if (kotwica > doo) { dni--; kotwica.setDate(kotwica.getDate() - 1); }
  return { dni, godziny: Math.floor((doo - kotwica) / 3600000) };
}

// Licznik dni od podanej daty. Potknięcie zaczyna nowy odcinek, ale rekord i suma zostają.
export function licznikDni(od, potkniecia, teraz) {
  const start = lokalnie(od);
  const punkty = [start, ...potkniecia.map(lokalnie).filter((d) => d > start && d <= teraz).sort((a, b) => a - b), teraz];
  const odcinki = punkty.slice(1).map((p, i) => pelneDoby(punkty[i], p));
  return {
    ...odcinki.at(-1),
    rekord: Math.max(...odcinki.map((o) => o.dni)),
    suma: odcinki.reduce((s, o) => s + o.dni, 0),
  };
}

const PROGI = [1, 3, 7, 14, 30, 60, 90, 180, 365];
// Wszystko o liczniku naraz: ile dni, ile zostało do progu i ile pieniędzy nie poszło.
export function pelnyLicznik(dane, stan, teraz) {
  const l = licznikZDanych(dane);
  if (!l) return null;
  const n = licznikDni(l.koniec, stan.potkniecia, teraz), i = PROGI.findIndex((p) => n.dni < p);
  const cena = l.cenaOpakowania, ile = l.opakowanTygodniowo;
  const potkniecia = stan.potkniecia.filter((p) => lokalnie(p) > lokalnie(l.koniec)).sort().reverse();
  return {
    nazwa: nazwaLicznika(dane), od: potkniecia[0] || l.koniec, ...n,
    prog: i < 0 ? null : PROGI[i], poprzedniProg: i > 0 ? PROGI[i - 1] : 0,
    // Bez ceny i zużycia w danych kwoty nie zgadujemy.
    oszczednosci: cena > 0 && ile > 0 ? { razem: Math.floor(cena * ile / 7 * n.suma), tygodniowo: cena * ile } : null,
    potkniecia,
  };
}

// Potknięcie to tylko data. Rekord i suma liczą się dalej z całej historii.
export function zapiszPotkniecie(dane, stan, kiedy, teraz) {
  const l = licznikZDanych(dane);
  if (!l || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(kiedy)) return false;
  const d = lokalnie(kiedy);
  if (d <= lokalnie(l.koniec) || d > teraz || stan.potkniecia.includes(kiedy)) return false;
  stan.potkniecia.push(kiedy);
  return true;
}
export const usunPotkniecie = (stan, kiedy) => { stan.potkniecia = stan.potkniecia.filter((p) => p !== kiedy); };

// Licznik w danych poznajemy po budowie: ma koniec i zasady.
export const licznikZDanych = (dane) => Object.values(dane).find((v) => v && typeof v === 'object' && v.koniec && v.zasady) || null;
export const nazwaLicznika = (dane) => {
  const klucz = Object.keys(dane).find((k) => dane[k] === licznikZDanych(dane));
  return dane.cele?.find((c) => c.id === klucz)?.nazwa || 'Dni bez przerwy';
};
