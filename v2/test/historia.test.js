import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { dodajDni, tydzien } from '../js/silnik/daty.js';
import { pustyStan, uzupelnijStan } from '../js/silnik/stan.js';
import { godzinyTygodni, historia, okno, pelne, rokDni, sredniaZ, tygodnieWagi } from '../js/silnik/historia.js';
import { wnioski } from '../js/silnik/wnioski.js';
import { faza, wynikDnia } from '../js/silnik/zadania.js';
import { pelnyLicznik, usunPotkniecie, zapiszPotkniecie } from '../js/silnik/postep.js';
import { czyGotowy, domyslnyTydzien, obejrzyjRaport, opisTygodnia, raport, raportCzeka, tekstDlaClaude, tygodnieZDanymi, zapiszOdpowiedz } from '../js/silnik/raport.js';

const dane = przyklad(), PON = '2030-01-07';
const nowy = (start = PON) => { const s = pustyStan(start); s.ustawienia.pominPierwszeDni = true; return s; };
const o = (k, g = 12, m = 0) => { const [r, mi, d] = k.split('-').map(Number); return new Date(r, mi - 1, d, g, m); };
const wpisz = (s, k, zrobione, wpisy = {}) => { s.dni[k] = { zrobione: Object.fromEntries(zrobione.map((x) => [x, true])), wpisy, zamkniety: true }; };
const WSZYSTKO = { licznik: true, waga: true, zdania: true };

test('dzień bez wpisu nie jest zerem, a dzisiejszy nie psuje średniej', () => {
  const s = nowy(), dzis = dodajDni(PON, 2);
  for (const z of wynikDnia(dane, s, PON).zadania) if (!z.blok) (s.dni[PON] ||= { zrobione: {}, zamkniety: true }).zrobione[z.id] = true;
  s.dni[dodajDni(PON, 1)] = { zrobione: { rano: false }, wpisy: { waga: null } };
  s.dni[dzis] = { zrobione: { rano: true } };
  const h = historia(dane, s, dzis), dni = h.zakres(PON, dodajDni(PON, 4));
  assert.deepEqual(dni.map((d) => [d.jest, d.przyszly, !!d.trwa]), [[true, false, false], [false, false, false], [true, false, true], [false, true, false], [false, true, false]]);
  assert.equal(sredniaZ(pelne(dni), 'procent'), 100);
  assert.deepEqual(h.klucze, [PON, dzis]);
});

test('okno wykresu przy 3 dniach zaczyna się od pierwszego wpisu', () => {
  const s = nowy();
  for (const i of [0, 1, 2]) wpisz(s, dodajDni(PON, i), ['rano']);
  const h = historia(dane, s, dodajDni(PON, 2));
  for (const ile of [7, 30, 90]) assert.deepEqual(okno(h, ile), ile === 7 ? { od: PON, do: dodajDni(PON, 6) } : { od: PON, do: dodajDni(PON, 6) });
  const dalej = historia(dane, s, dodajDni(PON, 40));
  assert.deepEqual(okno(dalej, 7), { od: dodajDni(PON, 34), do: dodajDni(PON, 40) });
  assert.deepEqual(okno(dalej, 90), { od: PON, do: dodajDni(PON, 40) });
  assert.deepEqual(okno(historia(dane, nowy(), PON), 7), { od: dodajDni(PON, -6), do: PON });
});

test('waga: średnia z tygodnia, a nie z pojedynczych pomiarów', () => {
  const s = nowy();
  wpisz(s, PON, [], { waga: 70 }); wpisz(s, dodajDni(PON, 4), [], { waga: 71 }); wpisz(s, dodajDni(PON, 7), [], { waga: 71.4 });
  const h = historia(dane, s, dodajDni(PON, 8)), t = tygodnieWagi(h.zakres(PON, h.dzis));
  assert.deepEqual(t.map((x) => [x.pon, x.ile, x.srednia, x.srodek]), [[PON, 2, 70.5, 2], [dodajDni(PON, 7), 1, 71.4, 7]]);
});

test('godziny liczą się z odhaczonych bloków, a wpis ręczny ma pierwszeństwo', () => {
  const s = nowy();
  wpisz(s, PON, ['trading']);
  wpisz(s, dodajDni(PON, 1), ['trading'], { tradingH: 0.5 });
  wpisz(s, dodajDni(PON, 2), ['rano']);
  s.dni['2030-02-04'] = { zrobione: { 'b-trad': true } };
  const h = historia(dane, s, dodajDni(PON, 3)), [g, ...reszta] = godzinyTygodni(dane, h, 5);
  assert.equal(reszta.length, 0);
  assert.deepEqual(g.tygodnie, [{ pon: PON, ten: true, ile: 1.5 }]);
  assert.equal(g.cel, 2);
  const [p] = godzinyTygodni(dane, historia(dane, s, '2030-02-04'), 5);
  assert.deepEqual(p.tygodnie.map((x) => x.ile), [1.5, 0, 0, 0, 1]);
});

test('opóźnienie, które skraca blok, skraca też godziny', () => {
  const s = nowy();
  wpisz(s, PON, ['trading']);
  s.dni[PON].opoznienia = [{ teraz: 7 * 60, ile: 60 }];
  assert.ok(historia(dane, s, PON).dzien(PON).trading < 1);
});

test('kalendarz ma 12 miesięcy od pierwszego wpisu, także przez przełom roku', () => {
  const s = nowy('2029-12-30');
  wpisz(s, '2029-12-30', ['rano']);
  const rok = rokDni(historia(dane, s, '2030-01-02'));
  assert.deepEqual([rok.miesiace.length, rok.miesiace[0].miesiac, rok.miesiace[0].dni.length, rok.miesiace[2].dni.length, rok.starsze], [12, 11, 31, 28, false]);
  assert.equal(rok.miesiace[0].dni.filter((d) => d.jest).length, 1);
  const drugi = historia(dane, s, '2031-01-05');
  assert.deepEqual([rokDni(drugi).miesiace[0].rok, rokDni(drugi).starsze, rokDni(drugi, 1).miesiace[0].rok, rokDni(drugi, 1).nowsze], [2030, true, 2029, true]);
});

test('pierwsze dni: szybkie liczenie daje to samo co liczenie dzień po dniu', () => {
  const start = '2030-01-01', PIERWSZE = ['wieczor', 'sen', 'blokNauki'];
  let ziarno = 5;
  const los = () => { ziarno = (ziarno * 16807) % 2147483647; return ziarno / 2147483647; };
  for (let proba = 0; proba < 25; proba++) {
    const s = pustyStan(start);
    for (let i = 0; i < 30; i++) s.dni[dodajDni(start, i)] = { zrobione: Object.fromEntries(PIERWSZE.map((x) => [x, los() < 0.75])) };
    const dobry = (k) => k >= start && PIERWSZE.filter((x) => s.dni[k]?.zrobione[x]).length >= 2;
    const ile = (d) => Array.from({ length: 7 }, (_, i) => dodajDni(d, i - 7)).filter(dobry).length;
    for (let i = 0; i < 30; i++) {
      const k = dodajDni(start, i);
      let odblokowane = null;
      for (let d = dodajDni(start, 7); d <= k && !odblokowane; d = dodajDni(d, 1)) if (ile(d) >= 5) odblokowane = d;
      const f = faza(s, k);
      assert.equal(f.pierwszeDni, !odblokowane, k);
      if (!odblokowane) assert.equal(f.zaliczone, ile(dodajDni(k, 1)), k);
    }
  }
});

function zeSnem(ileDni, sen, zrobione) {
  const s = nowy();
  for (let i = 0; i < ileDni; i++) wpisz(s, dodajDni(PON, i), zrobione(i), { sen: sen(i) });
  return wnioski(dane, historia(dane, s, dodajDni(PON, ileDni)));
}
const DUZO = ['rano', 'wieczor', 'zeby', 'sen', 'jedzenie', 'oczy', 'nauka', 'trening', 'robot', 'czytanie', 'mowa'];

test('wnioski dopiero po 14 dniach i przy 5 dniach w każdej grupie', () => {
  const parzyste = [(i) => (i % 2 ? 6 : 9), (i) => (i % 2 ? ['rano'] : DUZO)];
  const wczesnie = zeSnem(13, ...parzyste);
  assert.deepEqual([wczesnie.gotowe, wczesnie.dni, wczesnie.lista.length], [false, 13, 0]);
  const w = zeSnem(14, ...parzyste), sen = w.lista.find((x) => x.id === 'sen-procent');
  assert.match(sen.zdanie, /^Po nocach od 8,5\u00a0h robisz średnio \d+% planu, po krótszych \d+%\.$/);
  assert.deepEqual(sen.grupy.map((g) => g.ile), [7, 7]);
  assert.ok(sen.grupy[0].wartosc > sen.grupy[1].wartosc);
  assert.ok(!w.lista.some((x) => /dlatego|dzięki|przez/i.test(x.zdanie)));
  // Tylko 4 krótkie noce: za mało, żeby porównywać.
  assert.ok(!zeSnem(16, (i) => (i < 4 ? 6 : 9), (i) => (i < 4 ? ['rano'] : DUZO)).lista.some((x) => x.id === 'sen-procent'));
});

test('zwykłe wahania to jeszcze nie wniosek', () => {
  const w = zeSnem(20, (i) => (i % 2 ? 6 : 9), (i) => (i % 4 < 2 ? ['rano'] : DUZO));
  assert.equal(w.gotowe, true);
  assert.ok(!w.lista.some((x) => x.id === 'sen-procent'));
});

test('licznik: pieniądze i potknięcie bez kasowania historii', () => {
  const s = nowy(), teraz = o('2030-01-15', 13);
  let l = pelnyLicznik(dane, s, teraz);
  assert.deepEqual([l.dni, l.godziny, l.rekord, l.prog, l.poprzedniProg, l.oszczednosci], [14, 1, 14, 30, 14, { razem: 42, tygodniowo: 21 }]);
  assert.equal(zapiszPotkniecie(dane, s, '2030-01-16T10:00', teraz), false);
  assert.equal(zapiszPotkniecie(dane, s, '2029-12-30T10:00', teraz), false);
  assert.equal(zapiszPotkniecie(dane, s, 'wczoraj', teraz), false);
  assert.equal(zapiszPotkniecie(dane, s, '2030-01-13T12:00', teraz), true);
  assert.equal(zapiszPotkniecie(dane, s, '2030-01-13T12:00', teraz), false);
  l = pelnyLicznik(dane, s, teraz);
  assert.deepEqual([l.dni, l.rekord, l.suma, l.oszczednosci.razem, l.od, l.potkniecia], [2, 12, 14, 42, '2030-01-13T12:00', ['2030-01-13T12:00']]);
  usunPotkniecie(s, '2030-01-13T12:00');
  assert.equal(pelnyLicznik(dane, s, teraz).dni, 14);
  const bezCeny = przyklad();
  delete bezCeny.cukierki.cenaOpakowania;
  assert.equal(pelnyLicznik(bezCeny, s, teraz).oszczednosci, null);
  delete bezCeny.cukierki;
  assert.equal(pelnyLicznik(bezCeny, s, teraz), null);
});

test('raport jest gotowy w niedzielę o 17:00', () => {
  const ndz = dodajDni(PON, 6);
  assert.deepEqual([o(ndz, 16, 59), o(ndz, 17), o(dodajDni(ndz, 1), 0)].map((t) => czyGotowy(PON, t)), [false, true, true]);
  const s = nowy();
  wpisz(s, dodajDni(PON, 5), ['rano']);
  const h = historia(dane, s, ndz), hPon = historia(dane, s, dodajDni(PON, 7)), hWt = historia(dane, s, dodajDni(PON, 8));
  assert.equal(raportCzeka(s, h, o(ndz, 16)), null);
  assert.equal(raportCzeka(s, h, o(ndz, 17)), PON);
  assert.equal(raportCzeka(s, hPon, o(dodajDni(PON, 7), 9)), PON);
  assert.equal(raportCzeka(s, hWt, o(dodajDni(PON, 8), 9)), null);
  assert.equal(domyslnyTydzien(hWt, o(dodajDni(PON, 8), 9)), PON);
  obejrzyjRaport(s, PON);
  assert.equal(raportCzeka(s, h, o(ndz, 17)), null);
  assert.deepEqual(tygodnieZDanymi(h), [PON]);
  assert.deepEqual(['2030-01-07', '2029-12-31'].map(opisTygodnia), ['7–13 stycznia', '31 grudnia – 6 stycznia']);
});

test('raport: 3 rzeczy, 1 do zmiany, porównanie i pytanie', () => {
  const s = nowy('2029-12-31');
  for (const k of tydzien('2029-12-31')) wpisz(s, k, ['rano', 'wieczor'], { sen: 8, waga: 70 });
  for (const [i, k] of tydzien(PON).entries()) wpisz(s, k, i < 2 ? DUZO : DUZO.filter((x) => x !== 'czytanie'), { sen: 9.5, waga: 70.6, dziennik: i ? '' : 'Dobry początek' });
  const h = historia(dane, s, dodajDni(PON, 7)), r = raport(dane, s, h, PON, o(dodajDni(PON, 7)));
  assert.equal(r.wyszlo.length, 3);
  assert.equal(r.zmiana.id, 'trading');
  const waga = r.teraz.find((x) => x.id === 'waga');
  assert.deepEqual([Math.round(waga.teraz * 10) / 10, waga.zmiana], [70.6, 0.6]);
  assert.ok(r.teraz.find((x) => x.id === 'procent').zmiana > 0);
  assert.match(r.pytanie, /Trading/);
  zapiszOdpowiedz(s, PON, r.pytanie, '  Zmęczenie  ');
  assert.equal(raport(dane, s, h, PON, o(dodajDni(PON, 7))).odpowiedz, 'Zmęczenie');
  zapiszOdpowiedz(s, PON, r.pytanie, '');
  assert.equal(raport(dane, s, h, PON, o(dodajDni(PON, 7))).odpowiedz, '');
});

test('raport po 3 dniach nie zmyśla i nie porównuje z pustym tygodniem', () => {
  const s = nowy();
  for (const i of [0, 1]) wpisz(s, dodajDni(PON, i), DUZO);
  s.dni[dodajDni(PON, 2)] = { zrobione: { rano: true } };
  const chwila = o(dodajDni(PON, 2)), h = historia(dane, s, dodajDni(PON, 2)), r = raport(dane, s, h, domyslnyTydzien(h, chwila), chwila);
  assert.deepEqual([r.gotowy, r.jestPoprzedni, r.zmiana, r.dni.length, r.zamkniete.length], [false, false, null, 3, 2]);
  assert.ok(r.wyszlo.length >= 1 && r.wyszlo.length <= 3);
  assert.ok(r.teraz.every((x) => x.przed == null && x.zmiana == null));
  assert.ok(!r.teraz.some((x) => ['waga', 'sen', 'energia'].includes(x.id)));
  assert.doesNotMatch(tekstDlaClaude(r, wnioski(dane, h), WSZYSTKO), /NaN|undefined|null|–%/);
});

test('odznaczone rzeczy nie trafiają do kopiowanego tekstu', () => {
  const s = nowy();
  for (const [i, k] of tydzien(PON).entries()) wpisz(s, k, DUZO, { sen: 9, waga: 70 + i / 10, dziennik: `Sekret ${i}` });
  const chwila = o(dodajDni(PON, 7)), h = historia(dane, s, dodajDni(PON, 7));
  zapiszOdpowiedz(s, PON, 'Pytanie?', 'Moja odpowiedź');
  const r = raport(dane, s, h, PON, chwila), w = wnioski(dane, h), tekst = (x) => tekstDlaClaude(r, w, { ...WSZYSTKO, ...x });
  const caly = tekst({});
  for (const wzor of [/Waga: 70,3 kg/, /waga 70,1 kg/, /cukierków/, /Sekret 3/, /Moja odpowiedź/, /7–13 stycznia 2030/, /najwyżej 3/]) assert.match(caly, wzor);
  assert.doesNotMatch(tekst({ waga: false }), /waga|kg/i);
  assert.doesNotMatch(tekst({ licznik: false }), /cukierków|potkni/i);
  assert.doesNotMatch(tekst({ zdania: false }), /Sekret|Moja odpowiedź|Pytanie\?/);
  assert.match(tekst({ waga: false, licznik: false, zdania: false }), /Wykonanie planu/);
});

test('licznik w raporcie liczy się na koniec tamtego tygodnia', () => {
  const s = nowy();
  wpisz(s, PON, ['rano']);
  s.potkniecia = ['2030-01-20T10:00'];
  const chwila = o('2030-01-25'), h = historia(dane, s, '2030-01-25');
  assert.deepEqual(raport(dane, s, h, PON, chwila).licznik, { nazwa: 'Dni bez cukierków', dni: 12, rekord: 12, wTygodniu: 0 });
  assert.equal(raport(dane, s, h, '2030-01-14', chwila).licznik.wTygodniu, 1);
});

test('starszy zapis dostaje pola raportu i ustawienia kopiowania', () => {
  const s = uzupelnijStan({ start: PON, dni: {}, ustawienia: { motyw: 'jasny' } });
  assert.deepEqual([s.raporty, s.ustawienia.dlaClaude], [{}, WSZYSTKO]);
});
