// Lista zakupów: ceny i ilości z danych, a na wierzchu poprawki człowieka.
import { dzienTygodnia, ileDni } from './daty.js';
import { parsujLiczbe } from './liczby.js';

export const LISTY = [['sobota', 'Sobota'], ['sroda', 'Środa'], ['zapasy', 'Zapasy']];
// Odhaczone znika samo po kilku dniach, więc przed następnymi zakupami lista jest znowu pusta.
const WAZNE_DNI = 5;

// Na którą listę teraz patrzeć: najbliższe zakupy, licząc dzisiaj.
export const najblizsza = (k) => (['ndz', 'pon', 'wt', 'sr'].includes(dzienTygodnia(k)) ? 'sroda' : 'sobota');

const poprawka = (mapa, id, zPlanu, miejsca) => parsujLiczbe(mapa?.[id], miejsca) ?? zPlanu ?? null;
const kupione = (v, dzis) => v === true || (typeof v === 'string' && ileDni(v, dzis) < WAZNE_DNI);

function pozycja(stan, x, dzis) {
  const { ilosci, ceny } = stan.zakupy;
  const ilosc = poprawka(ilosci, x.id, x.ilosc, 3), cena = poprawka(ceny, x.id, x.cena, 2);
  return {
    ...x, ilosc, cena, iloscZPlanu: x.ilosc, cenaZPlanu: x.cena,
    zmieniona: ilosc !== x.ilosc || cena !== x.cena,
    kupione: kupione(stan.zakupy.kupione[x.id], dzis),
    // Koszt na tydzień. Zapasy starczają na dłużej, więc tu jest tylko ich część.
    koszt: (ilosc || 0) * (cena || 0),
    tygodnie: x.kiedy === 'zapasy' && ilosc > 0 ? Math.max(1, Math.round(1 / ilosc)) : null,
  };
}

const suma = (lista, ile) => Math.round(100 * lista.reduce((s, x) => s + ile(x), 0)) / 100;

export function zakupy(dane, stan, dzis) {
  const wszystko = (dane.zakupy?.lista || []).map((x) => pozycja(stan, x, dzis));
  const listy = LISTY.map(([id, nazwa]) => {
    const lista = wszystko.filter((x) => x.kiedy === id), zapasy = id === 'zapasy';
    const wKoszyku = lista.filter((x) => x.kupione), zostalo = lista.filter((x) => !x.kupione);
    return {
      id, nazwa, lista, ileZostalo: zostalo.length,
      // Zapasy kupuje się w całych opakowaniach i tylko te, które się kończą.
      razem: zapasy ? suma(wKoszyku, (x) => x.cena || 0) : suma(lista, (x) => x.koszt),
      zostalo: zapasy ? 0 : suma(zostalo, (x) => x.koszt),
      naTydzien: suma(lista, (x) => x.koszt),
    };
  });
  const tydzien = suma(wszystko, (x) => x.koszt), budzet = dane.zakupy?.budzetTygodniowy ?? null;
  return { listy, tydzien, budzet, roznica: budzet == null ? null : Math.round(100 * (tydzien - budzet)) / 100 };
}

export function przelaczKupione(stan, id, dzis) {
  const { kupione: k } = stan.zakupy;
  if (kupione(k[id], dzis)) delete k[id]; else k[id] = dzis;
}
export function odznaczListe(dane, stan, lista) {
  for (const x of dane.zakupy.lista) if (x.kiedy === lista) delete stan.zakupy.kupione[x.id];
}

// Puste pole wraca do wartości z planu. Zwraca false, gdy wpis nie jest liczbą.
export function poprawZakup(dane, stan, id, pole, tekst) {
  const mapa = stan.zakupy[pole === 'cena' ? 'ceny' : 'ilosci'], x = dane.zakupy.lista.find((z) => z.id === id);
  if (!String(tekst).trim()) { delete mapa[id]; return true; }
  const v = parsujLiczbe(tekst, pole === 'cena' ? 2 : 3);
  if (v == null || v < 0) return false;
  if (v === x[pole]) delete mapa[id]; else mapa[id] = v;
  return true;
}
