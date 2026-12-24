import { dodajDni, kluczDnia, zKlucza } from './daty.js';
import { dzienDoZmiany } from './stan.js';
import { wynikDnia } from './zadania.js';

// Progi w śrubkach. Zwykły dzień daje 1–2, więc pierwszy moduł jest po ok. 5 dniach, a głos po ok. 3 miesiącach.
export const MODULY = [
  { id: 'podstawa', nazwa: 'Podstawa', prog: 6 },
  { id: 'szyja', nazwa: 'Szyja', prog: 16 },
  { id: 'szczeka', nazwa: 'Szczęka', prog: 28 },
  { id: 'okoLewe', nazwa: 'Lewe oko', prog: 41 },
  { id: 'okoPrawe', nazwa: 'Prawe oko', prog: 54 },
  { id: 'czaszka', nazwa: 'Czaszka', prog: 69 },
  { id: 'serwa', nazwa: 'Serwa', prog: 85 },
  { id: 'mozg', nazwa: 'Mózg', prog: 102 },
  { id: 'glos', nazwa: 'Głos', prog: 120 },
];

const dniZWpisami = (stan) => Object.keys(stan.dni).sort();

// Zdobytych śrubek się nie traci, nawet gdy później zmieni się wpis albo plan.
export function srubki(dane, stan) {
  const suma = dniZWpisami(stan).reduce((s, k) => s + wynikDnia(dane, stan, k).srubki, 0);
  return Math.max(suma, stan.srubkiMax || 0);
}

export function moduly(ile) {
  const lista = MODULY.map((m) => ({ ...m, zdobyty: ile >= m.prog }));
  const i = lista.findIndex((m) => !m.zdobyty);
  const nastepny = i < 0 ? null : lista[i];
  const poprzedniProg = i > 0 ? lista[i - 1].prog : 0;
  return {
    lista, nastepny,
    brakuje: nastepny ? nastepny.prog - ile : 0,
    postep: nastepny ? (ile - poprzedniProg) / (nastepny.prog - poprzedniProg) : 1,
  };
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

// Zamknięcie zamraża wynik, żeby późniejsza zmiana planu nie przepisała historii.
export function zamknijDzien(dane, stan, k) {
  const { procent, minimum } = wynikDnia(dane, stan, k);
  Object.assign(dzienDoZmiany(stan, k), { zamkniety: true, wynik: { procent, minimum } });
  stan.srubkiMax = srubki(dane, stan);
  return { procent, minimum };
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

// Licznik w danych poznajemy po budowie: ma koniec i zasady.
export const licznikZDanych = (dane) => Object.values(dane).find((v) => v && typeof v === 'object' && v.koniec && v.zasady) || null;
export const nazwaLicznika = (dane) => {
  const klucz = Object.keys(dane).find((k) => dane[k] === licznikZDanych(dane));
  return dane.cele?.find((c) => c.id === klucz)?.nazwa || 'Dni bez przerwy';
};
