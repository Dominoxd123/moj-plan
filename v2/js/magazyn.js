// Zapis na urządzeniu. Starych kluczy tylko używamy do odczytu, nigdy ich nie zmieniamy ani nie kasujemy.
import { kluczDnia } from './silnik/daty.js';
import { KLUCZ_NAJSTARSZY, KLUCZ_STARY, przeniesStare } from './silnik/migracja.js';
import { uzupelnijStan } from './silnik/stan.js';

const STAN = 'mojplan-v2', DANE = 'mojplan-v2-dane';

function czytaj(magazyn, klucz) {
  try { return JSON.parse(magazyn.getItem(klucz)); } catch { return null; }
}

export { STAN as KLUCZ_STANU };

export function wczytaj(magazyn, teraz = new Date()) {
  const dane = czytaj(magazyn, DANE);
  const zapisany = czytaj(magazyn, STAN);
  // Nieczytelny zapis odkładamy na bok, zamiast nadpisać go pustym.
  if (!zapisany && magazyn.getItem(STAN)) magazyn.setItem(`${STAN}-uszkodzony`, magazyn.getItem(STAN));
  const stan = zapisany ? uzupelnijStan(zapisany)
    : przeniesStare(czytaj(magazyn, KLUCZ_STARY), kluczDnia(teraz), czytaj(magazyn, KLUCZ_NAJSTARSZY));
  return { dane, stan };
}
export const zapiszStan = (magazyn, stan) => magazyn.setItem(STAN, JSON.stringify(stan));
export const zapiszDane = (magazyn, dane) => magazyn.setItem(DANE, JSON.stringify(dane));
