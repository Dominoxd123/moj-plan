import { test } from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { pustyStan } from '../js/silnik/stan.js';
import { rutynaRano, rutynaWieczor, tydzienRutyn, wCiaguDnia } from '../js/silnik/rutyny.js';
import { odpowiedzOSkorze, przerwaOdPreparatu, pytanieOSkore, stanSkory } from '../js/silnik/skora.js';
import { oznaczKosmetyk, polka } from '../js/silnik/kosmetyki.js';
import { dniTreningow, dodajWynik, nastepnaSesja, nastepneZdjecie, opisWyniku, ostatniWynik, przelaczSerie, rekordy, sesjaDnia, stanSesji, ustawCiezar, ustawSerie, usunWynik, zakres } from '../js/silnik/cwiczenia.js';
import { propozycje } from '../js/silnik/sloik.js';
import { zadaniaDnia } from '../js/silnik/zadania.js';

const PON = '2030-01-07', WT = '2030-01-08', SR = '2030-01-09', SOB = '2030-01-12', NDZ = '2030-01-13';
const nowy = () => { const s = pustyStan('2030-01-01'); s.ustawienia.pominPierwszeDni = true; return s; };
const dane = przyklad();

test('rutyny mają ilości i kroki włosów pasujące do dnia', () => {
  assert.equal(rutynaRano(dane, PON).kroki[0].tekst, 'Pasta, 2 min');
  const wlosy = (k) => rutynaWieczor(dane, k).kroki[0].szczegoly;
  assert.deepEqual(wlosy(PON), ['Odżywka 1 min', 'Spłukać']);
  assert.deepEqual(wlosy(WT), ['Szampon na skórę', 'Odżywka 1 min', 'Spłukać']);
  assert.deepEqual(wlosy(NDZ), ['Szampon na skórę', 'Maska 4 min', 'Spłukać']);
  const t = tydzienRutyn(dane, nowy(), SR);
  assert.deepEqual(t.map((d) => d.twarz), ['woda', 'żel X', 'woda', 'woda', 'woda', 'woda', 'woda']);
  assert.deepEqual([t[6].dzien, t[6].wieczor], ['niedziela', 'szampon i maska']);
  assert.deepEqual(wCiaguDnia(dane, nowy(), PON).map((x) => x.nazwa), ['Zęby', 'Włosy na treningu']);
  assert.deepEqual(wCiaguDnia(dane, nowy(), SR).map((x) => x.nazwa), ['Zęby']);
});

test('pytanie o skórę raz w tygodniu, po „tak” co drugi trening', () => {
  const s = nowy();
  assert.equal(pytanieOSkore(dane, s, '2030-01-14'), false);
  assert.equal(pytanieOSkore(dane, s, '2030-01-15'), true);
  odpowiedzOSkorze(s, '2030-01-15', 'tak');
  assert.equal(pytanieOSkore(dane, s, '2030-01-21'), false);
  // Treningi: wt 15, pon 21, wt 22, pon 28, wt 29
  assert.deepEqual(['2030-01-15', '2030-01-21', '2030-01-22', '2030-01-28', '2030-01-29'].map((k) => przerwaOdPreparatu(dane, s, k)), [true, false, true, false, true]);
  assert.equal(przerwaOdPreparatu(dane, s, '2030-01-16'), false);
  const twarz = (k) => rutynaWieczor(dane, k, {}, s).kroki[1].tekst;
  assert.equal(twarz('2030-01-22'), 'Twarz, dziś przerwa (co drugi trening): woda');
  assert.equal(twarz('2030-01-21'), 'Twarz, był trening: żel X');
  // Odwołany trening przesuwa kolejność.
  s.dni['2030-01-21'] = { zrobione: {}, treningKlub: false };
  assert.equal(przerwaOdPreparatu(dane, s, '2030-01-22'), false);
  odpowiedzOSkorze(s, '2030-01-23', 'tak');
  assert.deepEqual(stanSkory(s, '2030-01-23'), { coDrugi: true, od: '2030-01-15', znowu: true });
  odpowiedzOSkorze(s, '2030-01-30', 'nie');
  assert.deepEqual([stanSkory(s, '2030-01-30').coDrugi, stanSkory(s, '2030-01-30').znowu], [true, false]);
  odpowiedzOSkorze(s, '2030-01-31', 'wroc');
  assert.equal(stanSkory(s, '2030-01-31').coDrugi, false);
  assert.equal(pytanieOSkore(dane, s, '2030-02-05'), false);
  assert.equal(pytanieOSkore(dane, s, '2030-02-06'), true);
});

test('półka: co mam, co się kończy, co kupić', () => {
  const s = nowy(), nazwy = (l) => l.map((k) => k.id);
  let p = polka(dane, s);
  assert.deepEqual([nazwy(p.mam), nazwy(p.doKupienia), nazwy(p.odstawione), p.ileMam], [['krem', 'pasta'], ['olejek'], ['puder'], 3]);
  oznaczKosmetyk(s, 'krem', 'konczySie');
  p = polka(dane, s);
  assert.deepEqual([nazwy(p.mam), nazwy(p.doKupienia), p.ileSieKonczy, p.ileMam], [['pasta'], ['krem', 'olejek'], 1, 3]);
  oznaczKosmetyk(s, 'krem', 'kupione', PON);
  oznaczKosmetyk(s, 'olejek', 'kupione', PON);
  oznaczKosmetyk(s, 'pasta', 'skonczylSie');
  p = polka(dane, s);
  assert.deepEqual([nazwy(p.mam), nazwy(p.doKupienia), p.lista[0].kupione], [['krem', 'olejek'], ['pasta'], PON]);
});

test('zakres serii z tekstu', () => {
  assert.deepEqual(zakres('2 × 7–9 na stronę'), { serie: 2, cel: '7–9 na stronę', max: false, od: 7, do: 9, jednostka: 'powt.' });
  assert.deepEqual(zakres('2 × max minus 1'), { serie: 2, cel: 'max minus 1', max: true, od: null, do: null, jednostka: 'powt.' });
  assert.deepEqual([zakres('3 × 20 s na stronę').jednostka, zakres('3 × 20 s na stronę').do, zakres('spokojnie').serie], ['s', 20, 1]);
});

test('sesja dnia według planu, przerwy i zmiany treningu', () => {
  const s = nowy();
  assert.equal(sesjaDnia(dane, s, SOB), 'sesjaB');
  assert.equal(sesjaDnia(dane, s, PON), null);
  assert.equal(sesjaDnia(dane, s, '2030-02-07'), 'sesjaA');
  assert.deepEqual(nastepnaSesja(dane, s, PON), { klucz: SOB, id: 'sesjaB' });
  s.dni[SOB] = { zrobione: {}, treningKlub: true, trening: { od: 570, do: 630 } };
  assert.equal(sesjaDnia(dane, s, SOB), null);
  // Dzień specjalny z nazwą sesji w opisie: ostatnia seria odhacza zwykły „trening”.
  assert.equal(sesjaDnia(dane, s, '2030-02-08'), 'sesjaA');
  for (const n of ['Brzuszki', 'Uginanie z gumą']) for (const i of [0, 1]) przelaczSerie(dane, s, '2030-02-08', 'sesjaA', n, i);
  assert.equal(s.dni['2030-02-08'].zrobione.trening, true);
});

test('serie: stuknięcie, ostatni wynik, progresja i odhaczenie treningu', () => {
  const s = nowy(), U = 'Uginanie z gumą';
  const seria = (k, sesja, nazwa, i) => przelaczSerie(dane, s, k, sesja, nazwa, i);
  // Bez historii liczby nie zgadujemy.
  seria(SR, 'sesjaA', U, 0);
  assert.deepEqual(s.dni[SR].sesje.sesjaA[U], { kg: null, serie: [true, null] });
  ustawSerie(dane, s, SR, 'sesjaA', U, 0, '10');
  ustawCiezar(dane, s, SR, 'sesjaA', U, '7,5');
  seria(SR, 'sesjaA', U, 1);
  assert.deepEqual(s.dni[SR].sesje.sesjaA[U], { kg: 7.5, serie: [10, 10] });
  assert.equal(s.dni[SR].zrobione.treningDom, undefined);
  seria(SR, 'sesjaA', 'Brzuszki', 0);
  seria(SR, 'sesjaA', 'Brzuszki', 1);
  assert.equal(s.dni[SR].zrobione.treningDom, true);
  seria(SR, 'sesjaA', 'Brzuszki', 1);
  assert.equal(s.dni[SR].zrobione.treningDom, false);

  // W drugiej sesji to samo ćwiczenie pamięta wynik z pierwszej.
  const c = () => stanSesji(dane, s, SOB, 'sesjaB').cwiczenia[0];
  assert.equal(opisWyniku(c().ostatni), '10, 10 × 7,5 kg');
  assert.deepEqual([c().kg, c().rada.gotowe], [7.5, false]);
  for (const i of [0, 1, 2]) seria(SOB, 'sesjaB', U, i);
  assert.deepEqual(c().serie, [10, 10, 10]);
  const po = stanSesji(dane, s, '2030-01-19', 'sesjaB').cwiczenia[0].rada;
  assert.deepEqual(po, { gotowe: true, tekst: 'Czas dołożyć: +1 kg na hantel' });
  // Ćwiczenie opcjonalne nie blokuje odhaczenia.
  seria(SOB, 'sesjaB', 'Drążek', 0);
  seria(SOB, 'sesjaB', 'Drążek', 1);
  assert.equal(s.dni[SOB].zrobione.treningDom, true);
  assert.equal(zadaniaDnia(dane, s, SOB).zadania.find((z) => z.id === 'treningDom').zrobione, true);
  assert.deepEqual(dniTreningow(s, PON, NDZ), [SR, SOB]);
  assert.equal(ostatniWynik(s, 'Drążek', '2030-01-19').liczby.length, 0);
  assert.equal(opisWyniku(ostatniWynik(s, 'Drążek', '2030-01-19')), '2 serie');
  // Cofnięcie wszystkiego nie zostawia śmieci.
  for (const i of [0, 1, 2]) seria(SOB, 'sesjaB', U, i);
  for (const i of [0, 1]) seria(SOB, 'sesjaB', 'Drążek', i);
  assert.equal(s.dni[SOB].sesje, undefined);
});

test('rekordy: czas w dół, powtórzenia w górę, propozycja do słoika', () => {
  const s = nowy(), [bieg, przysiady] = [() => rekordy(dane, s)[0], () => rekordy(dane, s)[1]];
  assert.deepEqual([bieg().najlepszy.wartosc, przysiady().najlepszy], [40.5, null]);
  assert.equal(dodajWynik(dane, s, { nazwa: '200 m', wartosc: '41', data: PON }).rekord, false);
  assert.equal(dodajWynik(dane, s, { nazwa: '200 m', wartosc: '39,98', data: WT }).rekord, true);
  assert.deepEqual([bieg().najlepszy.wartosc, bieg().poprawa], [39.98, 0.52]);
  assert.equal(dodajWynik(dane, s, { nazwa: 'przysiady max', wartosc: '30', data: PON }).rekord, false);
  const { wpis, rekord } = dodajWynik(dane, s, { nazwa: 'przysiady max', wartosc: '35', data: WT });
  assert.deepEqual([rekord, przysiady().poprawa], [true, 5]);
  assert.equal(dodajWynik(dane, s, { nazwa: '200 m', wartosc: 'szybko', data: WT }), null);
  const fakty = () => propozycje(dane, s, new Date(2030, 0, 9, 12)).map((p) => p.tekst);
  assert.ok(fakty().includes('Rekord, 200 m: 39,98 s') && fakty().includes('Rekord, przysiady: 35 powt.'));
  usunWynik(s, wpis.id);
  assert.equal(przysiady().poprawa, 0);
});

test('zdjęcie co tyle tygodni, ile jest w danych', () => {
  assert.deepEqual(nastepneZdjecie(dane, [], PON), { ostatnie: null, data: PON, pora: true, za: 0 });
  assert.deepEqual(nastepneZdjecie(dane, ['2030-01-01', PON], SOB), { ostatnie: PON, data: '2030-01-28', pora: false, za: 16 });
});
