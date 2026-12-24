// Wszystko, co zakładka Pieniądze ma do pokazania, bez HTML.
import { kluczDnia, opisDaty } from '../silnik/daty.js';
import { ZAROBKI, kasa, polowanie } from '../silnik/kasa.js';
import { zakupy } from '../silnik/zakupy.js';
import { naCoDzien, sciezki, sprawy } from '../silnik/cele.js';

export const NA_POCZATEK = 6;
export const budzetNaUbrania = (budzety) => budzety.find((b) => /ubra/i.test(b.nazwa)) || null;

export function modelKasy({ dane, stan, teraz, widok }) {
  const dzis = kluczDnia(teraz), k = kasa(dane, stan);
  return {
    dzis, data: opisDaty(dzis), zakladka: widok.zakladka, typ: widok.typ, wpisana: widok.kwota, edycja: widok.edycja, calaHistoria: widok.historia,
    kasa: k, zarobki: ZAROBKI, polowanie: polowanie(dane, stan), ubrania: budzetNaUbrania(k.budzety), zakupy: zakupy(dane, stan, dzis).tydzien,
    sciezki: sciezki(dane, stan), sprawy: sprawy(dane, stan), naCoDzien: naCoDzien(dane),
  };
}
