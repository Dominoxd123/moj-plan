import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { posilkiDnia, sredniaTygodnia, stanMikro, sumaDnia, sumaPosilku, zrodlaSkladnika } from '../js/silnik/jedzenie.js';
import { parsujLiczbe, pokazLiczbe, odmiana } from '../js/silnik/liczby.js';

const dane = przyklad();
const K = '2030-01-07';

test('makro i mikro posiłku, dnia i tygodnia', () => {
  const p = sumaPosilku(dane, 'kanapka');
  assert.deepEqual([p.kcal, p.bialko, p.wapn, p.sod], [350, 20, 350, 800]);
  const d = sumaDnia(dane, K);
  assert.deepEqual([d.kcal, d.blonnik], [900, 14]);
  assert.ok(Math.abs(sredniaTygodnia(dane, K).kcal - 900) < 1e-9);
});

test('zamiana posiłku i liczenie tylko zjedzonych', () => {
  const dzien = { zamiany: { obiad: null, kolacja: 'zupa' }, zjedzone: { sniadanie: true } };
  assert.deepEqual(posilkiDnia(dane, K, dzien).map((p) => p.id), ['kanapka', 'zupa']);
  assert.equal(sumaDnia(dane, K, dzien, { tylkoZjedzone: true }).kcal, 350);
  // Litery ze starej wersji: kolejność jak w danych, X to nic
  assert.deepEqual(posilkiDnia(dane, K, { zamiany: { sniadanie: 'O', obiad: 'X' } }).map((p) => p.id), ['zupa', 'kanapka']);
});

test('nieznany produkt to błąd, a nie zero', () => {
  const zle = przyklad();
  delete zle.produkty.Ser;
  assert.throws(() => sumaDnia(zle, K), /Ser/);
});

test('stany mikroskładników, w tym górna granica', () => {
  const [blonnik, , sod] = dane.normyMikro;
  assert.deepEqual([10, 12, 14].map((x) => stanMikro(blonnik, x)), ['za malo', 'prawie', 'dobrze']);
  assert.deepEqual([1000, 1700, 2500].map((x) => stanMikro(sod, x)), ['dobrze', 'prawie', 'za duzo']);
  assert.deepEqual(zrodlaSkladnika(dane, K, 'wapn').map((z) => z.produkt), ['Ser']);
});

test('przecinek i kropka to ta sama liczba', () => {
  assert.equal(parsujLiczbe('71,3', 1), 71.3);
  assert.equal(parsujLiczbe('71,3', 1), parsujLiczbe('71.3', 1));
  assert.deepEqual(['', ' ', 'abc', null, '1,2,3'].map((x) => parsujLiczbe(x)), [null, null, null, null, null]);
  assert.equal(pokazLiczbe(71.3), '71,3');
  assert.deepEqual([1, 2, 5, 12, 22].map((n) => odmiana(n, 'śrubka', 'śrubki', 'śrubek')), ['śrubka', 'śrubki', 'śrubek', 'śrubek', 'śrubki']);
});
