import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { dodajDni } from '../js/silnik/daty.js';
import { przelacz, pustyStan, zapiszWpis } from '../js/silnik/stan.js';
import { faza, wynikDnia, zadaniaDnia } from '../js/silnik/zadania.js';
import { SZCZYTY, domknijMinione, droga, licznikZDanych, metry, nazwaLicznika, rekordSerii, seria, wczorajDoUzupelnienia, zamknijDzien } from '../js/silnik/postep.js';
import { poraZamkniecia, przymierz, zgadnij } from '../js/silnik/zamykanie.js';
import { propozycje, ratunek, wrzuc, wyjmij, wylosuj } from '../js/silnik/sloik.js';

const dane = przyklad();
const START = '2030-01-07';
const pelny = () => { const s = pustyStan('2030-01-01'); s.ustawienia.pominPierwszeDni = true; return s; };
const zrob = (s, k, ...id) => id.forEach((x) => { if (!s.dni[k]?.zrobione?.[x]) przelacz(s, k, x); });
const minimum = (s, k) => zrob(s, k, 'sen', 'jedzenie', 'oczy', 'zeby');

test('pierwsze 7 dni: dokładnie 3 rzeczy, każdego dnia', () => {
  const s = pustyStan(START);
  for (let i = 0; i < 7; i++) assert.equal(zadaniaDnia(dane, s, dodajDni(START, i)).zadania.length, 3);
});

test('po 5 z 7 dni odblokowuje się po jednym obszarze na tydzień', () => {
  const s = pustyStan(START);
  for (let i = 0; i < 5; i++) zrob(s, dodajDni(START, i), 'wieczor', 'sen');
  assert.equal(faza(s, dodajDni(START, 6)).pierwszeDni, true);
  assert.deepEqual(faza(s, dodajDni(START, 7)).obszary, ['cialo']);
  assert.deepEqual(faza(s, dodajDni(START, 14)).obszary, ['cialo', 'wyglad']);
  assert.equal(faza(s, dodajDni(START, 28)).obszary.length, 4);
  // Za mało zaliczonych: dalej trzy rzeczy, a pominięcie w ustawieniach działa od razu
  const wolniej = pustyStan(START);
  assert.equal(faza(wolniej, dodajDni(START, 20)).pierwszeDni, true);
  wolniej.ustawienia.pominPierwszeDni = true;
  assert.equal(faza(wolniej, START).obszary.length, 4);
});

test('samo minimum trzyma serię i daje co najmniej 50 m, także w trybie tylko minimum', () => {
  const s = pelny();
  minimum(s, '2030-01-07');
  minimum(s, '2030-01-08');
  s.dni['2030-01-08'].tylkoMinimum = true;
  minimum(s, '2030-01-09');
  assert.equal(zadaniaDnia(dane, s, '2030-01-08').zadania.length, 4);
  assert.equal(seria(dane, s, new Date(2030, 0, 9, 20)), 3);
  assert.ok(wynikDnia(dane, s, '2030-01-09').procent < 50);
  assert.deepEqual(['2030-01-07', '2030-01-08', '2030-01-09'].map((k) => wynikDnia(dane, s, k).metry), [50, 100, 50]);
  assert.equal(metry(dane, s), 200);
});

test('cały dzień to 100% i 100 m', () => {
  const s = pelny(), k = '2030-01-09';
  zrob(s, k, ...zadaniaDnia(dane, s, k).zadania.map((z) => z.id));
  const w = wynikDnia(dane, s, k);
  assert.deepEqual([w.procent, w.metry, w.zaliczony], [100, 100, true]);
});

test('obszary wypełniają się proporcjonalnie', () => {
  const s = pelny(), k = '2030-01-09';
  zrob(s, k, 'mowa');
  const w = wynikDnia(dane, s, k);
  assert.equal(w.czesci.glowa, 0.5);
  assert.equal(w.czesci.cialo, 0);
});

test('w przerwie liczą się 4 bloki, a kolejne nie zaniżają wyniku', () => {
  const s = pelny(), k = '2030-02-04';
  zrob(s, k, ...zadaniaDnia(dane, s, k).zadania.filter((z) => !z.blok).map((z) => z.id), 'b-trad', 'b-robot', 'b-czyt', 'b-mowa');
  assert.equal(wynikDnia(dane, s, k).procent, 100);
  zrob(s, k, 'b-matma');
  assert.equal(wynikDnia(dane, s, k).procent, 100);
});

test('to, co wypadło przez opóźnienie, nie zaniża dnia', () => {
  const s = pelny(), k = '2030-01-09';
  const przed = zadaniaDnia(dane, s, k).zadania.length;
  s.dni[k] = { zrobione: {}, opoznienia: [{ teraz: 500, ile: 60 }, { teraz: 540, ile: 30 }] };
  const po = zadaniaDnia(dane, s, k);
  assert.ok(po.zadania.length < przed);
  assert.ok(!po.zadania.some((z) => z.id === 'robot'));
});

test('dziś i wczoraj do południa nie przerywają serii', () => {
  const s = pelny();
  minimum(s, '2030-01-07');
  assert.equal(seria(dane, s, new Date(2030, 0, 8, 22)), 1);
  assert.equal(seria(dane, s, new Date(2030, 0, 9, 9)), 1);
  assert.equal(seria(dane, s, new Date(2030, 0, 9, 13)), 0);
  assert.equal(rekordSerii(dane, s), 1);
});

test('zapisanych metrów się nie traci, a poprawka po zamknięciu działa', () => {
  const s = pelny(), k = '2030-01-09';
  minimum(s, k);
  assert.equal(zamknijDzien(dane, s, k).metry, 50);
  przelacz(s, k, 'sen');
  assert.equal(wynikDnia(dane, s, k).minimum, false);
  assert.equal(metry(dane, s), 50);
  zrob(s, k, ...zadaniaDnia(dane, s, k).zadania.map((z) => z.id));
  assert.equal(metry(dane, s), 100);
});

test('zmiana planu nie przepisuje zamkniętych dni', () => {
  const s = pelny(), k = '2030-01-09';
  zamknijDzien(dane, s, k, ['sen', 'jedzenie', 'oczy', 'zeby', 'robot']);
  const przed = wynikDnia(dane, s, k).procent;
  const inne = przyklad();
  inne.tydzienSzkolny.dni.sr = inne.tydzienSzkolny.dni.sob;
  assert.equal(wynikDnia(inne, s, k).procent, przed);
});

test('droga: ile jest i ile do następnego szczytu', () => {
  assert.deepEqual([droga(0).cel.id, droga(0).brakuje], ['wiezyca', 329]);
  assert.deepEqual([droga(329).cel.id, droga(329).brakuje, droga(329).postep], ['sniezka', 1274, 0]);
  assert.equal(droga(9000).cel, null);
  assert.deepEqual(SZCZYTY.map((x) => x.metry), [329, 1603, 2499, 4806, 8849]);
});

test('zdobycie szczytu zapisuje datę i liczbę dni, tylko raz', () => {
  const s = pelny();
  let nowe = [];
  for (let i = 0; i < 4; i++) {
    const k = dodajDni(START, i);
    nowe = zamknijDzien(dane, s, k, zadaniaDnia(dane, s, k).zadania.map((z) => z.id)).szczyty;
    assert.equal(nowe.length, i === 3 ? 1 : 0);
  }
  assert.deepEqual(s.szczyty.wiezyca, { data: dodajDni(START, 3), dni: 4, obejrzany: false });
  assert.equal(zamknijDzien(dane, s, dodajDni(START, 4), ['sen']).szczyty.length, 0);
});

test('minione dni zapisują się same, a wczorajszy czeka do południa', () => {
  const s = pelny();
  minimum(s, '2030-01-07');
  minimum(s, '2030-01-08');
  assert.equal(domknijMinione(dane, s, new Date(2030, 0, 9, 9)), true);
  assert.equal(s.dni['2030-01-07'].metry, 50);
  assert.equal(s.dni['2030-01-08'].wynik, undefined);
  assert.equal(wczorajDoUzupelnienia(s, new Date(2030, 0, 9, 9)), '2030-01-08');
  assert.equal(wczorajDoUzupelnienia(s, new Date(2030, 0, 9, 12)), null);
  domknijMinione(dane, s, new Date(2030, 0, 9, 12));
  assert.equal(s.dni['2030-01-08'].metry, 50);
  assert.equal(domknijMinione(dane, s, new Date(2030, 0, 9, 13)), false);
  // Pierwszego dnia nie ma czego uzupełniać
  assert.equal(wczorajDoUzupelnienia(pustyStan('2030-01-09'), new Date(2030, 0, 9, 9)), null);
});

test('zamykanie dnia zgaduje z planu, a zaznaczone i odznaczone zostawia', () => {
  const s = pelny(), k = '2030-01-09';
  przelacz(s, k, 'mowa');
  przelacz(s, k, 'trading');
  przelacz(s, k, 'trading');
  const z = Object.fromEntries(zgadnij(dane, s, k).map((x) => [x.id, x]));
  assert.deepEqual([z.mowa.zrobione, z.mowa.zgadniete], [true, false]);
  assert.deepEqual([z.trading.zrobione, z.trading.zgadniete], [false, false]);
  assert.deepEqual([z.trening.zrobione, z.robot.zrobione, z.oczy.zrobione], [true, true, false]);
  // Przymiarka niczego nie zapisuje
  assert.equal(przymierz(dane, s, k, ['sen', 'jedzenie', 'oczy', 'zeby']).metry, 50);
  assert.equal(s.dni[k].zamkniety, undefined);
  // W przerwie nie zmyśla bloków
  assert.ok(zgadnij(dane, s, '2030-02-04').filter((x) => x.blok).every((x) => !x.zrobione));
});

test('zamykanie uczy się zwyczajów z ostatnich dni', () => {
  const s = pelny();
  for (let i = 0; i < 3; i++) zamknijDzien(dane, s, dodajDni(START, i), ['oczy']);
  const z = Object.fromEntries(zgadnij(dane, s, dodajDni(START, 3)).map((x) => [x.id, x.zrobione]));
  assert.deepEqual([z.oczy, z.robot, z.sen], [true, false, false]);
});

test('w pierwszych dniach zamknięcie to 3 rzeczy', () => {
  const s = pustyStan(START);
  assert.deepEqual(zgadnij(dane, s, START).map((x) => x.zrobione), [true, true, true]);
  assert.equal(zamknijDzien(dane, s, START, ['wieczor', 'sen']).metry, 67);
  assert.equal(wynikDnia(dane, s, START).zaliczony, true);
});

test('słoik: fakty proponuje raz, własne wpisy zostają', () => {
  const s = pelny(), teraz = new Date(2030, 0, 9, 22);
  zamknijDzien(dane, s, '2030-01-09', zadaniaDnia(dane, s, '2030-01-09').zadania.map((z) => z.id));
  const p = propozycje(dane, s, teraz);
  assert.deepEqual(p.map((x) => x.fakt), ['licznik-7', 'pelny-dzien']);
  assert.equal(p[0].tekst, '7 dni bez cukierków');
  wrzuc(s, p[0].tekst, p[0].data, p[0].fakt);
  assert.equal(wrzuc(s, p[0].tekst, p[0].data, p[0].fakt), null);
  assert.equal(wrzuc(s, '   ', '2030-01-09'), null);
  assert.deepEqual(propozycje(dane, s, teraz).map((x) => x.fakt), ['pelny-dzien']);
  wyjmij(s, s.sloik[0].id);
  assert.deepEqual(propozycje(dane, s, teraz).map((x) => x.fakt), ['pelny-dzien']);
  assert.equal(wylosuj(s), null);
  const a = wrzuc(s, 'Zimny prysznic', '2030-01-09'), b = wrzuc(s, 'Bieg w deszczu', '2030-01-09');
  assert.equal(wylosuj(s, a.id, () => 0).id, b.id);
  assert.deepEqual(ratunek(dane), { kroki: ['woda', 'spacer'], pomoc: 'Pomoc: zadzwoń do kogoś.' });
});

test('wpis wagi z przecinkiem i kropką, pusty kasuje', () => {
  const s = pelny();
  assert.equal(zapiszWpis(s, START, 'waga', '71,3'), zapiszWpis(s, START, 'waga', '71.3'));
  assert.equal(s.dni[START].wpisy.waga, 71.3);
  assert.equal(zapiszWpis(s, START, 'waga', ''), null);
});

test('licznik dni bierze nazwę z danych', () => {
  assert.equal(licznikZDanych(dane).koniec, '2030-01-01T12:00');
  assert.equal(nazwaLicznika(dane), 'Dni bez cukierków');
});

test('pora zamykania wypada 40 minut przed snem', () => {
  assert.equal(poraZamkniecia({ przerwa: { sen: '23:10–7:00' } }), 22 * 60 + 30);
  assert.equal(poraZamkniecia({}), 22 * 60 + 20);
});
