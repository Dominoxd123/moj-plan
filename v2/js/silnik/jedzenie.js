import { dzienTygodnia, tydzien } from './daty.js';

export const PORY = [
  ['sniadanie', 'Śniadanie'],
  ['drugieSniadanie', 'Drugie śniadanie'],
  ['obiad', 'Obiad'],
  ['przekaska', 'Przekąska'],
  ['kolacja', 'Kolacja'],
];
const MAKRO = ['kcal', 'bialko', 'wegle', 'tluszcz'];
// Stara wersja zapisywała posiłki jedną literą, w tej samej kolejności co lista w danych.
const STARE_KODY = 'JOKBMTPGL';

const skladnikiOdzywcze = (dane) => [...MAKRO, ...dane.normyMikro.map((n) => n.id)];
const zero = (dane) => Object.fromEntries(skladnikiOdzywcze(dane).map((id) => [id, 0]));

function dodaj(suma, ile) {
  for (const id in suma) suma[id] += ile[id] || 0;
  return suma;
}

export function wartosciPorcji(dane, produkt, gramy) {
  const p = dane.produkty[produkt];
  if (!p) throw new Error(`Brak produktu: ${produkt}`);
  const w = zero(dane);
  for (const id in w) w[id] = ((MAKRO.includes(id) ? p[id] : p.mikro?.[id]) || 0) * gramy / 100;
  return w;
}

export function sumaPosilku(dane, id) {
  const suma = zero(dane);
  if (!id) return suma;
  if (!dane.posilki[id]) throw new Error(`Brak posiłku: ${id}`);
  for (const s of dane.posilki[id].skladniki) dodaj(suma, wartosciPorcji(dane, s.produkt, s.g));
  return suma;
}

export function idPosilku(dane, kod) {
  if (kod === 'X' || kod == null) return null;
  if (dane.posilki[kod]) return kod;
  const i = STARE_KODY.indexOf(kod);
  return (i >= 0 && Object.keys(dane.posilki)[i]) || null;
}

// Posiłki dnia: jadłospis, a na wierzchu zamiany zrobione na ten dzień.
export function posilkiDnia(dane, k, dzien = {}) {
  const plan = dane.jadlospis[dzienTygodnia(k)];
  return PORY.map(([pora, nazwaPory]) => {
    const zmieniony = !!dzien.zamiany && pora in dzien.zamiany;
    const id = zmieniony ? idPosilku(dane, dzien.zamiany[pora]) : plan[pora];
    return id && {
      pora, nazwaPory, id, zmieniony,
      nazwa: dane.posilki[id].nazwa,
      zjedzone: !!dzien.zjedzone?.[pora],
      suma: sumaPosilku(dane, id),
    };
  }).filter(Boolean);
}

export function sumaDnia(dane, k, dzien = {}, { tylkoZjedzone = false } = {}) {
  return posilkiDnia(dane, k, dzien)
    .filter((p) => !tylkoZjedzone || p.zjedzone)
    .reduce((s, p) => dodaj(s, p.suma), zero(dane));
}

export function sredniaTygodnia(dane, k, dni = {}) {
  const s = zero(dane);
  for (const d of tydzien(k)) dodaj(s, sumaDnia(dane, d, dni[d]));
  for (const id in s) s[id] /= 7;
  return s;
}

// Dla górnej granicy (sód, cukry) mniej znaczy lepiej.
export function stanMikro(norma, ile) {
  const p = ile / norma.norma;
  if (norma.typ === 'max') return p <= 1 ? 'dobrze' : p <= 1.2 ? 'prawie' : 'za duzo';
  return p >= 1 ? 'dobrze' : p >= 0.8 ? 'prawie' : 'za malo';
}

export function zrodlaSkladnika(dane, k, id, dzien = {}) {
  const ile = {};
  for (const p of posilkiDnia(dane, k, dzien)) {
    for (const s of dane.posilki[p.id].skladniki) {
      ile[s.produkt] = (ile[s.produkt] || 0) + wartosciPorcji(dane, s.produkt, s.g)[id];
    }
  }
  return Object.entries(ile).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
    .map(([produkt, wartosc]) => ({ produkt, wartosc }));
}
