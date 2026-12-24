import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { dodajDni } from '../js/silnik/daty.js';
import { przelacz, pustyStan, zapiszWpis } from '../js/silnik/stan.js';
import { faza, wynikDnia, zadaniaDnia } from '../js/silnik/zadania.js';
import { licznikZDanych, moduly, nazwaLicznika, rekordSerii, seria, srubki, zamknijDzien, MODULY } from '../js/silnik/postep.js';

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

test('samo minimum trzyma serię i daje jedną śrubkę, także w trybie tylko minimum', () => {
  const s = pelny();
  minimum(s, '2030-01-07');
  minimum(s, '2030-01-08');
  s.dni['2030-01-08'].tylkoMinimum = true;
  minimum(s, '2030-01-09');
  assert.equal(zadaniaDnia(dane, s, '2030-01-08').zadania.length, 4);
  assert.equal(seria(dane, s, new Date(2030, 0, 9, 20)), 3);
  assert.equal(srubki(dane, s), 3);
  assert.ok(wynikDnia(dane, s, '2030-01-09').procent < 80);
});

test('cały dzień: 100%, dwie śrubki i robot otwiera oczy', () => {
  const s = pelny(), k = '2030-01-09';
  assert.equal(wynikDnia(dane, s, k).obudzony, false);
  zrob(s, k, ...zadaniaDnia(dane, s, k).zadania.map((z) => z.id));
  const w = wynikDnia(dane, s, k);
  assert.deepEqual([w.procent, w.srubki, w.obudzony], [100, 2, true]);
});

test('części robota wypełniają się proporcjonalnie', () => {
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

test('śrubek się nie traci', () => {
  const s = pelny(), k = '2030-01-09';
  minimum(s, k);
  zamknijDzien(dane, s, k);
  s.dni = {};
  assert.equal(srubki(dane, s), 1);
});

test('moduły w kolejności, całość po ok. 3 miesiącach', () => {
  assert.equal(moduly(5).nastepny.id, 'podstawa');
  assert.equal(moduly(6).lista[0].zdobyty, true);
  assert.equal(moduly(6).brakuje, 10);
  assert.equal(moduly(500).nastepny, null);
  const naDzien = 1.35;
  assert.ok(Math.abs(MODULY[0].prog / naDzien - 5) < 1);
  assert.ok(Math.abs(MODULY.at(-1).prog / naDzien - 90) < 5);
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
