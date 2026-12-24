import { dodajDni, dzienTygodnia, tydzien } from './daty.js';
import { dzienDoZmiany } from './stan.js';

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

// „Jedzenie według planu” zaznaczone na ekranie Dziś znaczy, że zjedzone jest wszystko,
// chyba że przy posiłku jest osobny zapis.
const czyZjedzony = (dzien, pora) => dzien.zjedzone?.[pora] ?? !!dzien.zrobione?.jedzenie;

// Posiłki dnia: jadłospis, a na wierzchu zamiany zrobione na ten dzień.
export function posilkiDnia(dane, k, dzien = {}) {
  const plan = dane.jadlospis[dzienTygodnia(k)];
  return PORY.map(([pora, nazwaPory]) => {
    const zmieniony = !!dzien.zamiany && pora in dzien.zamiany;
    const id = zmieniony ? idPosilku(dane, dzien.zamiany[pora]) : plan[pora];
    return id && {
      pora, nazwaPory, id, zmieniony,
      nazwa: dane.posilki[id].nazwa,
      zjedzone: czyZjedzony(dzien, pora),
      suma: sumaPosilku(dane, id),
    };
  }).filter(Boolean);
}

export function sumaDnia(dane, k, dzien = {}, { tylkoZjedzone = false } = {}) {
  return posilkiDnia(dane, k, dzien)
    .filter((p) => !tylkoZjedzone || p.zjedzone)
    .reduce((s, p) => dodaj(s, p.suma), zero(dane));
}

// Pory bez posiłku: w planie nic nie ma albo ktoś zrezygnował.
export const wolnePory = (dane, k, dzien = {}) => {
  const zajete = posilkiDnia(dane, k, dzien).map((p) => p.pora);
  return PORY.filter(([pora]) => !zajete.includes(pora)).map(([pora, nazwa]) => ({ pora, nazwa, zPlanu: dane.jadlospis[dzienTygodnia(k)][pora] || null }));
};

// Święta i podobne dni, w których jedzenia się nie liczy.
export function bezLiczenia(dane, k) {
  const b = dane.kuchnia?.bezLiczenia;
  return b && k >= b.od && k <= b.do ? b.opis : null;
}
export const dniLiczone = (dane, k) => tydzien(k).filter((d) => !bezLiczenia(dane, d));

// Średnia z dni, które się liczą. W zwykłym tygodniu to siedem dni.
export function sredniaTygodnia(dane, k, dni = {}) {
  const s = zero(dane), liczone = dniLiczone(dane, k);
  for (const d of liczone) dodaj(s, sumaDnia(dane, d, dni[d]));
  for (const id in s) s[id] /= liczone.length || 1;
  return s;
}

// Dla górnej granicy (sód, cukry) mniej znaczy lepiej.
export function stanMikro(norma, ile) {
  const p = ile / norma.norma;
  if (norma.typ === 'max') return p <= 1 ? 'dobrze' : p <= 1.2 ? 'prawie' : 'za duzo';
  return p >= 1 ? 'dobrze' : p >= 0.8 ? 'prawie' : 'za malo';
}

const KOLEJNOSC_STANOW = ['za malo', 'za duzo', 'prawie', 'dobrze'];
// Wszystkie mikroskładniki ze stanem. Na początku to, co warto poprawić.
export const mikroskladniki = (dane, wartosci) => dane.normyMikro
  .map((n) => ({ ...n, ile: wartosci[n.id], procent: Math.round(100 * wartosci[n.id] / n.norma), stan: stanMikro(n, wartosci[n.id]) }))
  .sort((a, b) => KOLEJNOSC_STANOW.indexOf(a.stan) - KOLEJNOSC_STANOW.indexOf(b.stan));

// Które produkty dają najwięcej składnika. Dla kilku dni to średnia na dzień.
export function zrodlaSkladnika(dane, klucze, id, dni = {}) {
  const ile = {}, lista = [klucze].flat();
  for (const k of lista) {
    for (const p of posilkiDnia(dane, k, dni[k])) {
      for (const s of dane.posilki[p.id].skladniki) {
        ile[s.produkt] = (ile[s.produkt] || 0) + wartosciPorcji(dane, s.produkt, s.g)[id] / lista.length;
      }
    }
  }
  return Object.entries(ile).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
    .map(([produkt, wartosc]) => ({ produkt, wartosc }));
}

// Co z listy produktów najbardziej podniesie składnik: zwykła porcja z posiłków i ile daje.
export function coPodniesie(dane, id, ile = 4) {
  // Mniej niż 5% normy z porcji to żadna podpowiedź.
  const prog = 0.05 * dane.normyMikro.find((n) => n.id === id).norma, porcje = {};
  for (const p of Object.values(dane.posilki)) for (const s of p.skladniki) if (!(porcje[s.produkt]?.g >= s.g)) porcje[s.produkt] = s;
  return Object.values(porcje).map((s) => ({ produkt: s.produkt, porcja: s.wyglada || `${String(s.g).replace('.', ',')} g`, wartosc: wartosciPorcji(dane, s.produkt, s.g)[id] }))
    .filter((x) => x.wartosc >= prog).sort((a, b) => b.wartosc - a.wartosc).slice(0, ile);
}

// Produkty z jadłospisu, dla których w danych nie ma tej wartości. W sumie liczą się jako zero.
export function bezWartosci(dane, id) {
  const uzyte = new Set(Object.values(dane.jadlospis).flatMap((d) => Object.values(d)).filter(Boolean).flatMap((p) => dane.posilki[p].skladniki.map((s) => s.produkt)));
  return [...uzyte].filter((p) => dane.produkty[p].mikro?.[id] == null);
}

// Zapisuje, co zjedzone. Komplet posiłków to zarazem „Jedzenie według planu” na ekranie Dziś.
export function ustawZjedzone(dane, stan, k, pora, wartosc) {
  const d = dzienDoZmiany(stan, k), posilki = posilkiDnia(dane, k, d);
  const bylo = posilki.length > 0 && posilki.every((p) => p.zjedzone);
  d.zjedzone = { ...d.zjedzone, ...Object.fromEntries(posilki.map((p) => [p.pora, p.zjedzone])) };
  for (const p of posilki) if (pora === 'wszystko' || p.pora === pora) d.zjedzone[p.pora] = wartosc ?? !p.zjedzone;
  const jest = posilki.length > 0 && posilki.every((p) => d.zjedzone[p.pora]);
  if (jest !== bylo) { (d.zrobione ||= {}).jedzenie = jest; delete d.wynik; }
  return jest;
}

// id posiłku, null (nic nie jem) albo undefined (powrót do planu).
export function zamienPosilek(dane, stan, k, pora, id) {
  const d = dzienDoZmiany(stan, k), zPlanu = dane.jadlospis[dzienTygodnia(k)][pora] || null;
  d.zamiany = { ...d.zamiany };
  if (id === undefined || id === zPlanu) delete d.zamiany[pora]; else d.zamiany[pora] = id;
  if (!Object.keys(d.zamiany).length) delete d.zamiany;
}

// Co dziś ugotować i co wieczorem przełożyć z zamrażarki na jutro.
export function kuchniaDnia(dane, k) {
  const { gotowanie = [], rozmrazanie = {} } = dane.kuchnia || {}, dt = dzienTygodnia(k);
  return {
    gotowanie: bezLiczenia(dane, k) ? [] : gotowanie.filter((g) => g.dzien === dt),
    rozmrazanie: bezLiczenia(dane, dodajDni(k, 1)) ? null : rozmrazanie[dt] || null,
  };
}
