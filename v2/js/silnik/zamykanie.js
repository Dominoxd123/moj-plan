// „Zamknij dzień”: aplikacja zgaduje z planu i z ostatnich dni, człowiek tylko poprawia.
import { dodajDni, naMinuty } from './daty.js';
import { dzienZeStanu } from './stan.js';
import { wynikDnia, zadaniaDnia } from './zadania.js';
import { zamknijDzien } from './postep.js';

const ZWYKLE_TAK = ['rano', 'wieczor', 'zeby', 'sen', 'jedzenie', 'trening', 'korepetycje'];
const PAMIEC_DNI = 21, NAJMNIEJ_PROB = 3;

// Zamykanie dnia wypada 40 minut przed snem. Godzinę snu bierzemy z danych.
export function poraZamkniecia(dane) {
  const m = /^(\d{1,2}:\d{2})/.exec(dane.przerwa?.sen || '');
  return (m ? naMinuty(m[1]) : 23 * 60) - 40;
}

// Jak często robił tę rzecz w ostatnich zamkniętych dniach. null, gdy jeszcze nie wiadomo.
function zwyczaj(stan, k, id) {
  let tak = 0, razem = 0;
  for (let i = 1; i <= PAMIEC_DNI; i++) {
    const d = stan.dni[dodajDni(k, -i)];
    if (!d?.zamkniety || d.zrobione?.[id] === undefined) continue;
    razem++;
    if (d.zrobione[id]) tak++;
  }
  return razem >= NAJMNIEJ_PROB ? tak / razem : null;
}

export function zgadnij(dane, stan, k) {
  const { zadania, plan } = zadaniaDnia(dane, stan, k);
  const zapisane = dzienZeStanu(stan, k).zrobione || {};
  return zadania.map((z) => {
    if (zapisane[z.id] !== undefined) return { ...z, zrobione: zapisane[z.id], zgadniete: false };
    const czesto = z.blok ? null : zwyczaj(stan, k, z.id);
    const wPlanie = ZWYKLE_TAK.includes(z.id) || (z.id === 'blokNauki' ? plan.rodzaj === 'szkola' : z.od != null);
    return { ...z, zrobione: z.blok ? false : czesto != null ? czesto >= 0.5 : wPlanie, zgadniete: true };
  });
}

// Wynik, jaki dałby dzień z taką listą, bez zapisywania czegokolwiek.
export function przymierz(dane, stan, k, zrobione) {
  const kopia = { ...stan, szczyty: { ...stan.szczyty }, dni: { ...stan.dni, [k]: structuredClone(stan.dni[k] || { zrobione: {} }) } };
  zamknijDzien(dane, kopia, k, zrobione);
  return wynikDnia(dane, kopia, k);
}
