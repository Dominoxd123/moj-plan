// Wszystko, co zakładka Jedzenie ma do pokazania, bez HTML.
import { DNI_PELNE, dzienTygodnia, DNI, kluczDnia, opisDaty } from '../silnik/daty.js';
import { bezLiczenia, dniLiczone, kuchniaDnia, mikroskladniki, posilkiDnia, sredniaTygodnia, sumaDnia, wolnePory } from '../silnik/jedzenie.js';
import { najblizsza, zakupy } from '../silnik/zakupy.js';
import { dzienZeStanu } from '../silnik/stan.js';

const NAZWY_MAKRO = [['bialko', 'Białko'], ['wegle', 'Węglowodany'], ['tluszcz', 'Tłuszcz']];
const TYDZIEN = ['pon', 'wt', 'sr', 'czw', 'pt', 'sob', 'ndz'];

export const wartosciMikro = (dane, stan, klucz, tryb) => (tryb === 'dzien'
  ? sumaDnia(dane, klucz, dzienZeStanu(stan, klucz)) : sredniaTygodnia(dane, klucz, stan.dni));
export const kluczeMikro = (dane, klucz, tryb) => (tryb === 'dzien' ? [klucz] : dniLiczone(dane, klucz));

export function modelJedzenia({ dane, stan, teraz, klucz, widok }) {
  const dzis = kluczDnia(teraz), dzien = dzienZeStanu(stan, klucz);
  const swieto = bezLiczenia(dane, klucz);
  const posilki = posilkiDnia(dane, klucz, dzien).map((p) => ({ ...p, ...dane.posilki[p.id], braki: dane.posilki[p.id].skladniki.some((s) => dane.produkty[s.produkt].kcal == null) }));
  const plan = sumaDnia(dane, klucz, dzien), zjedzone = sumaDnia(dane, klucz, dzien, { tylkoZjedzone: true });
  const cel = dane.cele?.find((c) => c.id === 'jedzenie');
  const tryb = swieto ? 'tydzien' : widok.mikro, liczone = dniLiczone(dane, klucz).length;
  const z = zakupy(dane, stan, dzis), najblizsze = najblizsza(dzis);
  return {
    klucz, dzis, czyDzis: klucz === dzis, przyszly: klucz > dzis, data: opisDaty(klucz), swieto,
    zakladka: widok.zakladka, posilki, wolne: swieto ? [] : wolnePory(dane, klucz, dzien),
    komplet: posilki.length > 0 && posilki.every((p) => p.zjedzone),
    plan, zjedzone, celKcal: cel?.kcal || null, celBialko: cel?.bialkoG || null,
    makro: NAZWY_MAKRO.map(([id, nazwa]) => ({ id, nazwa, plan: plan[id], zjedzone: zjedzone[id] })),
    mikro: liczone || tryb === 'dzien' ? mikroskladniki(dane, wartosciMikro(dane, stan, klucz, tryb)) : [], tryb, liczone,
    kuchnia: { ...kuchniaDnia(dane, klucz), zasady: dane.kuchnia?.zasady || [],
      tydzien: TYDZIEN.map((d) => ({ dzien: DNI_PELNE[DNI.indexOf(d)], dzis: d === dzienTygodnia(klucz), gotowanie: (dane.kuchnia?.gotowanie || []).filter((g) => g.dzien === d), rozmrazanie: dane.kuchnia?.rozmrazanie?.[d] })).filter((d) => d.gotowanie.length || d.rozmrazanie) },
    zakupy: z, najblizsze: z.listy.find((l) => l.id === najblizsze), czyDzisZakupy: { sobota: 'sob', sroda: 'sr' }[najblizsze] === dzienTygodnia(dzis),
    lista: widok.lista || najblizsze, edycja: widok.edycja,
  };
}
