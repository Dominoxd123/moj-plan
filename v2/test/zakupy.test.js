import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { najblizsza, odznaczListe, poprawZakup, przelaczKupione, zakupy } from '../js/silnik/zakupy.js';
import { bezLiczenia, bezWartosci, coPodniesie, dniLiczone, kuchniaDnia, mikroskladniki, posilkiDnia, sredniaTygodnia, sumaDnia, ustawZjedzone, wolnePory, zamienPosilek, zrodlaSkladnika } from '../js/silnik/jedzenie.js';
import { pustyStan } from '../js/silnik/stan.js';
import { wynikDnia } from '../js/silnik/zadania.js';

const dane = przyklad(), PON = '2030-01-14';
const nowy = () => { const s = pustyStan('2030-01-01'); s.ustawienia.pominPierwszeDni = true; return s; };
const lista = (z, id) => z.listy.find((l) => l.id === id);

test('sumy list, zapasy tylko w odhaczonych całych opakowaniach', () => {
  const s = nowy(), z = zakupy(dane, s, PON);
  assert.deepEqual(z.listy.map((l) => [l.id, l.razem, l.ileZostalo]), [['sobota', 20, 2], ['sroda', 5, 1], ['zapasy', 0, 1]]);
  assert.deepEqual([z.tydzien, z.budzet, z.roznica], [26, 30, -4]);
  przelaczKupione(s, 'sol', PON);
  przelaczKupione(s, 'ser', PON);
  const po = zakupy(dane, s, PON);
  assert.deepEqual([lista(po, 'zapasy').razem, lista(po, 'sobota').zostalo, lista(po, 'zapasy').lista[0].tygodnie], [4, 5, 4]);
});

test('odhaczone znika przed następnymi zakupami, a stary zapis zostaje do odznaczenia', () => {
  const s = nowy();
  przelaczKupione(s, 'chleb', '2030-01-19');
  const jest = (k) => lista(zakupy(dane, s, k), 'sobota').lista[0].kupione;
  assert.deepEqual([jest('2030-01-19'), jest('2030-01-23'), jest('2030-01-24')], [true, true, false]);
  s.zakupy.kupione.chleb = true;
  assert.equal(jest('2030-03-01'), true);
  odznaczListe(dane, s, 'sobota');
  assert.equal(jest('2030-01-19'), false);
  assert.deepEqual(['2030-01-16', '2030-01-17', '2030-01-19', '2030-01-20'].map(najblizsza), ['sroda', 'sobota', 'sobota', 'sroda']);
});

test('ceny z przecinkiem, powrót do planu i brak ceny', () => {
  const s = nowy();
  assert.equal(poprawZakup(dane, s, 'ser', 'cena', '8,25'), true);
  assert.equal(poprawZakup(dane, s, 'ser', 'ilosc', '1'), true);
  assert.equal(poprawZakup(dane, s, 'chleb', 'cena', 'drogo'), false);
  assert.deepEqual([lista(zakupy(dane, s, PON), 'sobota').razem, s.zakupy.ceny], [13.25, { ser: 8.25 }]);
  poprawZakup(dane, s, 'ser', 'cena', '');
  poprawZakup(dane, s, 'ser', 'ilosc', '2');
  assert.deepEqual([s.zakupy.ceny, s.zakupy.ilosci], [{}, {}]);
  // Stara wersja zapisywała też teksty
  s.zakupy.ceny.ser = '9,5';
  assert.equal(lista(zakupy(dane, s, PON), 'sobota').razem, 24);
  const bez = przyklad(); bez.zakupy.lista[0].cena = null;
  assert.deepEqual([zakupy(bez, nowy(), PON).listy[0].razem, zakupy(bez, nowy(), PON).listy[0].lista[0].cena], [15, null]);
  assert.equal(zakupy({ ...dane, zakupy: undefined }, nowy(), PON).tydzien, 0);
});

test('komplet posiłków zaznacza jedzenie według planu i odwrotnie', () => {
  const s = nowy(), jedz = () => !!s.dni[PON].zrobione.jedzenie;
  for (const p of ['sniadanie', 'obiad']) ustawZjedzone(dane, s, PON, p);
  assert.equal(jedz(), false);
  ustawZjedzone(dane, s, PON, 'kolacja');
  assert.equal(jedz(), true);
  assert.ok(wynikDnia(dane, s, PON).zadania.find((z) => z.id === 'jedzenie').zrobione);
  ustawZjedzone(dane, s, PON, 'obiad');
  assert.deepEqual([jedz(), sumaDnia(dane, PON, s.dni[PON], { tylkoZjedzone: true }).kcal], [false, 700]);
  ustawZjedzone(dane, s, PON, 'wszystko', true);
  assert.equal(jedz(), true);
  // Zaznaczone tylko na ekranie Dziś: wszystkie posiłki są zjedzone, a cofnięcie jednego nie rusza reszty
  const t = nowy();
  t.dni[PON] = { zrobione: { jedzenie: true } };
  assert.ok(posilkiDnia(dane, PON, t.dni[PON]).every((p) => p.zjedzone));
  ustawZjedzone(dane, t, PON, 'obiad');
  assert.deepEqual(posilkiDnia(dane, PON, t.dni[PON]).map((p) => p.zjedzone), [true, false, true]);
});

test('zamiana, rezygnacja i powrót do planu', () => {
  const s = nowy(), ids = () => posilkiDnia(dane, PON, s.dni[PON]).map((p) => p.id);
  zamienPosilek(dane, s, PON, 'kolacja', 'zupa');
  zamienPosilek(dane, s, PON, 'obiad', null);
  assert.deepEqual(ids(), ['kanapka', 'zupa']);
  assert.deepEqual(wolnePory(dane, PON, s.dni[PON]).map((p) => [p.pora, p.zPlanu]), [['drugieSniadanie', null], ['obiad', 'zupa'], ['przekaska', null]]);
  zamienPosilek(dane, s, PON, 'obiad');
  zamienPosilek(dane, s, PON, 'kolacja', 'kanapka');
  assert.deepEqual([ids(), s.dni[PON].zamiany], [['kanapka', 'zupa', 'kanapka'], undefined]);
});

test('mikroskładniki: kolejność, źródła, podpowiedzi i braki', () => {
  const m = mikroskladniki(dane, sredniaTygodnia(dane, PON));
  assert.deepEqual(m.map((x) => [x.id, x.stan, x.procent]), [['wapn', 'za malo', 70], ['sod', 'prawie', 107], ['blonnik', 'dobrze', 100]]);
  assert.deepEqual(zrodlaSkladnika(dane, dniLiczone(dane, PON), 'blonnik').map((z) => ({ ...z, wartosc: +z.wartosc.toFixed(6) })), [{ produkt: 'Chleb', wartosc: 10 }, { produkt: 'Zupa', wartosc: 4 }]);
  assert.deepEqual(coPodniesie(dane, 'blonnik'), [{ produkt: 'Chleb', porcja: '100 g', wartosc: 5 }, { produkt: 'Zupa', porcja: '400 g', wartosc: 4 }]);
  assert.deepEqual(bezWartosci(dane, 'wapn'), ['Chleb', 'Zupa']);
});

test('dni bez liczenia nie psują średniej, a kuchnia pyta o jutro', () => {
  assert.equal(bezLiczenia(dane, '2030-02-06'), 'Bez liczenia.');
  assert.equal(dniLiczone(dane, '2030-02-06').length, 5);
  assert.ok(Math.abs(sredniaTygodnia(dane, '2030-02-06').kcal - 900) < 1e-9);
  assert.deepEqual(kuchniaDnia(dane, PON), { gotowanie: [], rozmrazanie: 'zupa na wtorek' });
  assert.equal(kuchniaDnia(dane, '2030-01-20').gotowanie.length, 1);
  // Wtorek 5 lutego: jutro się nie liczy, więc nic nie rozmrażamy
  assert.equal(kuchniaDnia(dane, '2030-02-05').rozmrazanie, null);
});
