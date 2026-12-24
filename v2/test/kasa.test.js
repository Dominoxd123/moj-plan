import { test } from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { pustyStan, uzupelnijStan } from '../js/silnik/stan.js';
import { dolaczStare, dolaczWydatki, przeniesStare } from '../js/silnik/migracja.js';
import { kasa, polowanie, ustawBudzet, usunWpisKasy, zapiszWpisKasy } from '../js/silnik/kasa.js';
import { dodajSprawe, naCoDzien, przelaczEtap, przelaczSprawe, sciezki, sprawy, usunSprawe } from '../js/silnik/cele.js';
import { propozycje } from '../js/silnik/sloik.js';

const dane = przyklad(), D = '2030-01-08';
const wydatek = (s, w) => zapiszWpisKasy(s, { typ: 'wydatek', kategoria: 'Hobby', data: D, ...w });

test('ile zostało, budżety i przekroczenie', () => {
  const s = pustyStan('2030-01-01');
  assert.deepEqual([kasa(dane, s).zostalo, kasa(dane, s).ponad], [200, 30]);
  wydatek(s, { kwota: '19,99' });
  wydatek(s, { kwota: '0,10', kategoria: 'Bez budżetu' });
  zapiszWpisKasy(s, { typ: 'zarobek', kategoria: 'Praca', kwota: '50', data: D });
  const k = kasa(dane, s);
  assert.deepEqual([k.wydane, k.zarobione, k.zostalo, k.ponad], [20.09, 50, 229.91, 0]);
  assert.deepEqual(k.budzety[0], { nazwa: 'Hobby', limit: 150, wydane: 19.99, zostalo: 130.01, procent: 13 });
  assert.deepEqual([k.budzety[2].nazwa, k.budzety[2].procent], ['Bez budżetu', null]);
  assert.equal(k.historia[0].typ, 'zarobek');
});

test('zły wpis nie przechodzi, poprawka i usunięcie działają', () => {
  const s = pustyStan('2030-01-01');
  for (const kwota of ['', 'abc', '0', '-5']) assert.equal(wydatek(s, { kwota }), null);
  const w = wydatek(s, { kwota: '10', co: ' Farby ' });
  assert.equal(w.co, 'Farby');
  wydatek(s, { id: w.id, kwota: '12.5', co: 'Farby' });
  assert.deepEqual([s.pieniadze.wpisy.length, s.pieniadze.wpisy[0].kwota], [1, 12.5]);
  usunWpisKasy(s, w.id);
  assert.equal(s.pieniadze.wpisy.length, 0);
});

test('budżet i start da się zmienić, puste pole wraca do danych', () => {
  const s = pustyStan('2030-01-01');
  assert.equal(ustawBudzet(s, 'Hobby', '99,5'), true);
  assert.equal(ustawBudzet(s, null, '300'), true);
  assert.deepEqual([kasa(dane, s).budzety[0].limit, kasa(dane, s).start], [99.5, 300]);
  assert.equal(ustawBudzet(s, 'Hobby', 'dużo'), false);
  ustawBudzet(s, 'Hobby', '');
  ustawBudzet(s, null, ' ');
  assert.deepEqual([kasa(dane, s).budzety[0].limit, kasa(dane, s).start, s.pieniadze.budzety], [150, 200, null]);
});

test('wydatki z danych wchodzą raz, a usunięty nie wraca', () => {
  const s = pustyStan('2030-01-01');
  assert.equal(dolaczWydatki(s, dane).dodane, 2);
  usunWpisKasy(s, s.pieniadze.wpisy[0].id);
  assert.deepEqual([dolaczWydatki(s, dane).dodane, s.pieniadze.wpisy.length], [0, 1]);
  // Stara kopia wczytana później nie dubluje tego samego zakupu.
  dolaczStare(s, przeniesStare({ days: {}, money: { start: 100, list: [{ id: 7, date: '2030-01-05', type: 'out', cat: 'Inne', what: 'Kubek', amt: 8 }] } }, D));
  assert.deepEqual(s.pieniadze.wpisy.map((w) => w.id), ['7']);
  assert.equal(dolaczWydatki(s, dane).dodane, 0);
});

test('starszy zapis dostaje nowe pola', () => {
  const s = uzupelnijStan({ start: D, dni: {}, pieniadze: { start: 5, budzety: null, wpisy: [] } });
  assert.deepEqual([s.pieniadze.zDanych, s.sprawy, s.skora, s.pieniadze.start], [[], { zrobione: {}, wlasne: [] }, [], 5]);
});

test('polowanie: widełki i kupione po wpisaniu wydatku', () => {
  const s = pustyStan('2030-01-01');
  assert.deepEqual([polowanie(dane, s).od, polowanie(dane, s).do, polowanie(dane, s).ile], [40, 80, 2]);
  assert.equal(polowanie(dane, s).lista[1].od, null);
  const w = wydatek(s, { kwota: '55', co: 'Lampa', vinted: 'Lampa' });
  assert.deepEqual([polowanie(dane, s).lista[0].wpis.kwota, polowanie(dane, s).ile], [55, 1]);
  usunWpisKasy(s, w.id);
  assert.equal(polowanie(dane, s).ile, 2);
});

test('ścieżki, etapy i sprawy', () => {
  const s = pustyStan('2030-01-01');
  assert.deepEqual(sciezki(dane, s).map((x) => [x.id, x.nazwa, x.etapy.length, x.kolejno]), [['malowanie', 'Malowanie', 2, true], ['ksiazki', 'Książki', 1, false], ['prawo', 'Prawo jazdy', 2, false]]);
  assert.deepEqual(naCoDzien(dane), [{ id: 'nawyki', nazwa: 'Nawyki', lista: ['Szklanka wody'] }]);
  assert.equal(sciezki(dane, s)[0].etapy[0].koniec, 'Dziesięć szkiców');
  przelaczEtap(s, 'malowanie', 'Kreska', D);
  assert.deepEqual([sciezki(dane, s)[0].ile, sciezki(dane, s)[0].aktualny], [1, 1]);
  assert.ok(propozycje(dane, s, new Date(2030, 0, 8, 12)).some((p) => p.tekst === 'Etap ukończony: Kreska'));
  przelaczEtap(s, 'malowanie', 'Kreska', D);
  assert.equal(sciezki(dane, s)[0].ile, 0);

  const w = dodajSprawe(s, ' Paczka ');
  assert.equal(dodajSprawe(s, '  '), null);
  przelaczSprawe(s, 'Bilet', D);
  przelaczSprawe(s, w.id, D);
  assert.deepEqual([sprawy(dane, s).otwarte.map((x) => x.tekst), sprawy(dane, s).zalatwione.length, sprawy(dane, s).razem], [['Klucze'], 2, 3]);
  usunSprawe(s, w.id);
  assert.deepEqual([sprawy(dane, s).razem, Object.keys(s.sprawy.zrobione)], [2, ['Bilet']]);
});
