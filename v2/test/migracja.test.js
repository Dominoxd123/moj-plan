import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { dolaczStare, dolaczWydatki, przeniesStare } from '../js/silnik/migracja.js';
import { eksportuj, wczytajPlik } from '../js/silnik/import.js';
import { wczytaj, zapiszDane, zapiszStan } from '../js/magazyn.js';
import { wynikDnia } from '../js/silnik/zadania.js';

const stary = () => ({
  days: {
    '2029-12-30': { done: { sen: true, jedz: true, oczy: true, domA: true, trad: false, cos: true }, logs: { waga: 71.3, sen: '7,5', trad: null }, eaten: { sn: true }, meals: { ob: 'J' } },
    '2029-12-31': { done: {}, wyjazd: true },
  },
  plan: { 1: { sn: 'J' } },
  shop: { checked: { chleb: true }, q: { chleb: 2 }, p: { chleb: 5.5 } },
  money: { start: 100, bud: { Inne: 50 }, list: [{ id: 1, date: '2030-01-05', type: 'out', cat: 'Inne', what: 'Piłka', amt: 19.99 }, { id: 2, date: '2030-01-06', type: 'in', cat: 'Zarobek', what: '', amt: 40 }] },
});
const magazyn = (poczatek = {}) => {
  const m = new Map(Object.entries(poczatek));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m };
};

test('stare wagi, wydatki i odhaczone dni zostają', () => {
  const s = przeniesStare(stary(), '2030-01-07');
  const d = s.dni['2029-12-30'];
  assert.deepEqual(d.zrobione, { sen: true, jedzenie: true, oczy: true, treningDom: true, cos: true });
  assert.deepEqual(d.wpisy, { waga: 71.3, sen: 7.5 });
  assert.deepEqual([d.zjedzone, d.zamiany], [{ sniadanie: true }, { obiad: 'J' }]);
  assert.equal(s.dni['2029-12-31'].tylkoMinimum, true);
  assert.deepEqual(s.pieniadze.wpisy.map((w) => [w.typ, w.kwota]), [['wydatek', 19.99], ['zarobek', 40]]);
  assert.deepEqual(s.zakupy, { kupione: { chleb: true }, ilosci: { chleb: 2 }, ceny: { chleb: 5.5 } });
  assert.deepEqual(s.stare.v1, stary());
  assert.equal(wynikDnia(przyklad(), s, '2029-12-30').zaliczony, true);
});

test('wydatki z danych nie dublują się z tymi ze starej wersji', () => {
  const s = przeniesStare(stary(), '2030-01-07');
  assert.deepEqual(dolaczWydatki(s, przyklad()), { dodane: 1, pominiete: 1 });
  assert.deepEqual(dolaczWydatki(s, przyklad()), { dodane: 0, pominiete: 2 });
  assert.equal(s.pieniadze.wpisy.length, 3);
});

test('pierwsze otwarcie czyta stary klucz i go nie rusza', () => {
  const tekst = JSON.stringify(stary());
  const m = magazyn({ 'mojplan-v1': tekst });
  const { stan, dane } = wczytaj(m, new Date(2030, 0, 7, 12));
  assert.equal(dane, null);
  assert.equal(stan.start, '2030-01-07');
  zapiszStan(m, stan);
  zapiszDane(m, przyklad());
  assert.equal(m.getItem('mojplan-v1'), tekst);
  assert.deepEqual(wczytaj(m).stan, stan);
});

test('zapis bez nowych pól dostaje domyślne', () => {
  const s = przeniesStare(stary(), '2030-01-07');
  delete s.sloik;
  delete s.szczyty;
  const z = wczytaj(magazyn({ 'mojplan-v2': JSON.stringify(s) })).stan;
  assert.deepEqual([z.sloik, z.szczyty, z.pieniadze.wpisy.length], [[], {}, 2]);
});

test('pusta albo uszkodzona pamięć nie wywraca aplikacji', () => {
  assert.deepEqual(wczytaj(magazyn(), new Date(2030, 0, 7)).stan.dni, {});
  assert.deepEqual(wczytaj(magazyn({ 'mojplan-v1': '{zepsute' }), new Date(2030, 0, 7)).stan.dni, {});
});

test('rozpoznaje plik z danymi, kopię nową i starą', () => {
  const dane = przyklad(), s = przeniesStare(stary(), '2030-01-07');
  assert.equal(wczytajPlik(JSON.stringify(dane), '2030-01-07').rodzaj, 'dane');
  assert.deepEqual(wczytajPlik(eksportuj(s, dane), '2030-01-07').stan, s);
  assert.equal(wczytajPlik(JSON.stringify(stary()), '2030-01-07').rodzaj, 'stara-kopia');
  assert.equal(wczytajPlik('nic', '2030-01-07').rodzaj, 'blad');
  assert.equal(wczytajPlik('{"a":1}', '2030-01-07').rodzaj, 'blad');
});

test('stara kopia dokłada wpisy i nie rusza nowych', () => {
  const s = przeniesStare(null, '2030-01-07');
  s.dni['2029-12-30'] = { zrobione: { sen: false }, wpisy: { waga: 70, sen: null } };
  s.dni['2030-01-07'] = { zrobione: { oczy: true } };
  assert.equal(dolaczStare(s, przeniesStare(stary(), '2030-01-07')), 1);
  dolaczStare(s, przeniesStare(stary(), '2030-01-07'));
  assert.deepEqual(s.dni['2029-12-30'].wpisy, { waga: 70, sen: 7.5 });
  assert.deepEqual([s.dni['2029-12-30'].zrobione.sen, s.dni['2029-12-30'].zrobione.oczy], [false, true]);
  assert.deepEqual([s.dni['2030-01-07'].zrobione.oczy, s.pieniadze.wpisy.length, s.pieniadze.start], [true, 2, 100]);
});

test('nieczytelny zapis odkładamy na bok', () => {
  const m = magazyn({ 'mojplan-v2': '{zepsute' });
  wczytaj(m);
  assert.equal(m.getItem('mojplan-v2-uszkodzony'), '{zepsute');
});
